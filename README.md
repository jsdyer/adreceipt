# Ad Receipt

[Open the interactive example](https://coolcode.ca/adreceipt/#year=2023-2024&category=Internet)

Split $100 across five kinds of advertising. Open a federal department’s receipt to see how much went to search, social media and more.

<!-- coolcode:guide -->
Allocate $100 or open the receipt directly. In 2023–24 the internet share was $64.49 per $100 of placements. Select Internet to see the $8,553,474.73 attributed to search engine marketing. Try a different year with the same filters.
<!-- /coolcode:guide -->

## Sources and interpretation

[Public Services and Procurement Canada](https://open.canada.ca/data/en/dataset/f9c132bc-4573-4bfd-bab5-3d242740bfea) · 2017–18 to 2023–24 · checked 2026-12-24.

- [CSV](https://donnees-data.tpsgc-pwgsc.gc.ca/bi1/placemedia-mediaplace/placemedia-mediaplace.csv) · Select fiscal year 2023-2024 and sum the expenditure field in decimal dollars by English media category. Internet contributes $39,175,815.03 of $60,746,596.05.

Dollar totals use signed cents. Each row retains its source record number and department code. The comparison score halves the sum of absolute dollar differences to avoid counting each transfer twice. The download includes all source records in normalized English columns.

The original 2,121 rows include negative entries. Net dollars keep those adjustments. Each line divides that category’s cents by the net total. Rounding can move a displayed sum by a cent. No matching rows means no figure. Filtered totals of zero or less have no $100 split. The manager field reproduces the source’s “No” and online unit categories. Spending cannot establish who saw the ads. Adapted under the Open Government Licence – Canada.

## Expand or customize

1. Add a preset to `scripts/edition.json`, for example `["Another view", "year=2018-2019&category=Radio"]`. The menu comes from that file. You can also copy the fragment from any valid view. All captured values remain selectable.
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

The initial requests load public assets and shared CoolCode navigation and aggregate counting. The page computes the charts and game locally. The copied URL includes the selected view in its fragment. Guesses are kept in the tab. Following a source link opens the publisher’s site.

By Jeffrey Dyer
