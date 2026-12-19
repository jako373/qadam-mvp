import test from "node:test";
import assert from "node:assert/strict";
import { SESSION_KEY, STATE_KEY } from "../src/lib/auth-client.js";
import { hydrateState } from "../src/lib/parent-sync.js";

const session = { user: { id: "parent-a" }, access_token: "fake" };

for (const scenario of ["success", "network failure", "account switch"]) {
  test(`parent history hydration: ${scenario}`, async (t) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const store = new Map([[SESSION_KEY, JSON.stringify(session)], [STATE_KEY, '{"language":"kk"}']]);
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true, value: { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) },
    });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, "localStorage", previous);
      else delete globalThis.localStorage;
    });
    t.mock.method(globalThis, "fetch", async url => {
      const table = new URL(url).pathname.split("/").pop();
      if (table === "children") return Response.json([{ id: "child-a", name: "Example" }]);
      if (table === "daily_plans" && scenario === "network failure") throw new Error("offline");
      if (table === "specialist_assessments" && scenario === "account switch") {
        store.set(SESSION_KEY, JSON.stringify({ user: { id: "parent-b" } }));
      }
      return Response.json([]);
    });
    await hydrateState(session);
    if (scenario === "success") {
      assert.equal(JSON.parse(store.get(STATE_KEY)).childProfile.name, "Example");
      assert.equal(store.get("qadam.child.id.parent-a"), "child-a");
    } else {
      assert.equal(store.get(STATE_KEY), '{"language":"kk"}');
      assert.equal(store.has("qadam.child.id.parent-a"), false);
      assert.equal(store.has("qadam.synced.attempts.parent-a"), false);
    }
  });
}
