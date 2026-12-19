import { assessmentQuestions, reassessmentQuestions } from "./data/assessment-questions.js";
import { exercises, getExerciseById } from "./data/exercises.js";
import { shiftDateKey } from "./lib/adaptive-state.js";
import { calculateSkillLevels, completeInitialAssessment, markDayCompleted, recordExerciseOutcome } from "./lib/progress-engine.js";
import { ensureDailyPlan } from "./lib/recommendation-engine.js";
import { SUBSCRIPTION_PLANS, firstPlanEntry, freemiumRouteRedirect, hasFullAccess } from "./lib/access-control.js";
import { labels, categoryCopy, progressHeader } from "./practice/ui.js";
import { hasAnswer, activePlanDate, ensureTodayPlan, nextDailyRoute } from "./practice/plans.js";
import { renderToday, renderDailyExercise, renderDailyResult, renderDailySummary } from "./practice/daily.js";
import { renderLibrary, renderExerciseDetail, handleLibraryClick } from "./practice/library.js";
import { toggleProgressCategory, renderAdaptiveProgress, renderAdaptiveProfile } from "./practice/progress.js";
import { renderSubscription } from "./practice/subscription.js";

export { applyLibraryFilters, handleAdaptiveInput } from "./practice/library.js";
export { planDayNumber, nextDailyRoute, formatPlanDate, planDateContext } from "./practice/plans.js";

function routeNumber(path) {
  const value = Number(path.split("/").filter(Boolean).pop());
  return Number.isInteger(value) ? value : 0;
}

function parseAnswer(value) {
  if (value === "unknown") return null;
  const numeric = Number(value);
  return numeric === 0 || numeric === 1 || numeric === 2 ? numeric : undefined;
}

function renderAssessmentIntro(context) {
  const { state, pageShell } = context;
  const ui = labels(state.language);
  return pageShell(
    `
      <section class="adaptive-center">
        <span class="adaptive-eyebrow">Qadam</span>
        <h1>${ui.knowChild}</h1>
        <p class="adaptive-lead">${ui.assessmentIntro}</p>
        <div class="adaptive-time-note">${ui.assessmentTime}</div>
        <button class="primary adaptive-primary" data-route="/skill-check/1" type="button">${ui.beginQuestions}</button>
        <p class="adaptive-disclaimer">${ui.noDiagnosis}</p>
      </section>
    `,
    { nav: false },
  );
}

function renderAssessmentQuestion(context, index, recheck = false) {
  const { state, pageShell, escapeHtml, icon } = context;
  const ui = labels(state.language);
  const questions = recheck ? reassessmentQuestions : assessmentQuestions;
  const question = questions[index - 1];
  if (!question) return null;
  const answers = recheck
    ? state.adaptive.reassessment.answers
    : state.adaptive.initialAssessment.answers;
  const selected = hasAnswer(answers, question.id) ? answers[question.id] : undefined;
  const attribute = recheck ? "data-recheck-answer" : "data-skill-answer";

  return pageShell(
    `
      <section class="adaptive-question">
        ${progressHeader(index, questions.length, state.language)}
        <span class="adaptive-eyebrow">${escapeHtml(categoryCopy(question.category, state.language).title)}</span>
        <h1>${escapeHtml(question[state.language])}</h1>
        <div class="answer-stack">
          ${question.answers
            .map((answer) => {
              const value = answer.value === null ? "unknown" : String(answer.value);
              const isSelected = selected === answer.value;
              return `
                <button
                  class="answer-button ${isSelected ? "selected" : ""}"
                  ${attribute}="${escapeHtml(question.id)}:${value}"
                  type="button"
                ><span>${escapeHtml(answer[state.language])}</span>${icon("chevron-right", "answer-icon")}</button>
              `;
            })
            .join("")}
        </div>
        <p class="adaptive-disclaimer">${ui.noDiagnosis}</p>
      </section>
    `,
    { nav: false },
  );
}

