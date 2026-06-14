"use client";

// URL-synced explorer state, so every filtered view is a shareable link.

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SECTORS, type Meta, type Metric, type Resource, type Sector, type ViewId } from "./types";

export interface ExplorerState {
  view: ViewId;
  year: number;
  metric: Metric;
  resource: Resource;
  /** Included sectors (subset of SECTORS). */
  sectors: Sector[];
  /** Region filter; null = all regions. */
  region: string | null;
  /** Included countries (iso3); empty = all countries (within region). */
  countries: string[];
  /** Currently selected country for the detail panel; null = none. */
  selected: string | null;
}

const VIEWS: ViewId[] = ["treemap", "map", "trends", "table"];
const isView = (v: string | null): v is ViewId => !!v && VIEWS.includes(v as ViewId);

function parseState(params: URLSearchParams, meta: Meta): ExplorerState {
  const yearRaw = Number(params.get("year"));
  const year =
    Number.isFinite(yearRaw) && meta.years.includes(yearRaw)
      ? yearRaw
      : meta.yearRange.max;

  const sectorsRaw = params.get("sectors");
  const sectors = sectorsRaw
    ? (sectorsRaw.split(",").filter((s) => SECTORS.includes(s as Sector)) as Sector[])
    : SECTORS;

  const region = params.get("region");
  const countriesRaw = params.get("countries");
  const countries = countriesRaw ? countriesRaw.split(",").filter(Boolean) : [];

  const metric = params.get("metric") === "share" ? "share" : "absolute";
  const resourceRaw = params.get("resource");
  const resource: Resource =
    resourceRaw === "power" || resourceRaw === "water" ? resourceRaw : "none";

  return {
    view: isView(params.get("view")) ? (params.get("view") as ViewId) : "treemap",
    year,
    metric,
    resource,
    sectors: sectors.length ? sectors : SECTORS,
    region: region && meta.regions.includes(region) ? region : null,
    countries,
    selected: params.get("sel"),
  };
}

function serialize(state: ExplorerState, meta: Meta): string {
  const p = new URLSearchParams();
  if (state.view !== "treemap") p.set("view", state.view);
  if (state.year !== meta.yearRange.max) p.set("year", String(state.year));
  if (state.metric !== "absolute") p.set("metric", state.metric);
  if (state.resource !== "none") p.set("resource", state.resource);
  if (state.sectors.length !== SECTORS.length) p.set("sectors", state.sectors.join(","));
  if (state.region) p.set("region", state.region);
  if (state.countries.length) p.set("countries", state.countries.join(","));
  if (state.selected) p.set("sel", state.selected);
  return p.toString();
}

export interface ExplorerActions {
  setView: (v: ViewId) => void;
  setYear: (y: number) => void;
  setMetric: (m: Metric) => void;
  setResource: (r: Resource) => void;
  setSectors: (s: Sector[]) => void;
  toggleSector: (s: Sector) => void;
  setRegion: (r: string | null) => void;
  setCountries: (c: string[]) => void;
  toggleCountry: (iso3: string) => void;
  setSelected: (iso3: string | null) => void;
}

export function useExplorerState(meta: Meta): [ExplorerState, ExplorerActions] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const state = useMemo(
    () => parseState(new URLSearchParams(searchParams.toString()), meta),
    [searchParams, meta],
  );

  const commit = useCallback(
    (next: ExplorerState) => {
      const qs = serialize(next, meta);
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, meta],
  );

  const actions = useMemo<ExplorerActions>(
    () => ({
      setView: (view) => commit({ ...state, view }),
      setYear: (year) => commit({ ...state, year }),
      setMetric: (metric) => commit({ ...state, metric }),
      setResource: (resource) => commit({ ...state, resource }),
      setSectors: (sectors) =>
        commit({ ...state, sectors: sectors.length ? sectors : SECTORS }),
      toggleSector: (s) => {
        const has = state.sectors.includes(s);
        const sectors = has
          ? state.sectors.filter((x) => x !== s)
          : [...state.sectors, s];
        commit({ ...state, sectors: sectors.length ? sectors : state.sectors });
      },
      setRegion: (region) => commit({ ...state, region, countries: [] }),
      setCountries: (countries) => commit({ ...state, countries }),
      toggleCountry: (iso3) => {
        const has = state.countries.includes(iso3);
        const countries = has
          ? state.countries.filter((x) => x !== iso3)
          : [...state.countries, iso3];
        commit({ ...state, countries });
      },
      setSelected: (selected) => commit({ ...state, selected }),
    }),
    [state, commit],
  );

  return [state, actions];
}

/** Resolve the iso3 set a view should display, honouring region + country filters. */
export function visibleCountries(state: ExplorerState, meta: Meta): string[] {
  let list = meta.countries;
  if (state.region) list = list.filter((c) => c.region === state.region);
  if (state.countries.length) {
    const set = new Set(state.countries);
    list = list.filter((c) => set.has(c.iso3));
  }
  return list.map((c) => c.iso3);
}
