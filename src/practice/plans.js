import { exercises } from "../data/exercises.js";
import { shiftDateKey, todayKey } from "../lib/adaptive-state.js";
import { ensureDailyPlan } from "../lib/recommendation-engine.js";
import { firstPlanEntry, hasFullAccess } from "../lib/access-control.js";

export function hasAnswer(answers, id) {
  return Object.hasOwn(answers, id);
}

export function planDayNumber(adaptive, date) {
  return adaptive.completedDates.filter((completedDate) => completedDate < date).length + 1;
}

export function planDayLabel(adaptive, date, language) {
  const number = planDayNumber(adaptive, date);
  return language === "ru" ? `День ${number}` : `${number}-күн`;
}

export function planHeading(childName, adaptive, date, language, completed = false) {
  const number = planDayNumber(adaptive, date);
  if (language === "ru") {
    return completed
      ? `${childName}: день ${number} завершён`
      : `${childName}: день ${number} · 3 упражнения`;
  }
  return completed
    ? `${childName}: ${number}-күн аяқталды`
    : `${childName}: ${number}-күн · 3 жаттығу`;
}

export function readyPlanHeading(childName, adaptive, date, language) {
  const number = planDayNumber(adaptive, date);
  return language === "ru"
    ? `${childName}: план на день ${number} готов`
    : `${childName}: ${number}-күн жоспары дайын`;
}

export function activePlanDate(state) {
  const today = todayKey();
  const activeDate = state.adaptive.activePlanDate;
  const activePlan = activeDate ? state.adaptive.dailyPlans[activeDate] : null;
  if (activePlan && (!activePlan.completedAt || activeDate >= today)) return activeDate;
  return today;
}

function ensurePlanForDate(state, saveState, date) {
  const result = ensureDailyPlan(state.adaptive, exercises, date);
  if (result.adaptive !== state.adaptive) {
    state.adaptive = result.adaptive;
    saveState(state);
  }
  return { date, plan: result.plan };
}

export function ensureTodayPlan(state, saveState, access = { access_tier: "complimentary" }) {
  if (!hasFullAccess(access)) {
    const first = firstPlanEntry(state.adaptive);
    if (first) {
      if (state.adaptive.activePlanDate !== first.date) {
        state.adaptive = { ...state.adaptive, activePlanDate: first.date };
        saveState(state);
      }
      return first;
    }
  }
  const date = activePlanDate(state);
  const result = ensurePlanForDate(state, saveState, date);
  if (state.adaptive.activePlanDate !== date) {
    state.adaptive = { ...state.adaptive, activePlanDate: date };
    saveState(state);
  }
  return result;
}

export function ensureTomorrowPlan(state, saveState, date = activePlanDate(state)) {
  return ensurePlanForDate(state, saveState, shiftDateKey(date, 1));
}

export function nextDailyRoute(plan) {
  if (plan.completedAt) return "/daily-summary";
  const unanswered = plan.items.findIndex((item) => !hasAnswer(plan.results || {}, item.exerciseId));
  if (unanswered === -1) return "/daily-summary";
  const viewed = Math.min(Number(plan.viewedCount || 0), plan.items.length);
  return viewed < plan.items.length
    ? `/daily/${viewed + 1}`
    : "/daily-results/1";
}

export function formatPlanDate(dateKey, language) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const calendar = language === "ru"
    ? {
        months: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
        weekdays: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
      }
    : {
        months: ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"],
        weekdays: ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"],
      };
  return `${day} ${calendar.months[month - 1]}, ${calendar.weekdays[date.getDay()]}`;
}

export function planDateContext(dateKey, language, currentDateKey = todayKey()) {
  const kind = dateKey === currentDateKey ? "today" : dateKey > currentDateKey ? "future" : "past";
  const contextLabels = language === "ru"
    ? { today: "Сегодня", future: "Будущий план", past: "Прошедший план" }
    : { today: "Бүгін", future: "Алдағы жоспар", past: "Өткен жоспар" };
  return {
    kind,
    label: contextLabels[kind],
    formattedDate: formatPlanDate(dateKey, language),
  };
}
