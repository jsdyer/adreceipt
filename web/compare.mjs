import { $, el, action, put, fmt, param, params, save, select } from "./ui.mjs";
import { receipt, difference, group, playOrder, reversals } from "./model.mjs";
import { dollar, fy, proof } from "./evidence.mjs";

const per100 = (n) => (n == null ? "—" : dollar(n * 100));
const sales = (n) => (n == null ? "No rows" : dollar(n));
const compact = (n) =>
  Math.abs(n) >= 1e8
    ? (n < 0 ? "−" : "") + "$" + fmt(Math.abs(n) / 1e8, 2) + "M"
    : sales(n);
const deltaMoney = (n) => (n == null ? "—" : (n > 0 ? "+" : "") + dollar(n));
const deltaPoints = (n) =>
  n == null
    ? "—"
    : !n
      ? "No change"
      : (n > 0 ? "+" : "−") +
        (Math.abs(n) < 0.005 ? "<0.01" : fmt(Math.abs(n), 2));

function stripe(card, fraction, style) {
  if (fraction == null) return;
  const line = el("div", "", card, style);
  line.setAttribute("aria-hidden", "true");
  const ink = el("i", "", line);
  ink.style.width = Math.min(1, Math.abs(fraction)) * 100 + "%";
  if (fraction < 0) ink.className = "negative";
}

function ticket(card, r, scale, show) {
  const quiz = !show;
  card.className = "bill";
  el("span", fy(r.year), card, "fiscal");
  el("span", "Per $100", card, "label");
  el("b", per100(r.share), card, "fraction");
  stripe(
    card,
    r.share == null || r.share < 0 || r.share > 100 ? null : r.share / 100,
    "hundred",
  );
  if (quiz) {
    el("span", "Pick this year", card, "pick");
    return;
  }
  el("span", "Net dollars", card, "label");
  el("b", r.amount == null ? "—" : compact(r.amount), card, "cash");
  stripe(card, r.amount == null || !scale ? null : r.amount / scale, "amount");
  el(
    "span",
    Math.abs(r.amount) >= 1e8
      ? dollar(r.amount)
      : r.amount == null
        ? "No rows"
        : "Exact amount",
    card,
    "exact",
  );
  el("span", "All media", card, "label totalLabel");
  el("strong", sales(r.total), card, "allTotal");
  const link = action(
    card,
    fmt(r.entries.length) + (r.entries.length === 1 ? " row" : " rows") + " ↓",
    () => show(r.year),
  );
  link.className = "plain";
  link.setAttribute(
    "aria-label",
    "Inspect " + r.category + " source rows for " + fy(r.year),
  );
}

function explanation(a, b) {
  const amount = difference(a, b, "amount"),
    share = difference(a, b, "share");
  if (amount == null)
    return "No matching rows for one or both years. Choose another medium or clear a filter. A missing line does not mean zero spending.";
  if (share == null)
    return "A receipt with a zero or negative total has no $100 split. Signed dollar adjustments still count.";
  if ([a.share, b.share].some((n) => n < 0 || n > 100))
    return "Net adjustments push this share outside the $0–$100 scale. The exact amounts include those adjustments.";
  if (amount < 0 && share > 0)
    return "Spending fell, yet its share rose. The total for all media shrank even faster.";
  if (amount > 0 && share < 0)
    return "Spending rose, yet its share fell. The total for all media grew even faster.";
  if (!amount || !share)
    return "Compare the dollars spent on this medium with its share of all media.";
  return (
    "Both dollars and share " +
    (amount > 0 ? "rose" : "fell") +
    " from " +
    fy(a.year) +
    " to " +
    fy(b.year) +
    "."
  );
}

function breakdown(pair, show) {
  const grid = $("mediaTypes");
  grid.replaceChildren();
  const values = pair.map((r) => new Map(group(r.entries, 3)));
  const types = [...new Set(values.flatMap((m) => [...m.keys()]))];
  if (!types.length) {
    el("p", "No matching media types for these filters.", grid);
    return;
  }
  el("span", pair[0].category, grid);
  for (const r of pair) el("span", fy(r.year), grid);
  for (const kind of types) {
    el("b", kind, grid);
    for (const [i, r] of pair.entries()) {
      const n = values[i].get(kind);
      if (n == null) {
        el("span", "—", grid);
        continue;
      }
      const b = action(grid, dollar(n), () => show(r.year, kind));
      b.setAttribute(
        "aria-label",
        kind + ", " + fy(r.year) + ", " + dollar(n) + ". Inspect records.",
      );
      b.className = "plain";
    }
  }
}

