import { useEffect } from "react";
import { useLocation } from "react-router";
import { PageHead } from "../components/Panels";
import { ProvenanceKey } from "../components/ProvenanceKey";
import { SnapshotGate } from "../components/SnapshotGate";
import type { Snapshot } from "../lib/schema";
import { Cupertino } from "./dashboard/Cupertino";
import { Delivery } from "./dashboard/Delivery";
import { Progress } from "./dashboard/Progress";
import { Statewide } from "./dashboard/Statewide";
import { Upcoming } from "./dashboard/Upcoming";

const SECTIONS = [
  ["progress", "Progress"],
  ["delivery", "Delivery"],
  ["statewide", "Statewide"],
  ["cupertino", "Cupertino"],
  ["next", "Not yet available"],
] as const;

function Body({ s }: { s: Snapshot }) {
  const { hash } = useLocation();
  // Sections render after the snapshot loads, so a deep link such as /dashboard#cupertino scrolls here, not in the router.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  return (
    <>
      <nav className="subnav" aria-label="On this page">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`}>{label}</a>
        ))}
      </nav>
      <div className="section"><Progress s={s} /></div>
      <Delivery s={s} />
      <Statewide s={s} />
      <Cupertino s={s} />
      <Upcoming />
    </>
  );
}

export default function Dashboard() {
  return (
    <div className="page">
      <PageHead
        eyebrow="Dashboard"
        title="Cupertino, in the context of California"
        lede="See how Cupertino is doing against its housing goal, and what the public record says about approved projects turning into permits."
      />
      <ProvenanceKey />
      <SnapshotGate>{(s) => <Body s={s} />}</SnapshotGate>
    </div>
  );
}
