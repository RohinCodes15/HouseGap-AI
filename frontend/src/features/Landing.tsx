import { motion } from "motion/react";
import { Fragment } from "react";
import { Link } from "react-router";
import { Showcase } from "./landing/Sections";
import { Magnet } from "./landing/Magnet";
import { Preview } from "./landing/Preview";
import { Topo } from "./landing/Topo";
import { SnapshotGate } from "../components/SnapshotGate";
import { TrustStrip } from "../components/TrustStrip";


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
          Cities approve homes for lower-income households long before anyone pulls a building permit. We follow what happens next in the public record.
        </p>
        <div className="hero-actions">
          <Magnet>
            <Link className="btn" to="/map">
              See Cupertino on the map <Arrow />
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

export default function Landing() {
  return (
    <div className="landing">
      <Topo />
      <div className="page">
        <Hero />
        <TrustStrip />
        <Showcase />
      </div>
    </div>
  );
}
