/**
 * run.ts
 * Orchestrates the ETL pipeline:
 *   1. Fetch all raw data (with caching)
 *   2. Harmonize to top-40 countries
 *   3. Write four JSON files to public/data/
 *   4. Print summary
 *
 * Usage: npm run etl
 */

import fs from "fs";
import path from "path";

import { fetchWorldBankCountries, fetchWorldBankIndicator } from "./sources/worldbank.js";
import { fetchOwidEnergy } from "./sources/owidEnergy.js";
import { fetchAquastat } from "./sources/aquastat.js";
import { harmonize } from "./harmonize.js";

const OUT_DIR = path.join(process.cwd(), "public/data");
const CACHE_DIR = path.join(process.cwd(), "scripts/etl/.cache");

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeJson(filePath: string, data: unknown) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

async function main() {
  console.log("=== Global Concertion ETL ===\n");

  ensureDir(OUT_DIR);
  ensureDir(CACHE_DIR);

  // ── 1. Fetch World Bank data ──────────────────────────────────────────────
  console.log("Fetching World Bank countries...");
  const wbCountries = await fetchWorldBankCountries();
  console.log(`  → ${wbCountries.length} real countries loaded\n`);

  console.log("Fetching World Bank indicators...");
  const gdpRows = await fetchWorldBankIndicator("NY.GDP.MKTP.CD");
  console.log(`  → GDP: ${gdpRows.length} rows`);

  const agrRows = await fetchWorldBankIndicator("NV.AGR.TOTL.ZS");
  console.log(`  → Agriculture share: ${agrRows.length} rows`);

  const indRows = await fetchWorldBankIndicator("NV.IND.TOTL.ZS");
  console.log(`  → Industry share: ${indRows.length} rows`);

  const srvRows = await fetchWorldBankIndicator("NV.SRV.TOTL.ZS");
  console.log(`  → Services share: ${srvRows.length} rows\n`);

  // ── 2. Fetch OWID energy data ─────────────────────────────────────────────
  console.log("Fetching OWID energy data...");
  const energyRows = await fetchOwidEnergy();
  console.log(`  → ${energyRows.length} energy rows\n`);

  // ── 3. Fetch AQUASTAT water data ──────────────────────────────────────────
  console.log("Fetching AQUASTAT water data...");
  const aquastatRows = await fetchAquastat();
  console.log(`  → ${aquastatRows.length} water rows\n`);

  // ── 4. Harmonize ──────────────────────────────────────────────────────────
  console.log("Harmonizing data...");
  const result = harmonize(
    wbCountries,
    gdpRows,
    agrRows,
    indRows,
    srvRows,
    energyRows,
    aquastatRows
  );

  // ── 5. Write output files ─────────────────────────────────────────────────
  console.log("\nWriting output files...");
  writeJson(path.join(OUT_DIR, "meta.json"), result.meta);
  writeJson(path.join(OUT_DIR, "economy.json"), result.economy);
  writeJson(path.join(OUT_DIR, "energy.json"), result.energy);
  writeJson(path.join(OUT_DIR, "water.json"), result.water);
  console.log("  → public/data/meta.json");
  console.log("  → public/data/economy.json");
  console.log("  → public/data/energy.json");
  console.log("  → public/data/water.json");

  // ── 6. Summary ────────────────────────────────────────────────────────────
  console.log("\n=== SUMMARY ===\n");

  console.log(`Top-40 countries (by latest GDP):`);
  result.top40.forEach((c, i) => {
    console.log(`  ${String(i + 1).padStart(2)}. ${c.iso3}  ${c.name}`);
  });

  console.log(`\nRecord counts:`);
  console.log(`  meta.json    : 1 object`);
  console.log(`  economy.json : ${result.economy.length} rows`);
  console.log(`  energy.json  : ${result.energy.length} rows`);
  console.log(`  water.json   : ${result.water.length} rows`);

  // ── 7. Spot-check: USA 2019 GDP decomposition ─────────────────────────────
  const usa2019 = result.economy.filter(
    (r) => r.iso3 === "USA" && r.year === 2019
  );
  const usa2019Total = usa2019.reduce((sum, r) => sum + r.valueAddedUsd, 0);
  console.log(
    `\nSpot-check — USA 2019 total value added (sum of 3 sectors): $${(usa2019Total / 1e12).toFixed(3)} trillion`
  );
  console.log(
    `  Expected: ~21.38 trillion`
  );
  usa2019.forEach((r) => {
    console.log(
      `    ${r.sector}: $${(r.valueAddedUsd / 1e12).toFixed(3)}T (${r.sharePct.toFixed(1)}%)`
    );
  });

  // ── 8. Coverage stats ─────────────────────────────────────────────────────
  const top40Set = new Set(result.top40.map((c) => c.iso3));
  const countriesWithWater = new Set(result.water.map((r) => r.iso3));
  const countriesWithEnergy = new Set(result.energy.map((r) => r.iso3));
  const waterCount = [...top40Set].filter((iso3) =>
    countriesWithWater.has(iso3)
  ).length;
  const energyCount = [...top40Set].filter((iso3) =>
    countriesWithEnergy.has(iso3)
  ).length;

  console.log(
    `\nCoverage among top-40:`
  );
  console.log(`  Water data: ${waterCount}/40 countries`);
  console.log(`  Energy data: ${energyCount}/40 countries`);

  if (result.unmatchedWaterCountries.length > 0) {
    console.log(
      `\nWARNING — Top-40 countries with NO water data:`
    );
    result.unmatchedWaterCountries.forEach((name) =>
      console.log(`  - ${name}`)
    );
  } else {
    console.log(
      `\nAll top-40 countries have at least one water row.`
    );
  }

  console.log("\n=== ETL complete ===");
}

main().catch((err) => {
  console.error("ETL failed:", err);
  process.exit(1);
});
