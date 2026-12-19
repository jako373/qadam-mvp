import { canonicalExerciseHistory, exerciseProgressFromHistory } from "./progress-engine.js";
import { exerciseCategoryOrder } from "../data/exercise-localization.js";
import { STATE_KEY, dataRequest, getSession, readJson, readSession } from "./auth-client.js";

async function upsert(table, rows, conflict, session) {
  if (!rows?.length) return [];
  return dataRequest(`${table}?on_conflict=${encodeURIComponent(conflict)}`, session, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(rows),
  });
}

export async function hydrateState(session) {
  if (!session?.user?.id) return;
  const uid = session.user.id;
  const [profiles, children] = await Promise.all([
    dataRequest(`profiles?select=preferred_language&id=eq.${uid}&limit=1`, session),
    dataRequest(`children?select=*&parent_id=eq.${uid}&order=created_at.asc&limit=1`, session),
  ]).catch(() => [[], []]);
  const child = children?.[0];
  if (!child) return;
  const childId = child.id;
  const records = await Promise.all([
    dataRequest(`skill_assessments?select=*&child_id=eq.${childId}&order=completed_at.desc&limit=4`, session),
    dataRequest(`child_skill_levels?select=*&child_id=eq.${childId}`, session),
    dataRequest(`child_exercise_progress?select=*&child_id=eq.${childId}`, session),
    dataRequest(`daily_plans?select=*&child_id=eq.${childId}&order=plan_date.asc`, session),
    dataRequest(`exercise_attempts?select=*&child_id=eq.${childId}&order=created_at.asc&limit=500`, session),
  ]).catch(() => null);
  // A failed request is not an empty history. Keep the last complete local snapshot.
  if (!records) return;
  const [assessments, levels, progress, plans, attempts] = records;
  const specialistAssessments = await dataRequest(`specialist_assessments?select=skill_levels,completed_at,specialist_name&child_id=eq.${childId}&order=completed_at.desc&limit=10`, session).catch(() => []);
  if (readSession()?.user?.id !== uid) return;
  const saved = readJson(STATE_KEY, {});
  const adaptive = saved.adaptive && typeof saved.adaptive === "object" ? saved.adaptive : {};
  const initial = assessments.find((item) => item.assessment_type === "initial");
  const skillLevels = { ...(adaptive.skillLevels || {}) };
  for (const category of exerciseCategoryOrder) skillLevels[category] = 1;
  for (const item of levels) skillLevels[item.category] = Number(item.level);
  const dailyPlans = Object.fromEntries(plans.map((item) => [item.plan_date, {
    date: item.plan_date,
    basedOnDate: item.based_on_date || null,
    items: item.items,
    results: item.results || {},
    viewedCount: item.viewed_count || 0,
    completedAt: item.completed_at || null,
  }]));
  const knownExerciseIds = new Set([
    ...progress.map((item) => item.exercise_id),
    ...plans.flatMap((plan) => (plan.items || []).map((item) => item.exerciseId)),
  ]);
  const exerciseHistory = canonicalExerciseHistory(plans, attempts);
  const exerciseProgress = exerciseProgressFromHistory(exerciseHistory, [...knownExerciseIds]);
  const next = {
    language: profiles?.[0]?.preferred_language === "ru" ? "ru" : (saved.language === "ru" ? "ru" : "kk"),
    childProfile: {
      name: child.name, age: child.age, diagnosis: child.diagnosis, homeLanguage: child.home_language,
      meaningfulWords: child.meaningful_words, interests: child.interests || "", dislikes: child.dislikes || "", bestTime: child.best_time || "",
    },
    progress: { onboardingCompleted: true },
    specialistAssessments,
    adaptive: {
      ...adaptive,
      initialAssessment: initial ? { answers: initial.answers || {}, completedAt: initial.completed_at } : (adaptive.initialAssessment || { answers: {}, completedAt: null }),
      skillLevels,
      exerciseProgress,
      exerciseHistory,
      introducedExerciseIds: [...knownExerciseIds],
      favoriteExerciseIds: progress.filter((item) => item.is_favorite).map((item) => item.exercise_id),
      dailyPlans,
      completedDates: plans.filter((item) => item.completed_at).map((item) => item.plan_date).sort(),
    },
  };
  localStorage.setItem(`qadam.child.id.${uid}`, childId);
  localStorage.setItem(STATE_KEY, JSON.stringify(next));
  localStorage.setItem(`qadam.synced.attempts.${uid}`, JSON.stringify(attempts.map((item) => item.created_at)));
}

