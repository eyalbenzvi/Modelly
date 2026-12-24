import { useEffect, useState } from "react";
import type { LoadedModel } from "../engine/geometry";
import { loadModel } from "../engine/models";

type State = { source: string; version: number; model: LoadedModel | null; error: string | null };

export function useModel(source: string, version = 0): { model: LoadedModel | null; error: string | null } {
  const [state, set] = useState<State | null>(null);
  useEffect(() => {
    let alive = true;
    loadModel(source).then(
      (model) => alive && set({ source, version, model, error: null }),
      (e: Error) => alive && set({ source, version, model: null, error: e.message }),
    );
    return () => { alive = false; };
  }, [source, version]);
  return state && state.source === source ? state : { model: null, error: null };
}
