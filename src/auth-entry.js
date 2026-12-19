import { escapeHtml } from "./lib/html.js";
import { centerToday } from "./lib/center-workspace.js";
import {
  SUPABASE_URL, SUPABASE_KEY, SESSION_KEY, STATE_KEY, ACCESS_KEY,
  readJson, readSession, clearSession, getSession, accountRole, isAdmin, isSuperadmin,
  signIn, signUp, requestPasswordReset, recoveryAccessToken, updatePassword,
  apiRequest, dataRequest, rpc, functionRequest,
} from "./lib/auth-client.js";
import { hydrateState, syncState } from "./lib/parent-sync.js";
import { homeDestination, workspaceRedirect, isCenterPracticeRoute } from "./lib/workspace-routes.js";
import { createCenterParentPractice } from "./lib/center-parent-practice.js";
import { eligibleCenterExercises } from "./lib/center-practice-catalogue.js";

const app = document.getElementById("app");
let syncTimer = null;
let pageOwner = null;
let pageIsCenterParent = false;
let practiceStore = null;
let practiceOwner = null;
let practiceSaves = Promise.resolve();

function readAccountAccess(session = readSession()) {
  const saved = readJson(ACCESS_KEY, {});
  return {
    // Center access no longer depends on historic subscription rows.
    access_tier: saved.access_tier === "blocked" ? "blocked" : "complimentary",
    access_until: null,
    plan_code: null,
    role: accountRole(session),
  };
}

function accountLabels() {
  const language = readJson(STATE_KEY, {})?.language === "ru" ? "ru" : "kk";
  return language === "ru"
    ? { login: "Войти", register: "Регистрация", logout: "Выйти", admin: "Суперадмин" }
    : { login: "Кіру", register: "Тіркелу", logout: "Шығу", admin: "Суперадмин" };
}

async function signOut() {
  const session = readSession();
  clearTimeout(syncTimer); practiceOwner = null;
  clearSession();
  if (session?.access_token) await apiRequest("/auth/v1/logout", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => {});
}

async function hydrateAccountAccess(session) {
  if (!session?.user?.id) return;
  const fallback = { access_tier: "standard", access_until: null, plan_code: null, role: accountRole(session) };
  let access = fallback;
  try {
    const rows = await dataRequest(`account_access?select=access_tier,access_until,plan_code&user_id=eq.${session.user.id}&limit=1`, session);
    access = { ...fallback, ...(rows?.[0] || {}) };
  } catch (error) {
    console.warn("Qadam access:", error.message);
  }
  if (readSession()?.user?.id === session.user.id) localStorage.setItem(ACCESS_KEY, JSON.stringify(access));
}

function practiceSyncMessage(message, failed = false) {
  let banner = document.getElementById("practice-sync-status");
  if (!banner) { banner = document.createElement("div"); banner.id = "practice-sync-status"; banner.setAttribute("role", "status"); banner.className = "center-card"; document.body.append(banner); }
  banner.replaceChildren();
  const text = document.createElement("span"); text.textContent = message; banner.append(text);
  if (failed) { const retry = document.createElement("button"); retry.type = "button"; retry.textContent = "Қайталау / Повторить"; retry.onclick = () => { practiceSaves = practiceSaves.catch(() => {}).then(() => practiceStore.retryPending()).then(() => practiceSyncMessage(practiceStore.hasPending() ? "Черновик осы құрылғыда сақталды / Черновик сохранён на этом устройстве" : "Сақталды / Сохранено")).catch(error => practiceSyncMessage(error.message, true)); }; banner.append(retry); }
}
function scheduleSync(state) {
  clearTimeout(syncTimer);
  if ((readSession()?.user?.id || null) !== pageOwner) { globalThis.qadamAuth.onIdentityMismatch(); return; }
  if (pageIsCenterParent) {
    if (!practiceStore || practiceOwner !== readSession()?.user?.id) return;
    const capturedOwner = practiceOwner;
    const snapshot = JSON.parse(JSON.stringify(state));
    try { practiceStore.stage(snapshot); } catch (error) { practiceSyncMessage(error.message, true); return; }
    syncTimer = setTimeout(() => {
      if (capturedOwner !== readSession()?.user?.id) return;
      practiceSaves = practiceSaves.catch(() => {}).then(() => practiceStore.save(snapshot))
        .then(() => { if (capturedOwner === readSession()?.user?.id) practiceSyncMessage(practiceStore.hasPending() ? "Черновик осы құрылғыда сақталды / Черновик сохранён на этом устройстве" : "Сақталды / Сохранено"); })
        .catch(error => { if (capturedOwner === readSession()?.user?.id) practiceSyncMessage(error.message, true); });
    }, 650);
    return;
  }
  syncTimer = setTimeout(() => syncState(state, pageOwner).catch((error) => console.warn("Qadam sync:", error.message)), 650);
}

