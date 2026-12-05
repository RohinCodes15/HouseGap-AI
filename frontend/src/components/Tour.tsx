import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";

type Label = "Observed" | "Modeled" | "Hypothetical";
interface Step { to: string; title: string; text: string; tryIt: string; labels: Label[] }

const STEPS: Step[] = [
  {
    to: "/",
    title: "The gap this project measures",
    text: "Cities approve homes for lower-income households long before anyone pulls a building permit. In the public record, 68 of 100 approved projects have no permit linked within 730 days, about two years. That does not mean they were abandoned: a permit that was never reported also looks like no permit.",
    tryIt: "Each square in the grid is one project. Solid squares have a linked permit, outlines do not.",
    labels: ["Observed"],
  },
  {
    to: "/map",
    title: "Every Cupertino home, in 3D",
    text: "Each block is a record Cupertino reported to the state. Taller blocks hold more homes. Blue and green blocks already have a permit or are built. Red, amber and teal blocks are affordable projects still waiting, shaded by a model's estimate.",
    tryIt: "Search Wolfe, then select the tall block: about 1,200 affordable homes in one project.",
    labels: ["Observed", "Modeled"],
  },
  {
    to: "/predict",
    title: "Estimate one project",
    text: "Describe an approved project. A statewide model estimates the chance a building permit gets linked within two years, with the main reasons and an honest range. It runs in your browser and sends nothing anywhere.",
    tryIt: "Change the number of affordable homes and watch the estimate and the reasons move.",
    labels: ["Modeled"],
  },
  {
    to: "/predict",
    title: "Test a what-if",
    text: "Below the estimate, move the slider to try a different chance. The page shows what that would mean for this project's homes. It is arithmetic on a number you chose, not a forecast of any policy.",
    tryIt: "Scroll down to the slider, drag it, then press Reset to the model estimate.",
    labels: ["Hypothetical"],
  },
  {
    to: "/dashboard",
    title: "The numbers behind it",
    text: "Cupertino's progress against its housing target, and what the statewide permit data shows. Every figure says whether it was observed in the records or modeled.",
    tryIt: "Hover a bar for the exact figures. Every chart has a table underneath.",
    labels: ["Observed"],
  },
  {
    to: "/neighbors",
    title: "Cupertino next to its neighbors",
    text: "Cupertino against the other 15 places in Santa Clara County: how much lower-income housing each has reported, and how each spreads its approvals. Plain counts from public records, no model.",
    tryIt: "Select a place in a chart to see its numbers.",
    labels: ["Observed"],
  },
  {
    to: "/methodology",
    title: "How we know, and what we cannot say",
    text: "The model was tested on a year and a county it never saw. Its ranking scores are 0.67 on 2023 and 0.83 on Santa Clara County. These are ranking scores, not accuracy. On 2023 its accuracy is about level with always guessing no permit, and the page explains why.",
    tryIt: "Open the ranking chart and the limitations. Hover a row for its exact figure.",
    labels: ["Modeled"],
  },
  {
    to: "/email",
    title: "From evidence to action",
    text: "Turn the findings into a message to the City Council. The draft uses only figures from this data, and nothing is sent until you press Send in your own email app.",
    tryIt: "Pick a topic and add your name to see the draft.",
    labels: ["Observed"],
  },
];

const SEEN_KEY = "housinggap-tour-seen";
const readSeen = (): boolean => {
  try { return window.localStorage.getItem(SEEN_KEY) === "1"; } catch { return false; }
};
const markSeen = (): void => {
  try { window.localStorage.setItem(SEEN_KEY, "1"); } catch { /* storage blocked: the prompt may show again, which is harmless */ }
};

/** Self-serve walkthrough: add ?tour=1 to any page. Moves between pages in order and never takes focus. */
export function Tour() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const n = Number(params.get("tour"));
  const active = Number.isInteger(n) && n >= 1 && n <= STEPS.length;
  const step = active ? STEPS[n - 1] : undefined;
  const [small, setSmall] = useState(false);

  useEffect(() => {
    if (!active) return;
    const to = (i: number) => navigate(`${STEPS[i - 1]!.to}?tour=${i}`);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") navigate(STEPS[n - 1]!.to, { replace: true });
      if (e.key === "ArrowRight" && n < STEPS.length) to(n + 1);
      if (e.key === "ArrowLeft" && n > 1) to(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, n, navigate]);

  if (!step) return null;
  const go = (i: number) => `${STEPS[i - 1]!.to}?tour=${i}`;
  return (
    <aside className="tour" role="region" aria-label="Guided tour" key={n}>
      <div className="tour-bar" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={n} aria-label={`Step ${n} of ${STEPS.length}`}>
        <span style={{ width: `${(n / STEPS.length) * 100}%` }} />
      </div>
      <p className="tour-count">Step {n} of {STEPS.length}: {step.labels.join(" and ")}</p>
      <h2 className="tour-title">{step.title}</h2>
      {!small && <p className="tour-text">{step.text}</p>}
      <p className="tour-try"><b>Try this.</b> {step.tryIt}</p>
      <div className="tour-actions">
        <button type="button" className="btn ghost small" aria-expanded={!small} onClick={() => setSmall((v) => !v)}>{small ? "Show details" : "Minimize"}</button>
        <Link className="btn ghost small" to={step.to} replace>Leave tour</Link>
        {n > 1 && <Link className="btn ghost small" to={go(n - 1)}>Back</Link>}
        {n < STEPS.length ? (
          <Link className="btn small" to={go(n + 1)}>Next</Link>
        ) : (
          <Link className="btn small" to="/brief">Open the city brief</Link>
        )}
      </div>
      {!small && <p className="tour-keys">Arrow keys move between steps. Escape leaves the tour.</p>}
    </aside>
  );
}

/** Offered once, on the first visit to the home page. Declining or starting both remember the choice. */
export function TourPrompt() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const reduce = useReducedMotion();
  const [seen, setSeen] = useState(readSeen);
  if (seen || pathname !== "/" || params.has("tour")) return null;
  const close = () => { markSeen(); setSeen(true); };
  return (
    <motion.aside
      className="tour tour-prompt"
      role="region"
      aria-label="Welcome"
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.2, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <h2 className="tour-title">New here?</h2>
      <p className="tour-text">Take a 2-minute guided tour. It walks through the map, the estimate, the evidence and the limits, and says what each number means.</p>
      <div className="tour-actions">
        <Link className="btn small" to="/?tour=1" onClick={close}>Start the tour</Link>
        <button type="button" className="btn ghost small" onClick={close}>Not now</button>
      </div>
    </motion.aside>
  );
}
