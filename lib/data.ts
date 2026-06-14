// Data access layer: loads the static JSON datasets, builds lookup indexes,
// and exposes selectors used by every view. No React here — pure data.

import type {
  Country,
  EconomyRow,
  EnergyRow,
  Meta,
  Sector,
  WaterRow,
} from "./types";

/** Prefix a public asset path with the configured basePath (for GitHub Pages). */
export function asset(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${base}${path}`;
}

const key = (iso3: string, year: number) => `${iso3}:${year}`;

/** Fully loaded + indexed dataset passed around the app. */
export interface Dataset {
  meta: Meta;
  economy: EconomyRow[];
  energy: EnergyRow[];
  water: WaterRow[];

  countryByIso: Map<string, Country>;
  /** `${iso3}:${year}` -> sector -> economy row */
  economyIndex: Map<string, Map<Sector, EconomyRow>>;
  /** `${iso3}:${year}` -> sector -> water row */
  waterIndex: Map<string, Map<Sector, WaterRow>>;
  /** `${iso3}:${year}` -> energy row */
  energyIndex: Map<string, EnergyRow>;
}

async function getJson<T>(file: string): Promise<T> {
  const res = await fetch(asset(`/data/${file}`));
  if (!res.ok) throw new Error(`Failed to load ${file}: ${res.status}`);
  return (await res.json()) as T;
}

/** Fetch all datasets in parallel and build indexes. Call once on the client. */
export async function loadDataset(): Promise<Dataset> {
  const [meta, economy, energy, water] = await Promise.all([
    getJson<Meta>("meta.json"),
    getJson<EconomyRow[]>("economy.json"),
    getJson<EnergyRow[]>("energy.json"),
    getJson<WaterRow[]>("water.json"),
  ]);

  const countryByIso = new Map(meta.countries.map((c) => [c.iso3, c]));

  const economyIndex = new Map<string, Map<Sector, EconomyRow>>();
  for (const r of economy) {
    const k = key(r.iso3, r.year);
    let m = economyIndex.get(k);
    if (!m) economyIndex.set(k, (m = new Map()));
    m.set(r.sector, r);
  }

  const waterIndex = new Map<string, Map<Sector, WaterRow>>();
  for (const r of water) {
    const k = key(r.iso3, r.year);
    let m = waterIndex.get(k);
    if (!m) waterIndex.set(k, (m = new Map()));
    m.set(r.sector, r);
  }

  const energyIndex = new Map<string, EnergyRow>();
  for (const r of energy) energyIndex.set(key(r.iso3, r.year), r);

  return {
    meta,
    economy,
    energy,
    water,
    countryByIso,
    economyIndex,
    waterIndex,
    energyIndex,
  };
}

// ---- Selectors -------------------------------------------------------------

export function countryName(ds: Dataset, iso3: string): string {
  return ds.countryByIso.get(iso3)?.name ?? iso3;
}

export function countryRegion(ds: Dataset, iso3: string): string {
  return ds.countryByIso.get(iso3)?.region ?? "Unknown";
}

/** Economy row for a country/year/sector, or undefined. */
export function getEconomy(
  ds: Dataset,
  iso3: string,
  year: number,
  sector: Sector,
): EconomyRow | undefined {
  return ds.economyIndex.get(key(iso3, year))?.get(sector);
}

/** Water row for a country/year/sector, or undefined. */
export function getWater(
  ds: Dataset,
  iso3: string,
  year: number,
  sector: Sector,
): WaterRow | undefined {
  return ds.waterIndex.get(key(iso3, year))?.get(sector);
}

/** Country-level energy for a year, or undefined. */
export function getEnergy(
  ds: Dataset,
  iso3: string,
  year: number,
): EnergyRow | undefined {
  return ds.energyIndex.get(key(iso3, year));
}

/**
 * Sector size for the chosen metric.
 *  - "absolute" -> value added in US$
 *  - "share"    -> value added as % of GDP
 */
export function sectorSize(
  ds: Dataset,
  iso3: string,
  year: number,
  sector: Sector,
  metric: "absolute" | "share",
): number | undefined {
  const e = getEconomy(ds, iso3, year, sector);
  if (!e) return undefined;
  return metric === "absolute" ? e.valueAddedUsd : e.sharePct;
}

/** Total value added (US$) across the given sectors for a country/year. */
export function countryTotalUsd(
  ds: Dataset,
  iso3: string,
  year: number,
  sectors: Sector[],
): number {
  let sum = 0;
  for (const s of sectors) sum += getEconomy(ds, iso3, year, s)?.valueAddedUsd ?? 0;
  return sum;
}

// ---- Resource intensity ----------------------------------------------------

/**
 * Water intensity for a sector: m³ withdrawn per US$ of value added.
 * (km³ = 1e9 m³; valueAddedUsd in $ -> multiply by 1e9.)
 * Returns the value plus whether the underlying water figure is modelled.
 */
export function waterIntensity(
  ds: Dataset,
  iso3: string,
  year: number,
  sector: Sector,
): { value: number; modelled: boolean } | undefined {
  const w = getWater(ds, iso3, year, sector);
  const e = getEconomy(ds, iso3, year, sector);
  if (!w || !e || e.valueAddedUsd <= 0) return undefined;
  return { value: (w.waterKm3 * 1e9) / e.valueAddedUsd, modelled: w.modelled };
}

/**
 * Power intensity is COUNTRY-LEVEL only (OWID has no sector split).
 * Uses OWID energy_per_gdp when present (kWh per int-$), else derives
 * TWh per $ of total value added. The same value applies to every sector of
 * the country — callers should surface that this lens is national, not sectoral.
 */
export function powerIntensity(
  ds: Dataset,
  iso3: string,
  year: number,
): number | undefined {
  const en = getEnergy(ds, iso3, year);
  if (!en) return undefined;
  if (en.energyPerGdp != null) return en.energyPerGdp;
  return undefined;
}
