import { escapeHtml } from "./lib/html.js";
import { clearSession, functionRequest, getSession, isAdmin, isSuperadmin, rpc } from "./lib/auth-client.js";
import { exerciseCategoryOrder } from "./data/exercise-localization.js";
import { exerciseSpecialties, exerciseDifficulties, exerciseSpecialtyLabels, exerciseDifficultyLabels, updateExerciseCuration } from "./lib/exercise-curation.js";

let adminExerciseRows = [];

function summaryCard(value, label) { return `<article class="admin-stat"><strong>${Number(value || 0)}</strong><span>${label}</span></article>`; }

function adminShell(session, userDestination) {
  const roleLabel = isSuperadmin(session) ? "Суперадмин" : "Администратор";
  return `<main class="admin-page"><header class="admin-header"><a class="auth-brand" href="/"><span>Q</span><strong>Qadam</strong></a><nav class="admin-mode-nav" aria-label="Режим аккаунта"><a href="${userDestination()}">Кабинет родителя</a><a href="/center">Центр</a><a class="active" href="/admin">CRM</a></nav><div class="admin-account"><span class="admin-badge">${roleLabel}</span><small>${escapeHtml(session.user?.email || "")}</small><button id="logout-button" type="button">Выйти</button></div></header><section class="admin-content"><div class="admin-title"><div><div class="auth-kicker">Панель управления</div><h1>Qadam CRM</h1><p>Пользователи, детские профили, активность и прогресс — в одном месте.</p></div><div class="admin-title-actions">${isSuperadmin(session) ? `<a class="auth-secondary admin-parent-link" href="${userDestination()}">Кабинет родителя</a>` : ""}<button id="refresh-admin" class="auth-secondary" type="button">Обновить</button></div></div><div id="admin-status" class="admin-status">Загружаем данные…</div><section id="admin-dashboard" hidden></section></section></main>`;
}

function participantRows(rows) {
  if (!rows.length) return `<div class="admin-empty">Пока нет участников с заполненным профилем ребёнка.</div>`;
  return `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Участник</th><th>Ребёнок</th><th>Уровни</th><th>Результаты</th><th>Дней завершено</th><th>Последняя активность</th></tr></thead><tbody>${rows.map((row) => `<tr><td>${escapeHtml(row.email || "—")}</td><td><strong>${escapeHtml(row.child_name || "—")}</strong><small>${row.child_age ? `${Number(row.child_age)} лет` : ""}</small></td><td>${escapeHtml(JSON.stringify(row.current_levels || {}))}</td><td><small>Сам: ${Number(row.independent_attempts || 0)}</small><small>С помощью: ${Number(row.assisted_attempts || 0)}</small><small>Не получилось: ${Number(row.unable_attempts || 0)}</small><small>Отказ: ${Number(row.refused_attempts || 0)}</small></td><td>${Number(row.completed_days || 0)}</td><td>${row.last_activity_at ? escapeHtml(new Date(row.last_activity_at).toLocaleString("ru-RU")) : "—"}</td></tr>`).join("")}</tbody></table></div>`;
}

function userRows(rows, canManage) {
  if (!rows.length) return `<div class="admin-empty">Зарегистрированных пользователей пока нет.</div>`;
  return `<div class="admin-table-wrap"><table class="admin-table admin-users"><thead><tr><th>Пользователь</th><th>Роль</th><th>Дети</th><th>Активность</th>${canManage ? "<th>Управление</th>" : ""}</tr></thead><tbody>${rows.map((row) => {
    const role = row.account_role === "superadmin" ? "Суперадмин" : row.account_role === "admin" ? "Администратор" : "Родитель";
    const controls = canManage && row.account_role !== "superadmin" ? `<div class="admin-row-actions"><button data-admin-action="${row.account_role === "admin" ? "parent" : "admin"}" data-user-id="${row.user_id}">${row.account_role === "admin" ? "Снять роль" : "Сделать админом"}</button><button class="admin-danger" data-admin-action="delete-user" data-user-id="${row.user_id}" data-user-email="${escapeHtml(row.email || "")}">Удалить аккаунт</button></div>` : "";
    return `<tr><td><strong>${escapeHtml(row.email || "—")}</strong><small>${row.created_at ? `Регистрация: ${new Date(row.created_at).toLocaleDateString("ru-RU")}` : ""}</small></td><td><span class="admin-role role-${row.account_role}">${role}</span></td><td>${Number(row.children_count || 0)}</td><td><strong>${Number(row.exercise_attempts || 0)}</strong> выполнений<small>${row.last_activity_at ? new Date(row.last_activity_at).toLocaleString("ru-RU") : "Нет активности"}</small></td>${canManage ? `<td>${controls}</td>` : ""}</tr>`;
  }).join("")}</tbody></table></div>`;
}

