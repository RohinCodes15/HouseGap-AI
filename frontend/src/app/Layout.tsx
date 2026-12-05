import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";

const LINKS = [
  { to: "/", label: "The problem", end: true },
  { to: "/check", label: "Check a project", end: false },
  { to: "/cupertino", label: "Cupertino", end: false },
  { to: "/action", label: "Action plan", end: false },
  { to: "/how", label: "How it works", end: false },
];

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="wrap top-inner">
          <Link to="/" className="brand">HousingGap</Link>
          <nav aria-label="Main">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="wrap">
        <Outlet />
      </main>
      <footer className="wrap foot">
        <p>
          Data: California HCD Annual Progress Reports and RHNA progress files (self-reported by cities). &ldquo;No permit&rdquo; means
          no building permit was linked to the project in those reports within two years; it can include permits that were never
          reported. A student project for Artificiathon 2026, not an official City of Cupertino tool.
        </p>
      </footer>
    </>
  );
}

export function NotFound() {
  return (
    <section>
      <h1>Page not found</h1>
      <p><Link to="/">Back to the start</Link></p>
    </section>
  );
}
