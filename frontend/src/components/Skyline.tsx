import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useState, type PointerEvent } from "react";

/**
 * Decorative street of homes. It carries no data, so it is hidden from assistive tech and nothing here is keyboard-only.
 * Pointer play: the sun follows you, windows glow as you pass, homes lift on hover, and a click builds a dashed outline
 * (or takes a home back to an outline). Reduced motion keeps the picture and the click, and drops the movement.
 */
type Shape = "house" | "block" | "tower";
interface Home { x: number; w: number; h: number; shape: Shape; built: boolean }

const HOMES: Home[] = [
  { x: 8, w: 58, h: 62, shape: "house", built: true },
  { x: 78, w: 54, h: 96, shape: "block", built: false },
  { x: 146, w: 62, h: 70, shape: "house", built: true },
  { x: 222, w: 50, h: 118, shape: "tower", built: true },
  { x: 286, w: 60, h: 66, shape: "house", built: false },
  { x: 360, w: 56, h: 100, shape: "block", built: true },
  { x: 430, w: 62, h: 72, shape: "house", built: false },
];
const GROUND = 132;
const SPRING = { type: "spring", stiffness: 380, damping: 26 } as const;

function Glow({ cx, cy, px }: { cx: number; cy: number; px: MotionValue<number> }) {
  const near = useTransform(px, (p) => Math.max(0, 1 - Math.abs(p - cx) / 70));
  return (
    <>
      <rect x={cx - 5} y={cy - 5} width={10} height={10} rx={2} className="sky-win" />
      <motion.rect x={cx - 5} y={cy - 5} width={10} height={10} rx={2} className="sky-win-lit" style={{ opacity: near }} />
    </>
  );
}

function Windows({ h, top, px }: { h: Home; top: number; px: MotionValue<number> }) {
  const cx = h.x + h.w / 2;
  if (h.shape === "house") return <><Glow cx={h.x + 16} cy={top + 34} px={px} /><Glow cx={h.x + h.w - 16} cy={top + 34} px={px} /></>;
  const rows = Math.floor((h.h - 26) / 22);
  return (
    <>
      {Array.from({ length: rows }, (_, r) =>
        [-1, 1].map((s) => <Glow key={`${r}${s}`} cx={cx + s * 11} cy={top + 20 + r * 22} px={px} />),
      )}
    </>
  );
}

function Building({ h, i, built, onToggle, px }: { h: Home; i: number; built: boolean; onToggle: () => void; px: MotionValue<number> }) {
  const reduce = useReducedMotion();
  const top = GROUND - h.h;
  const roof = h.shape === "house" ? `M${h.x} ${GROUND}V${top + 18}L${h.x + h.w / 2} ${top}L${h.x + h.w} ${top + 18}V${GROUND}Z` : `M${h.x} ${GROUND}V${top}H${h.x + h.w}V${GROUND}Z`;
  return (
    <motion.g
      className={`sky-home ${built ? "built" : "plan"}`}
      initial={reduce ? false : { opacity: 0, scaleY: 0.2 }}
      animate={{ opacity: 1, scaleY: 1 }}
      transition={{ duration: 0.7, delay: 0.4 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduce ? undefined : { y: -7 }}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      onClick={onToggle}
      style={{ transformBox: "fill-box", transformOrigin: "bottom" }}
    >
      <motion.path d={roof} animate={{ fillOpacity: built ? 1 : 0 }} transition={reduce ? { duration: 0 } : SPRING} className="sky-body" />
      {h.shape === "house" && built && <rect x={h.x + h.w - 18} y={top - 4} width={8} height={14} className="sky-chimney" />}
      <rect x={h.x + h.w / 2 - 5} y={GROUND - 14} width={10} height={14} rx={2} className="sky-door" />
      <g className="sky-windows" style={{ opacity: built ? 1 : 0 }}>{built && <Windows h={h} top={top} px={px} />}</g>
    </motion.g>
  );
}

export function Skyline({ compact = false }: { compact?: boolean }) {
  const reduce = useReducedMotion();
  const [built, setBuilt] = useState(() => HOMES.map((h) => h.built));
  const width = 500;
  const px = useMotionValue(width / 2);
  const sunX = useSpring(useTransform(px, [0, width], [-18, 18]), { stiffness: 90, damping: 18 });
  const sunY = useSpring(useTransform(px, [0, width / 2, width], [4, -6, 4]), { stiffness: 90, damping: 18 });

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - box.left) / box.width) * width);
  };
  const toggle = (i: number) => setBuilt((b) => b.map((v, j) => (j === i ? !v : v)));

  return (
    <svg
      className={compact ? "skyline compact" : "skyline"}
      viewBox={`0 0 ${width} 150`}
      aria-hidden="true"
      focusable="false"
      onPointerMove={reduce ? undefined : move}
      onPointerLeave={() => px.set(width / 2)}
    >
      <motion.g style={{ x: reduce ? 0 : sunX, y: reduce ? 0 : sunY }}>
        <circle cx={width - 36} cy={30} r={22} className="sky-halo" />
        <circle cx={width - 36} cy={30} r={13} className="sky-sun" />
      </motion.g>
      <path d={`M0 ${GROUND + 1}H${width}`} className="sky-ground" />
      {HOMES.map((h, i) => (
        <Building key={h.x} h={h} i={i} built={built[i]!} onToggle={() => toggle(i)} px={px} />
      ))}
    </svg>
  );
}
