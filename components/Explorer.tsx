"use client";

import { useData } from "@/lib/useData";
import { useExplorerState } from "@/lib/useExplorerState";
import Controls from "@/components/Controls";
import ViewSwitcher from "@/components/ViewSwitcher";
import DetailPanel from "@/components/DetailPanel";
import TreemapView from "@/components/views/TreemapView";
import MapView from "@/components/views/MapView";
import TrendsView from "@/components/views/TrendsView";
import TableView from "@/components/views/TableView";

export default function Explorer() {
  const { data, loading, error } = useData();

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-zinc-500 dark:text-zinc-400">Loading data…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <div className="text-center text-red-600 dark:text-red-400">
          <p className="text-lg font-semibold mb-1">Failed to load data</p>
          <p className="text-sm">{error ?? "Unknown error"}</p>
        </div>
      </div>
    );
  }

  return <ExplorerInner ds={data} />;
}

function ExplorerInner({ ds }: { ds: NonNullable<ReturnType<typeof useData>["data"]> }) {
  const [state, actions] = useExplorerState(ds.meta);

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
          Global Economy Explorer
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
          Explore the world economy by industry, size, geography, and resource use
          across {ds.meta.years.length} years and{" "}
          {ds.meta.countries.length} countries.
        </p>
      </header>

      {/* Main layout */}
      <div className="flex flex-1 flex-col md:flex-row gap-0 overflow-hidden">
        {/* Sidebar */}
        <div className="w-full md:w-72 flex-shrink-0 p-4 overflow-y-auto border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
          <Controls ds={ds} state={state} actions={actions} />
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col p-4 min-w-0">
          {/* View switcher */}
          <div className="mb-3">
            <ViewSwitcher state={state} actions={actions} />
          </div>

          {/* Chart area */}
          <div className="h-[60vh] min-h-[420px] relative">
            {state.view === "treemap" && (
              <TreemapView ds={ds} state={state} actions={actions} />
            )}
            {state.view === "map" && (
              <MapView ds={ds} state={state} actions={actions} />
            )}
            {state.view === "trends" && (
              <TrendsView ds={ds} state={state} />
            )}
            {state.view === "table" && (
              <TableView ds={ds} state={state} actions={actions} />
            )}
          </div>

          {/* Detail panel */}
          {state.selected && (
            <DetailPanel ds={ds} state={state} actions={actions} />
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 px-6 py-4 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex flex-wrap gap-x-6 gap-y-1 mb-2">
          {Object.entries(ds.meta.sources).map(([key, url]) => (
            <span key={key}>
              <span className="font-medium text-zinc-700 dark:text-zinc-300">{key}:</span>{" "}
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline text-blue-500"
              >
                {url}
              </a>
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 items-center">
          <span>Data generated: {ds.meta.generatedAt.slice(0, 10)}</span>
          <span className="text-zinc-400 dark:text-zinc-600">|</span>
          <span>
            <strong>Methodology note:</strong> Power intensity is country-level
            (OWID has no sector split). Water points marked &#126; are modelled
            estimates. Sectors are broad ISIC groups (Agriculture, Industry,
            Services).
          </span>
        </div>
      </footer>
    </div>
  );
}
