import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

const HAS_NUM = /\d/;

function render(text: string, t: number): string {
  return text.replace(/\d[\d,]*(?:\.\d+)?/g, (m) => {
    const decimals = m.includes(".") ? m.split(".")[1]!.length : 0;
    const v = Number(m.replace(/,/g, "")) * t;
    return v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  });
}

/**
 * Counts the numbers in `text` up from zero once it scrolls into view. The real text is always the server/test/
 * reduced-motion render, so the displayed value is never wrong and screen readers read the final string.
 */
export function CountUp({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const active = !reduce && typeof IntersectionObserver !== "undefined" && HAS_NUM.test(text);

  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    let controls: { stop: () => void } | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          el.textContent = render(text, 0);
          return;
        }
        io.disconnect();
        controls = animate(0, 1, {
          duration: 1.1,
          ease: [0.16, 1, 0.3, 1],
          onUpdate: (t) => {
            el.textContent = render(text, t);
          },
          onComplete: () => {
            el.textContent = text;
          },
        });
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      controls?.stop();
      el.textContent = text;
    };
  }, [active, text]);

  return (
    <span ref={ref}>
      {text}
    </span>
  );
}
