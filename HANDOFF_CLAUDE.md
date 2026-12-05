# HANDOFF_CLAUDE: frontend and design track

Owner: Claude Code (exclusive). Updated 2026-12-04. Gate status: READY FOR CODEX: YES (planning task complete; Opus review incorporated 2026-12-04).

## Scope of this task (planning only)
Delivered: `docs/frontend-plan.md`, `docs/judging-rubric.md`, `HANDOFF_CLAUDE.md`, ownership rules in `AGENTS.md` and `CLAUDE.md`, plus a one-time authored first version of `HANDOFF_CODEX.md` (Codex owns it from now on). Not done by design: any frontend code, any change to the ML pipeline, model training, backend or API implementation, commits, pushes, deployments.

## Decisions
1. Product claim is bounded by Phase 1: a project-level 730-day permit estimate trained statewide; Cupertino has 3 labelled events (Vallco 1,201 units is one of them); no Cupertino-trained model, no Cupertino accuracy claim. City views are observed arithmetic plus aggregated project probabilities with intervals.
2. Three-state provenance (Observed / Modeled / Hypothetical) is mandatory on every figure, enforced by a required `<Provenance>` prop. Encoded by fill pattern, outline and icon, never colour alone.
3. Observed screens (landing, dashboard, explorer, methodology) must work without a model; model screens sit behind `ModelStateGate` and show "model not yet trained" rather than placeholder numbers.
4. Privacy: single-family, ADU and small-unit records are coarsened by the data export; street addresses only for projects of 5 or more units.
5. Stack: Vite, React 19, TypeScript strict, React Router, TanStack Query, Zod, MapLibre GL JS, d3-scale and hand-built SVG charts, Motion. Static-deployable.
6. Visual system: Newsreader, IBM Plex Sans, IBM Plex Mono; paper/ink palette with three provenance accents; contrast ratios computed and listed in the plan; dark theme included.
7. Scenario simulator is explicitly hypothetical and associational; no causal language.
8. Rubric mapping is provisional because the real Artificiathon rubric was not provided (see blockers).
9. Review-driven changes: static-first model delivery; Codex starts C1-C6 now and Claude starts tier 1 on FIXTURE data; scope cut line in plan section 11; lead idea is the probability-weighted pipeline vs remaining target; "possible APR reporting gap" view; open-window 2024-2025 entitlements scored separately; training-set n comes from the API; count-up animation removed; contrast and WCAG references corrected; Claude owns demo script and submission checklist (target 21:00 PST); deployment needs user approval.

## Exact deliverables for the implementation task (next, after Codex exports exist)
- `frontend/` app per section 9 of the plan with routes `/`, `/dashboard`, `/projects`, `/projects/:id`, `/predict`, `/scenarios`, `/methodology`.
- Design tokens, `Provenance`, chart frame, map plus table alternative, drawer, filter bar, print brief, CSV export.
- Tests: Vitest, axe on every route, Playwright for the six flows plus keyboard-only and reduced-motion runs, contrast test, provenance type test, "no FIXTURE in production" build check.
- Screenshots (360/768/1440), Lighthouse report, keyboard walkthrough notes recorded in this file.

## Unresolved blockers and open questions
1. Real Artificiathon rubric (10 criteria, 40 points): not supplied; needed to finalise `docs/judging-rubric.md`. User action required.
2. RHNA progress "units" definition unconfirmed (Codex task C2); landing and dashboard figures cannot ship until it is.
3. Basemap provider and its terms of use unchosen.
4. No trained model exists; criteria depending on model output cannot be demonstrated until Codex delivers the Phase 2 model and evaluation.
5. Deadline is 2026-12-04 23:45 PST; implementation must follow the cut line in section 11 of the plan.
6. Final API contract is Codex's (`api/openapi.yaml`); frontend adapts to it.

## Task 2: frontend foundation (2026-12-04)

Status: foundation built in `frontend/`. Nothing committed, pushed or deployed. No file outside `frontend/` and this file was edited. Run from `frontend/`: `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`.

### What exists
- Stack: Vite 8, React 19, TypeScript 6 strict, React Router 8 (lazy routes, error and hydrate-fallback elements), TanStack Query, Zod, Motion, d3-scale, self-hosted Newsreader / IBM Plex Sans / IBM Plex Mono. Tokens in `src/styles/tokens.css` (light theme only), layout and components in `src/styles/app.css`.
- Shell: skip link, sticky top nav, mobile bottom tab bar with a More menu, footer data statement, snapshot chip, focus moves to `<main>` on navigation, enter-only page fade.
- Components: `Provenance` (required `kind` and `source`), `Stat`, `ChartFrame` (headline, plain-language summary, chart/table toggle, CSV, source), `BandBars`, `StateBlock` (loading, empty, unavailable, error), `ModelStateGate`, `SnapshotGate`, `SnapshotChip`, `Reveal`, `Notice`, `UnitsCaveat`.
- Routes: `/` landing (hero plus five narrative beats), `/dashboard` (RHNA progress with cycle toggle, statewide by-year chart, four honest unavailable panels, Cupertino three-record table), `/projects` and `/projects/:id` (unavailable and empty states), `/predict` and `/scenarios` (model gate, disabled input preview, guardrail copy), `/methodology` (Data, Label and linkage, Model, Limitations, Glossary).
- Data path: `frontend/scripts/sync-snapshot.mjs` reads `reports/feasibility_metrics.json` and `data/raw/MANIFEST.json` read-only and writes `frontend/public/data/phase1-snapshot.json` (git-ignored, regenerated on `dev` and `build`). The app fetches it and validates it with Zod, so the loading and error states are real. No FIXTURE files exist; `scripts/check-dist.mjs` fails the build if the marker `FIXTURE - not data` appears in `dist`. Codex C1 exports will supersede this snapshot when marked READY FOR CLAUDE.
- No statistic is typed into a component. Derived figures (1,880 = 1,193 + 687, 82 = 41 + 41, 64% scale comparison, the 100-dot grid from 0.6821) are computed from snapshot fields and labelled in the UI. The Vallco name appears once, attributed to the Phase 1 notes (`HANDOFF.md`).

### Decisions and deviations from the plan
1. Hero dot grid encoding: solid ink dots are "no linked permit" (68 of 100, rounded from 68.2%), outlined dots are "permit linked". The plan's explorer encoding (filled = linked) is unchanged for the future map. Reason: Opus review found the filled mass read as the opposite of the claim.
2. Copy says "no linked permit within 730 days", never "stalled". 2023 bar is footnoted as a partial observation window.
3. RHNA caveat shown in full once per page, short form after. Internal task codes (C1, C2, C3, C6) were removed from user-visible text.
4. `maplibre-gl` deliberately not installed (no map yet); install with the explorer. Dark theme cut per plan section 11 (tokens not yet defined for dark).
5. Notice boxes use a neutral ink style, so amber stays reserved for Hypothetical.
6. TypeScript pinned to 6.0 and ESLint to 9 because typescript-eslint and jsx-a11y do not yet support TS 7 / ESLint 10.

### Verification evidence (final run, all from `frontend/`)
- `npm run typecheck`: clean. `npm run lint`: clean (typescript-eslint, react-hooks, jsx-a11y).
- `npm test`: 2 files, 36 tests pass. Covers: WCAG contrast over every token pair (text 4.5:1, border 3:1, badge text on wash), snapshot schema accept and reject, required-provenance type rule (`@ts-expect-error` checked by tsc), four state variants and their ARIA roles, all seven routes render and pass axe, snapshot fetch failure shows the error state and no figures, unknown path shows not-found. axe found real heading-order violations on four routes during development; fixed via `StateBlock level`.
- `npm run build`: passes; `check-dist: no fixture marker in dist`. Main JS 171 kB gzip (budget 250 kB), CSS about 5 kB gzip.
- Screenshots inspected at 1440 and 390 (landing, dashboard), stored in `frontend/.shots/` (git-ignored). No horizontal overflow at 390. Reduced-motion emulation: dot animation duration collapses to about 0 and reveal blocks show with no transform.
- Opus visual review: 12 findings. Fixed: chart text scaling (chart now keeps real text size and scrolls sideways on narrow screens, with a hint and the Table view), tab-bar safe-area inset plus `viewport-fit=cover`, hero dot encoding with a large "68 of 100", repeated caveat, internal jargon, amber misuse, badge radius, mobile table, 44 px tap targets under 768 px, stat letter-spacing, orphaned beat numbers on mobile, warning icon replaced by a neutral clock, Cupertino stat in the hero. Not done: merge the four unavailable panels into one compact list, one card-title style across cards, footer/page inset difference, CSV button icon, one-line badges with a separate source line. The post-fix landing and desktop dashboard were not re-reviewed by Opus; only the mobile chart was re-inspected by me.

