import { exercises, getExerciseById } from "../data/exercises.js";
import { renderExerciseIllustration } from "../exercise-illustrations.js";
import { completionStreak, isReassessmentDue, outcomeMessage, weeklySummary } from "../lib/progress-engine.js";
import { planDuration } from "../lib/recommendation-engine.js";
import { hasFullAccess } from "../lib/access-control.js";
import { labels, categoryCopy, exerciseCopy, progressHeader } from "./ui.js";
import { hasAnswer, planDayLabel, planHeading, readyPlanHeading, ensureTodayPlan, ensureTomorrowPlan, nextDailyRoute, formatPlanDate, planDateContext } from "./plans.js";
import { renderFreeLimitReached } from "./subscription.js";

function renderTomorrowPreview(context, date, plan) {
  const { state, escapeHtml, icon } = context;
  const ui = labels(state.language);
  const childName = state.childProfile?.name || ui.childProfile;
  const dayLabel = planDayLabel(state.adaptive, date, state.language);
  return `
    <section class="tomorrow-preview" aria-label="${escapeHtml(dayLabel)}">
      <header>
        ${icon("calendar-check-2", "tomorrow-icon")}
        <div>
          <span class="adaptive-eyebrow">${escapeHtml(dayLabel)} · ${escapeHtml(formatPlanDate(date, state.language))}</span>
          <h2>${escapeHtml(readyPlanHeading(childName, state.adaptive, date, state.language))}</h2>
          <p>${ui.tomorrowText}</p>
        </div>
      </header>
      <div class="tomorrow-list">
        ${plan.items.map((item, index) => {
          const exercise = getExerciseById(item.exerciseId);
          return `
            <div>
              <span>${index + 1}</span>
              <p><strong>${escapeHtml(exerciseCopy(exercise, state.language).title)}</strong><small>${escapeHtml(categoryCopy(exercise.category, state.language).title)} · ${ui.basedOnResult}</small></p>
            </div>
          `;
        }).join("")}
      </div>
      <div class="tomorrow-action">
        <button class="primary adaptive-primary" data-open-plan-date="${escapeHtml(date)}" type="button">
          ${icon("book-open")}<span>${ui.open}</span>
        </button>
      </div>
    </section>
  `;
}

