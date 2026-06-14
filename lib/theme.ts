// Shared colour palettes for sectors, regions, and resource ramps.

import type { Sector } from "./types";

/** Stable, accessible colours per economic sector. */
export const SECTOR_COLORS: Record<Sector, string> = {
  Agriculture: "#22c55e", // green
  Industry: "#f59e0b", // amber
  Services: "#3b82f6", // blue
};

/** Ordered region palette (World Bank regions). */
export const REGION_COLORS: Record<string, string> = {
  "East Asia & Pacific": "#6366f1",
  "Europe & Central Asia": "#06b6d4",
  "Latin America & Caribbean": "#f59e0b",
  "Middle East, North Africa, Afghanistan & Pakistan": "#ef4444",
  "North America": "#3b82f6",
  "South Asia": "#a855f7",
  "Sub-Saharan Africa": "#10b981",
};

export function regionColor(region: string): string {
  return REGION_COLORS[region] ?? "#94a3b8";
}

/** Sequential ramps for the resource-intensity lens (low -> high). */
export const RESOURCE_RAMP = {
  power: ["#fff7ec", "#fc8d59", "#7f0000"], // oranges/reds
  water: ["#f7fbff", "#6baed6", "#08306b"], // blues
} as const;
