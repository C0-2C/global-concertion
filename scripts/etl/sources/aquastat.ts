/**
 * aquastat.ts
 * Downloads and parses the three FAO AQUASTAT water withdrawal CSVs.
 * Caches raw files to scripts/etl/.cache/
 */

import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

const CACHE_DIR = path.join(process.cwd(), "scripts/etl/.cache");

const SOURCES = [
  {
    sector: "Agriculture" as const,
    url: "https://data.apps.fao.org/catalog/dataset/829bade5-1bb8-4154-aed3-088e5a3b8d00/resource/ddd2fada-fdee-4e97-be27-77000f508d14/download/aquastat-water-withdrawal-by-sector-agricultural-water-withdrawal.csv",
    cacheKey: "aquastat_agricultural.csv",
  },
  {
    sector: "Industry" as const,
    url: "https://data.apps.fao.org/catalog/dataset/829bade5-1bb8-4154-aed3-088e5a3b8d00/resource/d70e804a-4ff6-455c-b116-9f421bfa7a70/download/aquastat-water-withdrawal-by-sector-industrial-water-withdrawal.csv",
    cacheKey: "aquastat_industrial.csv",
  },
  {
    sector: "Services" as const,
    url: "https://data.apps.fao.org/catalog/dataset/829bade5-1bb8-4154-aed3-088e5a3b8d00/resource/eef085f6-af0b-42f7-a951-79e46f8be69d/download/aquastat-water-withdrawal-by-sector-municipal-water-withdrawal.csv",
    cacheKey: "aquastat_municipal.csv",
  },
];

export type WaterSector = "Agriculture" | "Industry" | "Services";

export interface AquastatRow {
  /** Raw country name from AQUASTAT */
  areaName: string;
  year: number;
  sector: WaterSector;
  /** km³/year */
  waterKm3: number;
  /** true if Symbol == "Modelled data" */
  modelled: boolean;
}

async function fetchCsv(url: string, cacheKey: string): Promise<string> {
  const cachePath = path.join(CACHE_DIR, cacheKey);
  if (fs.existsSync(cachePath)) {
    console.log(`  [cache] ${cacheKey}`);
    return fs.readFileSync(cachePath, "utf-8");
  }
  console.log(`  [fetch] ${url}`);
  const res = await fetch(url);
  if (!res.ok)
    throw new Error(`HTTP ${res.status} fetching AQUASTAT ${cacheKey}`);
  const text = await res.text();
  fs.writeFileSync(cachePath, text, "utf-8");
  return text;
}

export async function fetchAquastat(): Promise<AquastatRow[]> {
  const allRows: AquastatRow[] = [];

  for (const source of SOURCES) {
    const csvText = await fetchCsv(source.url, source.cacheKey);

    // Try to detect delimiter: some FAO CSVs use semicolons
    const delimiter = csvText.includes(";") && !csvText.startsWith("Area,")
      ? ";"
      : ",";

    let records: any[];
    try {
      records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        delimiter,
        relax_column_count: true,
      });
    } catch (e) {
      console.warn(`  [warn] Failed parsing ${source.cacheKey}: ${e}`);
      continue;
    }

    // Detect column names (may vary slightly)
    const sampleRow = records[0] ?? {};
    const colNames = Object.keys(sampleRow);

    // Find area column
    const areaCol =
      colNames.find((c) => c.toLowerCase() === "area") ??
      colNames.find((c) => c.toLowerCase().includes("area")) ??
      "Area";

    // Find year column
    const yearCol =
      colNames.find((c) => c.toLowerCase() === "year") ??
      colNames.find((c) => c.toLowerCase().includes("year")) ??
      "Year";

    // Find value column
    const valueCol =
      colNames.find((c) => c.toLowerCase() === "value") ??
      colNames.find((c) => c.toLowerCase().includes("value")) ??
      "Value";

    // Find symbol column
    const symbolCol =
      colNames.find((c) => c.toLowerCase() === "symbol") ??
      colNames.find((c) => c.toLowerCase().includes("symbol")) ??
      "Symbol";

    for (const r of records) {
      const areaName: string = r[areaCol]?.trim() ?? "";
      if (!areaName) continue;

      const yearStr: string = r[yearCol]?.trim() ?? "";
      const year = parseInt(yearStr, 10);
      if (isNaN(year) || year < 2000 || year > 2020) continue;

      const valStr: string = r[valueCol]?.trim() ?? "";
      if (!valStr) continue;
      const waterKm3 = parseFloat(valStr);
      if (isNaN(waterKm3)) continue;

      const symbol: string = r[symbolCol]?.trim() ?? "";
      const modelled = symbol === "Modelled data";

      allRows.push({
        areaName,
        year,
        sector: source.sector,
        waterKm3,
        modelled,
      });
    }
  }

  return allRows;
}