function renderJourneyProgress(context, plan) {
  const { state, access = { access_tier: "complimentary" }, escapeHtml, icon } = context;
  const ui = labels(state.language);
  const completed = plan.items.filter((item) => hasAnswer(plan.results || {}, item.exerciseId)).length;
  const current = Math.min(completed, plan.items.length - 1);
  const full = hasFullAccess(access);
  const copy = state.language === "ru"
    ? { title: "Маршрут на сегодня", done: "шагов завершено", current: "Сейчас", next: "Дальше", free: "Первый день бесплатно", open: "Открыть снова" }
    : { title: "Бүгінгі бағыт", done: "қадам аяқталды", current: "Қазір", next: "Келесі", free: "Бірінші күн тегін", open: "Қайта ашу" };
  return `
    <section class="qadam-journey journey-progress-${completed}">
      <header>
        <div><span class="adaptive-eyebrow">${copy.title}</span><strong>${completed}/${plan.items.length} ${copy.done}</strong></div>
        ${full ? "" : `<span class="freemium-badge">${icon("gift")}<span>${copy.free}</span></span>`}
      </header>
      <div class="journey-rail" aria-label="${completed} ${ui.of} ${plan.items.length}"><i></i><b></b></div>
      <div class="journey-steps">
        ${plan.items.map((item, index) => {
          const exercise = getExerciseById(item.exerciseId);
          const isDone = hasAnswer(plan.results || {}, item.exerciseId);
          const isCurrent = !isDone && index === current;
          const route = isDone ? `/library/${item.exerciseId}` : isCurrent ? `/daily/${index + 1}` : "";
          return `
            <button class="journey-step ${isDone ? "completed" : isCurrent ? "current" : "upcoming"}" ${route ? `data-route="${route}"` : "disabled"} type="button">
              <span>${isDone ? icon("check") : index + 1}</span>
              <strong>${escapeHtml(exerciseCopy(exercise, state.language).title)}</strong>
              <small>${isDone ? copy.open : isCurrent ? copy.current : copy.next}</small>
            </button>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

export function renderToday(context) {
  const { state, access = { access_tier: "complimentary" }, pageShell, escapeHtml, saveState, icon } = context;
  const ui = labels(state.language);
  const { date, plan } = ensureTodayPlan(state, saveState, access);
  const summary = weeklySummary(state.adaptive);
  const streak = completionStreak(state.adaptive);
  const done = Boolean(plan.completedAt);
  const full = hasFullAccess(access);
  const tomorrow = done && full ? ensureTomorrowPlan(state, saveState, date) : null;
  const childName = state.childProfile?.name || ui.childProfile;
  const dayLabel = planDayLabel(state.adaptive, date, state.language);
  const dateContext = planDateContext(date, state.language);

  return pageShell(`
    <section class="adaptive-page-head">
      <div>
        <div class="plan-date-line">
          <span class="adaptive-eyebrow">${escapeHtml(dayLabel)}</span>
          <span class="plan-date-chip plan-date-${dateContext.kind}">
            ${icon("calendar-days")}
            <span>${escapeHtml(dateContext.label)} · ${escapeHtml(dateContext.formattedDate)}</span>
          </span>
        </div>
        <h1>${escapeHtml(planHeading(childName, state.adaptive, date, state.language, done))}</h1>
        <p>${done ? ui.doneTodayText : ui.planReason}</p>
      </div>
      <div class="today-streak" title="${escapeHtml(ui.streakHint)}"><strong>${streak}</strong><span>${ui.streak}</span></div>
    </section>

    ${isReassessmentDue(state.adaptive) ? `
      <section class="recheck-band">
        <div><strong>${ui.reassessment}</strong><p>${ui.reassessmentText}</p></div>
        <button class="secondary" data-route="/recheck/1" type="button">${icon("clipboard-check")}<span>${ui.startReassessment}</span></button>
      </section>
    ` : ""}

    ${renderJourneyProgress(context, plan)}

    <section class="today-action">
      <div><span>${ui.totalTime}</span><strong>${planDuration(plan, exercises)} ${ui.minutes}</strong></div>
      <button class="primary adaptive-primary" data-route="${done ? "/progress" : nextDailyRoute(plan)}" type="button">
        <span>${done ? ui.openProgress : plan.viewedCount ? ui.continue : ui.start}</span>${icon(done ? "chart-no-axes-column-increasing" : "arrow-right")}
      </button>
    </section>

    ${tomorrow ? renderTomorrowPreview(context, tomorrow.date, tomorrow.plan) : ""}
    ${done && !full ? renderFreeLimitReached(context) : ""}

    <section class="weekly-strip">
      <div><strong>${summary.completed}</strong><span>${ui.completedExercises}</span></div>
      <div><strong>${summary.newSkills}</strong><span>${ui.newSkills}</span></div>
    </section>
  `);
}

export function renderDailyExercise(context, index) {
  const { state, access = { access_tier: "complimentary" }, pageShell, escapeHtml, saveState, icon } = context;
  const ui = labels(state.language);
  const { date, plan } = ensureTodayPlan(state, saveState, access);
  const item = plan.items[index - 1];
  const exercise = item ? getExerciseById(item.exerciseId) : null;
  if (!exercise) return null;
  const copy = exerciseCopy(exercise, state.language);
  const category = categoryCopy(exercise.category, state.language);
  const adjustment = item.variant === "easier"
    ? [ui.easier, copy.easierVersion]
    : item.variant === "guided"
      ? [ui.parentTip, copy.parentTip]
      : item.variant === "progress"
        ? [ui.harder, copy.harderVersion]
        : item.variant === "alternative"
          ? [ui.parentTip, copy.parentTip]
          : null;
  const supportItems = [
    ["repeat-2", ui.repeatPlan, copy.repeatPlan],
    ["badge-check", ui.success, copy.successCriteria],
    ["sparkles", ui.whyUseful, copy.benefit],
    ["octagon-pause", ui.stopRule, copy.stopRule],
  ];

  return pageShell(
    `
      <section class="daily-exercise">
        ${progressHeader(index, 3, state.language)}
        <header class="lesson-heading">
          <span class="adaptive-eyebrow">${escapeHtml(planDayLabel(state.adaptive, date, state.language))} · ${escapeHtml(category.title)} · ${exercise.durationMinutes} ${ui.minutes}${item.isNew ? ` · ${ui.newExercise}` : ""}</span>
          <h1>${escapeHtml(copy.title)}</h1>
        </header>

        ${renderExerciseIllustration(exercise, state.language, escapeHtml)}

        ${adjustment ? `
          <section class="plan-adjustment">
            ${icon(item.variant === "easier" ? "corner-down-left" : item.variant === "progress" ? "trending-up" : "hand-heart")}
            <div><span>${escapeHtml(adjustment[0])}</span><strong>${escapeHtml(adjustment[1])}</strong></div>
          </section>
        ` : ""}

        <section class="parent-script">
          ${icon("message-circle", "instruction-icon")}
          <div><span>${ui.sayThis}</span><blockquote>${escapeHtml(copy.parentWords || copy.title)}</blockquote></div>
        </section>

        <details class="lesson-disclosure lesson-prep-disclosure">
          <summary>
            ${icon("package-open")}
            <span><strong>${ui.prepare}</strong><small>${escapeHtml(copy.materials.join(", ") || ui.noMaterials)}</small></span>
            ${icon("chevron-down", "disclosure-chevron")}
          </summary>
          <div class="lesson-disclosure-body"><p>${escapeHtml(copy.preparation || copy.steps[0])}</p></div>
        </details>

        <section class="three-steps">
          <h2>${ui.howTo}</h2>
          <ol>
            ${copy.steps.map((step) => `<li><span>${escapeHtml(step)}</span></li>`).join("")}
          </ol>
        </section>

        <button class="primary adaptive-primary full" data-daily-next="${index}" type="button">
          <span>${index < plan.items.length ? ui.reviewNext : ui.startOffline}</span>${icon(index < plan.items.length ? "arrow-right" : "heart-handshake")}
        </button>

        <section class="lesson-support" aria-label="${ui.helpIfNeeded}">
          <h2>${ui.helpIfNeeded}</h2>
          ${supportItems.map(([iconName, title, text]) => `
            <details class="lesson-disclosure">
              <summary>${icon(iconName)}<span><strong>${title}</strong></span>${icon("chevron-down", "disclosure-chevron")}</summary>
              <div class="lesson-disclosure-body"><p>${escapeHtml(text)}</p></div>
            </details>
          `).join("")}
        </section>
      </section>
    `,
    { nav: false },
  );
}

export function renderDailyResult(context) {
  const { state, access = { access_tier: "complimentary" }, pageShell, escapeHtml, saveState, icon } = context;
  const ui = labels(state.language);
  const { date, plan } = ensureTodayPlan(state, saveState, access);
  const outcomeButtons = [
    ["independent", ui.independent, "circle-check"],
    ["assisted", ui.assisted, "hand-helping"],
    ["unable", ui.unable, "circle-minus"],
    ["refused", ui.refused, "circle-pause"],
  ];

  return pageShell(
    `
      <section class="batch-outcome-page">
        ${progressHeader(3, 3, state.language)}

        <section class="batch-session-intro" data-batch-session-intro>
          <div class="batch-session-icon" aria-hidden="true">${icon("heart-handshake")}</div>
          <span class="adaptive-eyebrow">${ui.offlineEyebrow}</span>
          <h1>${ui.offlineTitle}</h1>
          <p class="adaptive-lead">${ui.offlineText}</p>
          <button class="primary adaptive-primary full" data-show-batch-results type="button">
            <span>${ui.exercisesFinished}</span>${icon("check")}
          </button>
        </section>

        <section class="batch-results" data-batch-results hidden>
          <header class="batch-results-heading">
            <span class="adaptive-eyebrow">${escapeHtml(planDayLabel(state.adaptive, date, state.language))}</span>
            <h1>${ui.batchResultTitle}</h1>
            <p class="adaptive-lead">${ui.batchResultText}</p>
          </header>

          <div class="batch-outcome-grid">
            ${plan.items.map((item, index) => {
              const exercise = getExerciseById(item.exerciseId);
              const copy = exerciseCopy(exercise, state.language);
              const savedOutcome = plan.results?.[item.exerciseId];
              return `
                <section class="batch-outcome-card" data-batch-card="${index + 1}">
                  <header>
                    <span>${index + 1}</span>
                    <div>
                      <small>${ui.chooseOutcome}</small>
                      <h2>${escapeHtml(copy.title)}</h2>
                    </div>
                  </header>
                  <div class="batch-outcome-options" role="group" aria-label="${escapeHtml(copy.title)}">
                    ${outcomeButtons.map(([value, title, iconName]) => `
                      <button
                        class="batch-outcome-button ${savedOutcome === value ? "selected" : ""}"
                        data-batch-outcome="${index + 1}:${value}"
                        aria-pressed="${savedOutcome === value ? "true" : "false"}"
                        ${savedOutcome ? "disabled" : ""}
                        type="button"
                      >${icon(iconName)}<span>${title}</span></button>
                    `).join("")}
                  </div>
                </section>
              `;
            }).join("")}
          </div>

          <p class="batch-error" data-batch-error hidden>${ui.allResultsRequired}</p>
          <button class="primary adaptive-primary full" data-save-batch-outcomes type="button">
            <span>${ui.saveAllResults}</span>${icon("check-check")}
          </button>
        </section>
      </section>
    `,
    { nav: false },
  );
}

export function renderDailySummary(context) {
  const { state, access = { access_tier: "complimentary" }, pageShell, escapeHtml, saveState, icon } = context;
  const ui = labels(state.language);
  const { date, plan } = ensureTodayPlan(state, saveState, access);
  const tomorrow = hasFullAccess(access) ? ensureTomorrowPlan(state, saveState, date) : null;
  return pageShell(
    `
      <section class="adaptive-center daily-summary">
        <div class="ready-mark" aria-hidden="true">${icon("check")}</div>
        <h1>${escapeHtml(planDayLabel(state.adaptive, date, state.language))} ${state.language === "ru" ? "завершён" : "аяқталды"}</h1>
        <p class="adaptive-lead">${ui.summaryText}</p>
        <div class="summary-results">
          ${plan.items.map((item) => {
            const exercise = getExerciseById(item.exerciseId);
            const outcome = plan.results[item.exerciseId];
            return `
              <div>
                <strong>${escapeHtml(exerciseCopy(exercise, state.language).title)}</strong>
                <span>${escapeHtml(outcomeMessage(outcome, state.language))}</span>
              </div>
            `;
          }).join("")}
        </div>
        ${tomorrow ? renderTomorrowPreview(context, tomorrow.date, tomorrow.plan) : renderFreeLimitReached(context)}
        <button class="primary adaptive-primary" data-route="/today" type="button">${icon("house")}<span>${ui.backToday}</span></button>
      </section>
    `,
    { nav: false },
  );
}
