import { useId, useState } from "react";

export interface BarItem {
  id: string;
  label: string;
  /** 0 to 1. Drives bar length only; `valueLabel` carries the exact figure. */
  value: number;
  valueLabel: string;
  n: number;
  /** Sentence shown in the readout when the bar is selected. */
  readout: string;
}

interface BarsProps {
  items: BarItem[];
  caption: string;
  prompt: string;
}

function useSelection(items: BarItem[]) {
  const [selected, setSelected] = useState<string | null>(null);
  const item = items.find((i) => i.id === selected) ?? null;
  return { selected, item, toggle: (id: string) => setSelected((p) => (p === id ? null : id)) };
}

function Readout({ id, text }: { id: string; text: string }) {
  return (
    <p id={id} className="readout" aria-live="polite">
      {text}
    </p>
  );
}

/** Ranked bars. Each row is a real button: keyboard operable, announces its pressed state, selection shown in the readout. */
export function HorizontalBars({ items, caption, prompt }: BarsProps) {
  const { selected, item, toggle } = useSelection(items);
  const readoutId = useId();
  return (
    <div className="bars">
      <div className="hbars" role="group" aria-label={caption} aria-describedby={readoutId}>
        {items.map((it, i) => (
          <button
            key={it.id}
            type="button"
            className="hbar"
            aria-pressed={selected === it.id}
            onClick={() => toggle(it.id)}
            style={{ ["--i" as string]: i }}
          >
            <span className="hbar-label">
              {it.label}
              <small className="num">n={it.n.toLocaleString("en-US")}</small>
            </span>
            <span className="track" aria-hidden="true">
              <span className="fill" style={{ ["--w" as string]: it.value }} />
            </span>
            <span className="hbar-value num">{it.valueLabel}</span>
          </button>
        ))}
      </div>
      <Readout id={readoutId} text={item ? item.readout : prompt} />
    </div>
  );
}

/** Time-ordered columns (for example by year). Same interaction model as HorizontalBars. */
export function ColumnBars({ items, caption, prompt }: BarsProps) {
  const { selected, item, toggle } = useSelection(items);
  const readoutId = useId();
  return (
    <div className="bars">
      <div className="cols" role="group" aria-label={caption} aria-describedby={readoutId} style={{ ["--n" as string]: items.length }}>
        {items.map((it, i) => (
          <button
            key={it.id}
            type="button"
            className="col"
            aria-pressed={selected === it.id}
            onClick={() => toggle(it.id)}
            style={{ ["--i" as string]: i }}
          >
            <span className="col-value num">{it.valueLabel}</span>
            <span className="vtrack" aria-hidden="true">
              <span className="vfill" style={{ ["--w" as string]: it.value }} />
            </span>
            <span className="col-label num">{it.label}</span>
            <small className="num">n={it.n.toLocaleString("en-US")}</small>
          </button>
        ))}
      </div>
      <Readout id={readoutId} text={item ? item.readout : prompt} />
    </div>
  );
}
