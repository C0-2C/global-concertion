"use client";

import { useMemo } from "react";
import { ResponsiveLine } from "@nivo/line";
import type { Dataset } from "@/lib/data";
import { countryName, sectorSize } from "@/lib/data";
import type { ExplorerState } from "@/lib/useExplorerState";
import { visibleCountries } from "@/lib/useExplorerState";
import { SECTORS, type Sector } from "@/lib/types";
import { SECTOR_COLORS } from "@/lib/theme";
import { formatUsd, formatPct } from "@/lib/format";

interface Props {
  ds: Dataset;
  state: ExplorerState;
}

export default function TrendsView({ ds, state }: Props) {
  const countries = useMemo(
    () => visibleCountries(state, ds.meta),
    [state, ds.meta],
  );

  const series = useMemo(() => {
    const years = ds.meta.years;
    const activeSectors = state.sectors.length > 0 ? state.sectors : SECTORS;
    const metric = state.metric;

    if (state.selected) {
      // One line per sector for the selected country
      const iso3 = state.selected;
      return activeSectors.map((sector: Sector) => ({
        id: sector,
        color: SECTOR_COLORS[sector],
        data: years.map((y) => ({
          x: y,
          y: sectorSize(ds, iso3, y, sector, metric) ?? null,
        })),
      }));
    } else {
      // One line per sector, summed across visible countries
      return activeSectors.map((sector: Sector) => ({
        id: sector,
        color: SECTOR_COLORS[sector],
        data: years.map((y) => {
          if (metric === "absolute") {
            let total = 0;
            let hasData = false;
            for (const iso3 of countries) {
              const v = sectorSize(ds, iso3, y, sector, "absolute");
              if (v != null) {
                total += v;
                hasData = true;
              }
            }
            return { x: y, y: hasData ? total : null };
          } else {
            // Weighted average share
            let weightedSum = 0;
            let totalWeight = 0;
            for (const iso3 of countries) {
              const absVal = sectorSize(ds, iso3, y, sector, "absolute");
              const shareVal = sectorSize(ds, iso3, y, sector, "share");
              if (absVal != null && shareVal != null) {
                weightedSum += shareVal * absVal;
                totalWeight += absVal;
              }
            }
            return {
              x: y,
              y: totalWeight > 0 ? weightedSum / totalWeight : null,
            };
          }
        }),
      }));
    }
  }, [ds, state, countries]);

  const hasData = series.some((s) => s.data.some((d) => d.y != null));

  if (!hasData) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-400 dark:text-zinc-500 text-sm">
        No data for this selection.
      </div>
    );
  }

  const title = state.selected
    ? `${countryName(ds, state.selected)} — ${state.metric === "absolute" ? "Value added (US$)" : "Share of GDP (%)"}`
    : `All visible countries — ${state.metric === "absolute" ? "Total value added (US$)" : "Avg. share of GDP (%)"}`;

  const yFormat =
    state.metric === "absolute"
      ? (v: number) => formatUsd(v)
      : (v: number) => formatPct(v);

  return (
    <div className="relative w-full h-full">
      <p className="absolute top-0 left-0 text-xs text-zinc-500 dark:text-zinc-400 font-medium px-2 pt-1 z-10">
        {title}
      </p>
      <ResponsiveLine
        data={series}
        margin={{ top: 30, right: 20, bottom: 50, left: 72 }}
        xScale={{ type: "point" }}
        yScale={{
          type: "linear",
          min: "auto",
          max: "auto",
          stacked: false,
        }}
        yFormat={(v) => yFormat(Number(v))}
        axisBottom={{
          tickSize: 5,
          tickPadding: 5,
          tickRotation: -30,
          legend: "Year",
          legendOffset: 42,
          legendPosition: "middle",
          tickValues: ds.meta.years.filter((_, i) => i % 4 === 0),
        }}
        axisLeft={{
          tickSize: 5,
          tickPadding: 5,
          format: (v) => yFormat(Number(v)),
          legend:
            state.metric === "absolute" ? "Value added" : "Share of GDP",
          legendOffset: -68,
          legendPosition: "middle",
        }}
        colors={(s) => (s as { color: string }).color}
        lineWidth={2}
        pointSize={4}
        pointColor={{ from: "color" }}
        pointBorderWidth={2}
        pointBorderColor={{ from: "color", modifiers: [["darker", 0.3]] }}
        enableSlices="x"
        sliceTooltip={({ slice }) => (
          <div className="bg-white dark:bg-zinc-800 shadow-lg rounded-lg p-3 text-sm">
            <div className="font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              {slice.points[0]?.data.x}
            </div>
            {slice.points.map((p) => (
              <div key={p.id} className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: p.color }}
                />
                <span className="text-zinc-600 dark:text-zinc-300">{p.seriesId}:</span>
                <span className="font-mono text-zinc-900 dark:text-zinc-100">{p.data.yFormatted}</span>
              </div>
            ))}
          </div>
        )}
        legends={[
          {
            anchor: "bottom",
            direction: "row",
            justify: false,
            translateX: 0,
            translateY: 50,
            itemsSpacing: 0,
            itemDirection: "left-to-right",
            itemWidth: 100,
            itemHeight: 20,
            symbolSize: 12,
            symbolShape: "circle",
          },
        ]}
        theme={{
          axis: {
            ticks: { text: { fontSize: 10 } },
            legend: { text: { fontSize: 11 } },
          },
          grid: {
            line: { stroke: "#e4e4e7", strokeWidth: 1 },
          },
        }}
      />
    </div>
  );
}
