"use client";
import { useCallback, useEffect, useRef, useState } from "react";

interface State<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  stale: boolean;
  updatedAt: number | null;
}

/**
 * Poll a JSON endpoint every `intervalMs`. Preserves last good
 * data across polls (no layout jump on refresh).
 */
export function usePoll<T>(path: string, intervalMs = 10000) {
  const [state, setState] = useState<State<T>>({ data: null, loading: true, error: null, stale: false, updatedAt: null });
  const active = useRef(true);

  const load = useCallback(async () => {
    try {
      const r = await fetch(path);
      const j = await r.json();
      if (!active.current) return;
      if (!j.status) throw new Error(j.error || "Request failed");
      setState({ data: j.data as T, loading: false, error: null, stale: !!j.stale, updatedAt: j.updatedAt ?? Date.now() });
    } catch (e) {
      if (!active.current) return;
      setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : "Error" }));
    }
  }, [path]);

  useEffect(() => {
    active.current = true;
    load();
    const id = setInterval(load, intervalMs);
    return () => {
      active.current = false;
      clearInterval(id);
    };
  }, [load, intervalMs]);

  return state;
}
