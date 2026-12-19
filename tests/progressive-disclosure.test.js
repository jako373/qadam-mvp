import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const daily = readFileSync(new URL("../src/practice/daily.js", import.meta.url), "utf8");
const library = readFileSync(new URL("../src/practice/library.js", import.meta.url), "utf8");
const appSource = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const stylesSource = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("daily exercises keep the primary action before optional guidance", () => {
  const start = daily.indexOf("function renderDailyExercise");
  const end = daily.indexOf("function renderDailyResult");
  const dailySource = daily.slice(start, end);

  assert.match(dailySource, /<details class="lesson-disclosure lesson-prep-disclosure">/);
  assert.doesNotMatch(dailySource, /lesson-disclosure lesson-preparation/);
  assert.match(dailySource, /<section class="lesson-support"/);
  assert.ok(dailySource.indexOf('data-daily-next="${index}"') < dailySource.indexOf('<section class="lesson-support"'));
  assert.doesNotMatch(dailySource, /lesson-detail-grid/);
});

test("exercise details hide secondary explanations until requested", () => {
  const start = library.indexOf("function renderExerciseDetail");
  const end = library.indexOf("function handleLibraryClick");
  const detailSource = library.slice(start, end);

  assert.match(detailSource, /<section class="lesson-support detail-notes"/);
  assert.match(detailSource, /<details class="lesson-disclosure">/);
  assert.doesNotMatch(detailSource, /<article><strong>/);
});

test("optional child profile fields use progressive disclosure", () => {
  assert.match(appSource, /const hasComfortDetails = Boolean\(profile\.interests \|\| profile\.dislikes \|\| profile\.bestTime\)/);
  assert.match(appSource, /<details class="profile-form-section profile-comfort-section"/);
  assert.match(appSource, /optional: "Необязательно"/);
  assert.match(appSource, /optional: "Міндетті емес"/);
  assert.match(stylesSource, /\.profile-comfort-section > summary:focus-visible/);
});
