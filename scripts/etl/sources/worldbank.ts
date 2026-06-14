/**
 * worldbank.ts
 * Fetches World Bank country list and indicator data.
 * Caches raw responses to scripts/etl/.cache/
 */

import fs from "fs";
import path from "path";

const CACHE_DIR = path.join(process.cwd(), "scripts/etl/.cache");

function cacheFile(name: string): string {
  return path.join(CACHE_DIR, name);
}

async function fetchWithCache(url: string, cacheKey: string): Promise<string> {
  const cachePath = cacheFile(cacheKey);
  if (fs.existsSync(cachePath)) {
    console.log(`  [cache] ${cacheKey}`);
    return fs.readFileSync(cachePath, "utf-8");
  }
  console.log(`  [fetch] ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const text = await res.text();
  fs.writeFileSync(cachePath, text, "utf-8");
  return text;
}

export interface WBCountry {
  iso3: string;
  name: string;
  region: string;
  regionId: string;
  incomeLevel: string;
}

export interface WBDataRow {
  iso3: string;
  year: number;
  value: number;
}

/**
 * Fetch the full World Bank country list (real countries only, no aggregates).
 */
export async function fetchWorldBankCountries(): Promise<WBCountry[]> {
  // The API returns up to 400 per page; use per_page=400 to get all in one shot
  const url =
    "https://api.worldbank.org/v2/country?format=json&per_page=400";
  const raw = await fetchWithCache(url, "wb_countries.json");
  const parsed = JSON.parse(raw);
  // Response: [meta, array]
  const entries: any[] = parsed[1];
  const countries: WBCountry[] = [];
  for (const e of entries) {
    if (!e.id || !e.name) continue;
    // Exclude aggregates
    if (e.region?.value === "Aggregates" || e.region?.id === "NA") continue;
    countries.push({
      iso3: e.id,
      name: e.name,
      region: (e.region?.value ?? "Unknown").trim(),
      regionId: e.region?.id ?? "",
      incomeLevel: e.incomeLevel?.value ?? "Unknown",
    });
  }
  return countries;
}

/**
 * Fetch all data for a World Bank indicator across all countries, years 2000-2020.
 * Handles pagination automatically.
 */
export async function fetchWorldBankIndicator(
  indicatorCode: string
): Promise<WBDataRow[]> {
  const safeCode = indicatorCode.replace(/\./g, "_");
  const cacheKey = `wb_indicator_${safeCode}.json`;
  const cachePath = cacheFile(cacheKey);

  let allRows: any[];

  if (fs.existsSync(cachePath)) {
    console.log(`  [cache] ${cacheKey}`);
    allRows = JSON.parse(fs.readFileSync(cachePath, "utf-8"));
  } else {
    allRows = [];
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
      const url = `https://api.worldbank.org/v2/country/all/indicator/${indicatorCode}?format=json&per_page=20000&date=2000:2020&page=${page}`;
      console.log(
        `  [fetch] ${indicatorCode} page ${page}/${totalPages}`
      );
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const parsed = await res.json();
      const meta = parsed[0];
      const data: any[] = parsed[1] ?? [];
      totalPages = meta.pages ?? 1;
      allRows.push(...data);
      page++;
    }

    fs.writeFileSync(cachePath, JSON.stringify(allRows), "utf-8");
  }

  const rows: WBDataRow[] = [];
  for (const r of allRows) {
    if (!r.countryiso3code || r.value === null || r.value === undefined)
      continue;
    const year = parseInt(r.date, 10);
    if (isNaN(year) || year < 2000 || year > 2020) continue;
    rows.push({
      iso3: r.countryiso3code,
      year,
      value: r.value,
    });
  }
  return rows;
}
