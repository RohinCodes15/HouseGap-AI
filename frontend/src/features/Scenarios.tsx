import { useState } from "react";
import { Notice, PageHead } from "../components/Panels";
import { Provenance } from "../components/Provenance";
import { SnapshotGate } from "../components/SnapshotGate";
import { ModelStateGate } from "../components/StateBlock";
import { PipelineScenario } from "./scenarios/PipelineScenario";

type Mode = "pipeline" | "project";

export default function Scenarios() {
  const [mode, setMode] = useState<Mode>("pipeline");
  return (
    <div className="page">
      <PageHead
        eyebrow="Scenarios"
        title="What if more projects got a permit?"
        lede="Try your own assumptions about a city’s pipeline. Everything you set here is hypothetical and stays separate from the observed data."
      />
      <div className="tools" style={{ marginBottom: "var(--space-5)" }}>
        <div className="seg" role="group" aria-label="Scenario type">
          <button type="button" aria-pressed={mode === "pipeline"} onClick={() => setMode("pipeline")}>A city pipeline</button>
          <button type="button" aria-pressed={mode === "project"} onClick={() => setMode("project")}>One project</button>
        </div>
        <Provenance kind="hypothetical" source="your assumptions" />
      </div>
      {mode === "pipeline" ? (
        <SnapshotGate>{(s) => <PipelineScenario s={s} />}</SnapshotGate>
      ) : (
        <div className="grid">
          <p>Start from one project profile, change a feature such as project type or density bonus, and compare the model&rsquo;s estimates side by side.</p>
          <Notice>Changes would reflect statewide associations in past records, not proven effects of any policy or design choice, and not a forecast.</Notice>
          <ModelStateGate
            title="This view needs the model"
            fallbackText="Nothing is calculated until a trained model exists. This page will never show a made-up result."
          >
            {null}
          </ModelStateGate>
        </div>
      )}
    </div>
  );
}
