import type { ReactNode } from "react";

export type StateVariant = "loading" | "empty" | "unavailable" | "error";

export interface StateBlockProps {
  variant: StateVariant;
  title: string;
  children?: ReactNode;
  /** For `unavailable`: the Codex task that delivers the missing data or model. */
  waitingOn?: string;
  action?: ReactNode;
  /** Heading level, so the block fits under the page's h1 (2) or a section h2 (3, default). */
  level?: 2 | 3;
}

const ICON: Record<Exclude<StateVariant, "loading">, string> = {
  empty: "M4 7h16M4 12h10M4 17h6",
  unavailable: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
  error: "M12 7v6m0 3.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
};

/** One component for every non-happy path, so loading, empty, unavailable and error never look improvised. */
export function StateBlock({ variant, title, children, waitingOn, action, level = 3 }: StateBlockProps) {
  const Heading = level === 2 ? "h2" : "h3";
  if (variant === "loading") {
    return (
      <div className="state" role="status" aria-live="polite" aria-busy="true">
        <span className="visually-hidden">Loading: {title}</span>
        <div className="skeleton" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </div>
    );
  }
  return (
    <div className={`state ${variant === "error" ? "error" : ""}`} role={variant === "error" ? "alert" : "status"}>
      <svg className="state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d={ICON[variant]} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <Heading>{title}</Heading>
      {children && <p>{children}</p>}
      {waitingOn && <span className="tag-wait">Waiting on {waitingOn}</span>}
      {action}
    </div>
  );
}

/** Renders model-dependent children only when a model exists. Today none does, and nothing is faked. */
export function ModelStateGate({
  modelAvailable = false,
  title,
  children,
  fallbackText,
}: {
  modelAvailable?: boolean;
  title: string;
  children: ReactNode;
  fallbackText: ReactNode;
}) {
  if (modelAvailable) return <>{children}</>;
  return (
    <StateBlock variant="unavailable" level={2} title={title} waitingOn="model training">
      {fallbackText}
    </StateBlock>
  );
}
