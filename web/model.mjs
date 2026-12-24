export function allocate(budget, index, amount) {
  const left = 100 - amount;
  const rest = 100 - budget[index];
  let total = 0,
    assigned = 0;
  return budget.map((v, i) => {
    if (i === index) return amount;
    total += rest ? v : 1;
    const target = Math.round((left * total) / (rest || budget.length - 1));
    const n = target - assigned;
    assigned = target;
    return n;
  });
}
export const cents = (r) => Math.round(Number(r[6]) * 100);
export const sum = (rows) => rows.reduce((s, r) => s + cents(r), 0);
export function group(rows, k) {
  const out = new Map();
  for (const r of rows) out.set(r[k], (out.get(r[k]) || 0) + cents(r));
  return [...out].sort((a, b) => b[1] - a[1]);
}

// All dollar arithmetic uses signed cents. Missing lines are distinct from a
// reported zero. A split of a non-positive total has no useful denominator.
export function receipt(rows, year, category) {
  const all = rows.filter((r) => r[0] === year);
  const entries = all.filter((r) => r[2] === category);
  const total = all.length ? sum(all) : null;
  const amount = entries.length ? sum(entries) : null;
  const share = total > 0 && amount != null ? (100 * amount) / total : null;
  return { year, category, all, entries, total, amount, share };
}

export function difference(a, b, key) {
  return a[key] == null || b[key] == null ? null : b[key] - a[key];
}

export function playOrder(
  rows,
  years,
  categories,
  first,
  limit,
  random = Math.random,
) {
  const deck = [];
  for (const c of categories) {
    const receipts = years.map((y) => receipt(rows, y, c));
    for (const [i, a] of receipts.entries()) {
      for (const b of receipts.slice(i + 1)) {
        if (
          a.amount > 0 &&
          b.amount > 0 &&
          a.amount !== b.amount &&
          a.share > 0 &&
          b.share > 0 &&
          a.share <= 100 &&
          b.share <= 100
        ) {
          deck.push([a, b]);
        }
      }
    }
  }
  const preferred = !first
    ? -1
    : deck.findIndex(
        ([a, b]) =>
          a.category === first[2] &&
          [a.year, b.year].includes(first[0]) &&
          [a.year, b.year].includes(first[1]) &&
          first[0] !== first[1],
      );
  let start;
  if (preferred >= 0) {
    [start] = deck.splice(preferred, 1);
    if (start[0].year !== first[0]) start.reverse();
  }
  for (let n = deck.length - 1; n > 0; --n) {
    const other = Math.floor(random() * (n + 1));
    [deck[n], deck[other]] = [deck[other], deck[n]];
  }
  return (start ? [start, ...deck] : deck).slice(0, limit);
}

// Pair order is chronological for discovery, even after swapping the display.
export function reversals(rows, years, categories) {
  return playOrder(rows, years, categories, null, Infinity).filter(([a, b]) => {
    const change = difference(a, b, "share");
    return Math.abs(change) >= 0.01 && difference(a, b, "amount") * change < 0;
  });
}

export function csvText(fields, rows) {
  const encode = (cell) => '"' + String(cell).replaceAll('"', '""') + '"';
  return (
    [fields, ...rows].map((r) => r.map(encode).join(",")).join("\r\n") + "\r\n"
  );
}