async function createPaymentOrder(planCode) {
  const session = await getSession();
  if (!session) throw new Error("Сначала войдите в аккаунт");
  return rpc("create_payment_order", session, { p_plan_code: planCode });
}

async function verifyKaspiReceipt(orderId, receiptUrl, fileHash) {
  const session = await getSession();
  if (!session) throw new Error("Сначала войдите в аккаунт");
  const result = await functionRequest("qadam-verify-kaspi-receipt", session, { order_id: orderId, receipt_url: receiptUrl, file_sha256: fileHash });
  if (result.status === "confirmed") await hydrateAccountAccess(session);
  return result;
}

async function submitManualReceipt(orderId, file, fileHash) {
  const session = await getSession();
  if (!session) throw new Error("Сначала войдите в аккаунт");
  const extension = ({ "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.type] || "bin";
  const path = `${session.user.id}/${orderId}/${fileHash}.${extension}`;
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/payment-receipts/${path}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, "Content-Type": file.type, "x-upsert": "false" },
    body: file,
  });
  if (!response.ok && response.status !== 409) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || payload.error || "Не удалось передать чек на проверку");
  }
  return rpc("submit_payment_manual_review", session, { p_order_id: orderId, p_storage_path: path, p_file_sha256: fileHash });
}

async function paymentOrders() {
  const session = await getSession();
  if (!session) return [];
  return dataRequest("payment_orders?select=id,requested_plan_code,requested_amount_kzt,actual_plan_code,actual_amount_kzt,status,access_until,review_reason,created_at,updated_at&order=created_at.desc&limit=10", session);
}

globalThis.qadamAuth = {
  getSession,
  isCenterParent: () => pageIsCenterParent,
  canSaveState: () => (readSession()?.user?.id || null) === pageOwner,
  markStateOwner: () => { if (pageOwner) localStorage.setItem("qadam.state.owner.v1", pageOwner); },
  onIdentityMismatch: () => { clearTimeout(syncTimer); app.innerHTML = '<main class="auth-page"><section class="auth-card" role="alert"><h1>Аккаунт изменился / Аккаунт өзгерді</h1><a href="/login">Войти снова / Қайта кіру</a></section></main>'; },
  getAccess: () => readAccountAccess(),
  scheduleSync,
  signOut,
  canBrowseCatalogWithoutOnboarding: () => isSuperadmin(readSession()),
};

function userDestination() {
  const state = readJson(STATE_KEY, {});
  return state.progress?.onboardingCompleted ? "/today" : "/language";
}

async function centerMembership(session) {
  if (!session?.user?.id) return null;
  const rows = await dataRequest(`center_staff?select=center_id,role,full_name,specialty,centers(name)&user_id=eq.${session.user.id}&limit=1`, session);
  if (rows[0]) return { ...rows[0], center_name: rows[0].centers?.name };
  if (!isSuperadmin(session)) return null;
  const centers = await dataRequest("centers?select=id,name&order=created_at.asc&limit=1", session);
  return centers[0] ? { center_id: centers[0].id, center_name: centers[0].name, role: "admin", full_name: "Суперадмин" } : null;
}

function loginDestination(session, membership) {
  return homeDestination(session, membership, Boolean(readJson(STATE_KEY, {}).progress?.onboardingCompleted));
}

