import { exerciseCategoryOrder } from "../data/exercise-localization.js";
import { exercises, getExerciseById } from "../data/exercises.js";
import { renderExerciseIllustration } from "../exercise-illustrations.js";
import { firstPlanEntry, freeExerciseIds, hasFullAccess } from "../lib/access-control.js";
import { escapeHtml } from "../lib/html.js";
import { labels, categoryCopy, categoryIconName, exerciseCopy } from "./ui.js";
import { ensureTodayPlan } from "./plans.js";
import { renderFreeLimitReached } from "./subscription.js";

const libraryFilter = {
  category: "",
  level: "all",
  search: "",
  favoritesOnly: false,
};

let illustrationLanguage = "kk";

function levelLabel(level, language) {
  const ui = labels(language);
  return [ui.levelOne, ui.levelTwo, ui.levelThree][Number(level) - 1] || ui.levelOne;
}

function renderLibraryCard(exercise, context) {
  const { state, escapeHtml, icon } = context;
  const ui = labels(state.language);
  const copy = exerciseCopy(exercise, state.language);
  const category = categoryCopy(exercise.category, state.language);
  const favorite = state.adaptive.favoriteExerciseIds.includes(exercise.id);
  const searchText = `${copy.title} ${category.title} ${copy.materials.join(" ")}`.toLocaleLowerCase(state.language);
  return `
    <article
      class="exercise-library-card"
      data-exercise-card
      data-exercise-id="${exercise.id}"
      data-category="${exercise.category}"
      data-level="${exercise.level}"
      data-search="${escapeHtml(searchText)}"
      data-is-favorite="${favorite ? "true" : "false"}"
      hidden
    >
      <div class="exercise-illustration compact illustration-skeleton" data-illustration-mount aria-hidden="true"></div>
      <div class="library-card-copy">
        <span>${escapeHtml(category.title)} · ${escapeHtml(levelLabel(exercise.level, state.language))}</span>
        <h3>${escapeHtml(copy.title)}</h3>
      </div>
      <div class="library-card-actions">
        <button
          class="favorite-button ${favorite ? "active" : ""}"
          data-favorite="${exercise.id}"
          type="button"
          aria-label="${favorite ? ui.favoriteRemove : ui.favoriteAdd}"
          title="${favorite ? ui.favoriteRemove : ui.favoriteAdd}"
        >${icon("heart")}</button>
        <button class="secondary compact" data-route="/library/${exercise.id}" type="button">${icon("arrow-up-right")}<span>${ui.open}</span></button>
      </div>
    </article>
  `;
}

