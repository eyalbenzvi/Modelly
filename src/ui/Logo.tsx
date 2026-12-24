/**
 * The mark: an M laid down in five beads of filament. The last bead, still
 * warm, is the accent colour.
 */
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="1 1 38 36" width={size} height={size * (36 / 38)} aria-hidden className="mark">
      <g strokeLinecap="round" strokeWidth="5.6" fill="none">
        <path stroke="currentColor" d="M4 33h3M33 33h3M4 26h3M18.5 26h3M33 26h3M4 19h4M14.5 19h11M32 19h4M4 12h11M25 12h11M4 5h5" />
        <path stroke="var(--accent)" d="M31 5h5" className="mark-hot" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo" dir="ltr">
      <Mark />
      <span>Modelly</span>
    </span>
  );
}

/** Small pictures drawn the same way: stacked beads. */
export function Beads({ rows, width = 5, gap = 6.6 }: { rows: [number, number][][]; width?: number; gap?: number }) {
  const h = (rows.length - 1) * gap;
  const top = (44 - h) / 2;
  return (
    <svg viewBox="0 0 44 44" className="beads" aria-hidden>
      <g strokeLinecap="round" strokeWidth={width} stroke="currentColor">
        {rows.flatMap((segments, i) =>
          segments.map(([a, b], j) => <line key={`${i}-${j}`} x1={a} x2={b} y1={top + i * gap} y2={top + i * gap} />),
        )}
      </g>
    </svg>
  );
}