async function renderCenter(session, membership) {
  if (!session) { location.replace("/login"); return; }
  if (!membership) { location.replace(userDestination()); return; }
  const { renderCenterDashboard } = await import("./center-dashboard.js");
  await renderCenterDashboard({ app, session, membership, dataRequest, apiRequest, signOut });
}

async function renderFamily(session) {
  if (!session) { location.replace("/login"); return; }
  const { renderFamilyDashboard } = await import("./family-dashboard.js");
  await renderFamilyDashboard({ app, session, dataRequest, apiRequest, signOut });
}

function authSteps(active) {
  return `<ol class="auth-steps"><li class="${active >= 1 ? "active" : ""}"><span>1</span>Аккаунт</li><li class="${active >= 2 ? "active" : ""}"><span>2</span>Профиль ребёнка</li><li class="${active >= 3 ? "active" : ""}"><span>3</span>Первые упражнения</li></ol>`;
}

function passwordField(name, autocomplete) {
  return `<span class="password-control"><input name="${name}" type="password" autocomplete="${autocomplete}" required minlength="8" /><button class="password-toggle" type="button" data-password-toggle aria-label="Показать пароль" aria-pressed="false"><span>Показать</span></button></span>`;
}

function mountPasswordToggles(container = document) {
  container.querySelectorAll("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = button.closest(".password-control")?.querySelector("input");
      if (!input) return;
      const visible = input.type === "text";
      input.type = visible ? "password" : "text";
      button.setAttribute("aria-pressed", String(!visible));
      button.setAttribute("aria-label", visible ? "Показать пароль" : "Скрыть пароль");
      button.querySelector("span").textContent = visible ? "Показать" : "Скрыть";
    });
  });
}

function loginMarkup() {
  const params = new URLSearchParams(location.search);
  const confirmed = params.get("confirmed") === "1";
  const passwordReset = params.get("password_reset") === "1";
  return `<main class="auth-page"><section class="auth-card" aria-labelledby="login-title">
    <a class="auth-brand" href="/" aria-label="Qadam, на главную"><span>Q</span><strong>Qadam</strong></a>
    <div class="auth-kicker">Личный кабинет</div><h1 id="login-title">Вход в Qadam</h1>
    <p>${passwordReset ? "Пароль обновлён. Теперь войдите с новым паролем." : confirmed ? "Email подтверждён. Теперь войдите в аккаунт." : "Для родителей и сотрудников центра. Войдите в свой кабинет, чтобы продолжить работу."}</p>
    <div class="auth-login-method" role="group" aria-label="Способ входа"><button type="button" data-login-method="email" aria-pressed="true">По email</button><button type="button" data-login-method="iin" aria-pressed="false">По ИИН ребёнка</button></div>
    <form id="login-form" class="auth-form"><label><span id="login-identifier-label">Email</span><input name="email" type="email" autocomplete="username" required /></label><p id="login-identifier-hint" class="auth-hint" hidden>Введите 12 цифр ИИН ребёнка. Временный пароль вам выдаёт специалист центра.</p><label><span>Пароль</span>${passwordField("password", "current-password")}</label><p id="login-error" class="auth-error" role="alert" hidden></p><button class="auth-primary" type="submit">Войти</button></form>
    <p class="auth-switch" id="login-email-recovery"><a href="/forgot-password">Забыли пароль?</a></p><p class="auth-hint" id="login-iin-recovery" hidden>Если временный пароль утерян, обратитесь к администратору центра.</p>
    <p class="auth-switch">Нет аккаунта? <a href="/register">Зарегистрироваться</a></p><a class="auth-back" href="/">Вернуться на главную</a>
  </section></main>`;
}