export function renderLibrary(context) {
  const { state, access = { access_tier: "complimentary" }, pageShell, escapeHtml, saveState, icon } = context;
  const ui = labels(state.language);
  illustrationLanguage = state.language;
  if (!hasFullAccess(access)) {
    ensureTodayPlan(state, saveState, access);
    libraryFilter.category = "";
    libraryFilter.level = "all";
    libraryFilter.search = "";
    libraryFilter.favoritesOnly = false;
    const first = firstPlanEntry(state.adaptive);
    const unlocked = freeExerciseIds(state.adaptive).map((id) => getExerciseById(id)).filter(Boolean);
    const free = state.language === "ru"
      ? { eyebrow: "Freemium", title: "Три упражнения первого дня", text: "Они останутся доступны для повторения. Подписка откроет новые ежедневные планы и всю библиотеку.", cta: "Открыть подписку", note: "Ваш бесплатный доступ" }
      : { eyebrow: "Freemium", title: "Бірінші күннің үш жаттығуы", text: "Оларды кейін де қайталай аласыз. Жазылым жаңа күнделікті жоспарлар мен барлық кітапхананы ашады.", cta: "Жазылымды ашу", note: "Сіздің тегін қолжетімділігіңіз" };
    return pageShell(`
      <section class="adaptive-page-head library-head">
        <div><span class="adaptive-eyebrow">${free.eyebrow}</span><h1>${free.title}</h1><p>${free.text}</p></div>
        <button class="primary" data-route="/subscription" type="button">${icon("sparkles")}<span>${free.cta}</span></button>
      </section>
      <section class="free-library-note">${icon("unlock")}<div><strong>${free.note}</strong><span>3/3</span></div></section>
      <section class="library-results free-library-results" data-library-results hidden>
        ${unlocked.map((exercise) => renderLibraryCard(exercise, context)).join("")}
      </section>
      ${first?.plan?.completedAt ? renderFreeLimitReached(context) : `<section class="free-library-upsell">${icon("lock-keyhole")}<div><strong>${free.cta}</strong><p>${free.text}</p></div><button class="secondary" data-route="/subscription" type="button">${free.cta}</button></section>`}
    `);
  }
  return pageShell(`
    <section class="adaptive-page-head library-head">
      <div><span class="adaptive-eyebrow">${ui.library}</span><h1>${ui.allExercises}</h1><p>${ui.libraryIntro}</p></div>
      <button class="secondary" data-library-favorites type="button">${icon("heart")}<span>${ui.favorites}</span></button>
    </section>

    <section class="library-tools">
      <label class="library-search">
        <span>${ui.search}</span>
        <input data-library-search type="search" value="${escapeHtml(libraryFilter.search)}" placeholder="${ui.searchPlaceholder}" />
      </label>
      <label>
        <span>${ui.level}</span>
        <select data-library-level>
          <option value="all">${ui.allLevels}</option>
          ${[1, 2, 3].map((level) => `<option value="${level}" ${libraryFilter.level === String(level) ? "selected" : ""}>${levelLabel(level, state.language)}</option>`).join("")}
        </select>
      </label>
    </section>

    <section class="category-grid" aria-label="${ui.chooseDirection}">
      ${exerciseCategoryOrder.map((category) => {
        const copy = categoryCopy(category, state.language);
        return `
          <button class="category-button ${libraryFilter.category === category ? "active" : ""}" data-library-category="${category}" type="button">
            ${icon(categoryIconName(category), "category-icon")}<strong>${escapeHtml(copy.title)}</strong>${icon("chevron-right", "category-chevron")}
          </button>
        `;
      }).join("")}
    </section>

    <section class="library-results" data-library-results hidden>
      ${exercises.map((exercise) => renderLibraryCard(exercise, context)).join("")}
      <p class="library-empty" data-library-empty hidden>${ui.noResults}</p>
    </section>
  `);
}

export function renderExerciseDetail(context, exerciseId) {
  const { state, pageShell, escapeHtml, icon } = context;
  const ui = labels(state.language);
  const exercise = getExerciseById(exerciseId);
  if (!exercise) return null;
  const copy = exerciseCopy(exercise, state.language);
  const category = categoryCopy(exercise.category, state.language);
  const favorite = state.adaptive.favoriteExerciseIds.includes(exercise.id);
  const supportItems = [
    ["repeat-2", ui.repeatPlan, copy.repeatPlan],
    ["badge-check", ui.success, copy.successCriteria],
    ["corner-down-left", ui.easier, copy.easierVersion],
    ["trending-up", ui.harder, copy.harderVersion],
    ["sparkles", ui.whyUseful, copy.benefit],
    ["octagon-pause", ui.stopRule, copy.stopRule],
  ];

  return pageShell(`
    <section class="exercise-detail">
      <button class="text-back" data-route="/library" type="button">${icon("arrow-left")}<span>${ui.close}</span></button>
      <div class="exercise-detail-head">
        <div><span class="adaptive-eyebrow">${escapeHtml(category.title)} · ${levelLabel(exercise.level, state.language)}</span><h1>${escapeHtml(copy.title)}</h1></div>
        <button class="favorite-button ${favorite ? "active" : ""}" data-favorite="${exercise.id}" type="button" aria-label="${favorite ? ui.favoriteRemove : ui.favoriteAdd}">${icon("heart")}</button>
      </div>
      ${renderExerciseIllustration(exercise, state.language, escapeHtml)}
      <div class="exercise-facts">
        <div><span>${ui.duration}</span><strong>${exercise.durationMinutes} ${ui.minutes}</strong></div>
        <div><span>${ui.needed}</span><strong>${escapeHtml(copy.materials.join(", ") || ui.noMaterials)}</strong></div>
      </div>
      <section class="parent-script detail-parent-script">${icon("message-circle", "instruction-icon")}<div><span>${ui.sayThis}</span><blockquote>${escapeHtml(copy.parentWords)}</blockquote></div></section>
      <section class="three-steps detail-steps"><h2>${ui.howTo}</h2><ol>${copy.steps.map((step) => `<li><span>${escapeHtml(step)}</span></li>`).join("")}</ol></section>
      <section class="lesson-support detail-notes" aria-label="${ui.helpIfNeeded}">
        <h2>${ui.helpIfNeeded}</h2>
        ${supportItems.map(([iconName, title, text]) => `
          <details class="lesson-disclosure">
            <summary>${icon(iconName)}<span><strong>${title}</strong></span>${icon("chevron-down", "disclosure-chevron")}</summary>
            <div class="lesson-disclosure-body"><p>${escapeHtml(text)}</p></div>
          </details>
        `).join("")}
      </section>
    </section>
  `);
}

