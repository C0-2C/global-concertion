"use client";

import { useMemo, useState } from "react";
import type { Dataset } from "@/lib/data";
import {
  countryName,
  countryRegion,
  getEconomy,
  getEnergy,
  getWater,
  waterIntensity,
  powerIntensity,
} from "@/lib/data";
import type { ExplorerState, ExplorerActions } from "@/lib/useExplorerState";
import { visibleCountries } from "@/lib/useExplorerState";
import { SECTORS, type Sector } from "@/lib/types";
import {
  formatUsd,
  formatPct,
  formatTwh,
  formatKm3,
  formatWaterIntensity,
  formatPowerIntensity,
} from "@/lib/format";

interface Props {
  ds: Dataset;
  state: ExplorerState;
  actions: ExplorerActions;
}

type SortKey =
  | "country"
  | "region"
  | "sector"
  | "valueAdded"
  | "share"
  | "water"
  | "waterIntensity"
  | "energy"
  | "powerIntensity";

interface TableRow {
  iso3: string;
  country: string;
  region: string;
  sector: Sector;
  valueAdded: number | undefined;
  share: number | undefined;
  water: number | undefined;
  waterIntensityVal: number | undefined;
  waterModelled: boolean | undefined;
  energy: number | undefined;
  powerIntensityVal: number | undefined;
}

export default function TableView({ ds, state, actions }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("valueAdded");
  const [sortAsc, setSortAsc] = useState(false);

  const countries = useMemo(
    () => visibleCountries(state, ds.meta),
    [state, ds.meta],
  );

  const rows = useMemo<TableRow[]>(() => {
    const year = state.year;
    const activeSectors = state.sectors.length > 0 ? state.sectors : SECTORS;

    const result: TableRow[] = [];
    for (const iso3 of countries) {
      for (const sector of activeSectors) {
        const econ = getEconomy(ds, iso3, year, sector);
        const w = getWater(ds, iso3, year, sector);
        const wi = waterIntensity(ds, iso3, year, sector);
        const en = getEnergy(ds, iso3, year);
        const pi = powerIntensity(ds, iso3, year);

        result.push({
          iso3,
          country: countryName(ds, iso3),
          region: countryRegion(ds, iso3),
          sector,
          valueAdded: econ?.valueAddedUsd,
          share: econ?.sharePct,
          water: w?.waterKm3,
          waterIntensityVal: wi?.value,
          waterModelled: w?.modelled,
          energy: en?.energyTwh,
          powerIntensityVal: pi,
        });
      }
    }
    return result;
  }, [ds, state, countries]);

  const sorted = useMemo(() => {
    const cmp = (a: TableRow, b: TableRow): number => {
      let va: string | number | undefined;
      let vb: string | number | undefined;

      switch (sortKey) {
        case "country":
          va = a.country;
          vb = b.country;
          break;
        case "region":
          va = a.region;
          vb = b.region;
          break;
        case "sector":
          va = a.sector;
          vb = b.sector;
          break;
        case "valueAdded":
          va = a.valueAdded;
          vb = b.valueAdded;
          break;
        case "share":
          va = a.share;
          vb = b.share;
          break;
        case "water":
          va = a.water;
          vb = b.water;
          break;
        case "waterIntensity":
          va = a.waterIntensityVal;
          vb = b.waterIntensityVal;
          break;
        case "energy":
          va = a.energy;
          vb = b.energy;
          break;
        case "powerIntensity":
          va = a.powerIntensityVal;
          vb = b.powerIntensityVal;
          break;
      }

      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;

      if (typeof va === "string" && typeof vb === "string") {
        const res = va.localeCompare(vb);
        return sortAsc ? res : -res;
      }
      const numA = va as number;
      const numB = vb as number;
      return sortAsc ? numA - numB : numB - numA;
    };
    return [...rows].sort(cmp);
  }, [rows, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((a) => !a);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k ? (
      <span className="ml-1 text-xs">{sortAsc ? "↑" : "↓"}</span>
    ) : (
      <span className="ml-1 text-xs text-zinc-300 dark:text-zinc-600">↕</span>
    );

  const th = (label: string, key: SortKey, className = "") => (
    <th
      className={
        "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 cursor-pointer select-none whitespace-nowrap hover:text-zinc-700 dark:hover:text-zinc-200 " +
        className
      }
      onClick={() => handleSort(key)}
    >
      {label}
      <SortIcon k={key} />
    </th>
  );

  if (sorted.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-400 dark:text-zinc-500 text-sm">
        No data for this selection.
      </div>
    );
  }

  return (
    <div className="overflow-auto h-full text-sm">
      <table className="min-w-full border-collapse">
        <thead className="sticky top-0 z-10 bg-zinc-50 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
          <tr>
            {th("Country", "country")}
            {th("Region", "region")}
            {th("Sector", "sector")}
            {th("Value added", "valueAdded", "text-right")}
            {th("Share (% GDP)", "share", "text-right")}
            {th("Water (km³)", "water", "text-right")}
            {th("Water intensity", "waterIntensity", "text-right")}
            {th("Energy (TWh)", "energy", "text-right")}
            {th("Power intensity", "powerIntensity", "text-right")}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr
              key={`${row.iso3}-${row.sector}`}
              onClick={() => actions.setSelected(row.iso3)}
              className={
                "border-b border-zinc-100 dark:border-zinc-800 cursor-pointer transition-colors " +
                (state.selected === row.iso3
                  ? "bg-blue-50 dark:bg-blue-950"
                  : i % 2 === 0
                    ? "bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    : "bg-zinc-50/50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-700")
              }
            >
              <td className="px-3 py-1.5 font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                {row.country}
              </td>
              <td className="px-3 py-1.5 text-zinc-500 dark:text-zinc-400 whitespace-nowrap text-xs">
                {row.region}
              </td>
              <td className="px-3 py-1.5 text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                {row.sector}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatUsd(row.valueAdded)}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                {formatPct(row.share)}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                {row.waterModelled ? "~" : ""}
                {formatKm3(row.water)}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatWaterIntensity(row.waterIntensityVal)}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                {formatTwh(row.energy)}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                {formatPowerIntensity(row.powerIntensityVal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-3 py-2 text-xs text-zinc-400 dark:text-zinc-500">
        ~ Water values marked with ~ are modelled estimates. Energy and power intensity are country-level.
      </p>
    </div>
  );
}