function registerMarkup() {
  return `<main class="auth-page"><section class="auth-card" aria-labelledby="register-title">
    <a class="auth-brand" href="/" aria-label="Qadam, на главную"><span>Q</span><strong>Qadam</strong></a>${authSteps(1)}
    <div class="auth-kicker">Новый аккаунт</div><h1 id="register-title">Начать с Qadam</h1><p>Создайте аккаунт, затем заполните короткий профиль ребёнка и получите первые упражнения.</p>
    <form id="register-form" class="auth-form"><label><span>Email</span><input name="email" type="email" autocomplete="username" required /></label><label><span>Пароль</span>${passwordField("password", "new-password")}</label><label><span>Повторите пароль</span>${passwordField("passwordConfirm", "new-password")}</label><p class="auth-hint">Минимум 8 символов. Лучше использовать уникальный пароль.</p><p id="register-error" class="auth-error" role="alert" hidden></p><button class="auth-primary" type="submit">Создать аккаунт</button></form>
    <p class="auth-switch">Уже есть аккаунт? <a href="/login">Войти</a></p><a class="auth-back" href="/">Вернуться на главную</a>
  </section></main>`;
}

function forgotPasswordMarkup() {
  return `<main class="auth-page"><section class="auth-card" aria-labelledby="forgot-title">
    <a class="auth-brand" href="/" aria-label="Qadam, на главную"><span>Q</span><strong>Qadam</strong></a>
    <div class="auth-kicker">Восстановление доступа</div><h1 id="forgot-title">Забыли пароль?</h1>
    <p>Введите email аккаунта Qadam. Мы отправим безопасную ссылку для создания нового пароля.</p>
    <form id="forgot-form" class="auth-form"><label><span>Email</span><input name="email" type="email" autocomplete="username" required /></label><p id="forgot-error" class="auth-error" role="alert" hidden></p><button class="auth-primary" type="submit">Отправить ссылку</button></form>
    <p class="auth-switch"><a href="/login">Вернуться ко входу</a></p>
  </section></main>`;
}

function resetPasswordMarkup() {
  const hasToken = Boolean(recoveryAccessToken());
  return `<main class="auth-page"><section class="auth-card" aria-labelledby="reset-title">
    <a class="auth-brand" href="/" aria-label="Qadam, на главную"><span>Q</span><strong>Qadam</strong></a>
    <div class="auth-kicker">Новый пароль</div><h1 id="reset-title">${hasToken ? "Создайте новый пароль" : "Ссылка недействительна"}</h1>
    ${hasToken ? `<p>Введите новый пароль для аккаунта Qadam.</p><form id="reset-form" class="auth-form"><label><span>Новый пароль</span>${passwordField("password", "new-password")}</label><label><span>Повторите пароль</span>${passwordField("passwordConfirm", "new-password")}</label><p class="auth-hint">Минимум 8 символов. Используйте уникальный пароль.</p><p id="reset-error" class="auth-error" role="alert" hidden></p><button class="auth-primary" type="submit">Сохранить новый пароль</button></form>` : `<p>Ссылка истекла или уже была использована. Запросите новую ссылку восстановления.</p><a class="auth-primary auth-link" href="/forgot-password">Получить новую ссылку</a>`}
    <p class="auth-switch"><a href="/login">Вернуться ко входу</a></p>
  </section></main>`;
}

