/**
 * owidEnergy.ts
 * Downloads and parses the OWID energy CSV.
 * Caches the raw CSV to scripts/etl/.cache/
 */

import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

const CACHE_DIR = path.join(process.cwd(), "scripts/etl/.cache");
const CACHE_FILE = path.join(CACHE_DIR, "owid_energy.csv");
const URL =
  "https://raw.githubusercontent.com/owid/energy-data/master/owid-energy-data.csv";

export interface OwidEnergyRow {
  iso3: string;
  year: number;
  energyTwh?: number;
  electricityTwh?: number;
  energyPerGdp?: number;
}

export async function fetchOwidEnergy(): Promise<OwidEnergyRow[]> {
  let csvText: string;
  if (fs.existsSync(CACHE_FILE)) {
    console.log("  [cache] owid_energy.csv");
    csvText = fs.readFileSync(CACHE_FILE, "utf-8");
  } else {
    console.log(`  [fetch] ${URL}`);
    const res = await fetch(URL);
    if (!res.ok) throw new Error(`HTTP ${res.status} for OWID energy CSV`);
    csvText = await res.text();
    fs.writeFileSync(CACHE_FILE, csvText, "utf-8");
  }

  const records: any[] = parse(csvText, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  const rows: OwidEnergyRow[] = [];
  for (const r of records) {
    const iso3: string = r["iso_code"]?.trim() ?? "";
    if (!iso3) continue; // skip rows without ISO code (OWID aggregates use names like "World")

    const yearStr: string = r["year"]?.trim() ?? "";
    const year = parseInt(yearStr, 10);
    if (isNaN(year) || year < 2000 || year > 2020) continue;

    // Parse optional numeric fields; blank string → undefined
    function parseNum(v: string): number | undefined {
      if (!v || v.trim() === "") return undefined;
      const n = parseFloat(v);
      return isNaN(n) ? undefined : n;
    }

    const energyTwh = parseNum(r["primary_energy_consumption"]);
    const electricityTwh = parseNum(r["electricity_demand"]);
    const energyPerGdp = parseNum(r["energy_per_gdp"]);

    // Keep row only if at least energyTwh exists
    if (energyTwh === undefined) continue;

    const row: OwidEnergyRow = { iso3, year, energyTwh };
    if (electricityTwh !== undefined) row.electricityTwh = electricityTwh;
    if (energyPerGdp !== undefined) row.energyPerGdp = energyPerGdp;
    rows.push(row);
  }
  return rows;
}
