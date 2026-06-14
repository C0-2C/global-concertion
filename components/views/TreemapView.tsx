"use client";

import { useMemo } from "react";
import { ResponsiveTreeMap } from "@nivo/treemap";
import type { Dataset } from "@/lib/data";
import {
  countryName,
  sectorSize,
  waterIntensity,
  powerIntensity,
} from "@/lib/data";
import type { ExplorerState, ExplorerActions } from "@/lib/useExplorerState";
import { visibleCountries } from "@/lib/useExplorerState";
import { SECTORS, type Sector } from "@/lib/types";
import { SECTOR_COLORS, RESOURCE_RAMP } from "@/lib/theme";
import {
  formatUsd,
  formatPct,
  formatWaterIntensity,
  formatPowerIntensity,
} from "@/lib/format";

interface Props {
  ds: Dataset;
  state: ExplorerState;
  actions: ExplorerActions;
}

interface LeafDatum {
  id: string;
  name: string;
  iso3: string;
  sector: Sector;
  value: number;
  resourceValue?: number;
  modelled?: boolean;
}

interface SectorNode {
  id: string;
  children: LeafDatum[];
}

interface RootNode {
  id: string;
  children: SectorNode[];
}

/** Linear interpolation between two hex colours at t in [0,1]. */
function interpolateHex(a: string, b: string, t: number): string {
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bv = Math.round(ab + (bb - ab) * t);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${bv.toString(16).padStart(2, "0")}`;
}

function rampColor(ramp: readonly string[], t: number): string {
  if (ramp.length === 0) return "#999";
  if (ramp.length === 1) return ramp[0];
  const segments = ramp.length - 1;
  const scaled = t * segments;
  const idx = Math.min(Math.floor(scaled), segments - 1);
  const localT = scaled - idx;
  return interpolateHex(ramp[idx], ramp[idx + 1], localT);
}

export default function TreemapView({ ds, state, actions }: Props) {
  const countries = useMemo(
    () => visibleCountries(state, ds.meta),
    [state, ds.meta],
  );

  const { data, colorMap, minVal, maxVal } = useMemo(() => {
    const activeSectors = state.sectors.length > 0 ? state.sectors : SECTORS;
    const year = state.year;
    const resource = state.resource;

    // Collect resource values to find domain
    const resourceValues: number[] = [];

    const children: SectorNode[] = activeSectors.map((sector) => {
      const leaves: LeafDatum[] = [];
      for (const iso3 of countries) {
        const v = sectorSize(ds, iso3, year, sector, state.metric);
        if (!v || v <= 0) continue;

        let resourceValue: number | undefined;
        let modelled: boolean | undefined;

        if (resource === "water") {
          const wi = waterIntensity(ds, iso3, year, sector);
          if (wi) {
            resourceValue = wi.value;
            modelled = wi.modelled;
          }
        } else if (resource === "power") {
          const pi = powerIntensity(ds, iso3, year);
          if (pi != null) {
            resourceValue = pi;
          }
        }

        if (resourceValue != null) {
          resourceValues.push(resourceValue);
        }

        leaves.push({
          id: `${sector}::${iso3}`,
          name: countryName(ds, iso3),
          iso3,
          sector,
          value: v,
          resourceValue,
          modelled,
        });
      }
      return { id: sector, children: leaves };
    });

    // Build color lookup
    const colorLookup = new Map<string, string>();
    const min = Math.min(...resourceValues);
    const max = Math.max(...resourceValues);
    const range = max - min || 1;

    const ramp = resource === "power" ? RESOURCE_RAMP.power : RESOURCE_RAMP.water;

    for (const sec of children) {
      for (const leaf of sec.children) {
        if (resource !== "none" && leaf.resourceValue != null) {
          const t = (leaf.resourceValue - min) / range;
          colorLookup.set(leaf.id, rampColor(ramp, t));
        } else {
          colorLookup.set(leaf.id, SECTOR_COLORS[leaf.sector]);
        }
      }
    }

    return {
      data: { id: "root", children } as RootNode,
      colorMap: colorLookup,
      minVal: min,
      maxVal: max,
    };
  }, [ds, state, countries]);

  const totalLeaves = data.children.reduce(
    (sum, sec) => sum + sec.children.length,
    0,
  );

  if (totalLeaves === 0) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-400 dark:text-zinc-500 text-sm">
        No data for this selection.
      </div>
    );
  }

  return (
    <ResponsiveTreeMap<LeafDatum | SectorNode | RootNode>
      data={data}
      identity="id"
      value="value"
      leavesOnly
      innerPadding={2}
      outerPadding={6}
      label={(node) => {
        // Only show label for leaf nodes that have iso3
        const d = node.data as Partial<LeafDatum>;
        return d.name ?? node.id;
      }}
      labelSkipSize={30}
      enableParentLabel={false}
      colors={(node) => {
        const id = node.id;
        return colorMap.get(id) ?? "#94a3b8";
      }}
      borderWidth={1}
      borderColor={{ from: "color", modifiers: [["darker", 0.3]] }}
      tooltip={({ node }) => {
        const d = node.data as Partial<LeafDatum>;
        const iso3 = d.iso3;
        const sector = d.sector;
        if (!iso3 || !sector) return null;

        const sizeLabel =
          state.metric === "absolute"
            ? formatUsd(node.value)
            : formatPct(node.value);

        return (
          <div className="bg-white dark:bg-zinc-800 shadow-lg rounded-lg p-3 text-sm min-w-[180px]">
            <div className="font-semibold text-zinc-900 dark:text-zinc-50 mb-1">
              {d.name}
            </div>
            <div className="text-zinc-500 dark:text-zinc-400 text-xs mb-2">
              {sector}
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-zinc-500 dark:text-zinc-400">
                {state.metric === "absolute" ? "Value added" : "Share of GDP"}
              </span>
              <span className="font-mono text-zinc-900 dark:text-zinc-100">
                {sizeLabel}
              </span>
            </div>
            {state.resource === "water" && d.resourceValue != null && (
              <div className="flex justify-between gap-4 mt-1">
                <span className="text-zinc-500 dark:text-zinc-400">
                  Water intensity{d.modelled ? " (~)" : ""}
                </span>
                <span className="font-mono text-zinc-900 dark:text-zinc-100">
                  {formatWaterIntensity(d.resourceValue)}
                </span>
              </div>
            )}
            {state.resource === "power" && d.resourceValue != null && (
              <div className="flex justify-between gap-4 mt-1">
                <span className="text-zinc-500 dark:text-zinc-400">
                  Power intensity
                </span>
                <span className="font-mono text-zinc-900 dark:text-zinc-100">
                  {formatPowerIntensity(d.resourceValue)}
                </span>
              </div>
            )}
          </div>
        );
      }}
      onClick={(node) => {
        const d = node.data as Partial<LeafDatum>;
        if (d.iso3) actions.setSelected(d.iso3);
      }}
      theme={{
        labels: {
          text: { fontSize: 11, fill: "#fff", fontWeight: 600 },
        },
      }}
    />
  );
}