function exerciseRows(rows, canManage) {
  if (!rows.length) return `<div class="admin-empty">Каталог пока пуст.</div>`;
  return `<div class="admin-table-wrap"><table class="admin-table admin-exercises"><thead><tr><th>Упражнение</th><th>Направление</th><th>Уровень</th><th>Статус</th><th>Источник</th>${canManage ? "<th>Действия</th>" : ""}</tr></thead><tbody>${rows.map((row) => `<tr><td><strong>${escapeHtml(row.content?.ru?.title || row.id)}</strong><small>${escapeHtml(row.content?.kk?.title || "")}</small><small>${escapeHtml(row.id)}</small></td><td>${escapeHtml(row.category)}</td><td>${Number(row.level)}</td><td><span class="admin-role status-${row.status}">${row.status === "active" ? "Активно" : row.status === "draft" ? "Черновик" : "Архив"}</span></td><td>${row.source === "ai" ? "ИИ" : row.source === "import" ? "Базовое" : "Вручную"}</td>${canManage ? `<td><div class="admin-row-actions"><button data-exercise-edit="${row.id}">Редактировать</button><button data-exercise-status="${row.status === "active" ? "archived" : "active"}" data-exercise-id="${row.id}">${row.status === "active" ? "Отключить" : "Опубликовать"}</button></div></td>` : ""}</tr>`).join("")}</tbody></table></div>`;
}

function showAdminModal(title, formMarkup) {
  document.querySelector(".admin-modal")?.remove();
  const modal = document.createElement("div"); modal.className = "admin-modal";
  modal.innerHTML = `<section class="admin-modal-card" role="dialog" aria-modal="true"><header><div><div class="auth-kicker">Qadam CRM</div><h2>${escapeHtml(title)}</h2></div><button type="button" data-close-modal aria-label="Закрыть">×</button></header>${formMarkup}</section>`;
  document.body.append(modal); modal.querySelector("[data-close-modal]").onclick = () => modal.remove();
}

function openCreateUserModal() {
  showAdminModal("Добавить пользователя", `<form class="admin-form" data-admin-form="create-user"><label>Email<input name="email" type="email" required></label><label>Временный пароль<input name="password" type="text" minlength="8" required></label><label>Роль<select name="role"><option value="parent">Родитель</option><option value="admin">Администратор платформы</option></select></label><p class="admin-form-note">Пользователь сможет сразу войти с указанным паролем. Сотрудников центра назначайте в кабинете центра.</p><button class="auth-primary" type="submit">Создать пользователя</button><p class="auth-error" hidden></p></form>`);
}

function openDeleteUserModal(userId, email) {
  showAdminModal("Удалить аккаунт", `<form class="admin-form delete-user-form" data-admin-form="delete-user" data-user-id="${escapeHtml(userId)}" data-user-email="${escapeHtml(email)}"><div class="admin-delete-warning"><strong>Это действие нельзя отменить</strong><p>Будут удалены аккаунт <b>${escapeHtml(email || "пользователя")}</b>, профили детей, прогресс, планы занятий, результаты упражнений и история доступов.</p></div><label>Для подтверждения введите email пользователя<input name="confirmationEmail" type="email" autocomplete="off" placeholder="${escapeHtml(email)}" required></label><button class="auth-danger" type="submit">Удалить аккаунт навсегда</button><p class="auth-error" hidden></p></form>`);
}

