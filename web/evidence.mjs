import { $, action, el, put, fmt, select } from "./ui.mjs";
import { sum, csvText } from "./model.mjs";

export const dollar = (n) =>
  n == null ? "—" : (n < 0 ? "−$" : "$") + fmt(Math.abs(n) / 100, 2);
export const fy = (year) => year.slice(0, 4) + "–" + year.slice(-2);

export function evidence({ fields, game }) {
  let receipts, page, active, records;
  const size = game.rowsPerPage;

  function list() {
    $("auditRows").replaceChildren();
    const end = Math.min((page + 1) * size, records.length);
    for (const row of records.slice(page * size, end)) {
      const item = el("div", "", $("auditRows"));
      const title = el("div", "", item, "spread");
      el("strong", "Row " + fmt(row[9]), title);
      el("b", dollar(sum([row])), title);
      el("p", row[1] + " · " + row[8], item);
      el(
        "p",
        [row[2], row[3], row[4] || "Unspecified", row[5]].join(" / "),
        item,
      );
      el("p", "Managed · " + row[7], item, "small");
    }
    put(
      "count",
      records.length
        ? fmt(records.length) +
            (records.length === 1 ? " row · " : " rows · ") +
            dollar(sum(records))
        : "No matching rows. Try all media or another year.",
    );
    put(
      "pg",
      records.length
        ? page + 1 + " / " + Math.ceil(records.length / size)
        : "—",
    );
    $("back").disabled = !page;
    $("forward").disabled = end >= records.length;
    $("export").disabled = !records.length;
  }
  function load() {
    active = receipts.find((r) => r.year === $("auditYear").value);
    records =
      $("auditScope").value === "all"
        ? active.all
        : $("auditScope").value === "medium"
          ? active.entries
          : active.entries.filter((row) => row[3] === $("auditScope").value);
    page = 0;
    list();
  }
  function filter() {
    active = receipts.find((r) => r.year === $("auditYear").value);
    const kinds = [...new Set(active.entries.map((row) => row[3]))].sort();
    const choices = [
      [active.category, "medium"],
      ["All media", "all"],
    ];
    if (kinds.length > 1) for (const kind of kinds) choices.push([kind, kind]);
    const previous = $("auditScope").value;
    select(
      "auditScope",
      choices,
      choices.some((option) => option[1] === previous) ? previous : "medium",
      load,
    );
    load();
  }
  function show(year, kind = "medium") {
    $("auditYear").value = year;
    filter();
    $("auditScope").value = kind;
    if ($("auditScope").selectedIndex < 0) $("auditScope").value = "medium";
    load();
    $("drawer").open = true;
    $("drawerLabel").focus({ preventScroll: true });
    $("drawer").scrollIntoView({ block: "start" });
  }
  function move(n) {
    page += n;
    list();
    $("count").focus({ preventScroll: true });
    $("drawInner").scrollIntoView({ block: "start" });
  }
  $("count").tabIndex = -1;
  $("back").onclick = () => move(-1);
  $("forward").onclick = () => move(1);
  $("drawer").ontoggle = () => {
    if ($("drawer").open) load();
  };
  $("export").onclick = () => {
    const blob = new Blob([csvText(fields, records)], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ad-receipt-" + active.year + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  function bind(next) {
    receipts = next;
    $("drawer").hidden = !receipts.length;
    $("drawer").open = false;
    if (!receipts.length) return;
    const options = receipts.map((r) => [fy(r.year), r.year]);
    select("auditYear", options, receipts.at(-1).year, filter);
    $("auditScope").value = "medium";
    filter();
    put("drawerLabel", "Inspect PSPC rows · " + receipts[0].category);
    $("oneRecord").onclick = () => show(receipts.at(-1).year);
  }
  return { bind, show };
}

export function proof(node, pair, show) {
  node.replaceChildren();
  for (const r of pair) {
    const row = el("div", "", node, "spread");
    el("b", fy(r.year), row);
    for (const [label, field] of [
      [r.category, "medium"],
      ["All media", "all"],
    ]) {
      const rows = field === "medium" ? r.entries : r.all;
      const button = action(
        row,
        label +
          " · " +
          fmt(rows.length) +
          (rows.length === 1 ? " row" : " rows"),
        () => show(r.year, field),
      );
      button.className = "plain";
    }
  }
  const original = el("a", "Open the original PSPC CSV ↗", node);
  original.href = $("publisher").href;
}
