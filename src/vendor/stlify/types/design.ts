/** Subset of stlify `types/design.ts` that the vendored analysis modules need. */
export type IssueSeverity = "ok" | "warning" | "critical";

export interface ModelIssue {
  code: string;
  severity: IssueSeverity;
  titleHe: string;
  detailHe: string;
  /** Suggested corrective action, Hebrew. */
  actionHe?: string;
  /** World-space location to highlight, when known. */
  location?: { x: number; y: number; z: number };
  layerId?: string;
  modifierId?: string;
}
