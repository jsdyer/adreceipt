import {
  $,
  el,
  put,
  fmt,
  action,
  param,
  open,
  historyBars,
  select,
} from "./ui.mjs";
import { sum, group, allocate } from "./model.mjs";
import { explorer } from "./compare.mjs";
import { evidence, dollar } from "./evidence.mjs";

open((data) => {
  const { rows } = data;
  const audit = evidence(data);
  const unique = (k) => [...new Set(rows.map((r) => r[k]))].sort();
  const years = unique(0),
    cats = unique(2);
  const colors = ["#773bbd", "#e36c3b", "#68b49d", "#bc3d79", "#4084bf"];
  const filters = { department: 1, audience: 4, language: 5, manager: 7 };
  const even = () =>
    cats.map(
      (_, i) =>
        Math.round(((i + 1) * 100) / cats.length) -
        Math.round((i * 100) / cats.length),
    );
  let year = param("year", years, years.at(-1)),
    category = param("category", cats, "Internet"),
    budget = even(),
    printed = false;
  const scope = {};
  const sliders = cats.map((name, i) => {
    const label = el("label", null, $("allocation"));
    const top = el("span", name, label, "spread");
    const out = el("strong", "", top);
    const s = el("input", null, label);
    s.type = "range";
    s.min = 0;
    s.max = 100;
    s.setAttribute("aria-label", name);
    s.oninput = () => {
      budget = allocate(budget, i, +s.value);
      reset();
    };
    return [s, out];
  });
  function reset() {
    sliders.forEach(([s, out], i) => {
      s.value = budget[i];
      out.textContent = "$" + budget[i];
    });
    printed = false;
    render();
  }
  select("year", years.slice().reverse(), year, (y) => {
    year = y;
    render();
  });
  for (const [key, index] of Object.entries(filters)) {
    const opts = ["*", ...unique(index)];
    scope[key] = param(key, opts, "*");
    select(
      key,
      opts.map((v) => [v === "*" ? "All" : v || "Unspecified", v]),
      scope[key],
      (v) => {
        scope[key] = v;
        render();
      },
    );
  }
  $("filters").open = Object.keys(scope).some(
    (k) => k !== "department" && scope[k] !== "*",
  );
  $("play").onclick = () => {
    printed = true;
    render();
    $("receiptTitle").focus();
  };
  $("equal").onclick = () => {
    budget = even();
    reset();
  };
  $("clear").onclick = () => {
    for (const k in filters) $(k).value = scope[k] = "*";
    render();
  };
  const panels = explorer({
    data,
    years,
    cats,
    scope,
    filters,
    unique,
    audit,
    current: () => ({ year, category }),
    update: (patch) => {
      if (patch.year) year = patch.year;
      if (patch.category) category = patch.category;
      if (patch.reset) for (const k in filters) scope[k] = "*";
      if (patch.key) scope[patch.key] = patch.value;
      for (const k in filters) $(k).value = scope[k];
      if (
        Object.keys(scope).some((k) => k !== "department" && scope[k] !== "*")
      ) {
        $("filters").open = true;
      }
      printed = false;
      render();
    },
  });
  function render() {
    $("year").value = year;
    const selected = rows.filter((r) =>
      Object.keys(scope).every(
        (k) => scope[k] === "*" || scope[k] === r[filters[k]],
      ),
    );
    panels(selected, year, category);
    if ($("single").hidden) return;
    const batch = selected.filter((r) => r[0] === year),
      total = sum(batch);
    const amounts = new Map(group(batch, 2)),
      actual = cats.map((c) =>
        total > 0 ? ((amounts.get(c) || 0) * 100) / total : null,
      );
    put(
      "score",
      !printed
        ? ""
        : total <= 0 || actual.some((v) => v < 0)
          ? "A $100 split requires a positive total with no negative lines."
          : "Move about $" +
            fmt(
              actual.reduce((s, v, i) => s + Math.abs(v - budget[i]), 0) / 2,
              2,
            ) +
            " between lines to match this receipt.",
    );
    put(
      "receiptTitle",
      year +
        " / " +
        (scope.department === "*" ? "All departments" : scope.department),
    );
    put(
      "scope",
      Object.values(scope)
        .slice(1)
        .filter((v) => v !== "*")
        .map((v) => v || "Unspecified")
        .join(" · "),
    );
    put("total", batch.length ? dollar(total) : "No rows");
    put(
      "records",
      fmt(batch.length) + " of " + fmt(rows.length) + " source rows",
    );
    const lines = $("lines"),
      focus = lines.contains(document.activeElement);
    lines.replaceChildren();
    $("roll").replaceChildren();
    const comparable = total > 0 && actual.every((v) => v >= 0);
    $("roll").hidden = !comparable;
    put("scale", total > 0 ? "Per $100" : "Net amount");
    for (const [i, n] of cats.entries()) {
      const v = amounts.get(n) ?? 0;
      const btn = action(
        lines,
        null,
        () => {
          category = n;
          render();
        },
        n === category,
      );
      el("i", null, btn).style.background = colors[i];
      el("span", n, btn);
      el(
        "strong",
        !amounts.has(n) ? "—" : total > 0 ? dollar(actual[i] * 100) : dollar(v),
        btn,
      );
      el(
        "small",
        (amounts.has(n) ? dollar(v) : "No rows") +
          (printed ? " · Yours $" + budget[i] : ""),
        btn,
      );
      if (comparable) {
        const mark = el("i", null, $("roll"));
        mark.style.width = actual[i] + "%";
        mark.style.background = colors[i];
      }
      if (focus && category === n) btn.focus({ preventScroll: true });
    }
    put(
      "note",
      !batch.length
        ? "No matching rows. Try clearing a filter."
        : !comparable
          ? "Signed adjustments affect this total. The colour strip is unavailable."
          : "Dollars on the second line are the reported amounts.",
    );
    const slice = batch.filter((r) => r[2] === category);
    put(
      "cat",
      category +
        " / " +
        (slice.length ? dollar(sum(slice)) : "No matching placements"),
    );
    for (const [id, k] of [
      ["types", 3],
      ["departments", 1],
    ]) {
      const node = $(id);
      node.replaceChildren();
      if (k === 1 && scope.department !== "*") continue;
      if (k === 1 && slice.length) el("b", "Top departments", node);
      for (const [n, v] of group(slice, k).slice(0, k === 1 ? 4 : Infinity)) {
        const row = el("div", null, node, "spread");
        el("span", n, row);
        el("strong", dollar(v), row);
      }
    }
    const byYear = years.map((y) =>
      selected.filter((r) => r[0] === y && r[2] === category),
    );
    const vals = byYear.map((r) => (r.length ? sum(r) : null));
    put("trend", category + " · fiscal year starting");
    put(
      "trendNote",
      year +
        " · " +
        (slice.length ? dollar(sum(slice)) : "No matching rows") +
        ". Select a year to see the receipt. Blank columns have no positive spending.",
    );
    historyBars(
      years,
      vals.map((v) => (v > 0 ? v : null)),
      year,
      (y) => {
        year = y;
        render();
      },
      "CAD",
      dollar,
    );
  }
  reset();
});