export async function syncState(state, expectedOwner) {
  const session = await getSession();
  if (!session?.user?.id) return;
  const uid = session.user.id;
  if (uid !== expectedOwner) return;
  await upsert("profiles", [{ id: uid, preferred_language: state.language === "ru" ? "ru" : "kk" }], "id", session);
  const profile = state.childProfile;
  if (!profile || !state.progress?.onboardingCompleted) return;
  let childId = localStorage.getItem(`qadam.child.id.${uid}`);
  if (!childId) { childId = crypto.randomUUID(); localStorage.setItem(`qadam.child.id.${uid}`, childId); }
  await upsert("children", [{
    id: childId, parent_id: uid, name: profile.name, age: Number(profile.age), diagnosis: profile.diagnosis,
    home_language: profile.homeLanguage, meaningful_words: profile.meaningfulWords, interests: profile.interests || null,
    dislikes: profile.dislikes || null, best_time: profile.bestTime || null,
  }], "id", session);
  const adaptive = state.adaptive || {};
  const levelRows = exerciseCategoryOrder.map((category) => ({ parent_id: uid, child_id: childId, category, level: Number(adaptive.skillLevels?.[category] || 1) }));
  await upsert("child_skill_levels", levelRows, "child_id,category", session);
  const favorites = new Set(adaptive.favoriteExerciseIds || []);
  const progressIds = new Set([...Object.keys(adaptive.exerciseProgress || {}), ...favorites]);
  const progressRows = [...progressIds].map((exerciseId) => {
    const item = adaptive.exerciseProgress?.[exerciseId] || {};
    return { parent_id: uid, child_id: childId, exercise_id: exerciseId, independent_count: Number(item.independentCount || 0), unable_streak: Number(item.unableStreak || 0), attempts: Number(item.attempts || 0), last_outcome: item.lastOutcome || null, last_attempted_on: item.lastDate || null, is_favorite: favorites.has(exerciseId) };
  });
  await upsert("child_exercise_progress", progressRows, "child_id,exercise_id", session);
  const planRows = Object.entries(adaptive.dailyPlans || {}).filter(([, plan]) => Array.isArray(plan.items) && plan.items.length === 3).map(([date, plan]) => ({
    parent_id: uid, child_id: childId, plan_date: date, based_on_date: plan.basedOnDate || null, items: plan.items,
    results: plan.results || {}, viewed_count: Number(plan.viewedCount || 0), completed_at: plan.completedAt || null,
  }));
  await upsert("daily_plans", planRows, "child_id,plan_date", session);
  const assessmentAt = adaptive.initialAssessment?.completedAt;
  const assessmentKey = `qadam.synced.assessment.${uid}`;
  if (assessmentAt && localStorage.getItem(assessmentKey) !== assessmentAt) {
    await dataRequest("skill_assessments", session, { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ parent_id: uid, child_id: childId, assessment_type: "initial", answers: adaptive.initialAssessment.answers || {}, skill_levels: adaptive.skillLevels || {}, completed_at: assessmentAt }) });
    localStorage.setItem(assessmentKey, assessmentAt);
  }
  const syncedKey = `qadam.synced.attempts.${uid}`;
  const synced = new Set(readJson(syncedKey, []));
  const newHistory = (adaptive.exerciseHistory || []).filter((item) => item.at && !synced.has(item.at));
  if (newHistory.length) {
    const attempts = newHistory.map((item) => ({ parent_id: uid, child_id: childId, exercise_id: item.exerciseId, category: item.category, exercise_level: Number(item.level || 1), outcome: item.outcome, score: item.outcome === "refused" ? null : item.score, attempted_on: item.date, created_at: item.at }));
    await dataRequest("exercise_attempts", session, { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(attempts) });
    localStorage.setItem(syncedKey, JSON.stringify([...synced, ...newHistory.map((item) => item.at)].slice(-500)));
  }
}