export function handleLibraryClick(event, context) {
  const category = event.target.closest("[data-library-category]");
  if (category) {
    libraryFilter.category =
      libraryFilter.category === category.dataset.libraryCategory
        ? ""
        : category.dataset.libraryCategory;
    libraryFilter.favoritesOnly = false;
    context.render();
    return true;
  }

  if (event.target.closest("[data-library-favorites]")) {
    libraryFilter.favoritesOnly = !libraryFilter.favoritesOnly;
    libraryFilter.category = "";
    context.render();
    return true;
  }

  const favorite = event.target.closest("[data-favorite]");
  if (favorite) {
    const id = favorite.dataset.favorite;
    const current = new Set(context.state.adaptive.favoriteExerciseIds);
    if (current.has(id)) current.delete(id);
    else current.add(id);
    context.state.adaptive = {
      ...context.state.adaptive,
      favoriteExerciseIds: [...current],
    };
    context.saveState(context.state);
    context.render();
    return true;
  }

  return false;
}

export function applyLibraryFilters() {
  const cards = [...document.querySelectorAll("[data-exercise-card]")];
  if (!cards.length) return false;
  const search = libraryFilter.search.trim().toLocaleLowerCase();
  const hasFilter = Boolean(
    libraryFilter.category ||
    libraryFilter.favoritesOnly ||
    search ||
    libraryFilter.level !== "all",
  );
  let visible = 0;
  for (const card of cards) {
    const matches =
      (!libraryFilter.category || card.dataset.category === libraryFilter.category) &&
      (libraryFilter.level === "all" || card.dataset.level === libraryFilter.level) &&
      (!libraryFilter.favoritesOnly || card.dataset.isFavorite === "true") &&
      (!search || card.dataset.search.includes(search));
    card.hidden = !hasFilter || !matches;
    if (hasFilter && matches) {
      visible += 1;
      const mount = card.querySelector("[data-illustration-mount]");
      const exercise = mount ? getExerciseById(card.dataset.exerciseId) : null;
      if (mount && exercise) mount.outerHTML = renderExerciseIllustration(exercise, illustrationLanguage, escapeHtml, true);
    }
  }
  const results = document.querySelector("[data-library-results]");
  const empty = document.querySelector("[data-library-empty]");
  if (results) results.hidden = !hasFilter;
  if (empty) empty.hidden = !hasFilter || visible > 0;
  return true;
}

export function handleAdaptiveInput(event) {
  const search = event.target.closest("[data-library-search]");
  if (search) {
    libraryFilter.search = search.value;
    applyLibraryFilters();
    return true;
  }
  const level = event.target.closest("[data-library-level]");
  if (level) {
    libraryFilter.level = level.value;
    applyLibraryFilters();
    return true;
  }
  return false;
}
