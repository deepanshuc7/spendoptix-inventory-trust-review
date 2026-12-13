# SpendOptix inventory trust review

This take-home contains a short PM response, the supplied sample rows, a cleaned/annotated CSV, and a dependency-free JavaScript cleanup script.

## Open the dashboard

Start the local server from the repository root:

```sh
npm run dev
```

Then open <http://localhost:4173>. On Windows PowerShell, if `npm run dev` is blocked by script policy, use `npm.cmd run dev` or `node scripts/serve.mjs`.

The dashboard filters and sorts the inventory, shows platform counts and floor distributions, and visualizes the TV9 Hindi audience split. Reach is shown per row and is never summed because overlap and measurement definitions are unknown.

## Run

Requires Node.js 18 or newer. From the repository root:

```sh
node scripts/clean-inventory.mjs
```

The script reads `data/raw_inventory.csv` and writes `data/cleaned_inventory.csv`. Optional arguments override input and output paths:

```sh
node scripts/clean-inventory.mjs path/to/input.csv path/to/output.csv
```

The script standardizes labels and language separators, adds quality flags, and flags likely duplicate reach across NDTV variants. It does not invent missing audience, geography, source, or date data; it does not merge rows or sum reach. `reach_m_source` preserves the supplied value, not an independently validated estimate.

## Repository contents

- `docs/submission.md` — response to the three assignment tasks, with public-source links.
- `data/raw_inventory.csv` — assignment sample, unchanged.
- `data/cleaned_inventory.csv` — normalized labels plus explicit missing-data and review flags.
- `data/audience_split_review.csv` — supplied TV9 Hindi audience split with arithmetic checks.
- `scripts/clean-inventory.mjs` — runnable helper.
- `AI_USAGE.md` — AI assistance disclosure.

## Important limits

Public publisher/exchange materials establish that a seller or platform has a programmatic offering; they do not prove that a specific SpendOptix deal, app bundle, impression, floor, or reach estimate is authorized and deliverable. Before activation, reconcile the deal ID and supply-chain object (`schain`) with current ads.txt/app-ads.txt and sellers.json entries, verify exact app bundle IDs and geography, and obtain dated measurement definitions from the source.