function mountLogin() {
  app.innerHTML = loginMarkup();
  mountPasswordToggles(app);
  const form = document.getElementById("login-form"); const errorBox = document.getElementById("login-error");
  app.querySelectorAll("[data-login-method]").forEach((button) => button.addEventListener("click", () => {
    const iin = button.dataset.loginMethod === "iin";
    app.querySelectorAll("[data-login-method]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    const identifier = form.elements.email;
    identifier.value = "";
    identifier.type = iin ? "text" : "email";
    identifier.inputMode = iin ? "numeric" : "email";
    identifier.pattern = iin ? "[0-9]{12}" : "";
    identifier.maxLength = iin ? 12 : 254;
    document.getElementById("login-identifier-label").textContent = iin ? "ИИН ребёнка" : "Email";
    document.getElementById("login-identifier-hint").hidden = !iin;
    document.getElementById("login-email-recovery").hidden = iin;
    document.getElementById("login-iin-recovery").hidden = !iin;
    errorBox.hidden = true;
    identifier.focus();
  }));
  form.addEventListener("submit", async (event) => { event.preventDefault(); const button = form.querySelector("button"); const data = new FormData(form); button.disabled = true; button.textContent = "Входим…"; errorBox.hidden = true;
    try { const session = await signIn(String(data.get("email") || "").trim(), String(data.get("password") || "")); const member = await centerMembership(session); if (!member && !isAdmin(session) && !session.user?.app_metadata?.center_parent) await hydrateState(session); location.replace(loginDestination(session, member)); }
    catch (error) { errorBox.textContent = error.message === "Invalid login credentials" ? "Неверный email или пароль" : error.message; errorBox.hidden = false; button.disabled = false; button.textContent = "Войти"; }
  });
}

function mountForgotPassword() {
  app.innerHTML = forgotPasswordMarkup();
  const form = document.getElementById("forgot-form");
  const errorBox = document.getElementById("forgot-error");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const email = String(new FormData(form).get("email") || "").trim();
    button.disabled = true;
    button.textContent = "Отправляем…";
    errorBox.hidden = true;
    try {
      await requestPasswordReset(email);
      app.innerHTML = `<main class="auth-page"><section class="auth-card auth-success"><div class="auth-success-mark">✓</div><div class="auth-kicker">Письмо отправлено</div><h1>Проверьте почту</h1><p>Если аккаунт с таким email существует, вы получите ссылку для создания нового пароля.</p><a class="auth-primary auth-link" href="/login">Вернуться ко входу</a></section></main>`;
    } catch (error) {
      errorBox.textContent = /rate limit/i.test(error.message) ? "Слишком много писем. Подождите немного и попробуйте снова." : error.message;
      errorBox.hidden = false;
      button.disabled = false;
      button.textContent = "Отправить ссылку";
    }
  });
}

function mountResetPassword() {
  app.innerHTML = resetPasswordMarkup();
  mountPasswordToggles(app);
  const form = document.getElementById("reset-form");
  if (!form) return;
  const errorBox = document.getElementById("reset-error");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const password = String(data.get("password") || "");
    const confirmation = String(data.get("passwordConfirm") || "");
    if (password !== confirmation) {
      errorBox.textContent = "Пароли не совпадают";
      errorBox.hidden = false;
      return;
    }
    const accessToken = recoveryAccessToken();
    if (!accessToken) {
      location.replace("/forgot-password");
      return;
    }
    const button = form.querySelector("button");
    button.disabled = true;
    button.textContent = "Сохраняем…";
    errorBox.hidden = true;
    try {
      await updatePassword(accessToken, password);
      clearSession();
      history.replaceState({}, "", "/login?password_reset=1");
      location.reload();
    } catch (error) {
      errorBox.textContent = /expired|invalid|jwt/i.test(error.message) ? "Ссылка истекла. Запросите новую ссылку." : error.message;
      errorBox.hidden = false;
      button.disabled = false;
      button.textContent = "Сохранить новый пароль";
    }
  });
}

function mountRegister() {
  app.innerHTML = registerMarkup();
  mountPasswordToggles(app);
  const form = document.getElementById("register-form"); const errorBox = document.getElementById("register-error");
  form.addEventListener("submit", async (event) => { event.preventDefault(); const button = form.querySelector("button"); const data = new FormData(form); const password = String(data.get("password") || ""); const confirmation = String(data.get("passwordConfirm") || ""); errorBox.hidden = true;
    if (password !== confirmation) { errorBox.textContent = "Пароли не совпадают"; errorBox.hidden = false; return; }
    button.disabled = true; button.textContent = "Создаём аккаунт…";
    try { const result = await signUp(String(data.get("email") || "").trim(), password); if (result.access_token) { location.replace("/language"); return; } app.innerHTML = `<main class="auth-page"><section class="auth-card auth-success"><div class="auth-success-mark">✓</div><div class="auth-kicker">Аккаунт создан</div><h1>Проверьте почту</h1><p>Мы отправили ссылку подтверждения. После подтверждения вернитесь и войдите в Qadam.</p><a class="auth-primary auth-link" href="/login">Перейти ко входу</a></section></main>`; }
    catch (error) { errorBox.textContent = error.message; errorBox.hidden = false; button.disabled = false; button.textContent = "Создать аккаунт"; }
  });
}

