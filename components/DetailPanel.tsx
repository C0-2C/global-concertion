"use client";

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
import { SECTORS } from "@/lib/types";
import { SECTOR_COLORS } from "@/lib/theme";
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

export default function DetailPanel({ ds, state, actions }: Props) {
  if (!state.selected) return null;

  const iso3 = state.selected;
  const year = state.year;
  const name = countryName(ds, iso3);
  const region = countryRegion(ds, iso3);
  const energy = getEnergy(ds, iso3, year);
  const pi = powerIntensity(ds, iso3, year);

  return (
    <div className="mt-4 p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{name}</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {region} &middot; {year}
          </p>
        </div>
        <button
          onClick={() => actions.setSelected(null)}
          className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-xl leading-none"
          aria-label="Close detail panel"
        >
          &times;
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Economic sectors */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2">
            Economy
          </h3>
          <table className="w-full text-sm">
            <tbody>
              {SECTORS.map((s) => {
                const row = getEconomy(ds, iso3, year, s);
                return (
                  <tr key={s} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                    <td className="py-1 pr-2">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: SECTOR_COLORS[s] }}
                        />
                        <span className="text-zinc-700 dark:text-zinc-300">{s}</span>
                      </span>
                    </td>
                    <td className="py-1 pr-2 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatUsd(row?.valueAddedUsd)}
                    </td>
                    <td className="py-1 text-right tabular-nums text-zinc-500 dark:text-zinc-400">
                      {formatPct(row?.sharePct)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Energy */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2">
            Energy (country-level)
          </h3>
          <dl className="text-sm space-y-1">
            <div className="flex justify-between">
              <dt className="text-zinc-500 dark:text-zinc-400">Primary energy</dt>
              <dd className="tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatTwh(energy?.energyTwh)}
              </dd>
            </div>
            {energy?.electricityTwh != null && (
              <div className="flex justify-between">
                <dt className="text-zinc-500 dark:text-zinc-400">Electricity</dt>
                <dd className="tabular-nums text-zinc-900 dark:text-zinc-100">
                  {formatTwh(energy.electricityTwh)}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-zinc-500 dark:text-zinc-400">Power intensity</dt>
              <dd className="tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatPowerIntensity(pi)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Water by sector */}
        <div className="sm:col-span-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2">
            Water withdrawal
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-zinc-400 dark:text-zinc-500 border-b border-zinc-100 dark:border-zinc-800">
                <th className="text-left py-1 font-normal">Sector</th>
                <th className="text-right py-1 font-normal">km³/yr</th>
                <th className="text-right py-1 font-normal">m³/$</th>
                <th className="text-right py-1 font-normal">Source</th>
              </tr>
            </thead>
            <tbody>
              {SECTORS.map((s) => {
                const w = getWater(ds, iso3, year, s);
                const wi = waterIntensity(ds, iso3, year, s);
                return (
                  <tr key={s} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                    <td className="py-1 pr-2">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: SECTOR_COLORS[s] }}
                        />
                        <span className="text-zinc-700 dark:text-zinc-300">{s}</span>
                      </span>
                    </td>
                    <td className="py-1 pr-2 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatKm3(w?.waterKm3)}
                    </td>
                    <td className="py-1 pr-2 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatWaterIntensity(wi?.value)}
                    </td>
                    <td className="py-1 text-right text-zinc-400 dark:text-zinc-500 text-xs">
                      {w?.modelled ? "~modelled" : w ? "measured" : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
            ~ denotes modelled/estimated values.
          </p>
        </div>
      </div>
    </div>
  );
}
