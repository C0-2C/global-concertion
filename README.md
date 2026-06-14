# Global Economy Explorer

An interactive, data-driven view of the world economy — by **industry**, **size**,
**geography**, and **resource use** (power and water) — and how those measures have
**evolved year over year** from 2000 to 2020.

This is the first piece of a larger effort to inspire public engagement in our
shared civilizational progress: to help people see our challenges and
opportunities more objectively, and to lower the barriers to taking part. The
guiding principle is **honesty** — show a true picture and make its limits visible
(see [`data/METHODOLOGY.md`](data/METHODOLOGY.md)).

## Features

- **Four views** of the same data: Treemap (size by industry), Map (choropleth by
  geography), Trends (evolution over time), and a sortable Table.
- **Filter** by industry, region, and country; switch the **size metric** between
  absolute US$ and share of GDP.
- **Resource lens:** recolour by power or water intensity.
- **Year-over-year:** scrub the year, or hit **Play** to animate the decades.
- **Shareable links:** the full filter state lives in the URL.

## Tech

- **Next.js 16** (App Router) + **TypeScript**, statically exported for **GitHub Pages**.
- **nivo** for charts; **d3-scale**/**d3-format** for scales and number formatting.
- No backend: data ships as pre-built static JSON in `public/data/`.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run build      # static export to ./out
npm run etl        # regenerate public/data/*.json from upstream sources
npm run serve:out  # serve the exported ./out locally
```

## Data

Real data harmonized from the World Bank (sector value added + GDP), Our World in
Data (energy), and FAO AQUASTAT (water), to the three broad ISIC sectors —
Agriculture, Industry, Services. Sources, mappings, and the (deliberately visible)
limitations are documented in [`data/METHODOLOGY.md`](data/METHODOLOGY.md).

Regenerate with `npm run etl`. The pipeline lives in `scripts/etl/` and writes
`public/data/{meta,economy,energy,water}.json` (committed for reproducible,
offline builds).

## Project layout

```
app/                 Next.js app (page + layout)
components/          Explorer, Controls, ViewSwitcher, views/, DetailPanel
lib/                 types, data access + indexing, formatting, theme, state hooks
public/data/         pre-built JSON datasets + world geometry
scripts/etl/         TypeScript ETL (fetch + harmonize)
data/METHODOLOGY.md  sources, harmonization, limitations
```

## Deployment

Pushing to `main` builds the static export and publishes it to GitHub Pages via
`.github/workflows/deploy.yml`. The workflow sets `NEXT_PUBLIC_BASE_PATH` to the
repository name so assets resolve under `https://<user>.github.io/<repo>/`.
