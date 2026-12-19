import { assessmentQuestions } from "./data/assessment-questions.js";
import { exerciseCategories, exerciseCategoryOrder } from "./data/exercise-localization.js";
import { exercises, getExerciseById, replaceExercises } from "./data/exercises.js";
import { renderExerciseIllustration } from "./exercise-illustrations.js";
import { assessedSkillLevels } from "./lib/progress-engine.js";
import { recommendHomework } from "./lib/center-homework.js";
import { filterCuratedExercises, exerciseSpecialties, exerciseDifficulties, exerciseSpecialtyLabels, exerciseDifficultyLabels } from "./lib/exercise-curation.js";
import { normalizePhone } from "./lib/center-records.js";
import { centerDay, centerDateLabel, centerToday, centerClock, centerSessionInstant, centerDaySummary, centerActivity } from "./lib/center-workspace.js";
import { escapeHtml as escape } from "./lib/html.js";
import { centerCopy as copy } from "./data/center-copy.js";
import { scheduleView } from "./center/schedule.js";
import { studentViews } from "./center/students.js";
import { loadCenterData } from "./center/load.js";

const OTHER_DIAGNOSIS = "Басқа / Другое";

export async function renderCenterDashboard({ app, session, membership, dataRequest, apiRequest, signOut }) {
  const centerId = membership.center_id;
  const admin = membership.role === "admin";
  const isDamuCenter = membership.center_name === "Даму логопедиялық орталығы";
  let hasPainted = false;
  const today = centerToday();
  const state = {
    language: localStorage.getItem("qadam.center.language") === "kk" ? "kk" : "ru",
    view: "overview",
    menuOpen: false,
    formDrafts: {},
    studentQuery: "",
    studentAssessment: "",
    studentGroup: "",
    studentSort: "name",
    groups: [],
    staff: [],
    students: [],
    assignments: [],
    sessions: [],
    sessionExercises: [],
    goals: [],
    notes: [],
    homework: [],
    guardians: [],
    tuition: {},
    paymentMarks: [],
    charges: [],
    paymentEvents: [],
    enrollmentEvents: [],
    paymentMonth: today.slice(0, 7),
    paymentFilter: "all",
    selectedTuitionPeriod: "",
    selectedPauseDate: today,
    selectedRecordsChild: null,
    selectedAccessChild: null,
    recordsSection: "profile",
    recordsMonth: today.slice(0, 7),
    recordsFrom: "",
    recordsTo: "",
    selectedChild: null,
    selectedPlanChild: null,
    selectedHomeworkChild: null,
    homeworkDrafts: {},
    practiceSummary: {},
    scheduleChild: null,
    recommendationChild: null,
    assessmentMode: "quick",
    selectedDay: new Date(`${today}T12:00:00`),
    editingSession: null,
    completingSession: null,
    summaryDraft: "",
    exerciseCategory: exerciseCategoryOrder[0],
    selectedExercise: null,
    libraryCategory: "",
    libraryLevel: "",
    libraryAge: "",
    librarySpecialty: "",
    libraryDifficulty: "",
    error: "",
    notice: "",
    newCredentials: null,
    passwordChanged: false,
  };
  const t = () => copy[state.language];
  const centerParentEndpoint = typeof location !== "undefined" && location.hostname !== "qadam-mvp.vercel.app" ? "/functions/v1/qadam-center-parent-preview" : "/functions/v1/qadam-center-parent";
  const date = (value) => new Date(value).toLocaleDateString(state.language === "ru" ? "ru-RU" : "kk-KZ", { timeZone: "Asia/Qyzylorda" });
  const clock = value => centerClock(value, state.language);
  const request = (path, options) => dataRequest(path, session, options);
  const write = (table, row) => request(table, { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(row) });

  async function load() {
    const snapshot = await loadCenterData({
      centerId, userId: session.user.id, admin, paymentMonth: state.paymentMonth, request,
    });
    Object.assign(state, snapshot);
    paint();
  }

  function latestAssessment(childId) { return state.assessments.find((item) => item.child_id === childId); }
  function memberName(userId) { return state.staff.find((item) => item.user_id === userId)?.full_name || t().otherSpecialist; }
  const { groupCard, studentsView, paymentsView } = studentViews({
    state, session, admin, t, date, latestAssessment, memberName,
  });

  function navIcon(view) {
    const paths = { overview: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>', schedule: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>', students: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-3a7 7 0 0 1 14 0v3m1-16a4 4 0 0 1 0 8m3 8v-3a7 7 0 0 0-3-6"/>', groups: '<rect x="3" y="4" width="7" height="7" rx="2"/><rect x="14" y="4" width="7" height="7" rx="2"/><path d="M3 20v-4h7v4m4 0v-4h7v4"/>', payments: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-12 5h4"/>', team: '<circle cx="12" cy="8" r="4"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/>', exercises: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>', settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>' };
    return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[view] || paths.overview}</svg>`;
  }
  function navButton(view, label) { return `<button type="button" data-view="${view}" class="center-nav-button${state.view === view ? " is-active" : ""}" aria-pressed="${state.view === view}">${navIcon(view)}<span>${label}</span></button>`; }
  function overview() {
    const kk = state.language === "kk";
    const work = centerDaySummary({ sessions: state.sessions, students: state.students, assessments: state.assessments });
    const activities = centerActivity(state).slice(0, 6);
    const done = work.today.filter(item => item.status === "present").length;
    const labels = kk ? { today: "Бүгін", sessions: "Бүгінгі сабақтар", next: "Алдағы сабақтар", nextHint: "Бүгінгі уақыт ретімен", attention: "Назар аудару қажет", unmarked: "Қатысу белгіленбеген", unmarkedHint: "Өткен жоспарланған сабақтар", assess: "Алғашқы бағалау қажет", recent: "Соңғы бағалаулар", empty: "Бүгінге сабақ жоспарланбаған", add: "Сабақ жоспарлау", noAttention: "Қазір шұғыл әрекет қажет емес", complete: "Қатысқан сабақ", open: "Кестені ашу", action: "Ашу" }
      : { today: "Сегодня", sessions: "Занятия сегодня", next: "Ближайшие занятия", nextHint: "Сегодня, по времени", attention: "Требует внимания", unmarked: "Посещение не отмечено", unmarkedHint: "Прошедшие запланированные занятия", assess: "Нужна первая оценка", recent: "Последние оценки", empty: "На сегодня занятий пока нет", add: "Запланировать занятие", noAttention: "Сейчас нет действий, требующих внимания", complete: "Посещено занятий", open: "Открыть расписание", action: "Открыть" };
    const sessionRow = item => {
      const child = state.students.find(child => child.id === item.child_id);
      return `<li class="center-today-session"><time datetime="${escape(item.starts_at)}">${clock(item.starts_at)}<small>${item.duration_minutes} ${t().minutes}</small></time><div><strong>${escape(child?.name || "—")}</strong><span>${escape(item.topic)}</span><small>${escape(memberName(item.specialist_id))}</small></div><button type="button" data-open-session="${item.id}">${labels.action} →</button></li>`;
    };
    return `<div class="center-daily-metrics"><button type="button" data-view="schedule"><span>${navIcon("schedule")}${labels.sessions}</span><strong>${work.today.length}</strong><small>${date(new Date())}</small></button><button type="button" data-view="schedule"><span>${navIcon("exercises")}${labels.complete}</span><strong>${done}<small> / ${work.today.length}</small></strong><small>${kk ? "Бүгін · қатысу бойынша" : "Сегодня · по посещаемости"}</small></button><button type="button" data-filter-pending><span>${navIcon("students")}${labels.assess}</span><strong>${work.needsAssessment.length}</strong><small>${kk ? "Белсенді оқушылар арасында" : "Среди активных учеников"}</small></button></div>
    <div class="center-today-grid"><section class="center-card center-day-agenda"><div class="center-card-head"><div><h2>${labels.next}</h2><p class="center-muted">${labels.nextHint}</p></div><button type="button" class="center-plain-action" data-new-session>+ ${labels.add}</button></div>${work.upcoming.length ? `<ul class="center-today-sessions">${work.upcoming.map(sessionRow).join("")}</ul>` : `<div class="center-empty center-agenda-empty">${navIcon("schedule")}<h3>${work.today.length ? (kk ? "Бүгінге алдағы сабақ жоқ" : "На сегодня больше нет запланированных занятий") : labels.empty}</h3><p>${kk ? "Кездесуді қосыңыз немесе кестеден басқа күнді таңдаңыз." : "Добавьте встречу или выберите другой день в расписании."}</p><button type="button" data-view="schedule">${labels.open} →</button></div>`}</section>
    <section class="center-card center-attention-card"><h2>${labels.attention}</h2>${work.unmarked.length ? `<div class="center-attention-group"><span class="center-section-label">${labels.unmarked} · ${work.unmarked.length}</span><p class="center-muted">${labels.unmarkedHint}</p><ul>${work.unmarked.slice(-4).reverse().map(item => `<li><div><strong>${escape(state.students.find(child => child.id === item.child_id)?.name || "—")}</strong><small>${date(item.starts_at)} · ${clock(item.starts_at)}</small></div><button type="button" data-open-session="${item.id}">${kk ? "Белгілеу" : "Отметить"} →</button></li>`).join("")}</ul></div>` : ""}${work.needsAssessment.length ? `<div class="center-attention-group"><span class="center-section-label">${labels.assess}</span><ul>${work.needsAssessment.slice(0,3).map(child => `<li><strong>${escape(child.name)}</strong><button type="button" data-assess="${child.id}">${t().assess} →</button></li>`).join("")}</ul></div>` : ""}${!work.unmarked.length && !work.needsAssessment.length ? `<p class="center-empty">${labels.noAttention}</p>` : ""}</section></div>
    <section class="center-card center-recent-card"><div class="center-card-head"><div><h2>${labels.recent}</h2><p class="center-muted">${kk ? "Бағалаулар, тапсырмалар және ата-ана жауаптары" : "Оценки, задания и ответы родителей"}</p></div><button type="button" class="center-plain-action" data-view="students">${t().openStudents} →</button></div>${activities.length ? `<ul class="center-activity-list">${activities.map(item => `<li><span class="center-activity-mark" aria-hidden="true"></span><div><strong>${escape(state.students.find(child => child.id === item.child_id)?.name || "—")}</strong><small>${({ assessment: kk ? "Дағды бағаланды" : "Оценка навыков", homework: kk ? "Үй тапсырмасы берілді" : "Выдано домашнее задание", response: kk ? "Ата-ана жауабы" : "Ответ родителя" })[item.kind]}</small></div><time datetime="${escape(item.at)}">${date(item.at)}</time><button type="button" ${item.kind === "assessment" ? "data-plan" : "data-homework"}="${item.child_id}">${labels.action} →</button></li>`).join("")}</ul>` : `<p class="center-empty">${kk ? "Алғашқы сабақ пен тапсырмадан кейін оқиғалар осында көрінеді." : "Здесь появятся первые оценки, выданные задания и ответы семьи."}</p>`}</section>`;

  }
  function clearChildPanels() {
    state.selectedRecordsChild = state.selectedChild = state.selectedPlanChild = state.selectedHomeworkChild = state.selectedAccessChild = null;
    state.recommendationChild = null;
  }
  async function openChildPanel(childId, section) {
    if (!state.students.some(child => child.id === childId)) return;
    const previousId = state.selectedRecordsChild || state.selectedChild || state.selectedPlanChild || state.selectedHomeworkChild || state.selectedAccessChild;
    clearChildPanels();
    state.view = "students";
    state.error = "";
    if (section === "access") state.selectedAccessChild = childId;
    else if (section === "assessment") state.selectedChild = childId;
    else if (section === "plan") state.selectedPlanChild = childId;
    else if (section === "homework") state.selectedHomeworkChild = childId;
    else {
      state.selectedRecordsChild = childId;
      state.recordsSection = section;
      if (previousId !== childId) { state.recordsFrom = ""; state.recordsTo = ""; state.selectedTuitionPeriod = ""; state.selectedPauseDate = centerToday(); }
    }
    if (section === "plan") {
      try { state.practiceSummary[childId] = await request("rpc/center_parent_practice_summary", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: childId }) }); }
      catch { state.practiceSummary[childId] = { error: state.language === "kk" ? "Отбасы белсенділігін жүктеу мүмкін болмады." : "Не удалось загрузить активность семьи." }; }
    }
  }
  function teamView() {
    if (!admin) return "";
    return `<section class="center-card"><div class="center-card-kicker">${t().team}</div><h2>${t().staffTitle}</h2><p class="center-muted">${t().staffIntro}</p><ul class="center-staff">${state.staff.map((item) => `<li><span><strong>${escape(item.full_name)}</strong><small>${escape(item.specialty || "")} · ${item.role === "admin" ? t().administrator : t().specialist}</small></span>${item.user_id !== session.user.id ? `<button type="button" data-remove-staff="${item.user_id}">${t().removeRole}</button>` : ""}</li>`).join("")}</ul><form class="center-form" data-action="set-staff"><label>${t().staffEmail}<input name="email" type="email" required></label><label>${t().fullName}<input name="full_name" required minlength="2" maxlength="160"></label><label>${t().specialty}<input name="specialty" maxlength="120"></label><label>${t().role}<select name="role"><option value="specialist">${t().specialist}</option><option value="admin">${t().administrator}</option></select></label><button type="submit">${t().setRole}</button></form><p class="center-muted">${t().staffHint}</p></section><section class="center-card"><h2>${t().newGroup}</h2><form class="center-form" data-action="create-group"><label>${t().groupName}<input name="name" required maxlength="120"></label><button type="submit">${t().createGroup}</button></form></section>`;
  }
  function settingsView() {
    return `<section class="center-card center-settings-card"><div class="center-card-kicker">${t().settings}</div><h2>${t().changePassword}</h2><p class="center-muted">${t().settingsIntro}</p><form class="center-form" data-action="change-password"><label>${t().newPassword}<input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label><label>${t().repeatPassword}<input name="confirmation" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label><button type="button" data-toggle-password aria-pressed="false">${t().showPasswords}</button><button type="submit">${t().savePassword}</button></form></section>`;
  }
  function libraryView() {
    const heading = state.language === "kk" ? "Жаттығулар кітапханасы" : "Библиотека упражнений";
    const queryLabel = state.language === "kk" ? "Жаттығуды іздеу" : "Поиск упражнения";
    const available = filterCuratedExercises(exercises, { category: state.libraryCategory, level: state.libraryLevel, age: state.libraryAge, specialty: state.librarySpecialty, difficulty: state.libraryDifficulty });
    const selected = available.find((item) => item.id === state.selectedExercise) || available[0];
    const all = state.language === "kk" ? "Барлығы" : "Все";
    const filterSelect = (name, label, current, values) => `<label>${label}<select name="${name}"><option value="">${all}</option>${values.map(([value, text]) => `<option value="${value}" ${current === String(value) ? "selected" : ""}>${escape(text)}</option>`).join("")}</select></label>`;
    const filters = `<div class="center-library-filters"><label>${queryLabel}<input name="library_search" type="search" autocomplete="off" placeholder="${queryLabel}"></label>${filterSelect("library_category", t().exerciseSkill, state.libraryCategory, exerciseCategoryOrder.map((key) => [key, exerciseCategories[key][state.language].title]))}${filterSelect("library_level", state.language === "kk" ? "Дағды деңгейі" : "Уровень навыка", state.libraryLevel, [1, 2, 3].map((level) => [level, level]))}${filterSelect("library_age", state.language === "kk" ? "Жасы" : "Возраст", state.libraryAge, Array.from({ length: 17 }, (_, index) => [index + 2, `${index + 2}`]))}${filterSelect("library_difficulty", state.language === "kk" ? "Күрделілік" : "Сложность", state.libraryDifficulty, exerciseDifficulties.map((key) => [key, exerciseDifficultyLabels[key][state.language]]))}${filterSelect("library_specialty", state.language === "kk" ? "Мамандық" : "Специальность", state.librarySpecialty, exerciseSpecialties.filter((key) => key !== "general").map((key) => [key, exerciseSpecialtyLabels[key][state.language]]))}</div>`;
    const empty = state.libraryAge || state.librarySpecialty || state.libraryDifficulty ? (state.language === "kk" ? "Осы сүзгі бойынша жаттығу табылмады. Басқа жас, бағыт немесе деңгейді таңдаңыз." : "По этим фильтрам упражнений нет. Измените возраст, направление или уровень.") : t().exerciseNone;
return `<section class="center-card center-library"><div class="center-card-kicker">QADAM</div><h2>${heading}</h2><p class="center-muted">${state.language === "kk" ? "Сүзгілер жаттығуды табуға көмектеседі. Баланың дағдысына сәйкестігін маман бағалайды." : "Фильтры помогают найти упражнение. Подходит ли оно ребёнку, решает специалист."}</p>${filters}<div class="center-library-grid"><ul class="center-library-list">${available.map((item) => `<li data-library-search="${escape(`${item.kk?.title || ""} ${item.ru?.title || ""}`.toLowerCase())}"><button type="button" data-library-exercise="${escape(item.id)}" aria-pressed="${selected?.id === item.id}"><strong>${escape(item[state.language]?.title || item.kk?.title || item.id)}</strong><small>${escape(exerciseCategories[item.category]?.[state.language]?.title || item.category)} · ${state.language === "kk" ? "Деңгей" : "Уровень"} ${item.level}</small></button></li>`).join("")}</ul><div class="center-library-preview" tabindex="-1">${selected ? `<div class="center-lesson-detail">${renderExerciseIllustration(selected, state.language, escape, true)}<h3>${escape(selected[state.language]?.title || selected.kk?.title || selected.id)}</h3><p>${escape(selected[state.language]?.goal || selected.kk?.goal || "")}</p><p><strong>${t().exerciseMaterials}:</strong> ${escape((selected[state.language]?.materials || selected.kk?.materials || []).join(", "))}</p><strong>${t().exerciseSteps}</strong><ol>${(selected[state.language]?.steps || selected.kk?.steps || []).map((step) => `<li>${escape(step)}</li>`).join("")}</ol></div>` : `<p class="center-empty">${available.length ? (state.language === "kk" ? "Қарау үшін жаттығуды таңдаңыз." : "Выберите упражнение для просмотра.") : empty}</p>`}</div></div></section>`;
  }
  function refreshHomeworkOptions() {
    const draft = state.homeworkDrafts[state.selectedHomeworkChild];
    if (!draft) return;
    const query = (draft.query || "").trim().toLocaleLowerCase();
    app.querySelectorAll?.("[data-homework-search]").forEach(label => {
      label.hidden = !label.dataset.homeworkSearch.includes(query);
      const input = label.querySelector("input");
      if (input) input.disabled = !input.checked && draft.ids.length >= 6;
    });
    const status = app.querySelector(".center-homework-selection");
    if (status) status.textContent = `${state.language === "kk" ? "Таңдалды" : "Выбрано"}: ${draft.ids.length} / 6`;
  }
  function formDraftKey(form) {
    const action = form?.dataset?.action;
    if (action === "enroll") return "enroll:new";
    if (action === "save-session") return `session:${state.editingSession || state.scheduleChild || "new"}`;
    if (!["save-child-record", "save-assessment", "add-goal", "add-note"].includes(action)) return null;
    const id = state.selectedRecordsChild || state.selectedChild || state.selectedPlanChild;
    return id ? `${id}:${action}` : null;
  }
  function rememberForm(form) {
    const key = formDraftKey(form);
    if (!key || !form.elements) return;
    const fields = Array.from(form.elements).filter(field => field.name && !["password", "file", "submit", "button"].includes(field.type));
    const draft = state.formDrafts[key] ||= {};
    for (const name of new Set(fields.map(field => field.name))) draft[name] = fields.filter(field => field.name === name && (!(field.type === "radio" || field.type === "checkbox") || field.checked)).map(field => field.value);
  }
  function restoreForms() {
    app.querySelectorAll?.("form[data-action]").forEach(form => {
      const draft = state.formDrafts[formDraftKey(form)];
      if (!draft) return;
      for (const field of form.elements) {
        if (!field.name || !(field.name in draft) || ["password", "file"].includes(field.type)) continue;
        if (field.type === "checkbox" || field.type === "radio") field.checked = draft[field.name].includes(field.value);
        else field.value = draft[field.name][0] || "";
      }
      if (form.dataset.action === "enroll") form.closest("details")?.setAttribute("open", "");
    });
  }

  function currentPanel() {
    if (state.view === "schedule") return scheduleView({ state, admin, session, t });
    if (state.view === "groups") return `<div class="center-section-head"><h2>${t().groups}</h2><p>${t().groupIntro}</p></div><div class="center-grid">${state.groups.map(groupCard).join("") || `<p class="center-empty">${t().groupEmpty}</p>`}</div>`;
    if (state.view === "students") return studentsView();
    if (state.view === "payments" && admin) return paymentsView();
    if (state.view === "exercises") return libraryView();
    if (state.view === "team") return teamView();
    if (state.view === "settings") return settingsView();
    return overview();
  }

  function paint() {
    const entering = !hasPainted;
    hasPainted = true;
    document.documentElement.lang = state.language;
    const todayTab = ["overview", state.language === "kk" ? "Бүгін" : "Сегодня"];
    const nav = admin
      ? [todayTab, ["schedule", t().schedule], ["groups", t().groups], ["students", t().students], ["payments", t().payments], ["team", t().team], ["settings", t().settings]]
      : [todayTab, ["students", t().students], ["schedule", t().schedule], ["exercises", t().exerciseLibrary], ["settings", "Профиль"]];
    const panel = currentPanel();
    const pending = state.students.filter((child) => !latestAssessment(child.id)).length;
    app.innerHTML = `<main class="center-page center-view-${state.view}${state.menuOpen ? " is-menu-open" : ""}${isDamuCenter && entering ? " center-entering" : ""}" data-center-brand="${isDamuCenter ? "damu" : "qadam"}"><a class="center-skip" href="#center-content">${t().overview}</a>
    <aside class="center-sidebar"><div class="center-sidebar-top"><a href="/center" class="center-workspace-brand"><span class="center-qmark">Q<span aria-hidden="true" class="center-qstep"></span></span><strong>QADAM<small>${state.language === "kk" ? "Орталық кабинеті" : "Кабинет центра"}</small></strong></a><button type="button" class="center-menu-toggle" data-center-menu aria-controls="center-navigation" aria-expanded="${state.menuOpen}" aria-label="${state.language === "kk" ? "Мәзір" : "Меню"}">${state.menuOpen ? "×" : "☰"}</button></div><div class="center-sidebar-center${isDamuCenter ? " center-logo-panel" : ""}">${isDamuCenter ? '<img class="center-hero-logo" src="/public/centers/damu-logo.png" alt="Даму логопедиялық орталығы" width="160" height="160">' : ""}<div><strong>${escape(membership.center_name || "Qadam орталығы")}</strong><small>${admin ? t().roleAdmin : t().roleSpecialist}</small></div></div><nav class="center-nav" id="center-navigation" aria-label="${t().greeting}">${nav.map(([view,label])=>navButton(view,label)).join("")}</nav><div class="center-sidebar-foot"><span class="center-step-line" aria-hidden="true"></span><p>${state.language === "kk" ? "Әр қадам маңызды." : "Каждый шаг важен."}</p><small>QADAM TECH · 2026</small></div></aside>
    <div class="center-stage"><header class="center-header"><div class="center-header-context"><span>${admin ? t().roleAdmin : t().roleSpecialist}</span><time datetime="${centerToday()}">${centerDateLabel(new Date(), state.language)}</time></div><div class="center-header-actions"><div class="center-languages" aria-label="Тіл / Язык"><button type="button" data-language="kk" aria-pressed="${state.language === "kk"}" class="${state.language === "kk" ? "is-active" : ""}">Қазақша</button><button type="button" data-language="ru" aria-pressed="${state.language === "ru"}" class="${state.language === "ru" ? "is-active" : ""}">Русский</button></div><span class="center-account-name">${escape(membership.full_name || session.user?.email || "")}</span>${session.user?.app_metadata?.role === "superadmin" ? `<a href="/account-mode">${t().switchMode}</a>` : ""}<button type="button" data-logout>${t().logout}</button></div></header>
    <div class="center-main" id="center-content"><div class="center-page-heading"><div><span class="center-section-label">${escape(membership.center_name || "QADAM")}</span><h1>${nav.find(([key])=>key===state.view)?.[1] || t().overview}</h1><p>${state.view === "overview" ? (state.language === "kk" ? "Бүгінгі жұмысқа қажеттінің бәрі." : "Всё, что нужно для сегодняшней работы.") : state.view === "students" ? t().studentIntro : state.view === "schedule" ? t().sessionIntro : ""}</p></div><div class="center-page-actions"><button type="button" class="center-secondary-action" data-add-child>+ ${state.language === "kk" ? "Бала қосу" : "Добавить ребёнка"}</button><button type="button" class="center-primary-action" data-new-session>+ ${state.language === "kk" ? "Сабақ" : "Занятие"}</button></div></div>${state.error ? `<p class="auth-error" role="alert">${escape(state.error)}</p>` : ""}${state.notice ? `<p class="center-success" role="status">${escape(state.notice)}</p>` : ""}${state.passwordChanged ? `<p class="center-success" role="status">${t().passwordSaved}</p>` : ""}${panel}</div></div></main>`;
    restoreForms();
    refreshHomeworkOptions();
  }

  app.addEventListener("click", async (event) => {
    const target = event.target.closest("[data-center-menu],[data-open-session],[data-filter-pending],[data-add-child],[data-child-section],[data-parent-access],[data-close-child],[data-copy-credentials],[data-view],[data-language],[data-logout],[data-assess],[data-plan],[data-homework],[data-recommend],[data-records],[data-close-records],[data-record-month],[data-record-day],[data-record-add-session],[data-close-homework],[data-repeat-homework],[data-close-plan],[data-close-assessment],[data-assessment-mode],[data-remove-staff],[data-remove-student],[data-restore-student],[data-reissue-password],[data-dismiss-credentials],[data-toggle-password],[data-day],[data-week],[data-new-session],[data-session-id],[data-edit-session],[data-complete-session],[data-cancel-edit],[data-goal-id],[data-library-exercise],[data-payment-child]");
    if (!target) return;
    if (target.hasAttribute("data-center-menu")) { state.menuOpen = !state.menuOpen; paint(); app.querySelector("[data-center-menu]")?.focus(); return; }
    if (target.hasAttribute("data-filter-pending")) { clearChildPanels(); state.view = "students"; state.studentAssessment = "pending"; paint(); return; }
    if (target.hasAttribute("data-add-child")) { clearChildPanels(); state.view = "students"; state.menuOpen = false; paint(); const form = app.querySelector(".center-enroll-disclosure"); if (form) form.open = true; app.querySelector('[data-action="enroll"] [name="name"]')?.focus(); return; }
    if (target.hasAttribute("data-open-session")) { const item = state.sessions.find(item => item.id === target.dataset.openSession && state.students.some(child => child.id === item.child_id)); if (!item) return; state.view = "schedule"; state.selectedDay = new Date(`${centerDay(item.starts_at)}T12:00:00`); paint(); app.querySelector(".center-selected-day")?.scrollIntoView({ block: "start" }); return; }
    if (["data-close-child", "data-close-records", "data-close-homework", "data-close-plan", "data-close-assessment"].some(key => target.hasAttribute(key))) { clearChildPanels(); paint(); app.querySelector("[data-records]")?.focus(); return; }
    if (target.hasAttribute("data-copy-credentials")) {
      const credentials = state.newCredentials;
      if (!credentials || credentials.child_id !== state.selectedAccessChild) return;
      try {
        await navigator.clipboard.writeText(`QADAM\n${globalThis.location.origin}/login\n${t().login}: ${credentials.parent_login || (state.language === "kk" ? "баланың ЖСН-і" : "ИИН ребёнка")}\n${t().temporaryPassword}: ${credentials.temporary_password}`);
        state.notice = state.language === "kk" ? "Кіру деректері көшірілді. Ата-анаға жеке жіберіңіз." : "Данные скопированы. Передайте их родителю лично.";
      } catch { state.error = state.language === "kk" ? "Көшіру мүмкін болмады. Мәтінді қолмен көшіріңіз." : "Не удалось скопировать. Скопируйте текст вручную."; }
      paint(); return;
    }
    if (["data-child-section", "data-parent-access", "data-records", "data-homework", "data-recommend", "data-assess", "data-plan"].some(key => target.hasAttribute(key))) {
      const childId = target.dataset.childId || target.dataset.parentAccess || target.dataset.records || target.dataset.homework || target.dataset.recommend || target.dataset.assess || target.dataset.plan;
      const section = target.dataset.childSection || (target.hasAttribute("data-parent-access") ? "access" : target.hasAttribute("data-records") ? "profile" : target.hasAttribute("data-assess") ? "assessment" : target.hasAttribute("data-plan") ? "plan" : "homework");
      if (!["profile", "attendance", "plan", "assessment", "homework", "access", "billing"].includes(section) || (section === "billing" && !admin)) return;
      await openChildPanel(childId, section);
      if (target.hasAttribute("data-recommend")) {
        state.recommendationChild = childId;
        const draft = state.homeworkDrafts[childId];
        if (draft && !draft.ids.length) draft.ids = recommendHomework(latestAssessment(childId)?.skill_levels, exercises, state.homework.find(item => item.child_id === childId && (admin || item.specialist_id === session.user.id))).exerciseIds;
      }
      paint(); app.querySelector(`[data-child-section="${section}"]`)?.focus(); return;
    }
    if (target.hasAttribute("data-view")) { if (target.dataset.view === "payments" && !admin) return; state.view = target.dataset.view; state.menuOpen = false; clearChildPanels(); state.notice = ""; paint(); app.querySelector(`[data-view="${state.view}"]`)?.focus(); return; }
    if (target.hasAttribute("data-payment-child")) {
      const childId = target.dataset.paymentChild;
      const status = target.dataset.paymentStatus;
      if (!admin || !state.students.some((child) => child.id === childId) || !["paid", "unpaid", "unset"].includes(status)) return;
      target.disabled = true;
      try {
        const existing = state.paymentMarks.some((item) => item.child_id === childId && item.period_month.slice(0, 7) === state.paymentMonth);
        if (existing) await request(`center_monthly_payment_marks?center_id=eq.${encodeURIComponent(centerId)}&child_id=eq.${encodeURIComponent(childId)}&period_month=eq.${state.paymentMonth}-01`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status, marked_by: session.user.id, marked_at: new Date().toISOString() }) });
        else await write("center_monthly_payment_marks", { center_id: centerId, child_id: childId, period_month: `${state.paymentMonth}-01`, status, marked_by: session.user.id });
        state.notice = state.language === "kk" ? "Төлем мәртебесі сақталды" : "Статус оплаты сохранён";
        state.error = "";
        await load();
      } catch (error) { state.error = error.message || t().saveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-record-month")) { const [year, month] = state.recordsMonth.split("-").map(Number); const next = new Date(Date.UTC(year, month - 1 + Number(target.dataset.recordMonth), 1)); state.recordsMonth = next.toISOString().slice(0, 7); state.recordsFrom = ""; state.recordsTo = ""; state.error = ""; paint(); app.querySelector("#center-records")?.scrollIntoView({ block: "start" }); return; }
    if (target.hasAttribute("data-record-add-session")) {
      const day = target.dataset.recordAddSession;
      if (!state.students.some((child) => child.id === state.selectedRecordsChild) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
      state.scheduleChild = state.selectedRecordsChild; state.selectedDay = new Date(day + "T12:00:00"); state.editingSession = null; state.view = "schedule"; paint();
      app.querySelector(".center-schedule-form")?.scrollIntoView({ block: "start" }); return;
    }
    if (target.hasAttribute("data-record-day")) { const day = target.dataset.recordDay; if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return; const selected = state.recordsFrom === day && state.recordsTo === day; state.recordsFrom = selected ? "" : day; state.recordsTo = selected ? "" : day; paint(); app.querySelector(`[data-record-day="${day}"]`)?.focus(); return; }
    if (target.hasAttribute("data-library-exercise")) {
      state.selectedExercise = target.dataset.libraryExercise;
      paint();
      if (typeof matchMedia === "function" && matchMedia("(max-width:760px)").matches) {
        const preview = app.querySelector(".center-library-preview");
        preview?.focus({ preventScroll: true });
        preview?.scrollIntoView({ block: "start" });
      } else app.querySelector(`[data-library-exercise="${state.selectedExercise}"]`)?.focus();
      return;
    }
    if (target.hasAttribute("data-repeat-homework")) { const original = state.homework.find((item) => item.id === target.dataset.repeatHomework && item.child_id === state.selectedHomeworkChild && (admin || item.specialist_id === session.user.id)); if (!original) return; target.disabled = true; try { await request("rpc/assign_center_homework", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: original.child_id, p_exercise_ids: original.exercise_ids }) }); state.notice = state.language === "kk" ? "Тапсырма қайта жіберілді" : "Задание отправлено снова"; await load(); } catch (error) { state.error = error.message || t().saveFailed; paint(); } return; }
    if (target.hasAttribute("data-assessment-mode")) { state.assessmentMode = target.dataset.assessmentMode === "full" ? "full" : "quick"; paint(); return; }
    if (target.hasAttribute("data-language")) { state.language = target.dataset.language; localStorage.setItem("qadam.center.language", state.language); paint(); app.querySelector(`[data-language="${state.language}"]`)?.focus(); return; }
    if (target.hasAttribute("data-logout")) { await signOut(); location.replace("/login"); return; }
    if (target.hasAttribute("data-dismiss-credentials")) { state.newCredentials = null; paint(); return; }
    if (target.hasAttribute("data-reissue-password")) {
      const childId = target.dataset.reissuePassword;
      if (!state.students.some((child) => child.id === childId) || !confirm(t().reissueConfirm)) return;
      target.disabled = true;
      try {
        const result = await apiRequest(centerParentEndpoint, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action: "reissue_password", center_id: centerId, child_id: childId }) });
        state.newCredentials = { ...result, child_id: childId, reset: true };
        state.error = "";
        await openChildPanel(childId, "access");
        paint();
        app.querySelector(".center-credentials")?.scrollIntoView({ behavior: "smooth" });
      } catch (error) { state.error = error.message || t().saveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-week")) { state.selectedDay.setDate(state.selectedDay.getDate() + Number(target.dataset.week)); paint(); return; }
    if (target.hasAttribute("data-day")) { state.selectedDay = new Date(`${target.dataset.day}T12:00:00`); paint(); app.querySelector(`[data-day="${target.dataset.day}"]`)?.focus(); return; }
    if (target.hasAttribute("data-new-session")) { state.scheduleChild = state.selectedRecordsChild || state.selectedChild || state.selectedPlanChild || state.selectedHomeworkChild || null; state.editingSession = null; state.view = "schedule"; state.menuOpen = false; paint(); app.querySelector(".center-schedule-form")?.scrollIntoView({ behavior: "smooth", block: "start" }); app.querySelector('.center-schedule-form select[name="child_id"]')?.focus(); return; }
    if (target.hasAttribute("data-edit-session")) { const item = state.sessions.find((row) => row.id === target.dataset.editSession); if (!item || (!admin && item.specialist_id !== session.user.id)) return; state.editingSession = item.id; state.completingSession = null; paint(); app.querySelector(".center-schedule-form")?.scrollIntoView({ behavior: "smooth" }); return; }
    if (target.hasAttribute("data-complete-session")) { const item = state.sessions.find((row) => row.id === target.dataset.completeSession); if (!item || (!admin && item.specialist_id !== session.user.id)) return; state.completingSession = item.id; state.summaryDraft = item.session_summary || ""; state.selectedExercise = null; paint(); app.querySelector(".center-lesson-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (target.hasAttribute("data-cancel-edit")) { delete state.formDrafts[`session:${state.editingSession}`]; state.editingSession = null; paint(); return; }
    if (target.hasAttribute("data-remove-student") || target.hasAttribute("data-restore-student")) {
      const removing = target.hasAttribute("data-remove-student");
      const childId = target.dataset.removeStudent || target.dataset.restoreStudent;
      const own = state.assignments.find((item) => item.child_id === childId && item.specialist_id === session.user.id);
      if (!own || (removing && (state.groupStudents.some((item) => item.child_id === childId) || !confirm(t().removeStudentConfirm)))) return;
      try { await request(`center_specialist_students?center_id=eq.${centerId}&child_id=eq.${childId}&specialist_id=eq.${session.user.id}`, { method: "PATCH", body: JSON.stringify({ active: !removing }) }); state.notice = removing ? t().studentRemoved : t().studentRestored; await load(); }
      catch (error) { state.error = error.message || t().saveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-session-id")) {
      const item = state.sessions.find((row) => row.id === target.dataset.sessionId);
      const status = target.dataset.sessionStatus;
      if (!item || !state.students.some((child) => child.id === item.child_id) || !["present", "absent", "cancelled"].includes(status) || (!admin && item.specialist_id !== session.user.id)) return;
      if (status === "cancelled" && !confirm(state.language === "kk" ? "Осы сабақты болдырмайсыз ба? Белгіні кейін өзгертуге болады." : "Отменить это занятие? Отметку можно будет изменить.")) return;
      target.closest(".center-attendance")?.querySelectorAll("button").forEach((button) => { button.disabled = true; });
      try { const updated = await request(`center_sessions?id=eq.${item.id}&center_id=eq.${centerId}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status }) }); if (!Array.isArray(updated) || updated.length !== 1 || updated[0].id !== item.id || updated[0].status !== status) throw new Error(t().sessionSaveFailed); state.error = ""; state.notice = t().attendanceSaved; await load(); }
      catch (error) { state.error = error.message || t().sessionSaveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-goal-id")) {
      const goal = state.goals.find((row) => row.id === target.dataset.goalId);
      const status = target.dataset.goalStatus;
      if (!goal || !["active", "achieved", "paused"].includes(status) || (!admin && goal.created_by !== session.user.id)) return;
      target.closest(".center-goal-actions")?.querySelectorAll("button").forEach((button) => { button.disabled = true; });
      try { await request(`center_skill_goals?id=eq.${goal.id}&center_id=eq.${centerId}`, { method: "PATCH", body: JSON.stringify({ status }) }); state.error = ""; state.notice = t().goalUpdated; await load(); }
      catch (error) { state.error = error.message || t().saveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-toggle-password")) { const visible = target.getAttribute("aria-pressed") === "true"; target.closest("form").querySelectorAll('input[name="password"],input[name="confirmation"]').forEach((input) => { input.type = visible ? "password" : "text"; }); target.setAttribute("aria-pressed", String(!visible)); target.textContent = visible ? t().showPasswords : t().hidePasswords; return; }
    if (target.hasAttribute("data-remove-staff") && admin && confirm(t().removeConfirm)) { try { await request("rpc/center_remove_staff", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_user_id: target.dataset.removeStaff }) }); await load(); } catch (error) { state.error = error.message; paint(); } }
  });
  app.addEventListener("change", async (event) => {
    rememberForm(event.target.closest?.("form"));
    if (["student_assessment", "student_group", "student_sort"].includes(event.target.name)) { state[{ student_assessment: "studentAssessment", student_group: "studentGroup", student_sort: "studentSort" }[event.target.name]] = event.target.value; const name = event.target.name; paint(); app.querySelector(`[name="${name}"]`)?.focus(); return; }
    if (event.target.name === "library_category") { state.libraryCategory = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "library_level") { state.libraryLevel = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "library_age") { state.libraryAge = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "library_specialty") { state.librarySpecialty = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "library_difficulty") { state.libraryDifficulty = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "exercise_category") { state.exerciseCategory = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "exercise_id" && event.target.type === "checkbox") {
      const draft = state.homeworkDrafts[state.selectedHomeworkChild];
      if (!draft) return;
      draft.ids = event.target.checked ? [...new Set([...draft.ids, event.target.value])] : draft.ids.filter((id) => id !== event.target.value);
      refreshHomeworkOptions();
      return;
    }
    if (event.target.name === "exercise_id") { state.selectedExercise = event.target.value; paint(); return; }
    if (event.target.name === "tuition_filter") { state.paymentFilter = event.target.value; paint(); return; }
    if (event.target.name === "payment_month" && admin && /^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) { state.paymentMonth = event.target.value; try { state.paymentMarks = await request(`center_monthly_payment_marks?select=center_id,child_id,period_month,status,marked_at&center_id=eq.${encodeURIComponent(centerId)}&period_month=eq.${state.paymentMonth}-01&limit=1000`); state.error = ""; paint(); } catch (error) { state.error = error.message || t().saveFailed; paint(); } return; }
    if (event.target.name === "records_period" || (event.target.name === "effective_on" && event.target.closest("[data-action=change-enrollment]"))) {
      const note = app.querySelector('[data-action="change-enrollment"] [name="note"]')?.value || "";
      const cancelFuture = app.querySelector('[data-action="change-enrollment"] [name="cancel_future"]')?.checked || false;
      if (event.target.name === "records_period") state.selectedTuitionPeriod = event.target.value;
      else state.selectedPauseDate = event.target.value;
      paint();
      const nextNote = app.querySelector('[data-action="change-enrollment"] [name="note"]');
      if (nextNote) nextNote.value = note;
      const nextCancel = app.querySelector('[data-action="change-enrollment"] [name="cancel_future"]');
      if (nextCancel) nextCancel.checked = cancelFuture;
      return;
    }
    if (event.target.name !== "diagnosis") return;
    const details = event.target.form.querySelector("[data-diagnosis-details]");
    const other = event.target.value === OTHER_DIAGNOSIS;
    details.hidden = !other;
    details.querySelector("input").required = other;
    if (!other) details.querySelector("input").value = "";
  });
  app.addEventListener("input", (event) => { rememberForm(event.target.closest?.("form")); if (event.target.name === "homework_search") { const draft = state.homeworkDrafts[state.selectedHomeworkChild]; if (draft) draft.query = event.target.value; refreshHomeworkOptions(); return; } if (event.target.name === "student_search") { const start = event.target.selectionStart; state.studentQuery = event.target.value; paint(); const input = app.querySelector('[name="student_search"]'); input?.focus(); input?.setSelectionRange?.(start, start); return; } const draft = state.homeworkDrafts[state.selectedHomeworkChild]; if (draft && event.target.name === "homework_due") draft.due = event.target.value; if (draft && event.target.name === "homework_note") draft.note = event.target.value; if (event.target.name === "session_summary") state.summaryDraft = event.target.value; if (event.target.name === "library_search") { const term = event.target.value.trim().toLowerCase(); app.querySelectorAll("[data-library-search]").forEach((item) => { item.hidden = !item.dataset.librarySearch.includes(term); }); } });
  app.addEventListener("keydown", event => { if (event.key === "Escape" && state.menuOpen) { state.menuOpen = false; paint(); app.querySelector("[data-center-menu]")?.focus(); } });

  app.addEventListener("submit", async (event) => {
    const form = event.target.closest("form[data-action]");
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const data = new FormData(form);
    const draftKey = formDraftKey(form);
    button.disabled = true;
    try {
      switch (form.dataset.action) {
        case "filter-record-attendance": {
          state.recordsFrom = String(data.get("from") || ""); state.recordsTo = String(data.get("to") || "");
          if (state.recordsFrom && state.recordsTo && state.recordsFrom > state.recordsTo) throw new Error(state.language === "kk" ? "Күндерді тексеріңіз" : "Проверьте диапазон дат");
          paint(); return;
        }
        case "save-child-record": {
          const childId = String(data.get("child_id") || "");
          if (!state.students.some((child) => child.id === childId) || childId !== state.selectedRecordsChild) throw new Error(t().noPermission);
          const guardianPhone = data.get("guardian_phone") ? normalizePhone(data.get("guardian_phone")) : null;
          if ((data.get("guardian_phone") && !guardianPhone) || Boolean(data.get("guardian_name")) !== Boolean(guardianPhone)) throw new Error(state.language === "kk" ? "Ата-ананың аты-жөні мен телефонын тексеріңіз" : "Укажите ФИО и корректный телефон родителя");
          await apiRequest(centerParentEndpoint, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action: "update_profile", center_id: centerId, child_id: childId, birth_date: data.get("birth_date") || null, guardian_name: data.get("guardian_name") || null, guardian_phone: guardianPhone }) });
          state.notice = state.language === "kk" ? "Бала мәліметі сақталды" : "Данные ребёнка сохранены"; break;
        }
        case "add-center-charge": {
          if (!admin || state.selectedRecordsChild !== data.get("child_id")) throw new Error(t().noPermission);
          const amount = Number(data.get("amount_kzt"));
          if (!Number.isSafeInteger(amount) || amount <= 0 || data.get("period_start") > data.get("period_end")) throw new Error(t().saveFailed);
          await write("center_tuition_charges", { center_id: centerId, child_id: state.selectedRecordsChild, period_start: data.get("period_start"), period_end: data.get("period_end"), description: String(data.get("description") || "").trim(), amount_kzt: amount, created_by: session.user.id });
          state.notice = state.language === "kk" ? "Төлем есебі қосылды" : "Начисление добавлено"; break;
        }
        case "add-center-payment": {
          if (!admin || state.selectedRecordsChild !== data.get("child_id")) throw new Error(t().noPermission);
          const chargeId = String(data.get("charge_id") || "");
          const kind = String(data.get("kind") || "");
          const amount = Number(data.get("amount_kzt"));
          if (!state.charges.some((charge) => charge.id === chargeId && charge.child_id === state.selectedRecordsChild) || !["payment", "correction", "refund"].includes(kind) || !Number.isSafeInteger(amount) || !amount || (kind === "payment" && amount < 0)) throw new Error(t().saveFailed);
          await write("center_tuition_events", { center_id: centerId, child_id: state.selectedRecordsChild, charge_id: chargeId, kind, amount_kzt: kind === "refund" ? -Math.abs(amount) : amount, occurred_on: data.get("occurred_on"), method: String(data.get("method") || "").trim() || null, internal_note: String(data.get("internal_note") || "").trim() || null, created_by: session.user.id });
          state.notice = state.language === "kk" ? "Төлем жазбасы сақталды" : "Запись об оплате сохранена"; break;
        }
        case "change-enrollment": {
          if (!admin || state.selectedRecordsChild !== data.get("child_id")) throw new Error(t().noPermission);
          const action = String(data.get("action") || "");
          const cancelFuture = data.get("cancel_future") === "yes";
          if (!["pause", "resume"].includes(action) || (cancelFuture && action !== "pause")) throw new Error(t().saveFailed);
          if (cancelFuture && !confirm(state.language === "kk" ? "Тек осы баланың алдағы жоспарланған сабақтарын болдырмайсыз ба? Бұл бөлек расталады." : "Отменить будущие запланированные занятия только этого ребёнка? Подтвердите отдельно.")) { button.disabled = false; return; }
          await request("rpc/center_set_enrollment_state", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: state.selectedRecordsChild, p_action: action, p_effective_on: data.get("effective_on"), p_cancel_future: cancelFuture, p_note: String(data.get("note") || "").trim() }) });
          state.notice = state.language === "kk" ? "Оқу мәртебесі сақталды" : "Статус обучения сохранён"; break;
        }
        case "assign-homework": { const childId = String(data.get("child_id") || ""); const ids = data.getAll("exercise_id").map(String); if (!state.students.some((child) => child.id === childId) || childId !== state.selectedHomeworkChild || ids.length < 1 || ids.length > 6 || new Set(ids).size !== ids.length || ids.some((id) => !getExerciseById(id)?.isActive)) throw new Error(state.language === "kk" ? "1–6 жаттығу таңдаңыз" : "Выберите 1–6 упражнений"); await request("rpc/assign_center_homework_details", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: childId, p_exercise_ids: ids, p_due_on: data.get("homework_due") || null, p_instructions: String(data.get("homework_note") || "").trim() }) }); delete state.homeworkDrafts[childId]; state.notice = state.language === "kk" ? "Тапсырма ата-ана кабинетіне жіберілді" : "Задание отправлено в кабинет родителя"; break; }
        case "record-exercise": {
          const item = state.sessions.find((row) => row.id === data.get("session_id") && row.id === state.completingSession);
          const exercise = getExerciseById(String(data.get("exercise_id") || ""));
          const outcome = String(data.get("outcome") || "");
          if (!item || !state.students.some((child) => child.id === item.child_id) || (!admin && item.specialist_id !== session.user.id) || ["absent", "cancelled"].includes(item.status) || !exercise?.isActive || !["independent", "assisted", "unable", "refused"].includes(outcome)) throw new Error(t().saveFailed);
          const prior = state.sessionExercises.some((entry) => entry.session_id === item.id && entry.exercise_id === exercise.id);
          if (prior) await request(`center_session_exercises?session_id=eq.${item.id}&exercise_id=eq.${exercise.id}`, { method: "PATCH", body: JSON.stringify({ outcome, recorded_at: new Date().toISOString() }) });
          else await write("center_session_exercises", { session_id: item.id, exercise_id: exercise.id, outcome, recorded_by: session.user.id });
          state.notice = t().exerciseSaved;
          break;
        }
        case "change-password": { const password = String(data.get("password") || ""); if (password.length < 12 || password !== data.get("confirmation")) throw new Error(t().passwordMismatch); await apiRequest("/auth/v1/user", { method: "PUT", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ password }) }); state.passwordChanged = true; break; }
        case "enroll": { const child = Object.fromEntries(["birth_date", "diagnosis", "diagnosis_details", "home_language", "meaningful_words"].map((key) => [key, data.get(key)])); child.name = [data.get("surname"), data.get("name")].map((part) => String(part || "").trim()).filter(Boolean).join(" "); const guardianPhone = normalizePhone(data.get("guardian_phone")); if (!guardianPhone) throw new Error(state.language === "kk" ? "Телефон нөмірін тексеріңіз" : "Проверьте номер телефона"); state.newCredentials = await apiRequest(centerParentEndpoint, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action: "enroll", center_id: centerId, group_id: data.get("group_id"), iin: data.get("iin"), guardian_name: data.get("guardian_name"), guardian_phone: guardianPhone, child }) }); state.view = "students"; clearChildPanels(); state.selectedAccessChild = state.newCredentials.child_id; break; }
        case "save-session": {
          const existing = state.sessions.find((item) => item.id === state.editingSession && item.id === data.get("session_id"));
          const childId = existing?.child_id || String(data.get("child_id") || "");
          const startsAt = centerSessionInstant(String(data.get("starts_at") || ""));
          const duration = Number(data.get("duration_minutes"));
          const topic = String(data.get("topic") || "").trim();
          if (!state.students.some((child) => child.id === childId) || !Number.isFinite(startsAt.getTime()) || ![30, 45, 60, 90].includes(duration) || topic.length < 2 || topic.length > 120 || (data.get("session_id") && !existing) || (existing && !admin && existing.specialist_id !== session.user.id)) throw new Error(t().sessionDateInvalid);
          const changes = { starts_at: startsAt.toISOString(), duration_minutes: duration, topic };
          if (existing) await request(`center_sessions?id=eq.${existing.id}&center_id=eq.${centerId}`, { method: "PATCH", body: JSON.stringify(changes) });
          else await write("center_sessions", { center_id: centerId, child_id: childId, specialist_id: session.user.id, ...changes });
          state.selectedDay = new Date(`${centerDay(startsAt)}T12:00:00`); state.editingSession = null; state.scheduleChild = null; state.notice = existing ? t().sessionUpdated : t().sessionSaved; break;
        }
        case "complete-session": {
          const item = state.sessions.find((row) => row.id === data.get("session_id") && row.id === state.completingSession);
          const summary = String(data.get("session_summary") || "").trim();
          if (!item || (!admin && item.specialist_id !== session.user.id) || summary.length < 3 || summary.length > 500) throw new Error(t().saveFailed);
          await request(`center_sessions?id=eq.${item.id}&center_id=eq.${centerId}`, { method: "PATCH", body: JSON.stringify({ status: "present", session_summary: summary, completed_at: new Date().toISOString() }) });
          state.completingSession = null; state.summaryDraft = ""; state.notice = t().sessionCompleted; break;
        }
        case "add-goal": { const skillKey = String(data.get("skill_key") || ""); const summary = String(data.get("summary") || "").trim(); const targetLevel = Number(data.get("target_level")); const targetDate = String(data.get("target_date") || ""); if (!state.students.some((child) => child.id === state.selectedPlanChild) || !exerciseCategoryOrder.includes(skillKey) || summary.length < 5 || summary.length > 180 || ![1, 2, 3].includes(targetLevel) || (targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(targetDate))) throw new Error(t().saveFailed); await write("center_skill_goals", { center_id: centerId, child_id: state.selectedPlanChild, created_by: session.user.id, skill_key: skillKey, summary, target_level: targetLevel, target_date: targetDate || null }); state.notice = t().goalSaved; break; }
        case "add-note": { const content = String(data.get("content") || "").trim(); const audience = String(data.get("audience") || ""); if (!state.students.some((child) => child.id === state.selectedPlanChild) || content.length < 3 || content.length > 500 || !["team", "family"].includes(audience)) throw new Error(t().saveFailed); await write("center_child_notes", { center_id: centerId, child_id: state.selectedPlanChild, author_id: session.user.id, audience, content }); state.notice = t().noteSaved; break; }
        case "create-group": if (!admin) throw new Error(t().noPermission); await write("center_groups", { center_id: centerId, name: String(data.get("name") || "").trim() }); break;
        case "set-staff": if (!admin) throw new Error(t().noPermission); await request("rpc/center_set_staff", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_email: data.get("email"), p_role: data.get("role"), p_full_name: data.get("full_name"), p_specialty: data.get("specialty") }) }); break;
        case "assign-specialist": if (!admin) throw new Error(t().noPermission); await write("center_group_specialists", { center_id: centerId, group_id: data.get("group_id"), user_id: data.get("user_id") }); break;
        case "assign-student": if (!admin) throw new Error(t().noPermission); await write("center_group_students", { center_id: centerId, group_id: data.get("group_id"), child_id: data.get("child_id") }); break;
        case "save-assessment": { if (!state.selectedChild) throw new Error(t().noChild); const required = state.assessmentMode === "quick" ? new Set(exerciseCategoryOrder.map((category) => assessmentQuestions.find((question) => question.category === category)?.id)) : new Set(assessmentQuestions.map((question) => question.id)); const answers = Object.fromEntries(assessmentQuestions.map((question) => { const value = data.get(question.id); if (required.has(question.id) && value === null) throw new Error(t().answerAll); if (value !== null && value !== "unknown" && !["0", "1", "2"].includes(value)) throw new Error(t().saveFailed); return [question.id, value === null || value === "unknown" ? null : Number(value)]; })); await write("specialist_assessments", { center_id: centerId, child_id: state.selectedChild, specialist_id: session.user.id, specialist_name: membership.full_name, assessment_type: state.assessments.some((item) => item.child_id === state.selectedChild) ? "reassessment" : "initial", answers, skill_levels: assessedSkillLevels(answers, assessmentQuestions) }); state.selectedPlanChild = state.selectedChild; state.selectedChild = null; break; }
        default: return;
      }
      state.error = "";
      if (draftKey) delete state.formDrafts[draftKey];
      await load();
    } catch (error) { state.error = error.message || t().saveFailed; paint(); }
    finally { button.disabled = false; }
  });
  try {
    const rows = await request("rpc/active_exercises", { method: "POST", body: "{}" });
    replaceExercises(rows.map((row) => row.content).filter(Boolean));
  } catch (error) {
    console.warn("Qadam specialist catalogue:", error.message);
    replaceExercises([]);
  }
  try { await load(); }
  catch (error) {
    console.warn("Qadam center load:", error.message);
    const kk = state.language === "kk";
    app.innerHTML = `<main class="center-page"><section class="center-card" role="alert"><h1>${kk ? "Кабинет жүктелмеді" : "Кабинет не загрузился"}</h1><p>${kk ? "Байланысты тексеріп, қайта көріңіз. Деректеріңіз сақталған." : "Проверьте соединение и повторите попытку. Ваши данные сохранены."}</p><a href="/center">${kk ? "Қайталау" : "Повторить"}</a></section></main>`;
  }
}
