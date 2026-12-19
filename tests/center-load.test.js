import assert from "node:assert/strict";
import test from "node:test";
import { loadCenterData } from "../src/center/load.js";

const scope = { centerId: "center-a", userId: "staff-a", paymentMonth: "2026-11" };

for (const admin of [true, false]) {
  test(`center snapshot scopes assignments and financial detail (admin: ${admin})`, async () => {
    const paths = new Map();
    const result = await loadCenterData({ ...scope, admin, request: async path => {
      const [table, query] = path.split("?");
      const params = new URLSearchParams(query);
      paths.set(table, params);
      if (table === "center_students" && params.get("offset") === "0") return [{ child_id: "child-a" }];
      return [];
    } });
    assert.equal(paths.get("children").get("id"), "in.(child-a)");
    assert.equal(paths.get("center_students").get("center_id"), "eq.center-a");
    assert.equal(paths.get("center_specialist_students").get("specialist_id"), admin ? null : "eq.staff-a");
    assert.equal(paths.get("center_monthly_payment_marks").get("period_month"), "eq.2026-11-01");
    assert.equal(paths.has("center_tuition_events"), admin);
    assert.equal(paths.has("center_tuition_charges"), admin);
    assert.deepEqual(result.students, []);
  });
}

test("a partial center response is not returned as a complete snapshot", async () => {
  const request = async path => {
    if (path.startsWith("center_sessions?")) throw new Error("offline");
    return [];
  };
  await assert.rejects(loadCenterData({ ...scope, admin: true, request }), /offline/);
});