function renderPlanReady(context) {
  const { state, pageShell, icon } = context;
  const ui = labels(state.language);
  return pageShell(
    `
      <section class="adaptive-center plan-ready">
        <div class="ready-mark" aria-hidden="true">${icon("check")}</div>
        <span class="adaptive-eyebrow">${ui.levelsReady}</span>
        <h1>${ui.planReady}</h1>
        <p class="adaptive-lead">${ui.planReadyText}</p>
        <button class="primary adaptive-primary" data-route="/today" type="button"><span>${ui.openToday}</span>${icon("arrow-right")}</button>
        <p class="adaptive-disclaimer">${ui.planReason}</p>
      </section>
    `,
    { nav: false },
  );
}

export function getAdaptiveNav(language) {
  const ui = labels(language);
  return [
    ["/today", "house", ui.today],
    ["/library", "list-checks", ui.library],
    ["/progress", "chart-no-axes-column-increasing", ui.progress],
    ["/profile", "user-round", ui.profile],
  ];
}

export function guardAdaptiveRoute(path, state, access = {}) {
  const publicPaths = new Set(["/", "/language", "/onboarding"]);
  if (publicPaths.has(path) || !state.progress.onboardingCompleted) return null;
  const assessed = Boolean(state.adaptive.initialAssessment.completedAt);

  if (!assessed) {
    if (path === "/skill-check") return null;
    if (path.startsWith("/skill-check/")) {
      const requested = routeNumber(path);
      const firstMissing = assessmentQuestions.findIndex(
        (question) => !hasAnswer(state.adaptive.initialAssessment.answers, question.id),
      );
      const allowed = firstMissing === -1 ? assessmentQuestions.length : firstMissing + 1;
      return requested > allowed || requested < 1 || requested > assessmentQuestions.length
        ? `/skill-check/${allowed}`
        : null;
    }
    return "/skill-check";
  }

  if (path === "/dashboard") return "/today";
  if (path === "/skill-check" || path.startsWith("/skill-check/")) return "/today";

  const paywallRedirect = freemiumRouteRedirect(path, state, access);
  if (paywallRedirect) return paywallRedirect;

  const plan = state.adaptive.dailyPlans[activePlanDate(state)];
  if (path.startsWith("/daily-results/") && plan) {
    const firstUnanswered = plan.items.findIndex(
      (item) => !hasAnswer(plan.results || {}, item.exerciseId),
    );
    if (firstUnanswered === -1) return "/daily-summary";
    if (routeNumber(path) !== 1) return "/daily-results/1";
    const viewed = Math.min(Number(plan.viewedCount || 0), plan.items.length);
    if (viewed < plan.items.length) return `/daily/${viewed + 1}`;
  }
  if (path.startsWith("/daily/") && plan) {
    const expected = nextDailyRoute(plan);
    if (expected !== path) return expected;
  }
  if (path === "/daily-summary" && !plan?.completedAt) return "/today";
  if (path.startsWith("/recheck/")) {
    const number = routeNumber(path);
    return number < 1 || number > reassessmentQuestions.length ? "/progress" : null;
  }
  return null;
}

export function renderAdaptiveRoute(path, context) {
  if (path === "/today" || path === "/dashboard") return renderToday(context);
  if (path === "/skill-check") return renderAssessmentIntro(context);
  if (path.startsWith("/skill-check/")) return renderAssessmentQuestion(context, routeNumber(path));
  if (path === "/plan-ready") return renderPlanReady(context);
  if (path.startsWith("/daily/")) return renderDailyExercise(context, routeNumber(path));
  if (path.startsWith("/daily-results/")) return renderDailyResult(context, routeNumber(path));
  if (path === "/daily-summary") return renderDailySummary(context);
  if (path === "/library") return renderLibrary(context);
  if (path.startsWith("/library/")) return renderExerciseDetail(context, path.split("/").pop());
  if (path === "/progress") return renderAdaptiveProgress(context);
  if (path === "/profile") return renderAdaptiveProfile(context);
  if (path === "/subscription") return renderSubscription(context);
  if (path.startsWith("/recheck/")) return renderAssessmentQuestion(context, routeNumber(path), true);
  return null;
}

