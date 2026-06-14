// Display formatting helpers (numbers, money, resource units).

import { format } from "d3-format";

const si = format(".3~s"); // 1.23G, 45.6M, ...
const pct1 = format(".1f");

/** US$ with a leading $ and SI suffix, e.g. $21.4T, $980B. */
export function formatUsd(value: number | undefined | null): string {
  if (value == null || !isFinite(value)) return "—";
  // d3 SI uses G/T; remap to finance-friendly suffixes.
  const s = si(value)
    .replace("G", "B")
    .replace("P", "Q");
  return `$${s}`;
}

/** Percentage to one decimal, e.g. 18.3%. */
export function formatPct(value: number | undefined | null): string {
  if (value == null || !isFinite(value)) return "—";
  return `${pct1(value)}%`;
}

/** Energy in TWh, SI-scaled, e.g. 26.6k TWh. */
export function formatTwh(value: number | undefined | null): string {
  if (value == null || !isFinite(value)) return "—";
  return `${si(value)} TWh`;
}

/** Water in km³, e.g. 444 km³. */
export function formatKm3(value: number | undefined | null): string {
  if (value == null || !isFinite(value)) return "—";
  return `${format(".3~r")(value)} km³`;
}

/** Water intensity: m³ per US$, e.g. 0.42 m³/$. */
export function formatWaterIntensity(value: number | undefined | null): string {
  if (value == null || !isFinite(value)) return "—";
  return `${format(".2~r")(value)} m³/$`;
}

/** Power intensity: kWh per int-$, e.g. 1.43 kWh/$. */
export function formatPowerIntensity(value: number | undefined | null): string {
  if (value == null || !isFinite(value)) return "—";
  return `${format(".2~r")(value)} kWh/$`;
}

/** Compact integer, e.g. 1,234. */
export function formatInt(value: number | undefined | null): string {
  if (value == null || !isFinite(value)) return "—";
  return format(",")(Math.round(value));
}
