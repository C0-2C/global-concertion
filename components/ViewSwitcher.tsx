"use client";

import type { ExplorerState, ExplorerActions } from "@/lib/useExplorerState";
import type { ViewId } from "@/lib/types";

interface Props {
  state: ExplorerState;
  actions: ExplorerActions;
}

const VIEWS: { id: ViewId; label: string }[] = [
  { id: "treemap", label: "Treemap" },
  { id: "map", label: "Map" },
  { id: "trends", label: "Trends" },
  { id: "table", label: "Table" },
];

export default function ViewSwitcher({ state, actions }: Props) {
  return (
    <div className="flex gap-1 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
      {VIEWS.map((v) => {
        const active = state.view === v.id;
        return (
          <button
            key={v.id}
            onClick={() => actions.setView(v.id)}
            className={
              "flex-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors " +
              (active
                ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-sm"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200")
            }
          >
            {v.label}
          </button>
        );
      })}
    </div>
  );
}
