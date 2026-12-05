import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { PageHead, Stat } from "../components/Panels";
import { ProvenanceKey } from "../components/ProvenanceKey";
import { SnapshotGate } from "../components/SnapshotGate";
import { int, lowerIncome, pct } from "../lib/data";
import type { Snapshot } from "../lib/schema";
import { Cupertino } from "./dashboard/Cupertino";
import { Delivery } from "./dashboard/Delivery";
import { Progress } from "./dashboard/Progress";
import { Statewide } from "./dashboard/Statewide";

const SECTIONS = [
  ["progress", "Progress"],
  ["delivery", "Delivery"],
  ["statewide", "Statewide"],
  ["cupertino", "Cupertino"],
] as const;

/** Highlights the section being read. Decorative state: links still work with plain anchors. */
function useActiveSection(): string {
  const [active, setActive] = useState<string>(SECTIONS[0][0]);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) return setActive(hit.target.id);
        // Above the first section (the summary row): nothing is intersecting, so point at the first link again.
        const first = document.getElementById(SECTIONS[0][0]);
        if (first && first.getBoundingClientRect().top > window.innerHeight * 0.35) setActive(SECTIONS[0][0]);
      },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    SECTIONS.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return active;
}

function AtAGlance({ s }: { s: Snapshot }) {
  const li = lowerIncome(s.rhna.cupertino_cycle6);
  return (
    <div className="glance stat-row">
      <Stat value={`${int(li.reported)} of ${int(li.target)}`} label={`Cupertino lower-income homes reported this cycle (${pct(li.reported / li.target, 1)})`} provenance="observed" source="HCD RHNA progress file" />
      <Stat value={pct(s.cohort.stalled_share_primary)} label="of approved lower-income projects statewide have no linked permit within 730 days" provenance="observed" source="HCD APR, Table A2" />
      <Stat value={int(s.cohort.events_labelled)} label={`projects behind that figure, ${s.cohort.cupertino.length} of them in Cupertino`} provenance="observed" source="HCD APR, Table A2" />
    </div>
  );
}

function Body({ s }: { s: Snapshot }) {
  const { hash } = useLocation();
  const active = useActiveSection();
  // Sections render after the snapshot loads, so a deep link such as /dashboard#cupertino scrolls here, not in the router.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  return (
    <>
      <nav className="subnav" aria-label="On this page">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>
            {label}
            {active === id && <motion.span layoutId="sub-ink" className="sub-ink" aria-hidden="true" transition={{ type: "spring", stiffness: 520, damping: 42 }} />}
          </a>
        ))}
      </nav>
      <AtAGlance s={s} />
      <div className="section"><Progress s={s} /></div>
      <Delivery s={s} />
      <Statewide s={s} />
      <Cupertino s={s} />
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
