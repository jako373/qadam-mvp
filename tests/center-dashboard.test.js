import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const paymentMigration = readFileSync(new URL("../supabase/migrations/20261115194103_center_monthly_payment_marks.sql", import.meta.url), "utf8");

const dashboard = readFileSync(new URL("../src/center-dashboard.js", import.meta.url), "utf8");
const students = readFileSync(new URL("../src/center/students.js", import.meta.url), "utf8");
const copy = readFileSync(new URL("../src/data/center-copy.js", import.meta.url), "utf8");
const functionCode = readFileSync(new URL("../supabase/functions/qadam-center-parent/index.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../supabase/migrations/20261105180000_expand_child_age_and_diagnosis_details.sql", import.meta.url), "utf8");

test("center registration derives age from a required birth date, without changing legacy records", () => {
  assert.match(students, /name="birth_date"/);
  assert.match(functionCode, /child\.birth_date/);
  assert.match(functionCode, /age: child\.birth_date \? childAge\(child\.birth_date\) : Number\(child\.age\)/);
  assert.match(functionCode, /body\.child\.birth_date && !hasGuardian/);
  assert.match(migration, /age between 2 and 18/);
});

test("new enrollment records guardian contact without changing parent login", () => {
  assert.match(students, /name="guardian_name"/);
  assert.match(students, /name="guardian_phone"/);
  assert.match(functionCode, /center_guardians/);
  assert.match(functionCode, /phone_e164/);
});

test("editing a legacy child is scoped to the assigned staff member", () => {
  assert.match(functionCode, /async function updateProfile/);
  assert.match(functionCode, /await canEditChild\(actor, centerId, childId\)/);
  assert.match(functionCode, /body\.action === "update_profile"/);
});

test("other diagnosis requires text and saves it separately", () => {
  assert.match(students, /data-diagnosis-details/);
  assert.match(dashboard, /details\.querySelector\("input"\)\.required = other/);
  assert.match(functionCode, /child\.diagnosis_details\.trim\(\)\.length >= 2/);
  assert.match(functionCode, /diagnosis_details: child\.diagnosis === "Басқа \/ Другое"/);
});

test("specialist may enroll individually; chosen groups remain scoped", () => {
  assert.doesNotMatch(functionCode, /Выберите свою группу/);
  assert.match(functionCode, /if \(groupId\)/);
  assert.match(functionCode, /center_group_specialists\?select=group_id/);
  assert.match(functionCode, /center_group_students/);
  assert.match(functionCode, /center_specialist_students/);
});

test("manual monthly payment marks are admin-only writes and preserve the financial ledger", () => {
  assert.match(paymentMigration, /create table public\.center_monthly_payment_marks/);
  assert.match(paymentMigration, /enable row level security/);
  assert.match(paymentMigration, /center_payment_marks_insert[\s\S]*private\.center_role\(center_id\)\) = 'admin'/);
  assert.match(paymentMigration, /center_payment_marks_update[\s\S]*private\.center_role\(center_id\)\) = 'admin'/);
  assert.match(dashboard, /state\.view === "payments" && admin\) return paymentsView\(\)/);
  assert.match(dashboard, /if \(!admin \|\| !state\.students\.some/);
  assert.match(dashboard, /center_monthly_payment_marks\?center_id=eq\./);
  assert.match(dashboard, /write\("center_monthly_payment_marks"/);
  assert.doesNotMatch(paymentMigration, /drop table|truncate table|delete from public\.center_tuition/);
});

test("child registration asks for name and optional surname before IIN", () => {
  assert.match(copy, /name: "Имя ребёнка", surname: "Фамилия ребёнка \(необязательно\)"/);
  assert.match(copy, /name: "Баланың аты", surname: "Баланың тегі \(міндетті емес\)"/);
  assert.match(students, /name="name"[^>]*required><\/label>.*name="surname".*name="iin"/);
  assert.match(dashboard, /child\.name = \[data\.get\("surname"\), data\.get\("name"\)\].*\.join\(" "\)/);
});

test("specialist cabinet has bilingual section buttons and localized assessment questions", () => {
  assert.match(dashboard, /data-language="kk"/);
  assert.match(dashboard, /data-language="ru"/);
  assert.match(dashboard, /data-view="\$\{view\}"/);
  assert.match(students, /question\[state\.language\]/);
});
