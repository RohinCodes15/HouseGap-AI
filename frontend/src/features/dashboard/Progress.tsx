import { useState } from "react";
import { BandBars } from "../../components/BandBars";
import { CycleCompare } from "../../components/CycleCompare";
import { UnitsCaveat } from "../../components/Panels";
import { Provenance } from "../../components/Provenance";
import type { Snapshot } from "../../lib/schema";

type Mode = "6" | "5" | "compare";
const SRC_RHNA = "HCD RHNA progress file";

const SUMMARY: Record<Mode, (s: Snapshot) => string> = {
  "6": (s) => `Cupertino, ${s.rhna.cupertino_cycle6.planning_period}. Homes reported against the number assigned for each income band.`,
  "5": (s) => `Cupertino, ${s.rhna.cupertino_cycle5.planning_period}. The completed 8-year cycle, for comparison.`,
  compare: () => "The completed 5th cycle and the current 6th cycle, band by band. Bars stop at the target; the figures show the exact ratio.",
};

export function Progress({ s }: { s: Snapshot }) {
  const [mode, setMode] = useState<Mode>("6");
  return (
    <section className="panel" id="progress" aria-labelledby="prog-h">
      <div className="panel-title">
        <h2 id="prog-h" className="card-title">Progress against the housing target</h2>
        <div className="seg" role="group" aria-label="Planning cycle view">
          <button type="button" aria-pressed={mode === "6"} onClick={() => setMode("6")}>6th cycle</button>
          <button type="button" aria-pressed={mode === "5"} onClick={() => setMode("5")}>5th cycle</button>
          <button type="button" aria-pressed={mode === "compare"} onClick={() => setMode("compare")}>Compare</button>
        </div>
      </div>
      <p>{SUMMARY[mode](s)}</p>
      <div key={mode}>
        {mode === "compare" ? (
          <CycleCompare c5={s.rhna.cupertino_cycle5} c6={s.rhna.cupertino_cycle6} />
        ) : (
          <BandBars cycle={mode === "6" ? s.rhna.cupertino_cycle6 : s.rhna.cupertino_cycle5} />
        )}
      </div>
      <UnitsCaveat />
      <Provenance kind="observed" source={SRC_RHNA} />
    </section>
  );
}
