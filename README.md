# Ad Receipt

[Play the opening question](https://coolcode.ca/adreceipt/#year=2022-2023&category=Internet&from=2021-2022&quiz=1) · [Compare two receipts](https://coolcode.ca/adreceipt/#year=2022-2023&category=Internet&from=2021-2022) · [Split $100](https://coolcode.ca/adreceipt/#year=2023-2024&category=Internet)

<!-- coolcode:guide -->
Which year had more spending on internet ads? From 2021–22 to 2022–23 the internet share rose from $53.09 to $71.44 per $100, even as spending fell by nearly $16 million. Switch departments, try Find a reversal, or tap a dollar amount in Behind the receipts to inspect the source rows.
<!-- /coolcode:guide -->

## Ways to explore

- **Quick quiz** deals five pairs of fiscal years. Use each share of $100 as a clue and tap the year with higher net spending in that medium. Each correct answer earns one point. Show answer skips a question. Copy question starts a new set for a friend with the selected question first. The remaining questions draw without replacement from 105 possible year and medium combinations. Each pair uses all departments, with distinct positive amounts and shares above 0% and up to 100%.
- **Compare years** applies the same department, audience, language and campaign management filters to both receipts. Swap years to reverse the comparison. Each short segment is $10 out of $100. Solid dollar bars use the larger absolute amount in the pair as their common scale. Stripes flag negative amounts. The changes subtract the first year’s unrounded values from the second’s and are expressed in percentage points and current Canadian dollars. No inflation adjustment is made.
- **Find a reversal** deals another pair under the same filters where spending and share move in opposite directions. It uses the quiz eligibility rules for that selection and a minimum share difference of 0.01 percentage points. There are 32 such pairs with all placements selected. A department name follows the publisher’s English label. The composition of reported placements can change between years.
- **Split $100** keeps the earlier personal allocation game. In 2023–24 internet placements were $64.49 per $100. Select Internet to inspect $8,553,474.73 attributed to search engine marketing. The estimated amount to move between lines uses the complete receipt. Missing media make no contribution to that split. A split cannot model a negative line.
- **Inspect PSPC rows** shows the selected medium or all media for one fiscal year under the same filters. Choose a media type in Behind the receipts to narrow those rows. The matching CSV exports all pages. Its record field counts the publisher’s header as row 1. The main All data link always downloads the complete normalized edition.

## Sources and interpretation

[Public Services and Procurement Canada](https://open.canada.ca/data/en/dataset/f9c132bc-4573-4bfd-bab5-3d242740bfea) · 2017–18 to 2023–24 · checked 2026-12-24.

- [CSV](https://donnees-data.tpsgc-pwgsc.gc.ca/bi1/placemedia-mediaplace/placemedia-mediaplace.csv) · Select fiscal year 2023-2024 and sum the expenditure field in decimal dollars by English media category. Internet contributes $39,175,815.03 of $60,746,596.05.

For the opening comparison, sum `Expenditures-Dépenses` by `Fiscal-Year-Année-fiscale` and then select Internet in `Media-Category-Catégorie-média-eng`. In the 2021–22 records (rows 1,129–1,509), 228 Internet rows sum to $64,052,570.47 of $120,657,454.76. In 2022–23 (rows 1,510–1,865), 263 Internet rows sum to $48,077,562.76 of $67,300,861.98. That includes the −$0.13 at row 1,747. The result is a $15,975,007.71 drop in net spending and an 18.35 percentage point increase in share. These figures cover federal placements through the Agency of Record, excluding production costs.

Dollar totals use signed cents. Each row retains its source record number and department code. The comparison score halves the sum of absolute dollar differences to avoid counting each transfer twice. The download includes all source records in normalized English columns.

The original 2,121 rows include negative entries. Net dollars keep those adjustments. Each line divides that category’s cents by the net total. Rounding can move a displayed sum by a cent. No matching rows means no figure. Filtered totals of zero or less have no $100 split. The manager field reproduces the source’s “No” and online unit categories. Spending cannot establish who saw the ads. Adapted under the Open Government Licence – Canada.

## Expand or customize

1. Add a preset to `scripts/edition.json`, for example `["Another view", "year=2018-2019&category=Radio"]`. The menu comes from that file. You can also copy the fragment from any valid view. All captured values remain selectable. Use `year=2022-2023&category=Internet&from=2021-2022` for two receipts, or add `&quiz=1` for a question about the two unfiltered years. Without `from`, earlier receipt links open the original allocation view. The `game` object sets the first pair and medium, the positive integer round limit and the number of rows per page. Check a new first question against the quiz eligibility rules before publishing. The round limit is capped by the number of eligible pairs.
2. Run `python3 scripts/import_data.py` to rebuild the JSON and CSV from the dated archive. Add `--check` to compare without writing. Use `python3 scripts/import_data.py --fetch --check` for a voluntary publisher check. The regular build and tests work offline.
3. This is a fixed, reviewed edition. Check after the annual advertising report. The separate 2016–17 file needs its own field mapping. A changed download fails the hash check before writing. To publish a new edition, save new inputs under a new `archive/YYYY-MM-DD/` folder, keep the previous captures, confirm definitions and units, and review source URLs, hashes, expected fields, ranges, examples and checks before changing the edition date. Review the normalized output against independent source totals and update labels and dates in the page and guide. Earlier editions remain reproducible from Git.
4. Run the checks and inspect the built site. Playwright is only needed for browser tests.

```sh
python3 scripts/import_data.py --check
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

5. Commit reviewed source, tests and data to main. A successful Pages workflow publishes `dist/` on pushes to main. Verify the public example and CSV, then reconcile the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) including the catalogue, guide and edition review. This project has no scheduled collector.

## Privacy

The initial requests load public assets and shared CoolCode navigation and aggregate counting. The page computes the charts and game locally. The copied URL includes the selected view in its fragment. Quiz scores and personal allocations stay in page memory and clear on reload. Source-row pagination and type filters are local to the open receipt. They are omitted from shared comparisons. Following a source link opens the publisher’s site.

By Jeffrey Dyer
