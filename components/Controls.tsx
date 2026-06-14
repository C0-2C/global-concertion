"use client";

import { useEffect, useRef, useState } from "react";
import type { Dataset } from "@/lib/data";
import type { ExplorerState, ExplorerActions } from "@/lib/useExplorerState";
import type { Sector } from "@/lib/types";
import { SECTOR_COLORS } from "@/lib/theme";

interface Props {
  ds: Dataset;
  state: ExplorerState;
  actions: ExplorerActions;
}

export default function Controls({ ds, state, actions }: Props) {
  // Play/Pause animation state
  const [playing, setPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Country search filter
  const [search, setSearch] = useState("");

  // Derive the countries to show in the list
  const regionCountries = state.region
    ? ds.meta.countries.filter((c) => c.region === state.region)
    : ds.meta.countries;

  const filteredCountries = search
    ? regionCountries.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase()),
      )
    : regionCountries;

  // Hold the current year in a ref so the interval callback always sees the latest.
  const yearRef = useRef(state.year);
  yearRef.current = state.year;

  // Play animation: advance through the years on an interval, looping.
  useEffect(() => {
    if (!playing) return;
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      const years = ds.meta.years;
      const currentIdx = years.indexOf(yearRef.current);
      const nextIdx = currentIdx === years.length - 1 ? 0 : currentIdx + 1;
      actions.setYear(years[nextIdx]);
    }, 900);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, ds.meta.years]);

  const sectors: Sector[] = ["Agriculture", "Industry", "Services"];

  const yearMin = ds.meta.years[0];
  const yearMax = ds.meta.years[ds.meta.years.length - 1];
  const yearIdx = ds.meta.years.indexOf(state.year);

  return (
    <aside className="flex flex-col gap-5 p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm">
      {/* Year control */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">Year</span>
          <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 tabular-nums">
            {state.year}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={ds.meta.years.length - 1}
          value={yearIdx >= 0 ? yearIdx : 0}
          onChange={(e) => {
            setPlaying(false);
            actions.setYear(ds.meta.years[Number(e.target.value)]);
          }}
          className="w-full accent-blue-500"
          aria-label="Select year"
        />
        <div className="flex justify-between text-xs text-zinc-400 mt-1">
          <span>{yearMin}</span>
          <span>{yearMax}</span>
        </div>
        <button
          onClick={() => setPlaying((p) => !p)}
          className={
            "mt-2 w-full py-1.5 rounded-lg font-medium transition-colors " +
            (playing
              ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700")
          }
        >
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
      </section>

      <hr className="border-zinc-200 dark:border-zinc-700" />

      {/* Sector multiselect */}
      <section>
        <div className="font-semibold text-zinc-700 dark:text-zinc-300 mb-2">Industry</div>
        <div className="flex flex-col gap-1.5">
          {sectors.map((s) => {
            const active = state.sectors.includes(s);
            const color = SECTOR_COLORS[s];
            return (
              <button
                key={s}
                onClick={() => actions.toggleSector(s)}
                className={
                  "flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors " +
                  (active
                    ? "border-transparent text-white"
                    : "border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800")
                }
                style={active ? { backgroundColor: color, borderColor: color } : {}}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: color }}
                />
                {s}
              </button>
            );
          })}
        </div>
      </section>

      <hr className="border-zinc-200 dark:border-zinc-700" />

      {/* Size metric toggle */}
      <section>
        <div className="font-semibold text-zinc-700 dark:text-zinc-300 mb-2">Size metric</div>
        <div className="flex rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700">
          {(["absolute", "share"] as const).map((m) => (
            <button
              key={m}
              onClick={() => actions.setMetric(m)}
              className={
                "flex-1 py-1.5 text-xs font-medium transition-colors " +
                (state.metric === m
                  ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                  : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700")
              }
            >
              {m === "absolute" ? "US$" : "% GDP"}
            </button>
          ))}
        </div>
      </section>

      <hr className="border-zinc-200 dark:border-zinc-700" />

      {/* Resource lens */}
      <section>
        <div className="font-semibold text-zinc-700 dark:text-zinc-300 mb-2">Resource lens</div>
        <div className="flex flex-col gap-1">
          {(["none", "power", "water"] as const).map((r) => (
            <button
              key={r}
              onClick={() => actions.setResource(r)}
              className={
                "flex items-center gap-2 px-3 py-1.5 rounded-lg text-left transition-colors " +
                (state.resource === r
                  ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                  : "bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700")
              }
            >
              <span>{r === "none" ? "None" : r === "power" ? "⚡ Power" : "💧 Water"}</span>
            </button>
          ))}
        </div>
        {state.resource === "power" && (
          <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
            Country-level — not split by sector.
          </p>
        )}
      </section>

      <hr className="border-zinc-200 dark:border-zinc-700" />

      {/* Region select */}
      <section>
        <div className="font-semibold text-zinc-700 dark:text-zinc-300 mb-2">Region</div>
        <select
          value={state.region ?? ""}
          onChange={(e) => actions.setRegion(e.target.value || null)}
          className="w-full px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm"
        >
          <option value="">All regions</option>
          {ds.meta.regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </section>

      <hr className="border-zinc-200 dark:border-zinc-700" />

      {/* Country multiselect */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">Countries</span>
          {state.countries.length > 0 && (
            <button
              onClick={() => actions.setCountries([])}
              className="text-xs text-blue-500 hover:underline"
            >
              Clear ({state.countries.length})
            </button>
          )}
        </div>
        <input
          type="text"
          placeholder="Search…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs mb-2"
        />
        <div className="max-h-40 overflow-y-auto flex flex-col gap-0.5">
          {filteredCountries.slice(0, 60).map((c) => {
            const checked = state.countries.includes(c.iso3);
            return (
              <label
                key={c.iso3}
                className="flex items-center gap-2 px-1 py-0.5 rounded hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => actions.toggleCountry(c.iso3)}
                  className="rounded"
                />
                <span className="text-zinc-700 dark:text-zinc-300 truncate">{c.name}</span>
              </label>
            );
          })}
          {filteredCountries.length > 60 && (
            <p className="text-xs text-zinc-400 px-1">
              +{filteredCountries.length - 60} more — refine search
            </p>
          )}
        </div>
      </section>
    </aside>
  );
}