### Blockers and open items after Task 2
1. Real Artificiathon rubric still not supplied; `docs/judging-rubric.md` stays provisional.
2. RHNA "units" definition (C2) still unconfirmed; the caveat stays on every RHNA figure.
3. Needs from Codex before the next frontend task: C1 project and jurisdiction exports (explorer, funnel, peers, reporting-gap list), C3 model and evaluation (Predict, Scenarios, Methodology model tab), C6 audit JSON.
4. Basemap provider and licence still unchosen (map not built).
5. Not verified: real screen-reader pass, keyboard-only Playwright run, Lighthouse, Safari and Firefox, 768 px layout, print layout. axe in jsdom cannot check colour contrast (covered by the token test only). No Playwright e2e tests yet.
6. The Playwright MCP tool wrote `.playwright-mcp/` at the repo root; the root `.gitignore` is Codex-owned, so it is not ignored yet.
7. Deployment not authorised.

READY FOR CODEX: YES (unchanged; C1, C3, C6 are the blocking inputs for the next frontend tier).

## Review log
Opus review (2026-12-04), 12 findings, all addressed in the docs:
- Critical 1, static build vs arbitrary-input model endpoints: static-first delivery (plan section 9, C3b).
- Critical 2, serialised critical path: C1-C6 start now; frontend tier 1 uses FIXTURE data.
- Critical 3, scope: cut line adopted (plan section 11).
- High 4, "2,944 comparable projects": replaced by API-rendered training n (training split 2018-2021 is 1,876 events in the metrics file).
- High 5, ownership contradictions: HANDOFF_CODEX authorship exception recorded; shared-file rule rewritten in AGENTS.md; "planning complete" wording fixed.
- High 6, actionable list: open-window export, reporting-gap view, Cupertino record list.
- High 7, submission owner: added.
- Medium 8, accessibility: focus-obscured citation fixed, dark link and border tokens added with computed contrast, hatch limited to marks, count-up removed.
- Medium 9, originality: lead with the probability-weighted pipeline; name LA and UC Davis analogues; caveat the scan.
- Medium 10, null audit field: Codex task C6.
- Low 11-12: rubric notes added; landing beat 2 labels the cycle.

## Task 3: dashboard and project explorer (2026-12-04)

### What exists
- `/dashboard` is now five sections with a sticky in-page nav: Progress (cycle 6, cycle 5, Compare), Affordable housing delivery, The statewide picture, Cupertino's three recorded entitlements, Not available yet.
- Delivery: three stats (lower-income homes entitled, share of homes in projects with no linked permit in 730 days, median days to permit) and a ranked bar chart by project type. All values come from the snapshot (`cohort.by_unit_cat`, `units_weighted_stalled_share`, `median_days_to_permit_resolved`); `sync-snapshot.mjs` and `schema.ts` gained `units_weighted_stalled_share`.
- Interactive bars (`Bars.tsx`): each row or column is a real button with `aria-pressed`; selecting one fills a live readout. Chart/Table toggle and CSV remain. Categories with fewer than 100 projects get a small-sample warning. 2023 is marked as a partial window.
- Provenance key at the top of the dashboard explains Observed, Modeled and Hypothetical by icon shape and border style.
- `/projects` explorer: filter panel (place, year range, project type, permit status, minimum homes, disabled Modeled band filter), removable filter chips, List/Map toggle. Filters live in the URL and are validated against known options (`lib/filters.ts`). The results area is an explicit "unavailable" state; no project, location or outcome is shown.
- `d3-scale` removed (bars are CSS transforms). Old SVG chart CSS removed.

### Verification (2026-12-04)
- typecheck clean, lint clean, 53 tests pass (17 new: filters parsing/round-trip, bar selection, dashboard derived figures, small-sample and partial-year warnings, explorer chips/reset/URL, disabled model filter).
- Production build passes; `check-dist` finds no fixture marker.
- Screenshots (`frontend/.shots/`, git-ignored): `dashboard-1440.png`, `delivery-1440.png`, `projects-390.png`. No horizontal overflow at 1440 or 390.
- Bug caught in screenshot review: bar fills were inline spans with zero size; fixed with `display: block`, re-measured (fill widths 280 to 560 px).

### Blockers and not done
- `reports/data_quality_gate.md` does not exist; `api/` and `ml/` do not exist. No project-level records, funnel, peer data, model estimates or evaluation metrics exist, so none are shown. The Map toggle has no basemap (provider not chosen, `maplibre-gl` not installed).
- Opus visual review was not re-run on this task's screens; the Opus review from the foundation task covers the shared system only.
- Not verified: 390px dashboard screenshot after the fill fix, 768px, screen reader, Safari/Firefox, Lighthouse, reduced-motion on the new bars (CSS rule is shared with existing bars).
- Carry-over: real Artificiathon rubric not supplied; RHNA "units" definition unconfirmed; deployment not authorised; root `.gitignore` (Codex-owned) does not ignore `.playwright-mcp/`.

## Task 4: project explorer and geospatial experience (2026-12-04)

### Blockers first
- **No coordinates exist that the frontend may use.** Codex C1 (`api/exports/projects.json`) is "Not started"; `api/` and `ml/` do not exist. `data/processed/*.parquet` may hold uncoarsened locations; the frontend did not read them, because coarsening projects under 5 units is Codex's export duty and routing them through `sync-snapshot.mjs` would bypass it.
- **No model.** Every model component is built and unit-tested with props only; the running app shows the unavailable state and no numbers.
- **No basemap provider chosen.** The map uses a blank background; no street, parcel or boundary layer is drawn.
- **Map evidence is synthetic.** All map screenshots and interaction checks used 48 obviously artificial points on a grid near lat/lng 0,0, injected with Playwright `route.fulfill` on `/data/projects.json`. Nothing was written to `public/` or `dist`. Files are prefixed `synthetic-` in `frontend/.shots/`. The map has never drawn a real project.

