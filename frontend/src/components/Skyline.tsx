/** Decorative row of homes. Shapes only: it carries no data, so it is hidden from assistive tech. */
const HOMES = [
  { x: 6, w: 54, h: 58, kind: "built" },
  { x: 70, w: 46, h: 82, kind: "plan" },
  { x: 126, w: 60, h: 66, kind: "built" },
  { x: 196, w: 44, h: 96, kind: "built" },
  { x: 250, w: 58, h: 54, kind: "plan" },
  { x: 318, w: 48, h: 76, kind: "built" },
  { x: 376, w: 62, h: 62, kind: "plan" },
] as const;

export function Skyline({ compact = false }: { compact?: boolean }) {
  const homes = compact ? HOMES.slice(0, 5) : HOMES;
  const width = compact ? 312 : 448;
  return (
    <svg className={compact ? "skyline compact" : "skyline"} viewBox={`0 0 ${width} 112`} aria-hidden="true" focusable="false">
      <path d={`M0 108.5H${width}`} className="sky-ground" />
      {homes.map((h, i) => {
        const top = 108 - h.h;
        return (
          <g key={h.x} className={`sky-home ${h.kind}`} style={{ ["--i" as string]: i }}>
            <path d={`M${h.x} 108V${top + 14}L${h.x + h.w / 2} ${top}L${h.x + h.w} ${top + 14}V108Z`} />
            <rect x={h.x + h.w / 2 - 5} y={96} width={10} height={12} rx={2} className="sky-door" />
            {h.h > 70 && <rect x={h.x + 9} y={top + 28} width={9} height={9} rx={2} className="sky-win" />}
          </g>
        );
      })}
      <circle cx={width - 24} cy={22} r={13} className="sky-sun" />
    </svg>
  );
}
