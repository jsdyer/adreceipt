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
