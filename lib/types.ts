// Shared data types for the Global Economy Explorer.
// These mirror the JSON produced by the ETL in scripts/etl and written to
// public/data/{meta,economy,energy,water}.json.

export type Sector = "Agriculture" | "Industry" | "Services";

export const SECTORS: Sector[] = ["Agriculture", "Industry", "Services"];

/** Economic output of one sector, one country, one year. */
export interface EconomyRow {
  iso3: string;
  year: number;
  sector: Sector;
  /** Value added in current US$ (= GDP × sharePct/100). */
  valueAddedUsd: number;
  /** Sector value added as % of GDP. */
  sharePct: number;
}

/** Country-level energy for one year. OWID does not split by economic sector. */
export interface EnergyRow {
  iso3: string;
  year: number;
  /** Primary energy consumption, TWh. */
  energyTwh: number;
  /** Electricity demand, TWh (may be absent). */
  electricityTwh?: number;
  /** Energy use per unit GDP, kWh per int-$ (may be absent). */
  energyPerGdp?: number;
}

/** Water withdrawal of one sector, one country, one year (km³/year). */
export interface WaterRow {
  iso3: string;
  year: number;
  sector: Sector;
  waterKm3: number;
  /** True when the source value is modelled/estimated rather than measured. */
  modelled: boolean;
}

export interface Country {
  iso3: string;
  name: string;
  region: string;
}

export interface Meta {
  generatedAt: string;
  yearRange: { min: number; max: number };
  years: number[];
  sectors: Sector[];
  regions: string[];
  countries: Country[];
  sources: Record<string, string>;
}

/** The resource lens currently applied to size/colour. */
export type Resource = "none" | "power" | "water";

/** How sector size is measured. */
export type Metric = "absolute" | "share";

export type ViewId = "treemap" | "map" | "trends" | "table";
