/**
 * harmonize.ts
 * Selects top-40 countries by latest GDP, joins all data sources,
 * and produces the four output structures.
 */

import { normalizeName, resolveAquastatName, COUNTRY_NAME_TO_ISO3 } from "./countryMap.js";
import type { WBCountry, WBDataRow } from "./sources/worldbank.js";
import type { OwidEnergyRow } from "./sources/owidEnergy.js";
import type { AquastatRow } from "./sources/aquastat.js";

// ── Types for the output JSON files ──────────────────────────────────────────

export interface MetaJson {
  generatedAt: string;
  yearRange: { min: number; max: number };
  years: number[];
  sectors: string[];
  regions: string[];
  countries: { iso3: string; name: string; region: string }[];
  sources: {
    economy: string;
    energy: string;
    water: string;
  };
}

export interface EconomyRow {
  iso3: string;
  year: number;
  sector: string;
  valueAddedUsd: number;
  sharePct: number;
}

export interface EnergyRow {
  iso3: string;
  year: number;
  energyTwh: number;
  electricityTwh?: number;
  energyPerGdp?: number;
}

export interface WaterRow {
  iso3: string;
  year: number;
  sector: string;
  waterKm3: number;
  modelled: boolean;
}

export interface HarmonizeResult {
  meta: MetaJson;
  economy: EconomyRow[];
  energy: EnergyRow[];
  water: WaterRow[];
  top40: WBCountry[];
  unmatchedWaterCountries: string[];
}

const SECTORS = ["Agriculture", "Industry", "Services"] as const;
const SECTOR_SHARE_CODES = {
  Agriculture: "NV.AGR.TOTL.ZS",
  Industry: "NV.IND.TOTL.ZS",
  Services: "NV.SRV.TOTL.ZS",
} as const;

const YEAR_MIN = 2000;
const YEAR_MAX = 2020;

type IndicatorMap = Map<string, Map<number, number>>; // iso3 → year → value

function buildIndicatorMap(rows: WBDataRow[]): IndicatorMap {
  const m: IndicatorMap = new Map();
  for (const r of rows) {
    if (!m.has(r.iso3)) m.set(r.iso3, new Map());
    m.get(r.iso3)!.set(r.year, r.value);
  }
  return m;
}

/**
 * For a given indicator map, find the latest value for a country within
 * the year window, scanning from YEAR_MAX down to YEAR_MIN.
 */
function latestValue(
  map: IndicatorMap,
  iso3: string,
  maxYear = YEAR_MAX,
  minYear = YEAR_MIN
): number | undefined {
  const byYear = map.get(iso3);
  if (!byYear) return undefined;
  for (let y = maxYear; y >= minYear; y--) {
    const v = byYear.get(y);
    if (v !== undefined && v !== null) return v;
  }
  return undefined;
}

