"use client";

// Loads the dataset once on the client and caches it across mounts.

import { useEffect, useState } from "react";
import { loadDataset, type Dataset } from "./data";

let cached: Dataset | null = null;
let inflight: Promise<Dataset> | null = null;

function getDataset(): Promise<Dataset> {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = loadDataset().then((ds) => {
      cached = ds;
      return ds;
    });
  }
  return inflight;
}

export interface DataState {
  data: Dataset | null;
  loading: boolean;
  error: string | null;
}

export function useData(): DataState {
  const [state, setState] = useState<DataState>({
    data: cached,
    loading: !cached,
    error: null,
  });

  useEffect(() => {
    if (cached) return;
    let active = true;
    getDataset()
      .then((ds) => active && setState({ data: ds, loading: false, error: null }))
      .catch(
        (e) =>
          active &&
          setState({ data: null, loading: false, error: String(e?.message ?? e) }),
      );
    return () => {
      active = false;
    };
  }, []);

  return state;
}
