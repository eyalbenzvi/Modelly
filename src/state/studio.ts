import { create } from "zustand";
import { persist } from "zustand/middleware";
import { productById, sampleById } from "../data/products";
import type { GeometryStats, MaterialId, PrintConfig, PurposeId, TechId } from "../data/types";
import { applyPurpose, BASE_CONFIG, normalize, switchMaterial, switchTech } from "../engine/simple";

export type Mode = "simple" | "pro";

interface Wanted {
  color: string;
  accent: string | null;
}

interface StudioState {
  mode: Mode;
  /** One canonical config per model, shared by both modes. */
  configs: Record<string, PrintConfig>;
  /** Colours the customer actually chose, before material limits. */
  wanted: Record<string, Wanted>;
  /** Warnings the customer chose to live with, per model. */
  accepted: Record<string, string[]>;
  uploads: { id: string; name: string; dims: string; at: number }[];
  setMode(mode: Mode): void;
  ensure(source: string, stats: GeometryStats): void;
  replace(source: string, config: PrintConfig): void;
  patch(source: string, patch: Partial<PrintConfig>): void;
  /** Write a finished config without touching the remembered colours. */
  apply(source: string, config: PrintConfig): void;
  accept(source: string, finding: string, on: boolean): void;
  purpose(source: string, id: PurposeId, stats: GeometryStats): void;
  tech(source: string, id: TechId): void;
  material(source: string, id: MaterialId): void;
  addUpload(id: string, name: string, stats: GeometryStats): void;
  removeUpload(id: string): void;
}

export function defaultConfig(source: string, stats: GeometryStats): PrintConfig {
  const p = productById(source);
  if (p) return applyPurpose({ ...BASE_CONFIG, color: p.color, accent: p.accent }, p.purpose, stats);
  return applyPurpose(BASE_CONFIG, source === "sample-gear" ? "strong" : "everyday", stats);
}

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => {
      const write = (source: string, config: PrintConfig, wanted?: Wanted) =>
        set((s) => ({
          configs: { ...s.configs, [source]: config },
          wanted: wanted ? { ...s.wanted, [source]: wanted } : s.wanted,
        }));
      const current = (source: string) => get().configs[source] ?? BASE_CONFIG;
      const wish = (source: string): Wanted => get().wanted[source] ?? current(source);
      return {
        mode: "simple",
        configs: {},
        wanted: {},
        accepted: {},
        uploads: [],
        setMode: (mode) => set({ mode }),
        ensure: (source, stats) => {
          if (get().configs[source]) return;
          const c = defaultConfig(source, stats);
          const p = productById(source);
          write(source, c, p ? { color: p.color, accent: p.accent } : { color: c.color, accent: c.accent });
        },
        replace: (source, config) => write(source, normalize(config), { color: config.color, accent: config.accent }),
        patch: (source, patch) => {
          const next = normalize({ ...current(source), ...patch });
          const w = wish(source);
          write(source, next, {
            color: patch.color ?? w.color,
            accent: patch.accent !== undefined ? patch.accent : w.accent,
          });
        },
        apply: (source, config) => write(source, normalize(config)),
        accept: (source, finding, on) =>
          set((s) => {
            const rest = (s.accepted[source] ?? []).filter((f) => f !== finding);
            return { accepted: { ...s.accepted, [source]: on ? [...rest, finding] : rest } };
          }),
        purpose: (source, id, stats) => write(source, applyPurpose(current(source), id, stats, wish(source))),
        tech: (source, id) => write(source, switchTech(current(source), id, wish(source))),
        material: (source, id) => write(source, switchMaterial(current(source), id, wish(source))),
        addUpload: (id, name, stats) => {
          const d = stats.dims;
          const dims = [d.x, d.y, d.z].map((v) => Math.round(v)).join("×");
          set((s) => ({ uploads: [{ id, name, dims, at: Date.now() }, ...s.uploads.filter((u) => u.id !== id)].slice(0, 8) }));
        },
        removeUpload: (id) => set((s) => ({ uploads: s.uploads.filter((u) => u.id !== id) })),
      };
    },
    { name: "modelly-studio", version: 1 },
  ),
);

export const nameOf = (source: string): string =>
  productById(source)?.name ?? sampleById(source)?.name ?? useStudio.getState().uploads.find((u) => u.id === source)?.name ?? "הדגם שלי";
