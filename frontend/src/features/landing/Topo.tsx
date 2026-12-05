import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useMemo } from "react";

const RINGS = 16;
const POINTS = 72;

/** Closed contour lines, deterministic: radius wobbles with a few summed sines so rings read as terrain, not circles. */
function contour(ring: number): string {
  const r0 = 70 + ring * 34;
  const pts = Array.from({ length: POINTS }, (_, i) => {
    const a = (i / POINTS) * Math.PI * 2;
    const wob = 1 + 0.07 * Math.sin(3 * a + ring * 0.35) + 0.04 * Math.sin(5 * a - ring * 0.5) + 0.02 * Math.sin(9 * a + ring);
    const r = r0 * wob;
    return `${(Math.cos(a) * r * 1.35).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  });
  return `M${pts.join("L")}Z`;
}

/**
 * Survey-sheet background: contour lines of a made-up hill, with a brighter copy revealed only under the pointer.
 * Decorative and carries no data. The contours are static (no looping animation); only the pointer reveal moves, and it stays fixed under reduced motion.
 */
export function Topo() {
  const reduce = useReducedMotion();
  const paths = useMemo(() => Array.from({ length: RINGS }, (_, i) => contour(i)), []);
  const mx = useMotionValue(0.7);
  const my = useMotionValue(0.35);
  const sx = useSpring(mx, { stiffness: 120, damping: 24, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 120, damping: 24, mass: 0.6 });
  const mask = useMotionTemplate`radial-gradient(360px circle at calc(${sx} * 100%) calc(${sy} * 100%), #000, transparent 70%)`;
  const glow = useMotionTemplate`radial-gradient(520px circle at calc(${sx} * 100%) calc(${sy} * 100%), rgb(62 207 142 / 10%), transparent 70%)`;

  useEffect(() => {
    if (reduce) return;
    const move = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth);
      my.set(e.clientY / window.innerHeight);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce, mx, my]);

  const lines = (cls: string) => (
    <svg className={cls} viewBox="-700 -450 1400 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g>
        {paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );

  return (
    <div className="topo" aria-hidden="true">
      {lines("topo-base")}
      <motion.div className="topo-lit" style={{ maskImage: mask, WebkitMaskImage: mask }}>
        {lines("topo-hot")}
      </motion.div>
      <motion.div className="topo-glow" style={{ background: glow }} />
    </div>
  );
}