function printPair(pair, scope, show) {
  const [a, b] = pair;
  put("subject", a.category + " ads");
  put(
    "conditions",
    [
      scope.department === "*" ? "All departments" : scope.department,
      ...Object.entries(scope)
        .filter(([key, v]) => key !== "department" && v !== "*")
        .map(([, v]) => v || "Unspecified"),
    ].join(" · "),
  );
  const bills = $("bills");
  bills.replaceChildren();
  const scale = Math.max(...pair.map((r) => Math.abs(r.amount)));
  for (const r of pair) ticket(el("div", "", bills), r, scale, show);
  const change = $("change");
  change.replaceChildren();
  for (const [label, value] of [
    ["Percentage points", deltaPoints(difference(a, b, "share"))],
    ["Change in spending", deltaMoney(difference(a, b, "amount"))],
  ]) {
    const div = el("div", "", change);
    el("span", label, div);
    el("b", value, div);
  }
  put("meaning", explanation(a, b));
  breakdown(pair, show);
  proof($("evidence"), pair, show);
}

export function explorer({
  data,
  years,
  cats,
  scope,
  filters,
  unique,
  audit,
  current,
  update,
}) {
  const { game, rows } = data;
  const opening = !location.hash;
  const [first, last, medium] = game.first;
  const defaults = opening
    ? game.first
    : [
        param("from", years, first),
        param("year", years, last),
        param("category", cats, medium),
      ];
  let from = defaults[0],
    view =
      opening || params.has("quiz")
        ? "quiz"
        : params.has("from")
          ? "compare"
          : "single";
  let deck,
    index,
    points,
    solved = false;
  const url = (a, b) => ({ year: b.year, category: a.category, from: a.year });
  const submit = (i) => {
    if (view !== "quiz") return;
    const [a, b] = deck[index];
    const answer = a.amount > b.amount ? 0 : 1;
    const right = i === answer;
    if (right) ++points;
    const end = index === deck.length - 1;
    put(
      "answer",
      (i === -1 ? "Skipped. " : right ? "Correct! " : "Missed. ") +
        fy(deck[index][answer].year) +
        " had more. " +
        points +
        " / " +
        (end ? deck.length : index + 1) +
        (end ? " final" : " correct"),
    );
    put("next", end ? "Play again" : "Next question →");
    solved = true;
    view = "compare";
    from = a.year;
    update({ year: b.year, category: a.category, reset: true });
    $("answer").focus();
  };
  function ask() {
    const [a, b] = deck[index];
    put("round", "Round " + (index + 1) + " of " + deck.length);
    put("points", points + " correct");
    put(
      "prompt",
      "Which year had more spending on " + a.category.toLowerCase() + " ads?",
    );
    $("choices").replaceChildren();
    for (const [i, r] of [a, b].entries()) {
      const btn = action($("choices"), "", () => submit(i));
      ticket(btn, r);
    }
    save({ ...url(a, b), quiz: 1 });
  }
  function start(preferred) {
    deck = playOrder(rows, years, cats, preferred, game.rounds);
    index = points = 0;
    solved = false;
    view = deck.length ? "quiz" : "compare";
  }
  function go(patch = {}, focus = false) {
    view = "compare";
    solved = false;
    if (patch.from) from = patch.from;
    update(patch);
    if (focus) {
      $("subject").focus({ preventScroll: true });
      $("comparison").scrollIntoView({ block: "start" });
    }
  }
  if (view === "quiz") start(defaults);
  $("start").onclick = () => {
    start();
    update({});
    $("prompt").focus();
  };
  $("next").onclick = () => {
    if (index + 1 === deck.length) start();
    else {
      ++index;
      view = "quiz";
      solved = false;
    }
    update({});
    $("prompt").focus();
  };
  $("skip").onclick = () => submit(-1);
  $("compare").onclick = () => {
    if (view === "quiz") {
      const [a, b] = deck[index];
      go({ ...url(a, b), reset: true });
    } else if (view !== "compare") go();
  };
  $("reveal").onclick = () => {
    view = "single";
    solved = false;
    update({});
  };
  $("inspect").onclick = () => {
    $("reveal").click();
    $("receiptTitle").focus();
  };
  $("pairLink").onclick = () => go({}, true);
  $("flip").onclick = () => go({ from: current().year, year: from });
  $("reset").onclick = () => go({ reset: true }, true);
  $("mobileResult").onclick = () => {
    $("subject").focus({ preventScroll: true });
    $("comparison").scrollIntoView({ block: "start" });
  };
  const yearOptions = years.map((y) => [fy(y), y]);
  select("fromYear", yearOptions, from, (y) => go({ from: y }));
  select("toYear", yearOptions, current().year, (y) => go({ year: y }));
  const selectors = [];
  for (const [key, column] of Object.entries(filters)) {
    const id = "compare" + key[0].toUpperCase() + key.slice(1);
    const opts = ["*", ...unique(column)].map((v) => [
      v === "*" ? "All" : v || "Unspecified",
      v,
    ]);
    select(id, opts, scope[key], (v) => go({ key, value: v }));
    selectors.push([key, id]);
  }
  $("moreFilters").open = selectors.slice(1).some(([k]) => scope[k] !== "*");
  const buttons = cats.map((cat) =>
    action($("mediums"), cat, () => go({ category: cat })),
  );
  for (const id of ["challenge", "sharePair"])
    $(id).onclick = async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        put(
          "copyStatus",
          id === "challenge"
            ? "Question copied without your score."
            : "Comparison copied.",
        );
      } catch {
        put("copyStatus", location.href);
      }
      $(id).insertAdjacentElement("afterend", $("copyStatus"));
    };
  return function render(selected, year, category) {
    put("copyStatus", "");
    put("copied", "");
    $("duo").hidden = view === "single";
    $("single").hidden = view !== "single";
    $("question").hidden = view !== "quiz";
    $("progress").hidden = !solved;
    $("result").hidden = view !== "compare";
    for (const [id, target] of [
      ["start", "quiz"],
      ["compare", "compare"],
      ["reveal", "single"],
    ]) {
      $(id).setAttribute("aria-pressed", String(target === view));
    }
    const active = Object.fromEntries(
      Object.entries(scope).filter(([, v]) => v !== "*"),
    );
    if (view === "quiz") {
      audit.bind([]);
      ask();
      return;
    }
    if (view === "single") {
      audit.bind([receipt(selected, year, category)]);
      save({ year, category, ...active });
      return;
    }
    if (from === year)
      from = year === years[0] ? years.at(-1) : years[years.indexOf(year) - 1];
    $("fromYear").value = from;
    $("toYear").value = year;
    for (const o of $("fromYear").options) o.disabled = o.value === year;
    for (const o of $("toYear").options) o.disabled = o.value === from;
    for (const [key, id] of selectors) $(id).value = scope[key];
    buttons.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(cats[i] === category)),
    );
    const pair = [from, year].map((y) => receipt(selected, y, category));
    audit.bind(pair);
    printPair(pair, scope, audit.show);
    put(
      "mobileResult",
      category + " · " + pair.map((r) => compact(r.amount)).join(" → ") + " ↑",
    );
    const matches = reversals(selected, years, cats);
    const different = matches.find(
      ([a, b]) =>
        a.category !== category ||
        ![from, year].includes(a.year) ||
        ![from, year].includes(b.year),
    );
    $("reverse").disabled = !different;
    $("reverse").onclick = different ? () => go(url(...different), true) : null;
    put(
      "reverseCount",
      matches.length
        ? fmt(matches.length) +
            (matches.length === 1 ? " pair has" : " pairs have") +
            " dollars and share moving in opposite directions."
        : "No reversals with these filters.",
    );
    save({ year, category, from, ...active });
  };
}
