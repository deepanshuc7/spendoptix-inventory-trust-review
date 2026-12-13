# SpendOptix inventory trust review

This take-home contains a short PM response, the supplied sample rows, a cleaned/annotated CSV, a JavaScript cleanup script, and a React dashboard.

## Open the dashboard

Install the dashboard dependencies once from the repository root:

```sh
npm install
```

Then start the Vite development server:

```sh
npm run dev
```

Open the local URL printed in the terminal (normally <http://localhost:4173>). If that port is occupied, Vite selects the next available port. In PowerShell, use `npm.cmd install` and `npm.cmd run dev` if `npm` is blocked by script policy. Create a production build with `npm run build`; preview it locally with `npm run preview`.

The React dashboard filters and sorts the inventory, shows platform counts and floor distributions, and visualizes the TV9 Hindi audience split. Reusable UI primitives follow the shadcn/ui component pattern and use Radix UI for accessible dialogs and selects. Reach is shown per row and is never summed because overlap and measurement definitions are unknown.

Use **Upload data** in the header to load another inventory CSV for the current browser session. The uploader previews the row count and validates publisher and numeric floor values before replacing the table data. It supports the cleaned inventory columns and the supplied raw assignment columns; optional fields are marked `Not supplied`.

Before applying an upload, optionally select **Clean data before using**. The preview reports changed rows and fields, shows example before-and-after values, and counts new review flags. Cleanup trims inconsistent spacing, standardizes recognized publisher, platform, environment, and media labels, normalizes language names and separators, and flags known inventory concerns and possible duplicate reach. It does not merge rows or sum reach. Leave cleanup unchecked to use the uploaded values without these transformations. Uploaded records remain unverified either way.

Uploads are held in browser memory for the current page session; they do not overwrite the CSV files in `data/`. The TV9 Hindi audience panel continues to use the supplied audience split.

## Run

Requires Node.js 20.19 or newer for the Vite dashboard. From the repository root:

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

The main UI is split across `web/App.jsx`, `web/components/`, and `web/components/ui/`; CSV parsing and upload normalization live in `web/lib/csv.js`.

## Important limits

Public publisher/exchange materials establish that a seller or platform has a programmatic offering; they do not prove that a specific SpendOptix deal, app bundle, impression, floor, or reach estimate is authorized and deliverable. Before activation, reconcile the deal ID and supply-chain object (`schain`) with current ads.txt/app-ads.txt and sellers.json entries, verify exact app bundle IDs and geography, and obtain dated measurement definitions from the source.
