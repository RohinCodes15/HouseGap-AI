import { motion } from "motion/react";
import { Fragment } from "react";
import { Link } from "react-router";
import { BandBars } from "../components/BandBars";
import { Evidence, FinalCta, HowItWorks, Showcase } from "./landing/Sections";
import { Magnet } from "./landing/Magnet";
import { Preview } from "./landing/Preview";
import { Topo } from "./landing/Topo";
import { Notice, Stat, UnitsCaveat } from "../components/Panels";
import { SnapshotGate } from "../components/SnapshotGate";
import { TrustStrip } from "../components/TrustStrip";
import { dateLabel, int, lowerIncome, pct } from "../lib/data";
import type { Snapshot } from "../lib/schema";

const SRC_APR = "HCD Annual Progress Reports, Table A2";
const SRC_RHNA = "HCD RHNA progress file";

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-h">
      <div className="hero-copy">
        <h1 id="hero-h" aria-label="Approved is not built">
          {["Approved", "is", "not"].map((w, i) => (
            <Fragment key={w}>
            <span className="mask" aria-hidden="true">
              <motion.span
                className="mask-word"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.7, delay: 0.05 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
              >
                {w}
              </motion.span>
            </span>{" "}
            </Fragment>
          ))}
          <span className="mask" aria-hidden="true">
            <motion.em
              className="mask-word"
              initial={{ y: "105%" }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
            >
              built
            </motion.em>
          </span>
        </h1>
        <p className="lede">
          Cities approve homes for lower-income households long before anyone pulls a building permit. We follow what happens next in the public record, and always show what was observed, what is modeled and what is only hypothetical.
        </p>
        <div className="hero-actions">
          <Magnet>
            <Link className="btn" to="/dashboard">
              Explore the dashboard <Arrow />
            </Link>
          </Magnet>
          <Link className="btn ghost" to="/?tour=1">
            Take the 2-minute tour
          </Link>
        </div>
      </div>
      <SnapshotGate>{(s) => <Preview snapshot={s} />}</SnapshotGate>
    </section>
  );
}

function Beat({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
      <section className="beat" aria-label={title}>
        <span className="beat-no">{n}</span>
        <h2>{title}</h2>
        {children}
      </section>
  );
}

function Beats({ s }: { s: Snapshot }) {
  const c6 = s.rhna.cupertino_cycle6;
  const c5 = s.rhna.cupertino_cycle5;
  const li6 = lowerIncome(c6);
  const largest = [...s.cohort.cupertino].sort((a, b) => b.lower_income_units - a.lower_income_units)[0];
  const r = s.cohort.permit_resolved_share;

  return (
    <>
      <Beat n="01" title="The target is large, and the reported progress is small">
        <p>
          Cupertino&rsquo;s 6th-cycle housing plan ({c6.planning_period}) assigns {int(li6.target)} homes for very-low and
          low-income households.
        </p>
        <div className="stat-row">
          <Stat value={int(li6.target)} label="Lower-income homes assigned" provenance="observed" source={`${SRC_RHNA}, sum of two bands`} />
          <Stat value={int(li6.reported)} label="Reported toward that so far" provenance="observed" source={`${SRC_RHNA}, sum of two bands`} />
        </div>
        <BandBars cycle={c6} bands={["very_low", "low"]} />
        <UnitsCaveat />
      </Beat>

      <Beat n="02" title="The last cycle ended the same way">
        <p>Across the 8-year 5th cycle ({c5.planning_period}), Cupertino reported the following against its lower-income assignment.</p>
        <BandBars cycle={c5} bands={["very_low", "low"]} />
        <Stat
          value={pct(s.rhna.cycle5_met_both_share)}
          label={`of ${int(s.rhna.cycle5_jurisdictions)} California jurisdictions met both their very-low and low-income shares`}
          provenance="observed"
          source={`${SRC_RHNA}, 5th cycle`}
        />
        <UnitsCaveat short />
      </Beat>

      <Beat n="03" title="Approval is not a building permit">
        <p>
          Statewide, {pct(s.cohort.stalled_share_primary)} of entitled projects with deed-restricted lower-income units have no
          linked building permit within 730 days in the reporting data. That is a statement about the record, not proof the
          homes were never built: a permit that was never reported, or could not be matched, looks identical.
        </p>
        <div className="stat-row">
          <Stat value={pct(r.hi_union)} label="of all entitlements link to a permit by tracking ID or parcel number" provenance="observed" source={SRC_APR} />
          <Stat value={pct(r.lo_union_with_address)} label="when street-address matching is also allowed" provenance="observed" source={`${SRC_APR}, sensitivity check`} />
        </div>
        <Notice neutral>The gap between those two figures is the matching uncertainty. It is why the label says &ldquo;no linked permit&rdquo; and not &ldquo;stalled&rdquo;.</Notice>
      </Beat>

      <Beat n="04" title="In Cupertino, one project carries the weight">
        {largest && (
          <p>
            The largest of Cupertino&rsquo;s {s.cohort.cupertino.length} recorded entitlements in this period is{" "}
            {int(largest.lower_income_units)} lower-income homes, approved {dateLabel(largest.entitled)}. It is the Vallco site
            per our Phase 1 notes. For scale, that is {pct(largest.lower_income_units / li6.target, 0)} of the 6th-cycle
            total above. It is a size comparison, not a claim about which cycle it counts toward.
          </p>
        )}
        <Notice>
          Three records cannot support a pattern. This is one observed project, not a Cupertino trend, and no Cupertino-specific
          accuracy is claimed anywhere in this app.
        </Notice>
        <Link className="btn ghost" style={{ justifySelf: "start" }} to="/dashboard#cupertino">
          See the three records <Arrow />
        </Link>
        <Link className="btn ghost" style={{ justifySelf: "start" }} to="/brief">
          Open the one-page city brief <Arrow />
        </Link>
      </Beat>
    </>
  );
}

export default function Landing() {
  return (
    <div className="landing">
      <Topo />
      <div className="page">
        <Hero />
        <TrustStrip />
        <SnapshotGate>{(s) => <Beats s={s} />}</SnapshotGate>
        <HowItWorks />
        <SnapshotGate>{(s) => <Evidence snapshot={s} />}</SnapshotGate>
        <Showcase />
        <FinalCta />
      </div>
    </div>
  );
}
