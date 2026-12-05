import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

const STEPS = [
  { to: "/", title: "The gap", text: "Cities approve homes long before anyone pulls a building permit. This page shows how often no permit is linked in the public record." },
  { to: "/dashboard", title: "The picture so far", text: "Progress against Cupertino's housing target, and what the statewide permit data shows. Every figure says whether it is observed, modeled or hypothetical." },
  { to: "/neighbors", title: "Behind its neighbours", text: "Cupertino next to the rest of Santa Clara County, and the one difference that stands out: almost all of its approved affordable homes sit in a single project." },
  { to: "/predict", title: "Try one project", text: "Describe an approved project and get an estimate of its chances, with the reasons behind it and an honest range." },
  { to: "/methodology", title: "How we know", text: "How the label is defined, where the data is weak, and what this app does not claim." },
] as const;

/** Self-serve walkthrough: add ?tour=1 to any page. Moves between pages in order and never takes focus. */
export function Tour() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const n = Number(params.get("tour"));
  const active = Number.isInteger(n) && n >= 1 && n <= STEPS.length;
  const step = active ? STEPS[n - 1] : undefined;

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") navigate(STEPS[n - 1]!.to);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, n, navigate]);

  if (!step) return null;
  const go = (i: number) => `${STEPS[i - 1]!.to}?tour=${i}`;
  return (
    <aside className="tour" role="region" aria-label="Guided tour" key={n}>
      <p className="tour-count">Step {n} of {STEPS.length}</p>
      <h2 className="tour-title">{step.title}</h2>
      <p className="tour-text">{step.text}</p>
      <div className="tour-actions">
        <Link className="btn ghost small" to={step.to} replace>Leave tour</Link>
        {n > 1 && <Link className="btn ghost small" to={go(n - 1)}>Back</Link>}
        {n < STEPS.length ? (
          <Link className="btn small" to={go(n + 1)}>Next</Link>
        ) : (
          <Link className="btn small" to="/brief">Open the city brief</Link>
        )}
      </div>
    </aside>
  );
}
