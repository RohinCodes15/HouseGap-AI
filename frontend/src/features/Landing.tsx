import { motion } from "motion/react";
import { Fragment } from "react";
import { Link } from "react-router";
import { BandBars } from "../components/BandBars";
import { Notice, Stat, UnitsCaveat } from "../components/Panels";
import { CountUp } from "../components/CountUp";
import { Skyline } from "../components/Skyline";
import { Provenance } from "../components/Provenance";
import { SnapshotGate } from "../components/SnapshotGate";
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

/** 100 dots: one per percent. Rounded from the observed share, and the caption says so. */
function DotGrid({ snapshot }: { snapshot: Snapshot }) {
  const noLink = Math.round(snapshot.cohort.stalled_share_primary * 100);
  return (
    <div className="dots-wrap">
      <div className="dots-count">
        <span className="stat-value"><CountUp text={`${noLink} of 100`} /></span>
        <span className="muted">entitled projects have no linked building permit within 730 days</span>
      </div>
      <div className="dots animate" role="img" aria-label={`${noLink} of every 100 entitled projects had no linked building permit within 730 days.`}>
        {Array.from({ length: 100 }, (_, i) => (
          <span key={i} className={`dot ${i < noLink ? "nolink" : "linked"}`} style={{ ["--i" as string]: i }} />
        ))}
      </div>
      <div className="legend" aria-hidden="true">
        <span><i className="n" /> No linked permit in 730 days</span>
        <span><i className="l" /> Permit linked</span>
      </div>
      <p className="small muted">
        Each dot is about 1% of {int(snapshot.cohort.events_labelled)} entitled projects with deed-restricted lower-income
        units, approved 2018 to 2023, statewide. Rounded from {pct(snapshot.cohort.stalled_share_primary)}.
      </p>
      <Provenance kind="observed" source={`${SRC_APR}, snapshot ${dateLabel(snapshot.source.retrieved_utc)}`} />
    </div>
  );
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-h">
      <div className="hero-copy">
        <h1 id="hero-h" aria-label="Approved is not built.">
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
              built.
            </motion.em>
          </span>
        </h1>
        <p className="lede">
          Cities approve homes for lower-income households long before anyone pulls a building permit. We follow what happens next in the public record, and always show what was observed, what is modeled and what is only hypothetical.
        </p>
        <SnapshotGate>
          {(s) => {
            const t = lowerIncome(s.rhna.cupertino_cycle6);
            return (
              <div className="stat-row" style={{ gridTemplateColumns: "1fr" }}>
                <Stat
                  value={`${int(t.reported)} of ${int(t.target)}`}
                  label="Cupertino lower-income homes reported, 6th cycle"
                  provenance="observed"
                  source={SRC_RHNA}
                />
              </div>
            );
          }}
        </SnapshotGate>
        <div className="hero-actions">
          <Link className="btn" to="/dashboard">
            Explore the dashboard <Arrow />
          </Link>
          <Link className="btn ghost" to="/methodology">
            How it works
          </Link>
        </div>
        <Skyline />
      </div>
      <SnapshotGate>{(s) => <DotGrid snapshot={s} />}</SnapshotGate>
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
      <Beat n="01" title="The target is large, and the reported progress is small.">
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

      <Beat n="02" title="The last cycle ended the same way.">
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

      <Beat n="03" title="Approval is not a building permit.">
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

      <Beat n="04" title="In Cupertino, one project carries the weight.">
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
      </Beat>
    </>
  );
}

const CARDS = [
  { to: "/dashboard", kind: "observed", title: "Dashboard", text: "RHNA progress and the statewide permit picture, all from public records.", status: "Live" },
  { to: "/predict", kind: "modeled", title: "Predict", text: "A model estimate for a single project, with the reasons and the uncertainty.", status: "Runs in your browser" },
  { to: "/scenarios", kind: "hypothetical", title: "Scenarios", text: "Change a project or a pipeline and see an estimate move. Always labelled hypothetical.", status: "Needs the model" },
] as const;

export default function Landing() {
  return (
    <div className="page">
      <Hero />
      <SnapshotGate>{(s) => <Beats s={s} />}</SnapshotGate>
        <section className="beat" aria-label="What this app does">
          <span className="beat-no">05</span>
          <h2>Three kinds of number, never mixed.</h2>
          <div className="grid three">
            {CARDS.map((c) => (
              <Link key={c.to} to={c.to} className="panel">
                <Provenance kind={c.kind} source={c.title} />
                <h3>{c.title}</h3>
                <p className="muted">{c.text}</p>
                <span className="tag-wait">{c.status}</span>
              </Link>
            ))}
          </div>
        </section>
    </div>
  );
}
