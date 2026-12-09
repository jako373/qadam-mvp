import { isCenterPracticeRoute } from "./lib/workspace-routes.js";
import {
  ageOptions,
  appUi,
  diagnosisOptions,
  homeLanguageOptions,
  wordOptions,
} from "./data/app-data.js";
import { renderPublicPage, mountPublicDemo } from "./public-page.js";
let stopPublicDemo = () => {};
import { adaptiveUi } from "./data/adaptive-ui.js";
import {
  applyLibraryFilters,
  getAdaptiveNav,
  guardAdaptiveRoute,
  handleAdaptiveClick,
  handleAdaptiveInput,
  renderAdaptiveRoute,
} from "./adaptive-flow.js";
import { loadState, resetState, saveState } from "./storage.js";

let state = loadState();

const app = document.getElementById("app");

function t() {
  return appUi[state.language];
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function icon(name, className = "button-icon") {
  return `<i class="${className}" data-lucide="${name}" aria-hidden="true"></i>`;
}

function mountIcons() {
  if (!globalThis.lucide?.createIcons) return;
  globalThis.lucide.createIcons({
    attrs: {
      "stroke-width": 2,
      "aria-hidden": "true",
    },
  });
}

function routeTo(path) {
  if (globalThis.qadamAuth?.canSaveState && !globalThis.qadamAuth.canSaveState()) { globalThis.qadamAuth.onIdentityMismatch(); return; }
  if (globalThis.qadamAuth?.isCenterParent?.() && !isCenterPracticeRoute(path)) { location.assign("/family"); return; }
  window.history.pushState({}, "", path);
  render();
}

function setLanguage(language) {
  state.language = language === "ru" ? "ru" : "kk";
  saveState(state);
  document.documentElement.lang = state.language;
  render();
}

function adaptiveContext() {
  return {
    state,
    access: globalThis.qadamAuth?.getAccess?.() || { access_tier: "standard", role: "parent" },
    pageShell,
    escapeHtml,
    icon,
    saveState,
    routeTo,
    render,
  };
}

function pageShell(content, options = {}) {
  const showNav = options.nav !== false && state.progress.onboardingCompleted;
  const showUtility = !showNav && options.utility !== false;
  return `
    <div class="app-shell ${showNav ? "with-nav" : showUtility ? "with-utility-nav" : ""}">
      ${showNav ? renderTopNav() : showUtility ? renderUtilityNav() : ""}
      <main class="page">${content}</main>
      ${showNav ? renderBottomNav() : ""}
    </div>
  `;
}

function renderUtilityNav() {
  const labels = t();
  return `
    <header class="utility-nav">
      <a class="utility-home" href="/" aria-label="${labels.homeAria}">
        ${icon("house")}<span>${labels.brand}</span>
      </a>
      <div class="utility-actions">
        ${renderSuperadminModeSwitch()}
        ${renderLanguageSwitcher(true)}
        <div data-account-controls-mount></div>
      </div>
    </header>
  `;
}

function renderSuperadminModeSwitch() {
  if (globalThis.qadamAuth?.getAccess?.().role !== "superadmin") return "";
  const label = state.language === "ru" ? "Кабинет суперадмина" : "Суперадмин кабинеті";
  return `<a class="superadmin-mode-switch" href="/admin" aria-label="${label}">${icon("layout-dashboard")}<span>${label}</span></a>`;
}

function renderLanguageSwitcher(compact = false) {
  const labels = t();
  return `
    <div class="lang-switch ${compact ? "compact" : ""}" aria-label="${labels.languageSwitcher}">
      <button class="${state.language === "kk" ? "active" : ""}" data-lang="kk" type="button">Қазақша</button>
      <button class="${state.language === "ru" ? "active" : ""}" data-lang="ru" type="button">Русский</button>
    </div>
  `;
}

function renderHeaderActions(scope = "app") {
  const labels = t();
  const menuId = `${scope}-mobile-menu`;
  return `
    <div class="header-actions-desktop">
      ${renderSuperadminModeSwitch()}
      ${renderLanguageSwitcher(true)}
      <div data-account-controls-mount></div>
    </div>
    <button
      class="header-menu-toggle"
      data-header-menu-toggle
      type="button"
      aria-expanded="false"
      aria-controls="${menuId}"
      aria-label="${escapeHtml(labels.mobileNavigation)}"
    >${icon("menu", "header-menu-icon")}</button>
    <div id="${menuId}" class="header-mobile-menu" data-header-menu-panel hidden>
      ${renderSuperadminModeSwitch()}
      ${renderLanguageSwitcher(true)}
      <div data-account-controls-mount></div>
    </div>
  `;
}

function navButton(path, iconName, label) {
  const active = normalizePath(location.pathname) === path;
  return `
    <button class="nav-item ${active ? "active" : ""}" data-route="${path}" type="button" aria-label="${escapeHtml(label)}" ${active ? 'aria-current="page"' : ""}>
      ${icon(iconName, "nav-icon")}
      <span>${escapeHtml(label)}</span>
    </button>
  `;
}

function renderTopNav() {
  const labels = t();
  return `
    <header class="top-nav">
      <button class="brand-mark" data-route="/today" type="button" aria-label="${labels.homeAria}">
        <span>Q</span>
        <strong>${labels.brand}</strong>
      </button>
      <nav aria-label="${labels.primaryNavigation}">
        ${getAdaptiveNav(state.language).map(([path, iconName, label]) => navButton(path, iconName, label)).join("")}
      </nav>
      ${renderHeaderActions("app")}
    </header>
  `;
}

function renderBottomNav() {
  return `
    <nav class="bottom-nav" aria-label="${t().mobileNavigation}">
      ${getAdaptiveNav(state.language).map(([path, iconName, label]) => navButton(path, iconName, label)).join("")}
    </nav>
  `;
}

function normalizePath(path) {
  return path === "" ? "/" : path;
}

function renderLanding() {
  const continueHref = globalThis.qadamAuth?.getHomeDestination?.() || (state.progress.onboardingCompleted ? "/today" : "/login");
  return pageShell(renderPublicPage({ language: state.language, continueHref, headerActions: renderHeaderActions("landing") }), { nav: false, utility: false });
}

function mountLandingMotion() {
  const items = [...document.querySelectorAll(".landing-reveal")];
  if (!items.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  items.forEach((item) => observer.observe(item));
}

function renderLanguagePage() {
  const labels = t();
  return pageShell(
    `
      <section class="center-panel narrow">
        <div class="section-kicker">${labels.brand}</div>
        <h1>${labels.chooseLanguage}</h1>
        <div class="choice-grid">
          <button class="choice-button" data-pick-language="kk" type="button">
            <span>Қазақша</span>
            ${state.language === "kk" ? `<small>${labels.selected}</small>` : ""}
          </button>
          <button class="choice-button" data-pick-language="ru" type="button">
            <span>Русский</span>
            ${state.language === "ru" ? `<small>${labels.selected}</small>` : ""}
          </button>
        </div>
      </section>
    `,
    { nav: false },
  );
}

function inputField(name, label, type, value, required) {
  const autocomplete = name === "name" ? "name" : "off";
  const maxLength = name === "name" ? 80 : 160;
  const fieldIcons = { name: "user-round", bestTime: "sun-medium" };
  const placeholders = state.language === "ru"
    ? { name: "Например, Айсултан", bestTime: "Например, утром или после дневного сна" }
    : { name: "Мысалы, Айсұлтан", bestTime: "Мысалы, таңертең немесе түскі ұйқыдан кейін" };
  return `
    <label class="field">
      <span class="field-label">${icon(fieldIcons[name] || "circle", "field-label-icon")}<b>${label}</b></span>
      <input name="${name}" type="${type}" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholders[name] || "")}" ${required ? "required" : ""} maxlength="${maxLength}" autocomplete="${autocomplete}" />
    </label>
  `;
}

function textareaField(name, label, value) {
  const fieldIcons = { interests: "sparkles", dislikes: "shield-alert" };
  const placeholders = state.language === "ru"
    ? { interests: "Игрушки, музыка, любимые занятия…", dislikes: "Громкие звуки, ожидание, новые места…" }
    : { interests: "Ойыншықтар, әуендер, сүйікті істері…", dislikes: "Қатты дыбыс, күту, жаңа орындар…" };
  return `
    <label class="field">
      <span class="field-label">${icon(fieldIcons[name] || "message-square", "field-label-icon")}<b>${label}</b></span>
      <textarea name="${name}" maxlength="240" rows="3" placeholder="${escapeHtml(placeholders[name] || "")}">${escapeHtml(value)}</textarea>
    </label>
  `;
}

function selectField(name, label, options, value) {
  const fieldIcons = { age: "cake-slice", diagnosis: "clipboard-heart", homeLanguage: "languages", meaningfulWords: "message-circle-more" };
  const emptyLabel = state.language === "ru" ? "Выберите вариант" : "Нұсқаны таңдаңыз";
  return `
    <label class="field">
      <span class="field-label">${icon(fieldIcons[name] || "list-filter", "field-label-icon")}<b>${label}</b></span>
      <select name="${name}" required>
        <option value="">${emptyLabel}</option>
        ${options.map((option) => `<option value="${escapeHtml(option)}" ${String(value) === String(option) ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}
      </select>
    </label>
  `;
}

function renderOnboarding() {
  const labels = t();
  const adaptiveLabels = adaptiveUi[state.language];
  const profile = state.childProfile || {};
  const copy = state.language === "ru"
    ? {
        kicker: "Основа персонального плана",
        intro: "Ответьте на несколько вопросов — и мы подберём подходящий старт.",
        progress: "Профиль заполнен",
        mainTitle: "Основные сведения",
        mainText: "Только то, что нужно для первого плана",
        comfortTitle: "Дополнить профиль",
        comfortText: "Интересы, сложности и удобное время",
        optional: "Необязательно",
        privacyTitle: "Данные под вашим контролем",
        privacyText: "Используем только для личного плана.",
      }
    : {
        kicker: "Жеке жоспардың негізі",
        intro: "Бірнеше сұраққа жауап беріңіз — біз қолайлы бастауды таңдаймыз.",
        progress: "Профиль толтырылды",
        mainTitle: "Негізгі мәліметтер",
        mainText: "Алғашқы жоспарға қажет мәліметтер",
        comfortTitle: "Профильді толықтыру",
        comfortText: "Қызығушылық, қиындық және ыңғайлы уақыт",
        optional: "Міндетті емес",
        privacyTitle: "Деректер сіздің бақылауыңызда",
        privacyText: "Тек жеке жоспар үшін қолданамыз.",
      };
  const hasComfortDetails = Boolean(profile.interests || profile.dislikes || profile.bestTime);
  return pageShell(
    `
      <section class="center-panel profile-setup">
        <header class="profile-setup-head">
          <div class="profile-setup-copy">
            <div class="section-kicker">${copy.kicker}</div>
            <h1>${labels.childProfile}</h1>
            <p>${copy.intro}</p>
          </div>
          <div class="child-profile-orb" aria-hidden="true">
            <span>${icon("heart-handshake")}</span>
            <i></i><i></i>
          </div>
        </header>
        <div class="profile-progress" role="status" aria-live="polite">
          <div><span>${copy.progress}</span><strong data-profile-progress-value>0/6</strong></div>
          <div class="profile-progress-track"><span data-profile-progress-bar></span></div>
        </div>
        <form id="profile-form" class="profile-form">
          <fieldset class="profile-form-section">
            <legend>
              <span>${icon("contact-round")}</span>
              <span><strong>${copy.mainTitle}</strong><small>${copy.mainText}</small></span>
            </legend>
            <div class="profile-core-grid">
              ${inputField("name", labels.childName, "text", profile.name || "", true)}
              ${selectField("age", labels.childAge, ageOptions, profile.age || "")}
              ${selectField("diagnosis", labels.diagnosis, diagnosisOptions, profile.diagnosis || "")}
              ${selectField("homeLanguage", labels.homeLanguage, homeLanguageOptions, profile.homeLanguage || "")}
              <div class="profile-words-field">${selectField("meaningfulWords", labels.meaningfulWords, wordOptions, profile.meaningfulWords || "")}</div>
            </div>
          </fieldset>
          <details class="profile-form-section profile-comfort-section" ${hasComfortDetails ? "open" : ""}>
            <summary>
              <span>${icon("wand-sparkles")}</span>
              <span><strong>${copy.comfortTitle}</strong><small>${copy.comfortText}</small></span>
              <em>${copy.optional}</em>
              ${icon("chevron-down", "profile-disclosure-chevron")}
            </summary>
            <div class="profile-insight-grid">
              ${textareaField("interests", adaptiveLabels.interests, profile.interests || "")}
              ${textareaField("dislikes", adaptiveLabels.dislikes, profile.dislikes || "")}
              <div class="profile-best-time">${inputField("bestTime", adaptiveLabels.bestTime, "text", profile.bestTime || "", false)}</div>
            </div>
          </details>
          <div class="profile-form-footer">
            <label class="profile-consent">
              <input id="consent" name="consent" type="checkbox" required />
              <span class="profile-consent-icon">${icon("shield-check")}</span>
              <span><strong>${copy.privacyTitle}</strong><small>${copy.privacyText} ${adaptiveLabels.consent}</small></span>
            </label>
            <button id="profile-submit" class="primary profile-submit" type="submit" disabled>
              ${icon("arrow-right")}<span>${adaptiveLabels.saveProfile}</span>
            </button>
          </div>
        </form>
      </section>
    `,
    { nav: false },
  );
}

function renderNotFound() {
  return pageShell(`
    <section class="adaptive-center">
      ${icon("map-pin-off", "empty-state-icon")}
      <h1>${t().notFound}</h1>
      <button class="primary" data-route="/today" type="button">${icon("house")}<span>${t().backHome}</span></button>
    </section>
  `);
}

function guardRoute(pathname) {
  if (pathname === "/subscription") return state.progress.onboardingCompleted ? "/today" : "/language";
  const superadminCatalogAccess = Boolean(
    globalThis.qadamAuth?.canBrowseCatalogWithoutOnboarding?.()
      && (pathname === "/library" || pathname.startsWith("/library/")),
  );
  if (["/lessons", "/intro", "/result"].includes(pathname) || pathname.startsWith("/lesson/") || pathname.startsWith("/assessment/")) {
    return state.progress.onboardingCompleted ? "/library" : "/language";
  }
  if (pathname === "/dashboard") return state.progress.onboardingCompleted ? "/today" : "/language";
  if (["/", "/language", "/onboarding"].includes(pathname)) return pathname;
  if (superadminCatalogAccess) return pathname;
  if (!state.progress.onboardingCompleted) return "/language";
  return guardAdaptiveRoute(pathname, state, globalThis.qadamAuth?.getAccess?.() || {}) || pathname;
}

function render() {
  stopPublicDemo();
  if (globalThis.qadamAuth?.canSaveState && !globalThis.qadamAuth.canSaveState()) { globalThis.qadamAuth.onIdentityMismatch(); return; }
  document.documentElement.lang = state.language;
  const requested = normalizePath(location.pathname);
  const guarded = guardRoute(requested);
  if (guarded !== requested) window.history.replaceState({}, "", guarded);

  const adaptiveHtml = renderAdaptiveRoute(guarded, adaptiveContext());
  if (adaptiveHtml !== null) app.innerHTML = adaptiveHtml;
  else if (guarded === "/") app.innerHTML = renderLanding();
  else if (guarded === "/language") app.innerHTML = renderLanguagePage();
  else if (guarded === "/onboarding") app.innerHTML = renderOnboarding();
  else app.innerHTML = renderNotFound();

  mountProfileForm();
  applyLibraryFilters();
  mountIcons();
  mountLandingMotion();
  stopPublicDemo = mountPublicDemo(document.querySelector("[data-public-demo]"), state.language);
}

function mountProfileForm() {
  const form = document.getElementById("profile-form");
  if (!form) return;
  const submit = document.getElementById("profile-submit");
  const validate = () => {
    submit.disabled = !form.checkValidity();
    const requiredFields = [...form.querySelectorAll("[required]")];
    const completed = requiredFields.filter((field) => field.type === "checkbox" ? field.checked : Boolean(field.value.trim())).length;
    const progressValue = form.parentElement.querySelector("[data-profile-progress-value]");
    const progressBar = form.parentElement.querySelector("[data-profile-progress-bar]");
    if (progressValue) progressValue.textContent = `${completed}/${requiredFields.length}`;
    if (progressBar) progressBar.style.width = `${(completed / requiredFields.length) * 100}%`;
  };
  form.addEventListener("input", validate);
  form.addEventListener("change", validate);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const data = new FormData(form);
    const age = Number(data.get("age"));
    const diagnosis = String(data.get("diagnosis") || "");
    const homeLanguage = String(data.get("homeLanguage") || "");
    const meaningfulWords = String(data.get("meaningfulWords") || "");
    if (!ageOptions.includes(age) || !diagnosisOptions.includes(diagnosis) || !homeLanguageOptions.includes(homeLanguage) || !wordOptions.includes(meaningfulWords)) return;

    state.childProfile = {
      name: String(data.get("name") || "").trim(),
      age,
      diagnosis,
      homeLanguage,
      meaningfulWords,
      interests: String(data.get("interests") || "").trim(),
      dislikes: String(data.get("dislikes") || "").trim(),
      bestTime: String(data.get("bestTime") || "").trim(),
    };
    state.progress.onboardingCompleted = true;
    saveState(state);
    routeTo(state.adaptive.initialAssessment.completedAt ? "/today" : "/skill-check");
  });
  validate();
}

function normalizeState() {
  // Center profiles were loaded and ownership-checked on the server; they do
  // not use the legacy 2–7-year-old onboarding option lists.
  if (globalThis.qadamAuth?.isCenterParent?.()) return;
  if (state.childProfile?.diagnosis === "ОНР") {
    state.childProfile = {
      ...state.childProfile,
      diagnosis: "ОНР 1-4 (нақтылау керек / нужно уточнить)",
    };
  }
  const profile = state.childProfile;
  const valid =
    profile &&
    typeof profile.name === "string" &&
    profile.name.trim().length > 0 &&
    ageOptions.includes(Number(profile.age)) &&
    diagnosisOptions.includes(profile.diagnosis) &&
    homeLanguageOptions.includes(profile.homeLanguage) &&
    wordOptions.includes(profile.meaningfulWords);
  if (!valid) {
    state.childProfile = null;
    state.progress.onboardingCompleted = false;
  }
  saveState(state);
}

async function handleClick(event) {
  const menuToggle = event.target.closest("[data-header-menu-toggle]");
  if (menuToggle) {
    const menuId = menuToggle.getAttribute("aria-controls");
    const panel = menuId ? document.getElementById(menuId) : null;
    if (!panel) return;
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    menuToggle.setAttribute("aria-expanded", String(willOpen));
    return;
  }

  if (handleAdaptiveClick(event, adaptiveContext())) return;

  const route = event.target.closest("[data-route]");
  if (route) {
    event.preventDefault();
    routeTo(route.dataset.route);
    return;
  }
  const lang = event.target.closest("[data-lang]");
  if (lang) {
    setLanguage(lang.dataset.lang);
    return;
  }
  const pickLanguage = event.target.closest("[data-pick-language]");
  if (pickLanguage) {
    state.language = pickLanguage.dataset.pickLanguage === "ru" ? "ru" : "kk";
    saveState(state);
    routeTo("/onboarding");
    return;
  }
  if (event.target.closest("[data-new-profile], [data-reset-demo]")) {
    if (window.confirm(t().resetConfirm)) {
      resetState();
      state = loadState();
      routeTo("/language");
    }
  }
}

async function handleFormInput(event) {
  handleAdaptiveInput(event);
}

window.addEventListener("popstate", render);
document.addEventListener("click", handleClick);
document.addEventListener("change", handleFormInput);
document.addEventListener("input", handleFormInput);

normalizeState();
render();