function saveInitialAnswer(context, id, rawValue) {
  const { state, saveState, routeTo } = context;
  const questionIndex = assessmentQuestions.findIndex((question) => question.id === id);
  const value = parseAnswer(rawValue);
  if (questionIndex === -1 || value === undefined) return;
  const answers = { ...state.adaptive.initialAssessment.answers, [id]: value };
  state.adaptive = {
    ...state.adaptive,
    initialAssessment: { ...state.adaptive.initialAssessment, answers },
  };

  const complete = assessmentQuestions.every((question) => hasAnswer(answers, question.id));
  if (complete) {
    state.adaptive = completeInitialAssessment(
      state.adaptive,
      answers,
      assessmentQuestions,
      exercises,
    );
    saveState(state);
    routeTo("/plan-ready");
    return;
  }
  saveState(state);
  const nextMissing = assessmentQuestions.findIndex((question) => !hasAnswer(answers, question.id));
  routeTo(`/skill-check/${nextMissing + 1}`);
}

function saveReassessmentAnswer(context, id, rawValue) {
  const { state, saveState, routeTo } = context;
  const questionIndex = reassessmentQuestions.findIndex((question) => question.id === id);
  const value = parseAnswer(rawValue);
  if (questionIndex === -1 || value === undefined) return;
  const answers = { ...state.adaptive.reassessment.answers, [id]: value };
  state.adaptive = {
    ...state.adaptive,
    reassessment: {
      answers,
      startedAt: state.adaptive.reassessment.startedAt || new Date().toISOString(),
    },
  };

  const complete = reassessmentQuestions.every((question) => hasAnswer(answers, question.id));
  if (complete) {
    const measured = calculateSkillLevels(answers, reassessmentQuestions);
    const skillLevels = { ...state.adaptive.skillLevels };
    for (const question of reassessmentQuestions) {
      if (answers[question.id] === 0 || answers[question.id] === 1 || answers[question.id] === 2) {
        skillLevels[question.category] = measured[question.category];
      }
    }
    state.adaptive = {
      ...state.adaptive,
      skillLevels,
      lastReassessmentAt: new Date().toISOString(),
      completedReassessment: { answers: { ...answers }, completedAt: new Date().toISOString() },
      reassessment: { answers: {}, startedAt: null },
    };
    saveState(state);
    routeTo("/progress");
    return;
  }
  saveState(state);
  const nextMissing = reassessmentQuestions.findIndex((question) => !hasAnswer(answers, question.id));
  routeTo(`/recheck/${nextMissing + 1}`);
}

function completeDailyStep(context, index) {
  const { state, access = { access_tier: "complimentary" }, saveState, routeTo } = context;
  const { date, plan } = ensureTodayPlan(state, saveState, access);
  const nextViewed = Math.max(Number(plan.viewedCount || 0), index);
  state.adaptive = {
    ...state.adaptive,
    dailyPlans: {
      ...state.adaptive.dailyPlans,
      [date]: { ...plan, viewedCount: nextViewed },
    },
  };
  saveState(state);
  routeTo(index < plan.items.length ? `/daily/${index + 1}` : "/daily-results/1");
}

function saveBatchOutcomes(context, selectedOutcomes) {
  const { state, access = { access_tier: "complimentary" }, saveState, routeTo } = context;
  const { date, plan } = ensureTodayPlan(state, saveState, access);
  if (!Array.isArray(selectedOutcomes) || selectedOutcomes.length !== plan.items.length) return false;

  const validOutcomes = new Set(["independent", "assisted", "unable", "refused"]);
  let adaptive = state.adaptive;
  const results = { ...(plan.results || {}) };

  for (let index = 0; index < plan.items.length; index += 1) {
    const item = plan.items[index];
    const exercise = getExerciseById(item.exerciseId);
    const selected = selectedOutcomes[index];
    const outcome = hasAnswer(results, item.exerciseId) ? results[item.exerciseId] : selected;
    if (!exercise || !validOutcomes.has(outcome)) return false;
    if (!hasAnswer(results, item.exerciseId)) {
      adaptive = recordExerciseOutcome(adaptive, exercise, outcome, date, exercises);
      results[item.exerciseId] = outcome;
    }
  }

  const currentPlan = adaptive.dailyPlans[date];
  adaptive = {
    ...adaptive,
    dailyPlans: {
      ...adaptive.dailyPlans,
      [date]: {
        ...currentPlan,
        results,
        viewedCount: plan.items.length,
      },
    },
  };
  adaptive = markDayCompleted(adaptive, date);
  if (hasFullAccess(access)) {
    adaptive = ensureDailyPlan(adaptive, exercises, shiftDateKey(date, 1)).adaptive;
  }

  state.adaptive = adaptive;
  saveState(state);
  routeTo("/daily-summary");
  return true;
}