export function harmonize(
  countries: WBCountry[],
  gdpRows: WBDataRow[],
  agrRows: WBDataRow[],
  indRows: WBDataRow[],
  srvRows: WBDataRow[],
  energyRows: OwidEnergyRow[],
  aquastatRows: AquastatRow[]
): HarmonizeResult {
  // Build indicator maps
  const gdpMap = buildIndicatorMap(gdpRows);
  const shareMap: Record<string, IndicatorMap> = {
    Agriculture: buildIndicatorMap(agrRows),
    Industry: buildIndicatorMap(indRows),
    Services: buildIndicatorMap(srvRows),
  };

  // ── Step 1: Select top-40 real countries by latest available GDP ──────────
  const realCountries = countries.filter(
    (c) => c.regionId !== "NA" && c.region !== "Aggregates"
  );

  const withGdp = realCountries
    .map((c) => ({
      country: c,
      gdp: latestValue(gdpMap, c.iso3),
    }))
    .filter((x) => x.gdp !== undefined)
    .sort((a, b) => (b.gdp! - a.gdp!));

  const top40 = withGdp.slice(0, 40).map((x) => x.country);
  const top40Set = new Set(top40.map((c) => c.iso3));

  // ── Step 2: Build economy.json ────────────────────────────────────────────
  const economyRows: EconomyRow[] = [];
  for (const c of top40) {
    const gdpByYear = gdpMap.get(c.iso3);
    if (!gdpByYear) continue;
    for (const [sector, sMap] of Object.entries(shareMap)) {
      const shareByYear = sMap.get(c.iso3);
      if (!shareByYear) continue;
      for (let year = YEAR_MIN; year <= YEAR_MAX; year++) {
        const gdp = gdpByYear.get(year);
        const share = shareByYear.get(year);
        if (gdp === undefined || share === undefined) continue;
        economyRows.push({
          iso3: c.iso3,
          year,
          sector,
          valueAddedUsd: gdp * (share / 100),
          sharePct: share,
        });
      }
    }
  }

  // ── Step 3: Build energy.json ─────────────────────────────────────────────
  const energyOut: EnergyRow[] = energyRows
    .filter((r) => top40Set.has(r.iso3) && r.energyTwh !== undefined)
    .map((r) => {
      const row: EnergyRow = { iso3: r.iso3, year: r.year, energyTwh: r.energyTwh as number };
      if (r.electricityTwh !== undefined) row.electricityTwh = r.electricityTwh;
      if (r.energyPerGdp !== undefined) row.energyPerGdp = r.energyPerGdp;
      return row;
    });

  // ── Step 4: Build water.json via AQUASTAT name→ISO3 resolution ────────────
  // Build a lookup from normalized WB country name → iso3
  const wbNameToIso3 = new Map<string, string>();
  for (const c of countries) {
    wbNameToIso3.set(normalizeName(c.name), c.iso3);
  }

  // Track unmatched AQUASTAT names (only for those that appear in top-40)
  const unmatchedNames = new Set<string>();
  const waterOut: WaterRow[] = [];

  for (const r of aquastatRows) {
    // First try override map
    let iso3 = resolveAquastatName(r.areaName);

    // If not in override, try WB name lookup
    if (!iso3) {
      const normalized = normalizeName(r.areaName);
      iso3 = wbNameToIso3.get(normalized) ?? null;
    }

    if (!iso3) {
      // Can't resolve; note only if the raw name might matter for top-40
      // (we'll filter below, so just skip silently here)
      continue;
    }

    if (!top40Set.has(iso3)) continue;

    waterOut.push({
      iso3,
      year: r.year,
      sector: r.sector,
      waterKm3: r.waterKm3,
      modelled: r.modelled,
    });
  }

  // Find which top-40 countries had NO water rows at all
  const waterIso3s = new Set(waterOut.map((r) => r.iso3));
  const unmatchedWaterCountries = top40
    .filter((c) => !waterIso3s.has(c.iso3))
    .map((c) => `${c.name} (${c.iso3})`);

  // ── Step 5: Build meta.json ───────────────────────────────────────────────
  const regions = [...new Set(top40.map((c) => c.region))].sort();
  const years: number[] = [];
  for (let y = YEAR_MIN; y <= YEAR_MAX; y++) years.push(y);

  const meta: MetaJson = {
    generatedAt: new Date().toISOString(),
    yearRange: { min: YEAR_MIN, max: YEAR_MAX },
    years,
    sectors: [...SECTORS],
    regions,
    countries: [...top40]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => ({ iso3: c.iso3, name: c.name, region: c.region })),
    sources: {
      economy:
        "World Bank Indicators API (NY.GDP.MKTP.CD, NV.AGR/IND/SRV.TOTL.ZS)",
      energy:
        "Our World in Data energy (primary_energy_consumption, electricity_demand) — country-level, not split by sector",
      water:
        "FAO AQUASTAT water withdrawal by sector (agricultural/industrial/municipal)",
    },
  };

  return {
    meta,
    economy: economyRows,
    energy: energyOut,
    water: waterOut,
    top40,
    unmatchedWaterCountries,
  };
}