function openGenerateModal() {
  const options = exerciseCategoryOrder.map((category) => `<option value="${category}">${category}</option>`).join("");
  showAdminModal("Создать упражнение с ИИ", `<form class="admin-form" data-admin-form="generate"><label>Направление<select name="category">${options}</select></label><label>Уровень<select name="level"><option>1</option><option>2</option><option>3</option></select></label><label>Что важно учесть<textarea name="focus" rows="4" placeholder="Например: ребёнок любит машинки, используем только крупные безопасные предметы"></textarea></label><p class="admin-form-note">ИИ создаст двуязычный черновик. Он не попадёт к родителям, пока вы не проверите и не нажмёте «Опубликовать».</p><button class="auth-primary" type="submit">Создать черновик</button><p class="auth-error" hidden></p></form>`);
}

function openExerciseEditor(id) {
  const row = adminExerciseRows.find((item) => item.id === id); if (!row) return;
  const c = row.content; const field = (name, label, value, area = false) => `<label>${label}${area ? `<textarea name="${name}" rows="3">${escapeHtml(value || "")}</textarea>` : `<input name="${name}" value="${escapeHtml(value || "")}" required>`}</label>`;
const curation = `<fieldset class="editor-curation"><legend>Ориентировочная разметка для фильтров</legend><p>Возраст и направления назначены по содержанию и уровню упражнения. Это ориентир, не медицинское назначение; проверьте и при необходимости измените. Пустые поля означают «не размечено».</p><div class="editor-age"><label>Возраст от<input name="age_min" type="number" min="2" max="18" value="${escapeHtml(c.ageMin ?? "")}"></label><label>До<input name="age_max" type="number" min="2" max="18" value="${escapeHtml(c.ageMax ?? "")}"></label></div><label>Сложность<select name="difficulty"><option value="">Не размечено</option>${exerciseDifficulties.map((key) => `<option value="${key}" ${c.difficulty === key ? "selected" : ""}>${exerciseDifficultyLabels[key].ru}</option>`).join("")}</select></label><div class="editor-specialties"><strong>Направление специалиста</strong>${exerciseSpecialties.map((key) => `<label class="admin-check"><input type="checkbox" name="specialty" value="${key}" ${c.specialties?.includes(key) ? "checked" : ""}>${exerciseSpecialtyLabels[key].ru}</label>`).join("")}</div></fieldset>`;
  showAdminModal(`Редактировать ${id}`, `<form class="admin-form exercise-editor" data-admin-form="edit-exercise" data-exercise-id="${id}"><div class="editor-language"><h3>Русский</h3>${field("ru_title","Название",c.ru?.title)}${field("ru_preparation","Подготовка",c.ru?.preparation,true)}${field("ru_parentWords","Что сказать",c.ru?.parentWords,true)}${field("ru_steps","Три шага — каждый с новой строки",(c.ru?.steps || []).join("\n"),true)}${field("ru_benefit","Польза",c.ru?.benefit,true)}${field("ru_stopRule","Когда остановиться",c.ru?.stopRule,true)}</div><div class="editor-language"><h3>Қазақша</h3>${field("kk_title","Атауы",c.kk?.title)}${field("kk_preparation","Дайындау",c.kk?.preparation,true)}${field("kk_parentWords","Не айту керек",c.kk?.parentWords,true)}${field("kk_steps","Үш қадам — әрқайсысы жаңа жолда",(c.kk?.steps || []).join("\n"),true)}${field("kk_benefit","Пайдасы",c.kk?.benefit,true)}${field("kk_stopRule","Қашан тоқтау керек",c.kk?.stopRule,true)}</div>${curation}<button class="auth-primary" type="submit">Сохранить изменения</button><p class="auth-error" hidden></p></form>`);
}

