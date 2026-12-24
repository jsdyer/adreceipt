import { allocate, group, sum } from "../web/model.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("Budget stays at 100 across extreme edits", () => {
  let v = [20, 20, 20, 20, 20];
  for (let j = 100; j >= 0; j--) {
    v = allocate(v, j % 5, j);
    assert.equal(v[j % 5], j);
    assert.equal(
      v.reduce((s, n) => s + n),
      100,
    );
    assert.ok(v.every((n) => n >= 0));
  }
});
test("Signed adjustments stay in the receipt", () => {
  const data = ["-0.13", "72.33"].map((n) => [0, 1, "Internet", 2, 3, 4, n]);
  assert.equal(sum(data), 7220);
  assert.deepEqual(group(data, 2), [["Internet", 7220]]);
});
