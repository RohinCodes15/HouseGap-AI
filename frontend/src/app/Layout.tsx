import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { isRouteErrorResponse, Link, NavLink, Outlet, useLocation, useRouteError } from "react-router";
import { SnapshotChip } from "../components/SnapshotChip";
import { StateBlock } from "../components/StateBlock";
import { Tour, TourPrompt } from "../components/Tour";

const LINKS = [
  { to: "/", label: "Overview", end: true, icon: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { to: "/dashboard", label: "Dashboard", end: false, icon: "M5 20V10m7 10V4m7 16v-7" },
  { to: "/neighbors", label: "Neighbors", end: false, icon: "M4 20V9l4-3 4 3v11M12 20v-7l4-3 4 3v7M4 20h16" },
  { to: "/predict", label: "Predict", end: false, icon: "M4 17l5-6 4 3 7-9" },
  { to: "/map", label: "Map", end: false, icon: "M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z" },
  { to: "/methodology", label: "Methodology", end: false, icon: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6" },
] as const;

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--color-observed)" />
      {/* Approved (solid) beside not yet built (dashed): the gap the app measures. */}
      <path d="M7 24.5V14l9-7.5v18z" fill="var(--color-paper)" />
      <path d="M16 6.5 25 14v10.5H16" fill="none" stroke="var(--color-paper)" strokeWidth="1.8" strokeLinejoin="round" strokeDasharray="2.4 2.4" />
    </svg>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  // The landing page is the dark "obsidian" stage; every other page keeps the light theme.
  useEffect(() => {
    document.documentElement.dataset.stage = pathname === "/" ? "dark" : "light";
  }, [pathname]);

  // Move focus to the new page on navigation so keyboard and screen-reader users land at the top.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [pathname]);

  const mobile = LINKS.slice(0, 4);
  const more = LINKS.slice(4);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="HousingGap AI, home">
            <Mark />
            <span className="wordmark">
              Housing<em>Gap</em> <small>AI</small>
            </span>
          </Link>
          <nav className="nav" aria-label="Primary">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>
                {({ isActive }) => (
                  <>
                    <span className="roll">
                      <span>{l.label}</span>
                      <span aria-hidden="true">{l.label}</span>
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-ink"
                        className="nav-ink"
                        aria-hidden="true"
                        transition={{ type: "spring", stiffness: 520, damping: 42 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <Link className="tour-link" to="/?tour=1">Tour</Link>
        </div>
      </header>

      <main id="main" ref={main} tabIndex={-1} style={{ outline: "none" }}>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 0.8, 0.28, 1] }}
        >
          <Outlet />
        </motion.div>
      </main>

      <Tour />
      <TourPrompt />

      <footer className="footer">
        <SnapshotChip className="top" />
        <p>
          Data: California HCD Annual Progress Reports and RHNA progress files, self-reported by cities and not audited by
          HCD. A permit that was never reported, or never matched, looks the same as no permit. HousingGap AI is a
          research prototype, not an official statement about any city or project.
        </p>
      </footer>

      <nav className="tabbar" aria-label="Primary mobile">
        {mobile.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}>
            <Icon d={l.icon} />
            {l.label}
          </NavLink>
        ))}
        <details>
          <summary>
            <Icon d="M5 12h.01M12 12h.01M19 12h.01" />
            More
          </summary>
          <div className="more-menu">
            {more.map((l) => (
              <NavLink key={l.to} to={l.to}>
                {l.label}
              </NavLink>
            ))}
          </div>
        </details>
      </nav>
    </>
  );
}

export function NotFound() {
  return <RouteError notFound />;
}

export function RouteError({ notFound: forced = false }: { notFound?: boolean }) {
  const error = useRouteError();
  const notFound = forced || (isRouteErrorResponse(error) && error.status === 404);
  return (
    <div className="page">
      <StateBlock
        variant={notFound ? "empty" : "error"}
        level={2}
        title={notFound ? "That page does not exist" : "This page failed to load"}
        action={
          <Link className="btn ghost small" to="/">
            Back to overview
          </Link>
        }
      >
        {notFound
          ? "Check the address, or use the navigation above."
          : "Reload the page. If it keeps failing, the build or data export may be out of date."}
      </StateBlock>
    </div>
  );
}