async function hydrateExerciseCatalogue(session) {
  if (!session?.user?.id) return;
  try {
    const rows = await rpc("active_exercises", session);
    const catalogue = Array.isArray(rows) ? rows.map((row) => row.content).filter(Boolean) : [];
    if (!catalogue.length) return;
    const module = await import("./data/exercises.js");
    module.replaceExercises(catalogue);
  } catch (error) { console.warn("Qadam catalogue:", error.message); }
}

function renderAccountMode(session) {
  if (!session) { location.replace("/login"); return; }
  if (!isSuperadmin(session)) { location.replace(isAdmin(session) ? "/admin" : userDestination()); return; }
  app.innerHTML = `<main class="auth-page mode-page"><section class="mode-card"><a class="auth-brand" href="/"><span>Q</span><strong>Qadam</strong></a><div class="auth-kicker">Выберите режим</div><h1>Как хотите войти?</h1><p>Один аккаунт — несколько рабочих пространств.</p><div class="mode-options"><a class="mode-option parent-mode" href="${userDestination()}"><span class="mode-icon">♡</span><strong>Как родитель</strong><small>Профиль ребёнка, упражнения и прогресс</small><b>Открыть кабинет родителя →</b></a><a class="mode-option admin-mode" href="/center"><span class="mode-icon">◎</span><strong>Центр</strong><small>Группы, специалисты и ученики</small><b>Открыть кабинет центра →</b></a><a class="mode-option admin-mode" href="/admin"><span class="mode-icon">⌘</span><strong>Как суперадмин</strong><small>Управление платформой</small><b>Открыть CRM →</b></a></div><small class="mode-account">${escapeHtml(session.user?.email || "")}</small></section></main>`;
}

function decorateApp(session) {
  const mount = () => {
    const shell = app.querySelector(".app-shell");
    if (!shell) return;
    const mounts = [...app.querySelectorAll("[data-account-controls-mount]")];
    const targets = mounts.length ? mounts : [shell];
    const labels = accountLabels();
    targets.forEach((target) => {
      if (target.querySelector("[data-account-controls]")) return;
      const controls = document.createElement("div");
      controls.dataset.accountControls = "true";
      controls.className = "account-controls";
      if (!session) controls.innerHTML = `<a href="/login">${labels.login}</a><a class="account-register" href="/register">${labels.register}</a>`;
       else controls.innerHTML = `${session.user?.app_metadata?.center_parent ? `<a href="/family">Ата-ана кабинеті / Кабинет родителя</a>` : ""}${centerMember ? `<a class="admin-badge" href="/center">Орталық</a>` : ""}${isAdmin(session) && !isSuperadmin(session) ? `<a class="admin-badge" href="/admin">${labels.admin}</a>` : ""}<span>${escapeHtml(session.user?.email || "")}</span><button type="button" data-account-logout>${labels.logout}</button>`;
      target.append(controls);
      controls.querySelector("[data-account-logout]")?.addEventListener("click", async () => {
        await signOut();
        location.replace("/");
      });
    });
  };
  mount();
  new MutationObserver(mount).observe(app, { childList: true, subtree: true });
}