export function handleAdaptiveClick(event, context) {
  const skillProgress = event.target.closest("[data-skill-progress]");
  if (skillProgress) {
    const category = skillProgress.dataset.skillProgress;
    toggleProgressCategory(category);
    context.render();
    return true;
  }

  const subscriptionPlan = event.target.closest("[data-subscription-plan]");
  if (subscriptionPlan) {
    const plan = SUBSCRIPTION_PLANS.find((item) => item.code === subscriptionPlan.dataset.subscriptionPlan);
    if (!plan) return true;
    localStorage.setItem("qadam.subscription.selection.v1", JSON.stringify({ code: plan.code, selectedAt: new Date().toISOString() }));
    window.history.replaceState({}, "", `/subscription?plan=${encodeURIComponent(plan.code)}`);
    context.render();
    return true;
  }

  const skill = event.target.closest("[data-skill-answer]");
  if (skill) {
    const [id, value] = skill.dataset.skillAnswer.split(":");
    saveInitialAnswer(context, id, value);
    return true;
  }

  const recheck = event.target.closest("[data-recheck-answer]");
  if (recheck) {
    const [id, value] = recheck.dataset.recheckAnswer.split(":");
    saveReassessmentAnswer(context, id, value);
    return true;
  }

  const dailyNext = event.target.closest("[data-daily-next]");
  if (dailyNext) {
    completeDailyStep(context, Number(dailyNext.dataset.dailyNext));
    return true;
  }

  const showBatchResults = event.target.closest("[data-show-batch-results]");
  if (showBatchResults) {
    const intro = document.querySelector("[data-batch-session-intro]");
    const results = document.querySelector("[data-batch-results]");
    if (intro) intro.hidden = true;
    if (results) {
      results.hidden = false;
      results.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return true;
  }

  const batchOutcome = event.target.closest("[data-batch-outcome]");
  if (batchOutcome) {
    const card = batchOutcome.closest("[data-batch-card]");
    if (!card || batchOutcome.disabled) return true;
    card.querySelectorAll("[data-batch-outcome]").forEach((button) => {
      const selected = button === batchOutcome;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    document.querySelector("[data-batch-error]")?.setAttribute("hidden", "");
    return true;
  }

  const saveBatch = event.target.closest("[data-save-batch-outcomes]");
  if (saveBatch) {
    const cards = [...document.querySelectorAll("[data-batch-card]")];
    const outcomes = cards.map((card) => {
      const selected = card.querySelector("[data-batch-outcome].selected");
      return selected?.dataset.batchOutcome.split(":")[1] || null;
    });
    if (outcomes.some((outcome) => !outcome) || !saveBatchOutcomes(context, outcomes)) {
      document.querySelector("[data-batch-error]")?.removeAttribute("hidden");
      return true;
    }
    saveBatch.disabled = true;
    return true;
  }

  const openPlan = event.target.closest("[data-open-plan-date]");
  if (openPlan) {
    const date = openPlan.dataset.openPlanDate;
    const plan = context.state.adaptive.dailyPlans[date];
    if (!plan) return true;
    const first = firstPlanEntry(context.state.adaptive);
    if (!hasFullAccess(context.access ?? { access_tier: "complimentary" }) && first?.date !== date) {
      context.routeTo("/subscription");
      return true;
    }
    context.state.adaptive = { ...context.state.adaptive, activePlanDate: date };
    context.saveState(context.state);
    context.routeTo(nextDailyRoute(plan));
    return true;
  }

  return handleLibraryClick(event, context);
}