async function handleAdminAction(event, session) {
  const receiptButton = event.target.closest("[data-open-payment-receipt]");
  if (receiptButton) {
    const viewer = window.open("about:blank", "_blank");
    if (viewer) viewer.opener = null;
    receiptButton.disabled = true;
    try {
      const result = await functionRequest("qadam-admin-payment-receipt", session, { order_id: receiptButton.dataset.openPaymentReceipt });
      if (viewer) viewer.location = result.url; else window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (error) { viewer?.close(); alert(error.message); }
    finally { receiptButton.disabled = false; }
    return;
  }
  const editButton = event.target.closest("[data-exercise-edit]");
  if (editButton) { openExerciseEditor(editButton.dataset.exerciseEdit); return; }
  const statusButton = event.target.closest("[data-exercise-status]");
  if (statusButton) { statusButton.disabled = true; try { await rpc("admin_set_exercise_status", session, { p_id: statusButton.dataset.exerciseId, p_status: statusButton.dataset.exerciseStatus }); await loadAdmin(session); } catch (error) { alert(error.message); statusButton.disabled = false; } return; }
  if (event.target.closest("[data-open-create-user]")) { openCreateUserModal(); return; }
  if (event.target.closest("[data-open-generate]")) { openGenerateModal(); return; }
  const button = event.target.closest("[data-admin-action]");
  if (!button) return;
  const action = button.dataset.adminAction;
  if (action === "delete-user") {
    openDeleteUserModal(button.dataset.userId, button.dataset.userEmail);
    return;
  }
  button.disabled = true;
  try {
    if (action === "admin" || action === "parent") await rpc("admin_set_user_role", session, { p_user_id: button.dataset.userId, p_role: action });
    else if (action === "grant-access") {
      const period = document.querySelector(`[data-access-period="${CSS.escape(button.dataset.userId)}"]`)?.value;
      await rpc("admin_grant_user_access", session, { p_user_id: button.dataset.userId, p_period: period });
    } else await rpc("admin_set_user_access", session, { p_user_id: button.dataset.userId, p_access_tier: action, p_access_until: null, p_note: null });
    await loadAdmin(session);
  } catch (error) {
    alert(`Не удалось изменить доступ: ${error.message}`);
    button.disabled = false;
  }
}

async function handleAdminForm(event, session) {
  const form = event.target.closest("[data-admin-form]"); if (!form) return;
  event.preventDefault(); const button = form.querySelector("button[type=submit]"); const errorBox = form.querySelector(".auth-error"); const data = new FormData(form); button.disabled = true; errorBox.hidden = true;
  try {
    if (form.dataset.adminForm === "create-user") {
      await functionRequest("qadam-admin-create-user", session, { email: data.get("email"), password: data.get("password"), role: data.get("role"), full_access: false });
    } else if (form.dataset.adminForm === "delete-user") {
      const confirmationEmail = String(data.get("confirmationEmail") || "").trim().toLowerCase();
      const expectedEmail = String(form.dataset.userEmail || "").trim().toLowerCase();
      if (!expectedEmail || confirmationEmail !== expectedEmail) throw new Error("Email не совпадает. Аккаунт не удалён.");
      await functionRequest("qadam-admin-delete-user", session, { user_id: form.dataset.userId, confirmation_email: confirmationEmail });
    } else if (form.dataset.adminForm === "generate") {
      await functionRequest("qadam-generate-exercise", session, { category: data.get("category"), level: Number(data.get("level")), focus: data.get("focus") });
    } else if (form.dataset.adminForm === "edit-exercise") {
      const row = adminExerciseRows.find((item) => item.id === form.dataset.exerciseId); if (!row) throw new Error("Упражнение не найдено");
      const content = updateExerciseCuration(structuredClone(row.content), data);
      for (const language of ["ru", "kk"]) {
        for (const key of ["title", "preparation", "parentWords", "benefit", "stopRule"]) content[language][key] = String(data.get(`${language}_${key}`) || "").trim();
        content[language].steps = String(data.get(`${language}_steps`) || "").split("\n").map((item) => item.trim()).filter(Boolean).slice(0, 3);
        if (content[language].steps.length !== 3) throw new Error("Для каждого языка нужны ровно три шага");
      }
      await rpc("admin_save_exercise", session, { p_content: content, p_status: row.status, p_source: row.source === "import" ? "manual" : row.source });
    }
    document.querySelector(".admin-modal")?.remove(); await loadAdmin(session);
  } catch (error) { errorBox.textContent = error.message; errorBox.hidden = false; button.disabled = false; }
}

async function loadAdmin(session) {
  const status = document.getElementById("admin-status");
  const dashboard = document.getElementById("admin-dashboard");
  status.hidden = false; status.textContent = "Загружаем данные…"; dashboard.hidden = true;
  try {
    const [summary, participants, users, exerciseList] = await Promise.all([
      rpc("admin_dashboard_summary", session), rpc("admin_participant_progress", session), rpc("admin_users", session), rpc("admin_exercises", session),
    ]);
    adminExerciseRows = Array.isArray(exerciseList) ? exerciseList : [];
    const outcomes = summary.outcomes || {}; const canManage = isSuperadmin(session);
    dashboard.innerHTML = `<div class="admin-stats">${summaryCard(summary.registered_users, "Зарегистрировано")}${summaryCard(summary.participants, "Участников")}${summaryCard(summary.children, "Детских профилей")}${summaryCard(summary.active_participants_30d, "Активны за 30 дней")}${summaryCard(summary.assessments, "Оценок навыков")}${summaryCard(summary.exercise_attempts, "Выполнений упражнений")}${summaryCard(summary.completed_plans, "Завершённых планов")}</div><section class="admin-panel admin-panel-head"><div><div class="auth-kicker">Mini CRM</div><h2>Пользователи</h2><p>Управление аккаунтами и ролями платформы.</p></div>${canManage ? `<button class="auth-primary" data-open-create-user type="button">Добавить пользователя</button>` : ""}</section><section class="admin-panel admin-panel-flush">${userRows(Array.isArray(users) ? users : [], canManage)}</section><section class="admin-panel admin-panel-head"><div><div class="auth-kicker">Каталог</div><h2>Все упражнения</h2><p>Активные упражнения доступны родителям. Черновики и архивные записи видны только в CRM.</p></div>${canManage ? `<button class="auth-primary" data-open-generate type="button">Создать с ИИ</button>` : ""}</section><section class="admin-panel admin-panel-flush">${exerciseRows(adminExerciseRows, canManage)}</section><section class="admin-panel"><h2>Результаты упражнений</h2><div class="admin-outcomes">${summaryCard(outcomes.independent, "Самостоятельно")}${summaryCard(outcomes.assisted, "С помощью")}${summaryCard(outcomes.unable, "Не получилось")}${summaryCard(outcomes.refused, "Отказ")}</div></section><section class="admin-panel"><h2>Прогресс участников</h2>${participantRows(Array.isArray(participants) ? participants : [])}</section>`;
    dashboard.onclick = (event) => handleAdminAction(event, session); document.onsubmit = (event) => handleAdminForm(event, session); status.hidden = true; dashboard.hidden = false;
  } catch (error) {
    if (/jwt|token|unauthorized/i.test(error.message)) { clearSession(); location.replace("/login"); return; }
    status.textContent = `Не удалось загрузить данные: ${error.message}`;
  }
}

export async function renderAdmin(app, signOut, userDestination) {
  const session = await getSession(); if (!session) { location.replace("/login"); return; }
  if (!isAdmin(session)) { app.innerHTML = `<main class="auth-page"><section class="auth-card"><div class="auth-kicker">Доступ ограничен</div><h1>Это раздел администрации</h1><p>Ваш аккаунт не имеет административных прав.</p><a class="auth-primary auth-link" href="/today">Перейти в приложение</a></section></main>`; return; }
  app.innerHTML = adminShell(session, userDestination); document.getElementById("logout-button").addEventListener("click", async () => { await signOut(); location.replace("/login"); }); document.getElementById("refresh-admin").addEventListener("click", () => loadAdmin(session)); await loadAdmin(session);
}
