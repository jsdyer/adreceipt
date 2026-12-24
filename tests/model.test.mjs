import {
  allocate,
  group,
  sum,
  receipt,
  difference,
  reversals,
  playOrder,
  csvText,
} from "../web/model.mjs";
import { readFileSync } from "node:fs";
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
const { rows, fields, game } = JSON.parse(
  readFileSync(new URL("../web/series.json", import.meta.url), "utf-8"),
);
const distinct = (i) => [...new Set(rows.map((r) => r[i]))].sort();
const years = distinct(0);
const cats = distinct(2);
test("A smaller amount with a larger share, preserving adjustments", () => {
  const a = receipt(rows, "2021-2022", "Internet");
  const b = receipt(rows, "2022-2023", "Internet");
  assert.deepEqual([a.total, b.total], [12065745476, 6730086198]);
  assert.deepEqual([a.amount, b.amount], [6405257047, 4807756276]);
  assert.deepEqual([a.entries.length, b.entries.length], [228, 263]);
  assert.deepEqual(
    [a.share, b.share].map((n) => n.toFixed(2)),
    ["53.09", "71.44"],
  );
  assert.equal(difference(a, b, "amount"), -1597500771);
  assert.equal(difference(a, b, "share").toFixed(2), "18.35");
  assert.equal(sum(b.entries.filter((r) => r[9] === 1747)), -13);
  assert.equal(difference(b, a, "amount"), 1597500771);
});
test("Missing, zero and signed media lines have different meanings", () => {
  const sample = ["-3.76", "3.76", "0.00"].map((n, i) => [
    "sample",
    1,
    String(i),
    3,
    4,
    5,
    n,
  ]);
  const r = receipt(sample, "sample", "0"),
    zero = receipt(sample, "sample", "2");
  const empty = receipt(sample, "sample", "Other");
  assert.equal(r.amount, -376);
  assert.equal(zero.amount, 0);
  assert.equal(zero.share, null);
  assert.equal(empty.amount, null);
  assert.equal(empty.total, 0);
  assert.equal(receipt(sample, "earlier", "0").total, null);
  assert.equal(difference(r, empty, "amount"), null);
  assert.equal(difference(r, zero, "amount"), 376);
  const added = [...sample, ["sample", 1, "TV", 3, 4, 5, "10.00"]];
  assert.equal(receipt(added, "sample", "2").share, 0);
  assert.equal(receipt(added, "sample", "Other").share, null);
  assert.equal(receipt(added, "sample", "0").share, -37.6);
});
test("Question deck uses only distinct pairs, with the shared pair first", () => {
  const deck = playOrder(rows, years, cats, game.first, Infinity, () => 0.6);
  const key = ([a, b]) => [a.year, b.year, a.category].join("/");
  assert.equal(deck.length, 105);
  assert.equal(new Set(deck.map(key)).size, deck.length);
  assert.equal(key(deck[0]), game.first.join("/"));
  const [a, b, c] = game.first;
  const flipped = playOrder(rows, years, cats, [b, a, c], game.rounds);
  assert.equal(key(flipped[0]), [b, a, c].join("/"));
  assert.equal(flipped.length, game.rounds);
  const reverse = reversals(rows, years, cats);
  assert.equal(reverse.length, 32);
  assert.ok(
    reverse.every(
      ([a, b]) => difference(a, b, "amount") * difference(a, b, "share") < 0,
    ),
  );
  const extra = ["2024-2025", "new", "New medium", 3, 4, 5, "10.10"];
  const extraPair = [
    extra,
    ["2022-2023", "new", "New medium", 3, 4, 5, "9.96"],
  ];
  assert.equal(
    playOrder(
      [...rows, ...extraPair],
      [...years, "2024-2025"],
      [...cats, "New medium"],
      null,
      Infinity,
    ).length,
    106,
  );
  assert.equal(playOrder([], years, cats, null, 5).length, 0);
});
test("Filtered downloads retain record identifiers and quote string fields", () => {
  const subset = rows.filter((r) => r[9] === 1747);
  assert.equal(csvText(fields, subset).split("\r\n").length, 3);
  assert.match(csvText(fields, subset), /"-0.13".*"1747"/);
  assert.equal(
    csvText(["Name"], [['Department "A", BC']]),
    '"Name"\r\n"Department ""A"", BC"\r\n',
  );
});