document.documentElement.lang = "ru";
const path = location.pathname.replace(/\/$/, "") || "/";
const publicRoutes = new Set(["/", "/login", "/register", "/forgot-password", "/reset-password"]);
const session = await getSession();
pageOwner = session?.user?.id || null;
pageIsCenterParent = Boolean(session?.user?.app_metadata?.center_parent);
const storedOwner = localStorage.getItem("qadam.state.owner.v1");
if (storedOwner && storedOwner !== pageOwner) { localStorage.removeItem(STATE_KEY); localStorage.removeItem(ACCESS_KEY); }
if (pageOwner) localStorage.setItem("qadam.state.owner.v1", pageOwner);
window.addEventListener("storage", (event) => { if (event.key === SESSION_KEY && !globalThis.qadamAuth.canSaveState()) globalThis.qadamAuth.onIdentityMismatch(); });
let centerMember = null;
let centerLookupError = null;
try { centerMember = session ? await centerMembership(session) : null; }
catch (error) { centerLookupError = error; }
globalThis.qadamAuth.getHomeDestination = () => loginDestination(session, centerMember);
const workspace = workspaceRedirect(path, session, centerMember, userDestination());
if (centerLookupError) app.innerHTML = `<main class="auth-page"><section class="auth-card" role="alert"><h1>Не удалось проверить доступ к центру</h1><p>Проверьте соединение и попробуйте ещё раз. Данные других кабинетов не открыты.</p><a class="auth-primary auth-link" href="${escapeHtml(path)}">Повторить</a></section></main>`;
else if (workspace) location.replace(workspace);
else if ((path === "/login" || path === "/register") && session) location.replace(loginDestination(session, centerMember));
else if (path === "/login") mountLogin();
else if (path === "/register") mountRegister();
else if (path === "/account-mode") renderAccountMode(session);
else if (path === "/forgot-password") mountForgotPassword();
else if (path === "/reset-password") mountResetPassword();
else if (path === "/admin") {
  const { renderAdmin } = await import("./admin-dashboard.js");
  await renderAdmin(app, signOut, userDestination);
}
else if (path === "/center") await renderCenter(session, centerMember);
else if (path === "/family") await renderFamily(session);
else if (!publicRoutes.has(path) && !session) location.replace(`/login?next=${encodeURIComponent(path)}`);
else if (session?.user?.app_metadata?.center_parent && !publicRoutes.has(path) && !isCenterPracticeRoute(path)) location.replace("/family");
else if (session?.user?.app_metadata?.center_parent && path === "/") location.replace("/family");
else if (session?.user?.app_metadata?.center_parent && isCenterPracticeRoute(path)) {
  try {
    practiceStore = createCenterParentPractice({ request: dataRequest, storage: localStorage, getSession });
    const state = await practiceStore.hydrate(session, localStorage.getItem("qadam.family.language"));
    practiceOwner = session.user.id;
    if (!globalThis.qadamAuth.canSaveState()) throw new Error("Аккаунт изменился / Аккаунт өзгерді");
    const rows = await rpc("active_exercises", session);
    const today = centerToday();
    const catalogue = eligibleCenterExercises(Array.isArray(rows) ? rows.map(row => row.content).filter(Boolean) : [], state.childProfile.age, state.adaptive, today);
    const module = await import("./data/exercises.js"); module.replaceExercises(catalogue);
    if (!globalThis.qadamAuth.canSaveState()) throw new Error("Аккаунт изменился / Аккаунт өзгерді");
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    await hydrateAccountAccess(session);
    await import("./app.js"); decorateApp(session);
    if (practiceStore.hasPending()) practiceSyncMessage("Өзгерістер әлі сақталмады / Есть несохранённые изменения", true);
  } catch (error) {
    app.innerHTML = `<main class="auth-page"><section class="auth-card" role="alert"><h1>Жаттығулар жүктелмеді / Не удалось открыть занятия</h1><p>${escapeHtml(error.message)}</p><a href="${escapeHtml(path)}">Қайталау / Повторить загрузку</a><a href="/family">Ата-ана кабинеті / Кабинет родителя</a>${practiceStore?.hasPending() ? '<button type="button" id="retry-practice-draft">Черновикті сақтау / Сохранить черновик</button><button type="button" id="load-practice-server">Открыть серверную версию (черновик останется в резервной копии)</button>' : ""}</section></main>`;
    document.getElementById("load-practice-server")?.addEventListener("click", async () => { try { await practiceStore.useServerVersion(); location.reload(); } catch (failure) { app.querySelector("p").textContent = failure.message; } });
    document.getElementById("retry-practice-draft")?.addEventListener("click", async () => {
      try { await practiceStore.retryPending(); location.reload(); } catch (failure) { app.querySelector("p").textContent = failure.message; }
    });
  }
}
else {
  if (session) await Promise.all([hydrateState(session), hydrateAccountAccess(session), hydrateExerciseCatalogue(session)]);
  await import("./app.js");
  decorateApp(session);
}
