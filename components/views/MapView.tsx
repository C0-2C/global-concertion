"use client";

import { useMemo } from "react";
import { ResponsiveChoropleth } from "@nivo/geo";
import type { Dataset } from "@/lib/data";
import { sectorSize, getEnergy, getWater } from "@/lib/data";
import type { ExplorerState, ExplorerActions } from "@/lib/useExplorerState";
import { visibleCountries } from "@/lib/useExplorerState";
import { SECTORS } from "@/lib/types";

// Type for the GeoJSON file we import
interface GeoFeature {
  type: "Feature";
  id: string;
  properties: { name: string };
  geometry: { type: string; coordinates: unknown };
}

interface GeoFeatureCollection {
  type: "FeatureCollection";
  features: GeoFeature[];
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const worldCountries: GeoFeatureCollection = require("@/public/data/world_countries.json") as GeoFeatureCollection;

interface Props {
  ds: Dataset;
  state: ExplorerState;
  actions: ExplorerActions;
}

interface MapDatum {
  id: string;
  value: number;
}

export default function MapView({ ds, state, actions }: Props) {
  const countries = useMemo(
    () => visibleCountries(state, ds.meta),
    [state, ds.meta],
  );

  const { mapData, domain, colors } = useMemo(() => {
    const year = state.year;
    const resource = state.resource;
    const activeSectors = state.sectors.length > 0 ? state.sectors : SECTORS;

    const data: MapDatum[] = [];

    for (const iso3 of countries) {
      let value: number | undefined;

      if (resource === "water") {
        let total = 0;
        let hasData = false;
        for (const s of activeSectors) {
          const w = getWater(ds, iso3, year, s);
          if (w) {
            total += w.waterKm3;
            hasData = true;
          }
        }
        if (hasData) value = total;
      } else if (resource === "power") {
        const en = getEnergy(ds, iso3, year);
        if (en) value = en.energyTwh;
      } else {
        let total = 0;
        let hasData = false;
        for (const s of activeSectors) {
          const v = sectorSize(ds, iso3, year, s, state.metric);
          if (v != null) {
            total += v;
            hasData = true;
          }
        }
        if (hasData) value = total;
      }

      if (value != null && value > 0) {
        data.push({ id: iso3, value });
      }
    }

    const maxVal = Math.max(...data.map((d) => d.value), 1);

    let colorScheme: string;
    if (resource === "water") {
      colorScheme = "blues";
    } else if (resource === "power") {
      colorScheme = "oranges";
    } else {
      colorScheme = "greens";
    }

    return {
      mapData: data,
      domain: [0, maxVal] as [number, number],
      colors: colorScheme,
    };
  }, [ds, state, countries]);

  if (mapData.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-400 dark:text-zinc-500 text-sm">
        No data for this selection.
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <ResponsiveChoropleth
        data={mapData}
        features={worldCountries.features}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        colors={colors}
        domain={domain}
        unknownColor="#e5e7eb"
        label="properties.name"
        projectionType="naturalEarth1"
        projectionScale={145}
        projectionTranslation={[0.5, 0.55]}
        projectionRotation={[0, 0, 0]}
        borderWidth={0.5}
        borderColor="#ffffff"
        isInteractive
        onClick={(feature) => {
          // feature.data.id holds the iso3 (matched via "id" field)
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const id: string = (feature as any).id ?? (feature.data as { id?: string })?.id;
          if (id) actions.setSelected(id);
        }}
        legends={[
          {
            anchor: "bottom-left",
            direction: "column",
            justify: true,
            translateX: 20,
            translateY: -20,
            itemsSpacing: 0,
            itemWidth: 94,
            itemHeight: 18,
            itemDirection: "left-to-right",
            itemTextColor: "#444444",
            itemOpacity: 0.85,
            symbolSize: 18,
          },
        ]}
      />
      <p className="absolute bottom-1 right-2 text-xs text-zinc-400 dark:text-zinc-500">
        Only ~40 covered countries are shaded.
      </p>
    </div>
  );
}