### What exists
- `lib/projects.ts`: Zod schema for a PROVISIONAL project export (frontend proposal from `docs/frontend-plan.md` section 10, not a contract; field names will change to match Codex's real export). Privacy guard: a project under 5 units with an exact location fails validation and the whole export is refused. `fetchProjects`: 404 or HTML fallback = unavailable, other failures = error.
- `sync-snapshot.mjs` copies `api/exports/projects.json` to `public/data/projects.json` (git-ignored) only if it exists; otherwise removes any stale copy.
- `lib/explorer.ts`: one `ExplorerRow` shape for export rows and for the only real rows we have, Cupertino's 3 historical events (no id, no location, status never "open"). Pure `filterRows` (unknown status never matches a status filter), `toGeoJson`, `markSize` (sqrt scale, 24 to 44 px).
- `/projects`: filters + chips (URL state), Cards / Table / Map views, detail panel keyed by `?sel=` (focus moves to its title, Escape and Close return focus to the opener, selection pushes history), `?view=`. Map button disabled with a stated reason until validated coordinates exist. Cupertino rows labelled "historical case study ... not a validated local test set, no accuracy claim".
- `ProjectMap.tsx` (lazy, own 302 kB gzip chunk; initial JS stays 171.7 kB gzip): MapLibre 6, blank style, GeoJSON clustering, clusters and points as real focusable buttons with labels and counts, zoom buttons, `fitBounds` on filter change, `flyTo` on selection, reduced motion uses `jumpTo`/zero duration and `fadeDuration: 0`. Worker set via `setWorkerUrl` (default failed under the Vite build).
- `ModelPanel.tsx`: interval bar (shown as "chance a permit is linked", rounded to 5 points, hatched band, point tick hidden below 30 comparables, comparable-n and method shown), signed contribution bars with direction in words, `ModelEstimatePanel` renders only the unavailable state when no estimate. Marks: solid disc = linked, ring = no linked permit, dotted ring = window open; legend with words.
- Opus design consult (list-first layout, no sort by score, plain-language interval, hatch plus badge for modeled) was followed.

### Verification (2026-12-04)
- typecheck clean, lint clean, 70 tests pass (new: export schema and privacy guard, 404/HTML/500 handling, explorer without export, select/Escape/focus, empty state, table, axe on `/projects`, filters, mark sizing, GeoJSON, risk/contribution components, no-estimate state). MapLibre is mocked in Vitest (no WebGL in jsdom).
- Production build passes; `check-dist` clean; no `projects.json` in `dist`.
- Real browser (synthetic points): clusters with counts render, no console errors, cluster click zooms, list-card select updates URL/panel/focus, map-mark click syncs list, Escape closes panel; reduced-motion emulation gives ~0 animation durations on cards and panel. Overflow 0 at 1440, 390; the 768 overflow (nav 10 px too wide, pre-existing) was fixed.
- Real-data screenshots: `explorer-real-1440.png`, `explorer-real-390.png`; dashboard 390 re-checked (no overflow, bar fills 105 to 211 px).
- Opus visual review run on those screenshots; fixed: title focus ring, card layout, monospace use, one outcome phrase everywhere, incomplete-record caveat moved above the facts.

### Not done / unverified
- Opus items not fixed: dashboard Cupertino table and tab strip crowded at 390 px, no scroll cue; year-chart clipping at 390; clusters same colour as ink; "More" tab glyph label; selected-bar state is border only; 68.6% headline lacks inline "linkage gaps included" caption.
- Mobile map view hides the compact list under 1100 px (use Cards/Table switch); map marks are 24 px minimum, not 44 px.
- Not verified: screen reader, Safari/Firefox, Lighthouse, WebGL fallback when unavailable, keyboard panning of the map, a real basemap, any real coordinates, Playwright e2e in CI, post-fix re-review by Opus.
- Carry-over: Artificiathon rubric, RHNA "units" definition, deployment, root `.gitignore` for `.playwright-mcp/`.

## Task 5: Scenario simulator (`/scenarios`)

### Blockers (read first)
- `reports/{final_evaluation,calibration,explainability,cupertino_evidence}.md` do not exist. `reports/` holds only cohort_build.json, feasibility_metrics.json, linkage_audit_sample.csv.
- No trained model, no predictions, no `api/` or `ml/`, and no agreed API contract (Codex C1-C6 are "Not started", C4 openapi.yaml not delivered). Nothing here could be wired to a real model.
- This session ran on Sonnet 5.5, with Haiku-style discovery and an Opus design and visual review through subagents.

### What shipped
- "A city pipeline" mode is live. It uses only Observed snapshot values plus the user's Hypothetical inputs. No model is involved.
  - The user adds hypothetical projects (type and lower-income homes, up to 20).
  - Starting chance per type is Observed: the statewide share with a linked building permit within 730 days, with n shown and a small-sample warning below 100. It is a floor, because unreported permits count as none.
  - "Your chance" is a Hypothetical whole percent, set by a slider plus number field, with a per-row reset, "Reset all chances" and "Clear projects".
  - Results: Observed remaining target (Cupertino cycle 6 lower-income 1,880 minus reported 82 = 1,798, provisional, with the units caveat). Under "If your assumptions held" it shows expected homes with a building permit within 730 days at starting and at your chances, as capacity bars with the remaining target marked. It also shows the 10th to 90th percentile spread (exact, assuming independent projects), the difference, and the "gap left in building permits" figure.
  - Scenario is mirrored to the URL as repeated `p=type|homes|chance` params, validated and never repaired.
- "One project" mode stays behind `ModelStateGate`. It shows no numbers until a model exists.
- The model column is a single line, "No model estimate is shown for any project: no trained model exists yet." When a model exists, add a Modeled value beside Observed and Hypothetical per row.
- Files: `src/lib/scenario.ts` (+ test), `src/features/Scenarios.tsx`, `src/features/scenarios/{PipelineScenario,ScenarioRowCard,ScenarioResults}.tsx`, `src/features/scenarios.test.tsx`, CSS at the end of `src/styles/app.css`.

### Honesty rules built in
- Permits are never called completed homes. Copy says "A permit is not a completed home."
- "Your chance" is labelled "not a prediction", and a notice says changing it does not show any action achieves it. No policy presets.
- The spread assumes independence and says real projects are linked. Starting chances are labelled statewide history, not Cupertino rates and not a model estimate.
- The 730-day window versus a target that runs to 2031 is stated.

### Interaction
- Controls update instantly from local state, and the URL follows. One polite aria-live summary fires after 700 ms of no change.
- Animations: bar fill and band positions, row entrance. Reduced motion zeroes them (checked computed durations 1e-5 s).
- Desktop at 1100 px and up is two columns with a sticky, scrollable results panel. Below that it is a single column. At 390 px a fixed summary bar links to the results.

### Verified
- typecheck, lint and 91 tests pass (11 for scenario math and URL, 9 for UI, one axe run on `/scenarios` with rows). Production build passes. `check-dist` reports no fixture marker. Initial JS 171.7 kB gzip.
- Real browser (Playwright) at 1440, 768 and 390: no horizontal overflow, keyboard arrows and PageUp move the slider, URL restores after reload, summary bar jump works, reduced motion works.
- Opus visual review done. Fixed: results too low, per-row model boxes, monospace "Starting → Yours", shortfall wording (now "gap left ... hypothetical"), difference caveat, unlabelled goal tick, mobile jump bar.

### Not done / unverified
- Opus items skipped: confirmation on "Clear projects" (no undo, state is in the URL), collapsing rows on mobile, 12-14 px text contrast not measured against 4.5:1, focus ring on every range input not checked by hand, small legend swatches.
- Min control height at 768 px measured 36 px for ghost buttons (below 44 px).
- Not verified: screen reader, Safari/Firefox, Lighthouse, post-fix Opus re-review.
- Carry-over from earlier tasks is unchanged (see Task 4 list). Deployment is not authorised. Root `.gitignore` still lacks `.playwright-mcp/` (Codex-owned).

## Task 6: Backend and model integration (2026-12-04): BLOCKED, nothing integrated

### Evidence checked (read-only, repo root)
- `reports/api_contract.md` and `reports/model_release_gate.md`: do not exist. `reports/` still holds only cohort_build.json, feasibility_metrics.json, linkage_audit_sample.csv.
- `api/` and `ml/`: do not exist. No `openapi.yaml`, no model, coefficient, calibration or prediction files anywhere outside `node_modules` and `.venv`.
- `HANDOFF_CODEX.md`: C1, C2, C3, C3b, C4, C5, C6 all "Not started"; "Contract notes" section empty.
- `data/` holds only raw inputs and three processed cohort parquet files. Frontend must not read parquet (coarsening is Codex's export duty).

### Decision
No frontend change made. Writing a client against an unpublished contract would invent endpoints, field names and error codes, and the model, evaluation and scenario-engine screens have no real source. They stay gated or provisional.

### Current production state (unchanged, still honest)
- Dashboard, Explorer: Observed Phase 1 snapshot (static JSON) only.
- Predict, One-project scenario, Methodology evaluation: gated, "no model" states. Pipeline scenario: client-side arithmetic on Observed rates plus user assumptions, labelled Hypothetical.
- No fixture ships in production (`check-dist` passes).

### Needed from Codex before this task can run
1. `reports/api_contract.md` and `api/openapi.yaml` (C4) with envelope, error codes, provenance fields.
2. `reports/model_release_gate.md` stating which outputs may be shown and with what restrictions.
3. C1 exports (jurisdictions, pipeline funnel, project records with coarsened locations, snapshot metadata), C2 units definition.
4. C3/C3b model outputs: score, interval, contributions, comparable-training-n, model card, evaluation, calibration, limitations; C6 linkage audit JSON.
5. Set the matching statuses to "READY FOR CLAUDE".

### Frontend plan once unblocked
Zod schemas from the contract; query hooks with loading/error/retry/empty/unavailable states per screen; replace snapshot and gates screen by screen; show model version, as_of, snapshot_id and provenance on every payload; respect release-gate restrictions; scenario via backend engine; then Opus review, screenshots, a11y, reduced motion, lint, typecheck, tests, build.

## Task 7: Recovery of Codex deliverables (2026-12-04)

Supersedes the "does not exist" evidence in Task 6 for `api/`, `ml/`, `reports/api_contract.md`. No frontend code changed, no feature added, nothing committed, pushed or deployed, no model trained.

### What was found and done
- Repo path the repo root is writable; one worktree (`main`); no branches or stashes beyond `main`; only commits `d6e9cf5`, `c1f9df7`.
- Codex had staged its work in `/private/tmp/housinggap-*` (read-only repo at the time). No deliverables were in `~/Downloads` or `~/Documents/Codex`.
- Recovered 12 test files, 7 `ml/` modules, 1 script (`scripts/preprocess_cohort.py`), 4 `api/` files and 19 reports into the repo, new paths only; nothing overwritten. Exact lists and per-component status are in `HANDOFF_CODEX.md` under "Recovery audit".
- Tests: `.venv/bin/python -m pytest -q tests` gives 72 passed. Frontend: typecheck clean, 91 tests pass (unchanged).

### Facts the frontend must respect
- Codex's own verdict is NO-GO for training and final evaluation: all 2,931 real candidate labels are `pending_linkage_remediation`, no model, calibration or evaluation exists. Predict, One-project scenario and the Methodology evaluation tab must stay gated.
- `api/openapi.yaml` (16 operations, envelope `{data, meta, error}`, errors 400 `invalid_input`, 422 `out_of_range`, 404 `not_found`, 503 `model_unavailable` / `snapshot_unavailable` / `service_unavailable`) now exists. It was not linted (PyYAML missing). The frontend has not been adapted to it; the provisional `lib/projects.ts` schema still follows `docs/frontend-plan.md`, so field names will differ.
- Observed-only backend `api/server.py` serves the Cupertino evidence snapshot (`reports/cupertino_verified_facts.json`); the project funnel returns 503, so no real project records or coordinates exist for the explorer or map.
- Cupertino evidence (`reports/cupertino_evidence.md`): 82 units permitted toward the 1,880 lower-income RHNA through reporting year 2025, 1,798 remaining. The 82 are reported in the non-deed-restricted category, per that report. The dashboard "provisional" label stays until C2 is confirmed.

### Frontend blockers (unchanged or new)
1. No `api/exports/*.json` (C1), no model outputs (C3/C3b), no `reports/linkage_audit.json` (C6): same screens remain gated.
2. RHNA "units" definition (C2) unconfirmed.
3. Artificiathon rubric not supplied; basemap provider unchosen; deployment not authorised.
4. Root `.gitignore` still lacks `.playwright-mcp/` (Codex-owned); `graphify-out/` (untracked, created by `/graphify`) is also not ignored.
5. Next frontend step when unblocked: Zod schemas from `api/openapi.yaml`, then replace the snapshot and gates screen by screen.

READY FOR CODEX: YES (unchanged). Codex's top blocker is canonical permit linkage (see `HANDOFF_CODEX.md`).

## Task 8: What must happen before Codex can train the four baselines (2026-12-04)

Training gate: **STILL BLOCKED.** Nothing is READY FOR CLAUDE. No approved adjudicated cohort, locked split manifest or development-only export exists (verified below). No model trained, no holdout row opened, nothing committed, pushed or deployed. Only this file was edited by this task.

### Verified state (read-only, 2026-12-04)
- Git root: the repo root, branch `main`, commits `d6e9cf5`, `c1f9df7` only.
- Recovered Codex files (task 7) are on disk but **untracked**: `git ls-files api ml` returns 0 files. Nothing recovered is committed.
- `reports/training_readiness.md` in the repo is byte-identical to Codex's staged original (`/private/tmp/housinggap-readiness/training_readiness.md`); its verdict is NO-GO.
- Approval evidence search: no `release_receipt*`, no real `split_membership*.csv` (only `reports/synthetic_split_example/split_membership.csv`, `release_decision: SYNTHETIC_TEST`), no dev-only export, no `data/processed/training/`, no adjudication file. `data/processed/` holds only `cohort_all.parquet`, `cohort_labelled.parquet` (stale v1), `cohort_primary.parquet` (Phase 1 v2, provisional labels).
- Environment: `scikit-learn` and `lightgbm` are not importable in `.venv`, and `requirements.txt` lists only pandas, pyarrow, pytest.

### Phase 1 GO versus the training NO-GO: two different decisions
- **Phase 1 GO** (`HANDOFF.md`) answered "is there enough data to try": five pre-registered size and balance thresholds passed (2,944 labelled, 31.8% minority class, 155 jurisdictions with 3+ events, 582 test-year events, 183 Santa Clara events) and strict linkage precision was 55/60 = 91.7%. That precision rests on 60 sampled selected links, only 43 within 730 days, with a 95% Wilson interval of 81.9 to 96.4%.
- **Training NO-GO** (`/private/tmp/data_quality_gate.md`, C01-C04) answers "are the labels trustworthy enough to fit and score". It found defects in the labels themselves: 106 raw permit rows credited to more than one event and 95 same-date tie decisions; 4 to 11 label flips depending on the credit rule; 3 APR-confirmed missed links (Berkeley 631, Placentia 1564, Pinole 2048); 1,816 of 2,008 negatives with no corroborated follow-up; 22 in-year keys with conflicting lower-income totals; 64 jurisdiction/APN keys (129 events) crossing the nominal split years; and an unexplained rise in the negative rate from 65.79% (2018-2022) to 78.01% (2023). Feasibility GO is not withdrawn; it was never a statement about label validity.

### Workspace permission versus data problem (keep them separate)
- **Permission:** every staged Codex report says the repo was "outside the writable workspace", so its work landed in `/private/tmp`. I verified that Claude Code can write to the repo; I have no evidence that Codex's sandbox can. This explains why files were staged, not why the gate is NO-GO. Codex must confirm its own write access first, or the next run stages to `/tmp` again.
- **Data:** the NO-GO would stand even with perfect write access. All 2,931 real candidate labels are `pending_linkage_remediation`; the only usable labels are provisional linkage v2.

### What Codex must recover (still only in `/private/tmp`, volatile)
Eleven governing documents are not in the repo and a reboot can clear them: `/private/tmp/data_quality_gate.md` (holds the reopen criteria), `audit_cohort.md`, `audit_linkage.md`, `audit_negative_labels.md`, `audit_temporal.md`, `model_selection.md`, `model_release_gate.md`, `prediction_api.md`, `recovery_backend.md`, `recovery_ml.md`, `recovery_repository.md` (all under `/private/tmp/`). Also: `/private/tmp/housinggap-preprocessing-run/{entitlement_candidates.parquet,row_dispositions.parquet,summary.json}` and the audit scratch scripts `/private/tmp/housinggap-{cohort-recount,linkage-check,negative-replay,temporal-replay}.py`.

### What remains to implement or verify
1. **Permit matching (linkage v3).** One raw permit row credited to at most one canonical entitlement, preferring the exact entitlement date; reconcile entitlement revisions and parcel changes first; keep candidate lineage; leave label-changing ambiguity out of the binary cohort. Regression fixtures: events 631, 1564, 2048, days 0/730/731, same-date ties, prior APNs, cross-tier uniqueness. Publish an event-level before/after flip ledger.
2. **Label adjudication.** Repeat strict precision on the corrected release with saved reviewer decisions, raw permit IDs and denominator; adjudicate the 138 ambiguous dated candidates and 8 unresolved timing cases. Not solvable by code alone: the 1,816 unresolved-coverage negatives cannot be resolved from the APR. The gate accepts this only as a documented limitation of a retrospective APR-link benchmark.
3. **Project-group split isolation.** Reviewed project/subdivision groups (APN-based grouping under-merges subdivisions such as Palmdale and Imperial), immutable membership, zero group overlap, zero Santa Clara rows in development, purge counts published. `ml/dataset_splits.py` is implemented and only synthetic-verified.
4. **Development-only export.** No code builds it: `development_sha256` appears only in `ml/model_baseline.py:22`, its test and its report. The export must carry the columns in `ml/model_baseline.py:12` (`ENT_APPROVE_DT1`, `event_id`, `project_group_id`, `county`, `partition`, `label_status`), but the split manifest has no date or label (`ml/dataset_splits.py:71-74`). The runners never check `cohort_sha256` or `membership_sha256`, so the link from export to split manifest is unenforced and must be added or verified by hand. Random Forest and LightGBM reuse the baseline loader (`ml/model_random_forest.py:8`, `ml/model_lightgbm.py:10`); the majority baseline runs inside `model_baseline.py`.
5. **Approval.** Two receipt checks exist. `ml/dataset_splits.py:105` accepts `decision` GO or `SYNTHETIC_TEST` with `cohort_sha256`. The runners (`ml/model_baseline.py:19-22`) require exactly `decision: GO` with `development_sha256`. Nothing defines who may sign either, and Codex cannot honestly approve its own release. **Open user decision.**
6. **Environment.** Add scikit-learn and LightGBM (pinned) to `requirements.txt` and `.venv`; Random Forest also imports `joblib` directly (`ml/model_random_forest.py:52`), so pin it rather than rely on it arriving transitively.
7. **Feature whitelist.** The gate requires an approved whitelist with entitlement-time provenance before fitting (`/private/tmp/data_quality_gate.md`, required evidence 3). The runners use only calendar features from `ENT_APPROVE_DT1` (`ml/entitlement_features.py:7-12`); any other attribute needs verified as-of provenance first.
8. **Remaining gate items.** Resolve the 22 conflicting in-year event keys, rerun the unchanged Phase 1 size and balance thresholds on the corrected release, and repeat the stratified negative audit (`/private/tmp/data_quality_gate.md`, required evidence 1-2).

### Smallest next task for Codex (does not unlock training by itself)
(a) Confirm write access to `~/HousingGap`. (b) Copy the eleven `/tmp` documents above into `reports/`. (c) Implement linkage v3 with the single-credit rule, regression fixtures (events 631, 1564, 2048; days 0/730/731; same-date ties; prior APNs; cross-tier uniqueness), and publish the flip ledger. Items 2 to 8 remain after (c).

### Claude-authored drafts in a Codex-owned path (not adopted)
Written under an earlier prompt that this task supersedes; untracked; left in place for Codex or the user to keep or delete.
- `scripts/negative_label_screen.py`: port of the C03 protocol. Run on the real data it reproduced the audit exactly (3 APR-confirmed missed, 138 ambiguous dated, 8 unresolved timing, 43 supported negatives, 1,816 unresolved coverage; events 631, 1564, 2048). No unit test.
- `scripts/build_training_dataset.py`: provisional dataset assembly on linkage v2 labels. **Never run, no tests, not verified.** Running it would also transform holdout rows and write a holdout-labels file; do not run it before the gate reopens.
- Stray scratch file `/tmp/_cand.pkl` (preprocess candidates, from exploration).

### Review
An advisor review shaped the plan. A separate read-only Opus subagent then reviewed this section against `ml/` and `/private/tmp/data_quality_gate.md`; its verdict was that finishing the original list would NOT unlock training. Its findings are folded into items 4 to 8 above and I checked the receipt-field claim myself (`ml/model_baseline.py:19-22`). Two points from that review stand as stated: the training gate needs two separate receipts or fields (`cohort_sha256` for splits, `development_sha256` for runners), and no code yet builds the development export.

READY FOR CODEX: YES for the smallest next task above. READY FOR CLAUDE: none. Training gate: BLOCKED.

## Task 9: Provisional training release (2026-12-04, user-authorized)

The user asked for Codex to be able to train the four baselines now. Claude Code produced a provisional development release. This is not an approved release: the labels are still unadjudicated Phase 1 linkage v2 labels, and the data-quality gate (C01 to C04 in `/private/tmp/data_quality_gate.md`) is unchanged and still NO-GO. The receipt says `decision: GO` only because the runners in `ml/model_baseline.py` require that value. It also carries `provisional: true`, `approved: false`, `authorized_by: user` and a limitations string.

What was done:
- Installed `scikit-learn` 1.9.1, `lightgbm` 4.7.0 and `joblib` 1.6.0 into `.venv` and added `scikit-learn>=1.9`, `lightgbm>=4.7`, `joblib>=1.6` to `requirements.txt` (Codex-owned file, edited under the user's override).
- Added a `--provisional-authorized` flag to `scripts/build_training_dataset.py` (untracked, written by Claude Code, no unit test). Without the flag it writes a NO-GO receipt. The script no longer writes any holdout features or labels.
- Ran it: `.venv/bin/python scripts/build_training_dataset.py data/processed/training_v0_provisional --provisional-authorized`. The directory is git-ignored under `data/processed/`.
- Verified that `load_development` and `development_panels` accept the output (the runners' own validators; no model was fitted). Partitions: train 1,692 rows (590 linked, 1,102 no link, 1,633 groups); validation 414 rows (125 linked, 289 no link, 404 groups). Holdout partitions exist only in `split_membership.csv` (temporal test 546 events, geographic test 183 events) with no labels.
- 72 pytest tests still pass.

Files in `data/processed/training_v0_provisional/`: `dev_runner_input.parquet` (runner input), `release_receipt.json`, `dev_dataset.parquet` (with features, for inspection), `feature_state.json`, `split_membership.csv`, `training_dataset_audit.json` (also copied to `reports/training_dataset_audit.json`).

Exact commands for Codex, run from the repo root, each with a new output directory:
- `D=data/processed/training_v0_provisional`
- `.venv/bin/python -m ml.model_baseline $D/dev_runner_input.parquet $D/release_receipt.json <new_dir>`
- `.venv/bin/python -m ml.model_random_forest $D/dev_runner_input.parquet $D/release_receipt.json <new_dir>`
- `.venv/bin/python -m ml.model_lightgbm $D/dev_runner_input.parquet $D/release_receipt.json <new_dir>`

Rules that still apply to every result from this release:
- Label every output "provisional, labels unadjudicated". Do not report it as validated accuracy.
- Train and validation only. Do not open the 2023 temporal or Santa Clara holdouts, and do not tune on them.
- Features are the entitlement-date calendar features only. Expect weak signal; publish the result as is, including if the models do not beat the majority baseline.
- The model endpoints and `reports/final_evaluation.json` stay NO-GO. Nothing here makes C3 or C3b READY FOR CLAUDE.

Still blocking an approved release (unchanged): adjudicated permit linkage, reviewed project groups, and a release-bound event ledger. Group construction in the build script is unreviewed (APN, tracking id and address tokens only).

Remaining blocker for Codex itself: its session reported `Operation not permitted` writing to `~/HousingGap`. That is Codex's sandbox, not the file permissions. The user must open Codex with `~/HousingGap` as its writable workspace, or run the three commands above themselves.

Training gate: PROVISIONAL GO (train and validation only, user-authorized). Approved gate: BLOCKED.
## Task 7: In-app model, assistant, docs and skills (2026-12-04, user-directed)

### Done
- `ml/train.py` trains the tabular model and exports `api/exports/model.json` + `reports/model_evaluation.json`. Browser scorer in `frontend/src/lib/model.ts` matches Python on 25 real rows.
- Predict page rewritten (calculator, interval, factors, accuracy) with a chat (`lib/chat.ts` rules, optional in-browser AI in `lib/llm.ts`). Landing and pipeline-scenario wording updated. `sync-data` also builds `public/data/corpus.json`.
- `ml/assistant/` (retrieval measured, fine-tune and Ragas written but not run).
- Ownership changed at the user's direction (see AGENTS.md). README.md, AGENTS.md and CLAUDE.md updated. `skill-picker` added under `.claude/skills/` and `.agents/skills/`.

### Verified
- typecheck, lint, 101 tests and the production build passed before the docs edits. WebGPU exists in the built-in browser and the AI button renders.

### Not verified
- Any real answer from the in-browser AI model: the ~1 GB download did not finish (about 130 KB/s on the test link).
- Screen reader, Safari, Firefox. Production build after the final docs edits (docs only, no code).
- Groups-by-subdivision splits are not implemented (HANDOFF Phase 2 condition 1).

### Open
- Vercel: the connected account is not the user's; nothing is deployed.
- To-do lists per agent are in AGENTS.md. Nothing is committed.

## 2026-12-04 focus pass (branch feat/cupertino-neighbors-baseline)
- Removed: chat (rules, WebGPU LLM, voice, Zillow/Redfin), `ml/assistant/`, corpus build, Scenarios, Projects explorer/map/detail, dashboard "Not available yet" panel, `@mlc-ai/web-llm` and `maplibre-gl` dependencies. Statewide year chart kept (it carries the 2023 drift caveat for the model).
- Added: `ml/baseline/cupertino_peers.py` (new Claude-owned path; reads Codex's cohort and RHNA files read-only) writing `ml/baseline/cupertino_peers.json`; synced to `frontend/public/data/peers.json`; `/neighbors` page and tests.
- Not touched: `ml/train.py`, `api/exports/model.json`, `reports/model_evaluation.json`, Predict calculator (the stall model is being retrained separately).
- Findings (observed, not modeled): Cupertino ranks 13 of 16 in Santa Clara County on cycle 6 lower-income homes reported (4.4% vs neighbour median 8.0%) and 15 of 16 on cycle 5 (11.9% vs 36.4%). 1,201 of its 1,205 approved lower-income homes 2018-2023 (99.7%) are one project; next highest share among neighbours is Campbell at 65%. Statewide, 5+ unit buildings with 20-499 lower-income homes have similar no-linked-permit rates (65-68%); only 2 projects have 500+, so "big projects stall more" is not supported. Owner-tenure 5+ projects: 87% vs renter 71% (135 vs 2,364 projects).
- Checks: tsc, eslint, vitest (47 tests), `npm run build` all pass. Old CSS for removed screens is left in `app.css` (unused, harmless).

## 2026-12-04 demo-readiness pass (frontend only; nothing committed, pushed or deployed)

### Scope note
The request listed a project explorer, scenario simulator and project-export integration. Those screens were removed in the focus pass above and were not rebuilt (no new major features). `api/exports/projects.json` still does not exist (only `api/exports/model.json`), so there is nothing to integrate. Routes now: `/`, `/dashboard`, `/neighbors`, `/predict`, `/methodology`, `/brief`, plus a not-found page.

### Changed
- Methodology "Model" tab and Predict "How good is it?" now show the 2023 calibration table from `reports/model_evaluation.json` (`calibration_test_2023`, shown as chance a permit is linked: predicted 31% overall versus 22% observed, too optimistic in all five groups), the Santa Clara split by unit type (5+ units AUC 0.74, n=136; accessory units AUC 0.58, n=40), and an explicit line that no accuracy is claimed for Cupertino alone.
- Removed an unsupported claim: the copy said the 2023 gap was "partly reporting lag". The evaluation file's own sensitivity check (580 projects in jurisdictions reporting through 2025) leaves the no-permit share at 78.3% versus 78.0%, so the text now says the cause is not established. The dashboard 2023 footnote already said "may".
- Wording: "Why you can trust these numbers" is now "What stands behind these numbers". Deleted the unused `ModelEstimatePanel`, whose text said "No validated model exists yet".
- Fixed a CSS bug where the provenance pill label in the trust strip rendered at figure size (`.trust-list b` also matched the pill).
- Unslop pass (plugin `heydamir/unslop`, local scope): neutral warm-grey surfaces, Modeled colour moved from violet to steel blue (`#3b5a82`, contrast tests pass), provenance stamp is a small rectangle with a mono label (icon shapes unchanged), headings and buttons weight 500, sentence-case labels, headline periods removed, one accented bar per bar chart set by an explicit `lead` flag (largest project type on the dashboard; Cupertino on Neighbors), scroll-in rise 12 px, 183 lines of dead CSS removed (rules for classes no `.tsx` uses; `prov-*` kept because they are built dynamically).
- New test file `src/features/predict.test.tsx`: real `model_evaluation.json` parses, calibration table has 5 rows and the optimism sentence, the no-Cupertino-accuracy sentence is present.

### Verification (from `frontend/`)
- `npx tsc --noEmit` clean. `npm run lint` clean. `npx vitest run`: 7 files, 50 tests pass. `npm run build` passes; `check-dist: no fixture marker in dist`.
- Browser smoke (Playwright, reduced motion): all 7 paths at 1440 and 390 px render a heading or the not-found page, horizontal overflow 0, no loading skeleton stuck, no `role=alert`; Methodology tabs (Data, Label and linkage, Model, Limitations, Glossary) all render; Predict re-scores when "Uses a density bonus" is ticked (45% to 50% becomes 40% to 45%); the 5-step tour walks `/` to `/methodology` and ends at `/brief`; dashboard cycle, Compare and Table toggles work; no console errors.
- Haiku copy audit (read only): no Cupertino-accuracy wording, no dead controls, no removed-feature text.
- Opus critical review (read only, run on the working tree): calibration maths, the 1 - x conversions, the Santa Clara by-unit-type figures and the Cupertino disclaimers on every page all match `reports/model_evaluation.json`; no removed CSS class is built at runtime; contrast tests pass. One HIGH finding: the calibration rows were labelled in the wrong direction ("Lowest estimates" showed the highest chance linked, 53%). Fixed by reversing the rows (lowest chance linked first) and adding a test that the first row is lower than the last. Re-ran after the fix: tsc, lint, 50 tests and the build all pass. One MEDIUM not acted on: in the top group the predicted and observed values are within noise (16% versus 15%), so "too optimistic in every group" is literally true but weak for that group.

### Not verified
- Safari, Firefox, screen reader, Lighthouse, 768 px layout, print layout of `/brief`.
- `ml/train.py` and `api/exports/model.json` were not touched. The model is still the provisional statewide logistic regression; the label mixes real stalls with unreported or unlinked permits.

## 2026-12-04 request to build `api/exports/projects.json`: not done here, routed to Codex
Nothing was written. The request (backend, `api/**`, `tests/**`, `reports/**`) is Codex-owned under `AGENTS.md`; the user chose to send it to Codex.

Findings for Codex (read-only checks, repo root):
- Write access to `~/HousingGap` works from this session (`touch` and `rm` of a probe file).
- `api/exports/` holds only `model.json`; `api/openapi.yaml` defines `GET /v1/projects` and `GET /v1/projects/{id}`; `api/server.py` serves `/v1/projects` as an Observed route.
- `api/model_release.py` is fail-closed: a release must be `approved: true`. The only candidate, `data/processed/training_v0_provisional/release_receipt.json`, has `approved: false` and `provisional: true`, so no calibrated score may be emitted. The export must carry the model estimate as absent with a stated reason.
- All real candidate labels are `pending_linkage_remediation` (see Task 8), so no "verified eligible" project set exists yet; any export is provisional and must say so.
- `EXCLUDED_FIELDS` in `api/model_release.py` lists `LATITUDE` and `LONGITUDE`; the openapi bbox parameter says "public geometry only". Locations need Codex's coarsening rule (nothing under 5 units exact); none may be invented.
- `api/exports/model.json` is the in-app statewide model (Claude-owned, `ml/train.py`), not the frozen inference pipeline; do not use it to score export rows.
- Frontend: the Projects explorer and map were removed, so nothing consumes `projects.json` today. `frontend/src/lib/projects.ts` still holds an unused provisional schema that will not match the real export.

## 2026-12-04 backend verification request: read-only run, no backend edits
`reports/final_backend_verification.md` was not written: `reports/**`, `tests/**`, `api/**` are Codex-owned, and the user routed the previous backend brief to Codex. Results below are for Codex to copy into that file. Nothing was modified, committed or deployed.

Commands (repo root) and results:
- `.venv/bin/python -m pytest -q tests`: 107 passed in 5.19 s, 0 failed, 0 skipped.
- `.venv/bin/python -m pytest -q tests/test_model_integration.py tests/test_scenario_engine.py tests/test_backend_smoke.py`: 55 passed (frozen-model loading, scenario maths, API smoke).
- Startup: `python api/server.py` fails with `ModuleNotFoundError: No module named 'api'`; the documented form is `python -m api.server --evidence <file>`. With `--evidence reports/cupertino_verified_facts.json --port 8766`: `/v1/health/ready`, `/v1/meta`, `/v1/facts`, `/v1/projects`, `/v1/model/limitations` return 200; `/v1/model/card` returns 503. With a nonexistent evidence path: `/v1/health/live` 200, everything else 503 `model_unavailable` (fails closed).
- Licence: `LICENSE` present (MIT per commit 76e85f8). Secrets: no tracked `.env`/key/credential file among 201 tracked files; regex scan for AWS, `sk-`, `ghp_` and private-key markers found nothing outside `node_modules`, `.venv`, `.git`, `graphify-out`.

Unresolved limitations:
- `/v1/model/card` and the predict, scenario and evaluation endpoints return 503 because the only release (`data/processed/training_v0_provisional/release_receipt.json`) has `approved: false`. Correct behaviour, but it means prediction consistency and scenario maths were verified only by the test suite, not live over HTTP.
- `reports/backend_integration.md` shows a startup command that points at `/tmp/cupertino-evidence/...`, which does not exist here; the evidence file is `reports/cupertino_verified_facts.json`. Doc fix for Codex.
- `reports/model_evaluation.json` (Claude, from `ml/train.py`) and the Codex `reports/final_evaluation.json` were not reconciled number by number in this pass.
- `api/exports/projects.json` still absent (see previous section). Grouped splits (HANDOFF Phase 2 condition 1) still not done.

## 2026-12-04 submission materials
New folder `submission/` (technical_report.md, devpost.md, demo_script.md, README_for_github.md, checklist.md). Metrics come from `reports/model_evaluation.json`; Cupertino figures from `ml/baseline/cupertino_peers.json` (rank 13 of 16, 82 of 1,880, Vallco 1,201 of 1,205 approved lower-income homes). Root `README.md` was not edited: it still has a stale "Unfinished" checklist about removed features. The real rubric was never supplied, so coverage maps to the assumed one. Nothing committed, pushed or deployed.

## 2026-12-04 submission readiness audit
See `reports/submission_readiness.md` (CONDITIONAL GO; blockers: stale root README, nothing pushed or recorded, provisional-model disclosure).

## 2026-12-04 cinematic landing pass (frontend only; nothing committed, pushed or deployed)
- Landing now runs on an obsidian stage: `Layout.tsx` sets `data-stage` on `<html>` (`dark` on `/`, `light` elsewhere) and `tokens.css` overrides the same variable names, so all components adapt. Other pages keep the light theme. Dark contrast is asserted in `tokens.test.ts` (18 new cases).
- New `src/features/landing/`: `Topo.tsx` (generated contour lines, pointer-revealed brighter copy, slow drift), `Magnet.tsx` (spring pull toward the pointer), `Preview.tsx` (real snapshot dots, real peers file rank 13 of 16 and 82 of 1,880, real model score for the Predict default project labelled Hypothetical), `Sections.tsx` (how the estimate is made, evidence bento from `model_evaluation.json`, three-way showcase with cursor light, final call to action).
- Nav labels roll on hover and focus (`.roll`). Reduced motion: no drift, no spotlight following, no tilt, no magnet, no roll, no staggers; static content is identical.
- Evidence tiles lead with the 2023 temporal result (0.67), then Santa Clara (0.83), calibration (31% vs 22%), and the Cupertino 3-event limit. All are labelled ranking scores, not accuracy.
- Removed from the landing: the 100-dot grid with its caption (replaced by the preview version) and the Skyline illustration (still used elsewhere if imported; component file kept).
- Verification: `tsc` clean, lint clean, 68 tests pass (was 50), build and `check-dist` pass; Playwright at 1440 and 390 px: no overflow, no console errors, `/predict` stays light. Screenshots: `.playwright-mcp/design-before-*.png` and `design-after-*.png`.
- Not done: Geist and Inter are not installed and adding a package was out of scope, so type stays Newsreader and IBM Plex. Reference libraries (React Bits, Kokonut UI, Skiper UI, Motion examples) were not opened or fetched in this pass, so their licences are unverified; every effect here is an original implementation that copies no code, and no attribution is claimed or needed. Not built: Progressive blur, split-flap text, text-roll scroll story, footer reveal. Opus visual review and Haiku research were not run (timebox). Not verified: Safari, Firefox, screen reader, pointer effects on touch devices (disabled for non-mouse pointers).

## 2026-12-04 dashboard interaction pass (frontend only; nothing committed, pushed or deployed)
Done: At-a-glance metric row on `/dashboard` from the snapshot (82 of 1,880 Cupertino lower-income homes reported, 68.2% no linked permit statewide, 2,944 projects; the Cupertino count is read from `snapshot.cohort.cupertino`); sticky section nav with scroll-spy and a shared-layout active underline (`aria-current="location"`); provenance pills are now disclosures that expand in place with what the label means and the source (no floating layer, so nothing clips); bar and column charts preview their readout on hover and keyboard focus and fall back to the selected bar. Reduced motion: no height animation, no skeleton shimmer, instant underline.
Not done, on purpose: the project explorer, map, project cards, detail drawers, filtering and sorting (items 4 to 6 of the brief). Those screens were removed in the focus pass and `api/exports/projects.json` does not exist, so building them would mean inventing project records, coordinates or scores. Also not built: command palette, tool dock, mobile sheet drawer, count-up changes (CountUp already animates the metrics). Reference libraries were not opened; no code was copied.
Verification: `tsc` clean, lint clean, 68 tests pass, build and `check-dist` pass. Playwright: provenance toggles open and closed by click and Enter, bar hover updates the readout, the nav follows scrolling and resets to Progress at the top, 0 px overflow at 390 px, no console errors. Screenshots: `.playwright-mcp/dash-before-*.png`, `dash-after-*.png`.

## 2026-12-04 what-if scenario on Predict (frontend only; nothing committed, pushed or deployed)
Added `frontend/src/features/predict/Scenario.tsx` under the model estimate: slider (native range input, keyboard operable, 0 to 100 percent) for a hypothetical chance a permit is linked, animated numbers (spring, display only; a hidden node carries the exact value for screen readers), a capacity strip (hatched band = the model's own range, dashed tick = baseline, spring-filled bar = the chosen chance), a reset button, and a persistent assumptions list that includes the real calibration gap (31% expected vs 22% linked on 2023). Arithmetic is in `src/lib/scenario.ts` (homes × chance, 4 tests); the baseline is the same rounded value shown on the result panel, so the two never disagree. Copy says it is a number the user chose, not a policy effect, and that a linked permit is not a completed home. The model, `model.ts` calculations and backend contracts are untouched.
Not done: Anime.js was not added (no new package; Motion springs cover the animation and nothing needs unmount cleanup beyond the effects, which stop their animations). No new gauge or liquid slider, no morph popover, no signed numeric contribution values (the model's effects are in log-odds, which would not help an official; directions are shown). Reference libraries were not opened.
Verification: `tsc`, lint clean; 76 tests pass; build and `check-dist` pass. Playwright: ArrowRight x20 moved 50 to 70 and the reading said "about 12 more of these 60 homes" (0.20 x 60); reset returned to 50; editing homes to 100 recomputed (45 of 100); reduced motion shows the final values immediately; 0 px overflow at 390 px; no console errors. Screenshots: `.playwright-mcp/scn-desktop.png`, `scn-mobile.png`.

## 2026-12-04 methodology pass (frontend only; nothing committed, pushed or deployed)
Added `features/methodology/Pipeline.tsx` (7 stages as an ordered list, always rendered, with a rail that draws itself with scroll via `useScroll` and a spring-driven `pathLength`, and staggered entrances; reduced motion draws the full rail and skips entrances) and `features/methodology/EvalCharts.tsx` (AUC dot-and-whisker chart with the bootstrap ranges and the baselines, coin-flip line at 0.5, hover and focus readout with the exact 4-decimal figure; calibration plot of the five real 2023 groups against the diagonal, focusable points with readout). Both sit on the Methodology page; the existing accuracy panel and calibration table remain as the static alternative.
Numbers: all evaluation figures come from `reports/model_evaluation.json` through `useEvaluation`; event counts and the Cupertino count from the snapshot; feature count, training size and refit count from `model.json`. Two constants are not in any app data file and are hardcoded with a named source: 928,175 Table A2 rows and the 55 of 60 linkage audit (both from `HANDOFF.md`; the 928,175 also appears in `reports/training_readiness.md`). No ROC curve was drawn (no ROC points exist in the artifacts).
Not done: Anime.js not added (Motion covers path drawing and scroll linking); no expandable limitations accordions, no scroll index or morph popover; reference libraries not opened. Verification: `tsc`, lint clean; 76 tests pass (no new tests this pass); build and `check-dist` pass. Playwright: 7 stages render, the rail's dash length went from 0.135 near the top to 0.998 at the bottom, AUC row hover and calibration point focus show exact figures, 0 px overflow at 390 px on both tabs, no console errors. Screenshots: `.playwright-mcp/method-pipeline.png`, `method-charts.png`, `method-auc.png`.

## 2026-12-04 final frontend review (nothing committed, pushed or deployed)
Commands (from `frontend/`): `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, `npm run build` (runs `sync-data`, `tsc`, `vite build`, `check-dist`). Results: tsc clean; lint clean; 9 files, 76 tests pass; build passes, `check-dist: no fixture marker in dist`. Entry chunk 548 kB raw (not measured gzipped); route chunks are lazy (Dashboard 12 kB, Predict 15 kB, Neighbors 10 kB, Methodology lazy).
Browser smoke (Playwright, reduced motion, 390/768/1440 x `/`, `/dashboard`, `/neighbors`, `/predict`, `/methodology`, `/brief`): 0 px horizontal page overflow on all 18; no console errors, no failed requests, no broken images. Only warning is Motion's note that reduced motion is on in the test browser. Predict has two native checkboxes under 24 px, each inside a label (so the click target is larger). Slider stress: 30 rapid key presses, display and authoritative value agree (61 and 61); route change mid-animation: no errors.
Defect fixed: the landing contour map looped a 60 s rotate/scale animation forever (decorative, constant GPU work). Removed it; contours are now static and the pointer reveal was dimmed (0.85 to 0.5 opacity) to cut glare. Files: `styles/app.css`, `features/landing/Topo.tsx`. The only remaining infinite animation is the loading-skeleton shimmer (`.skeleton i`, visible only while data loads); no `setInterval` in `src`.
Animation engines: Motion only; Anime.js is not installed, so nothing competes on the same elements. Licences: the only added animation dependency is `motion` (MIT). No code copied from Kokonut, Skiper, React Bits or other references (none were opened).
Themes: the app has two modes: the dark landing stage (`data-stage`) and the light app. Both were screenshotted at 390 and 1440 (landing) and 390 (predict, scenario). A separate dark app theme does not exist.
Screenshots: `.playwright-mcp/final-390-landing.png`, `final-768-landing.png`, `final-390-predict.png`, `final-1440-predict.png`, `final-390-scenario.png`, `final-1440-landing-after.png`, plus the earlier `method-*.png`, `scn-*.png`, `design-*`, `dash-*`.
Not done or unresolved: no project explorer or map exists (removed; `api/exports/projects.json` absent); Opus and Sonnet subagents not run in this pass (single-agent review); Safari, Firefox, screen reader and Lighthouse untested; Methodology limitations are a plain list, not accordions; font licences (Newsreader, IBM Plex) assumed OFL, unchecked; 768 px only checked for overflow and the landing screenshot.

## 2026-12-04 Cupertino 3D map and council email ported from origin/main (frontend only)
Ported by request, without merging `origin/main` (RoshanC33's commits #3 to #5 are not in this branch): `features/Map.tsx`, `features/map/CityMap.tsx`, `features/Email.tsx`, `lib/places.ts` (+ test), routes `/map` and `/email`, nav links, CSS. New dependency: `maplibre-gl` ^6.21 (BSD-3-Clause). The base map loads tiles from `tiles.openfreemap.org` (network needed; attribution to OpenStreetMap contributors/OpenFreeMap/OpenMapTiles shows on the map). `sync-snapshot.mjs` now copies `ml/baseline/cupertino_map.json` and the MapLibre worker into `public/` (the worker copy is generated, untracked). `ml/baseline/cupertino_map.{py,json}` were copied verbatim from origin/main (generator by RoshanC33; not re-run here). Data is HCD APR Table A2 Cupertino rows; under-5-home records are coarsened.
Changes from the original: model risk is shown as the rounded chance a permit is linked with its range, labelled Modeled, with the statewide-model and no-Cupertino-accuracy caveats; a warning appears for records of 500+ affordable homes (Vallco, almost no precedent); the "what if a project were approved here" panel was dropped. The email draft was rewritten: the original asserted unverified facts ("The Rise reduced to 356 in February 2026", "16.5% matched by tracking number"), which are removed. Every figure now comes from `peers.json` and the cohort count (2,944; about two thirds with no linked permit). Unverified: the address `PublicComment@Cupertino.Gov` and its source page are copied from the original, not checked. Nothing is sent by the app; it opens a `mailto:` link.
Verification: tsc, lint clean; 79 tests pass; build and `check-dist` pass; Playwright: canvas renders, address search selects Wolfe Rd, estimate 15% to 20% linked shown, email preview uses real figures (82 of 1,880, 4.4%, rank 13 of 16), 0 px overflow at 390 px, no console errors. Screenshots `.playwright-mcp/map-1440.png`, `map-390.png`, `email-1440.png`. Not checked: Safari/Firefox WebGL, offline behaviour, screen reader.

## 2026-12-04 interactive skyline (frontend only)
`components/Skyline.tsx` rebuilt (Motion): houses, apartment blocks and a tower; sun follows the pointer; windows glow near the pointer; homes lift on hover; clicking a dashed outline builds it and clicking a built home returns it to an outline. Decorative only (aria-hidden, no data); reduced motion drops movement but keeps the click. Larger on page headers (`.page-head .skyline.compact`, up to 560 px). Checked: 7 homes render, click changes 3 outlines to 2, 0 px overflow at 390, 768 and 1440, no console errors. Not checked: touch hover, Safari.

## 2026-12-04 simplification for judges (frontend only)
Landing page cut to hero, trust strip and four starting points (map, predict, numbers, method): 2,051 px tall at 1440 (was 6,120), 3,327 px at 390 (was 8,900). Removed from the landing page (components still in `landing/Sections.tsx`; no data or route removed): the four long story beats, "How the estimate is made", "What the evidence supports", the closing call to action. Hero lede shortened; primary action now goes to `/map`. Nav is 6 items (Email moved to a "Write to the City Council" button on the Map page; `/email` still routes). Dashboard, Neighbors, Predict, Methodology and Brief unchanged. All provenance labels and guardrail text on the remaining pages are intact. Not done: per-page jargon rewrite, nav reduction below 6.

## 2026-12-04 guided tour and Vercel deploy
Tour (`components/Tour.tsx`): 8 steps in demo order (home, map, predict, what-if, dashboard, neighbors, methodology, email), each with provenance labels, a "Try this" line, progress bar, arrow-key navigation, Minimize and Leave. `TourPrompt` offers it once on the first home-page visit (choice remembered in localStorage, failure-safe); a "Tour" link sits in the header. Tests: 80 pass.
Deploy: static build from `frontend/dist` copied to a clean folder with a `vercel.json` SPA rewrite and deployed with `vercel deploy --prod` to the account `rohincodes15-websites`. Production alias: https://housinggap-ai.vercel.app (returns 200 without login for `/`, `/map`, data files). The deploy is a snapshot of local commit at that time; redeploy after changes (rebuild `frontend`, copy `dist`, run `vercel deploy --prod` from the folder). The base map needs internet (OpenFreeMap tiles). Not checked: other browsers, first-load speed.
