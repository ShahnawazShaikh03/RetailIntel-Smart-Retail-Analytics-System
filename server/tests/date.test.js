import assert from "node:assert/strict";
import test from "node:test";
import { parseDateOnly } from "../utils/date.js";

test("accepts valid UTC calendar dates", () => {
  assert.equal(parseDateOnly("2025-09-01").toISOString(), "2025-09-01T00:00:00.000Z");
});

test("rejects malformed and impossible calendar dates", () => {
  assert.equal(parseDateOnly("2025-2-01"), null);
  assert.equal(parseDateOnly("2025-02-30"), null);
  assert.equal(parseDateOnly("not-a-date"), null);
});
