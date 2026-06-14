# Methodology & Data Sources

This explorer is built on a deliberate principle: **show a true picture, and be
honest about its limits.** Inspiring engagement in our shared progress only works
if the numbers are trustworthy and the gaps are visible rather than hidden.

This document describes exactly where the data comes from, how different sources
are harmonized, and what the known limitations are.

## What you're looking at

The first version covers a **real, bounded slice** of the world economy:

- **Industries:** three broad ISIC sector groups — **Agriculture** (incl. forestry
  and fishing), **Industry** (manufacturing, mining, utilities, construction), and
  **Services**.
- **Geographies:** the **40 largest economies** by recent GDP, each tagged with its
  World Bank region.
- **Years:** **2000–2020** — the densest window common to all three sources.
- **Resources:** **Power** (energy) and **Water**.

## Sources

| Lens | Source | License |
|---|---|---|
| Economic size by sector | [World Bank Indicators API](https://data.worldbank.org/) | CC BY 4.0 |
| Power (energy) | [Our World in Data — Energy](https://github.com/owid/energy-data) | CC BY 4.0 |
| Water | [FAO AQUASTAT](https://www.fao.org/aquastat/) | CC BY-NC-SA 3.0 IGO |
| Map geometry | [Natural Earth via nivo](https://github.com/plouc/nivo) | public domain |

### Economic output (World Bank)
Indicators pulled via the public v2 API (no key required):
- `NY.GDP.MKTP.CD` — GDP, current US$
- `NV.AGR.TOTL.ZS` — Agriculture, value added (% of GDP)
- `NV.IND.TOTL.ZS` — Industry, value added (% of GDP)
- `NV.SRV.TOTL.ZS` — Services, value added (% of GDP)

A sector's **value added in US$** is derived as `GDP × share% / 100`.

### Power (Our World in Data)
Country-level `primary_energy_consumption` (TWh), `electricity_demand` (TWh), and
`energy_per_gdp`. OWID compiles these from the Energy Institute Statistical Review,
the U.S. EIA, and Ember.

### Water (FAO AQUASTAT)
Water withdrawal by sector, in km³/year, from three series — **agricultural**,
**industrial**, and **municipal** — mapped to our sectors below. Points the source
marks as *modelled/estimated* are flagged in the app with a `~` and the label
"modelled."

## Harmonization

The one layer that maps consistently across **economic output and both resources**
is the broad ISIC sector split. Mappings:

| Our sector | World Bank value added | AQUASTAT water | OWID energy |
|---|---|---|---|
| Agriculture | `NV.AGR.TOTL.ZS` | agricultural withdrawal | — (country-level only) |
| Industry | `NV.IND.TOTL.ZS` | industrial withdrawal | — (country-level only) |
| Services | `NV.SRV.TOTL.ZS` | municipal withdrawal | — (country-level only) |

AQUASTAT identifies countries by name; these are matched to ISO-3 codes via a
normalized name match plus a manual override table
(`scripts/etl/countryMap.ts`).

## Known limitations (read these)

1. **Industry granularity is coarse.** Three sector groups are the finest level
   that harmonizes across output *and* resources. Finer industries (e.g.
   automotive, semiconductors, textiles) have far sparser resource data and are a
   planned later expansion — not a quick toggle.
2. **Power is country-level, not split by sector.** OWID does not break energy use
   down by economic sector, so the power lens reflects a *national* figure applied
   across that country's sectors. Treat sector-level power colouring as indicative
   of the country, not the sector.
3. **The municipal→Services mapping is approximate.** Municipal water includes
   household use, which is not strictly "Services" value added. It is the closest
   defensible bucket.
4. **Water values thin out after ~2017** and many are modelled. Modelled points are
   flagged; absence of a value means the source has none (e.g. AQUASTAT does not
   report Hong Kong or, for this window, Malaysia).
5. **Value-added shares need not sum to 100%** of GDP — the remainder is net taxes
   and subsidies on products and statistical discrepancy, which are not allocated
   to a sector.
6. **Current US$** are nominal (not inflation- or PPP-adjusted), so absolute sizes
   across distant years reflect price changes as well as real growth. Use the
   "Share (% of GDP)" metric to compare structure over time.

## Reproducing the data

All datasets are regenerated from source by:

```bash
npm run etl
```

This writes `public/data/{meta,economy,energy,water}.json`. Raw downloads are
cached under `scripts/etl/.cache/` (git-ignored). The generated JSON is committed
so the build is fully static and offline-reproducible.
