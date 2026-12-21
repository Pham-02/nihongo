"use client";

import { useEffect, useState } from "react";

export interface DataState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/** Load async data (static datasets) with loading and error states. */
export function useData<T>(loader: () => Promise<T>, deps: unknown[] = []): DataState<T> {
  const [state, setState] = useState<DataState<T>>({ data: null, error: null, loading: true });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => live && setState({ data, error: null, loading: false }))
      .catch((e) => live && setState({ data: null, error: e instanceof Error ? e.message : "Failed to load", loading: false }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
