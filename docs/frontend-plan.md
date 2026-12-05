# HousingGap AI: frontend architecture and product design

Status: planning only (no frontend code exists). Owner: Claude Code. Last updated 2026-12-04.
Inputs: `HANDOFF.md`, `reports/feasibility_metrics.json`, `AGENTS.md`. Nothing here may contradict them.

## 1. What the product can honestly claim

Phase 1 supports one trained-model claim: a project-level estimate of whether an entitled, deed-restricted lower-income project gets a linked building permit within 730 days, learned from statewide HCD APR records (3,301 events, 2,944 in the primary cohort, 68.2% with no linked permit). The label is "no permit linked in self-reported APR data", which includes permits that were never reported or never linked. Cupertino has 3 labelled events (one is Vallco, 1,201 units entitled 2018-09-21), so there is no Cupertino-trained model and no Cupertino accuracy claim. City-level views are arithmetic on observed data, plus project-level probabilities aggregated with uncertainty.

Headline framing (lead idea): the probability-weighted pipeline. "Of the lower-income projects the city has entitled, how many units are likely to reach a building permit within 730 days, and how does that compare with the remaining target?" This is the feature the existing tools lack (HCD, ABAG and YIMBY Law dashboards are descriptive; see section 12). Never "AI predicts Cupertino will miss its target".

### Provenance model (the product's signature idea)

Every number, mark and sentence on screen carries exactly one of three states. This is how the app distinguishes observed facts, model predictions and hypothetical scenarios.

| State | Meaning | Visual encoding (never colour alone) | Label text |
|---|---|---|---|
| Observed | Taken from a named public dataset, unmodified or simply summed | Solid fill, solid outline, filled-circle icon | "Observed - HCD APR 2025 (data as of ...)" |
| Modeled | Output of the trained model, with an interval | Diagonal-hatch fill, double outline, hatched-circle icon | "Modeled - model v..., 730-day permit estimate" |
| Hypothetical | User-defined what-if, not a forecast | Dashed outline, dotted fill, open-circle icon | "Hypothetical - your assumptions" |

Rules: one component (`<Provenance kind=...>`) renders the badge and is required by every data component (enforced by types and a lint test). Modeled numbers always show an interval and a link to the model card. Hypothetical results never share a chart series with observed data. Where the model is not yet available the UI shows an explicit "model not yet trained" state, never placeholder numbers.

## 2. Audience and jobs

| Audience | Job | Primary screen |
|---|---|---|
| Judge / first-time visitor | Understand the problem and the idea in 60 seconds | Landing |
| Planning staff, housing commission | See progress vs RHNA, find stalled projects, brief a council | Dashboard, Explorer |
| Developer / advocate | Understand why projects stall, test a project profile | Predict, Scenarios |
| Resident / journalist | Trust check: where does this come from, what can it not say | Methodology |

Municipal usability requirements: shareable URLs that restore state, CSV export of any table, print-ready one-page brief per view, glossary on first use of RHNA, APR, entitlement, deed-restricted, AMI, plain-language summaries (target reading grade 9) beside every chart, no login.

## 3. Information architecture

Routes (single-page app, deep-linkable, state in query string):

- `/` Landing: the civic problem narrative.
- `/dashboard` Housing intelligence dashboard (default jurisdiction Cupertino; compare with Santa Clara County cities).
- `/projects` Project explorer (map, table, detail drawer). `/projects/:id` detail.
- `/predict` Explainable prediction interface.
- `/scenarios` Scenario simulator.
- `/methodology` Model evaluation and methodology center (tabs: Data, Label and linkage, Model card, Evaluation, Limitations, Audit log, Glossary).

Global navigation: top bar (logo, six links, jurisdiction selector, theme toggle) collapsing to a bottom tab bar plus "More" sheet below 768px. A persistent footer line: "Data: HCD APR, self-reported, not audited by HCD. Snapshot ...". Skip-link, landmarks, and a visible data-snapshot chip on every screen.

## 4. Screens

### 4.1 Landing (`/`)
Narrative (scroll-driven, 5 beats, each with one observed figure and its source):
1. The target: Cupertino's 6th-cycle lower-income RHNA (1,193 very-low + 687 low = 1,880 units) against lower-income units reported so far (41 + 41). Source: HCD RHNA progress file; semantics of the "units" column are to be confirmed by Codex from the data dictionary before this ships.
2. The last cycle (5th cycle, 2015-2023, eight years): very-low 48 of 356, low 19 of 207. Statewide only 9.1% of 539 jurisdictions met both the very-low and low shares by the end of that cycle.
3. The pipeline leak: entitlement is not construction. Statewide, 68.2% of entitled deed-restricted lower-income projects have no linked building permit within 730 days (with the label caveat shown inline).
4. One project: Vallco, 1,201 lower-income units entitled in 2018, no linked permit in APR data. This is one observed record, not a pattern.
5. What this app does: observed progress, model estimate with explanation, what-if simulator, and an open methodology.
Hero: a restrained animated map-style visual built from the real Cupertino APR points (observed only), no stock imagery. Single primary call to action: "Explore Cupertino". Secondary: "How it works".

### 4.2 Housing intelligence dashboard (`/dashboard`)
- Progress strip: four income bands, RHNA target vs reported units (observed), cycle 5 vs cycle 6 toggle, pace line "units per remaining year needed" (arithmetic, labelled Observed-derived, with the formula in a tooltip).
- Peer comparison: Santa Clara County cities as a sorted dot plot of share of lower-income target reported (observed). Cupertino highlighted by outline plus label, not colour alone.
- Pipeline funnel for the selected geography: entitled, linked permit within 730 days, no linked permit, window still open (observed counts; statewide and Santa Clara County show the funnel; Cupertino shows its 3 labelled records as a list, not a chart, with a small-sample notice). The 2024-2025 entitlements whose 730-day window is still open come from a separate Codex export, because the labelled cohort ends at 2023 entitlements.
- "Possible APR reporting gap" view: entitled projects with no linked permit, framed as a checklist for staff to verify against their own permit records. This turns the label's known weakness (unreported permits) into a feature and is Observed, not a prediction.
- Statewide context card: 2,944 projects, 68.2% no linked permit, by entitlement year 2018-2023 (shows the 2023 drift to 78% with an annotation), by unit category.
- Every chart has: plain-language headline, "table view" toggle, CSV download, source line.

### 4.3 Project explorer (`/projects`)
- Split view: map left (MapLibre), results list and filters right; mobile uses a bottom sheet with a Map/List switch.
- Filters: jurisdiction/county, entitlement year, unit category, units, linkage confidence (tier), label status (permit linked / no link observed / window open), model band (when available). Filters live in the URL.
- Marks: observed outcome encoded by shape and fill (filled circle = permit linked, ring = no linked permit, dotted ring = window open); size by lower-income units (square-root scale). When model scores exist they appear in the list and drawer as a hatched bar, not on the map symbol, to keep layers distinct.
- Detail drawer: APR fields (observed), linkage evidence (which tracking id or APN matched, permit date, confidence tier, geocode score), model estimate and contribution chart (modeled), "similar past projects" (observed neighbours), and a "this record may be incomplete" note.
- Privacy default: single-family, ADU and small-unit records are never shown as street-level points; they are aggregated to a coarse area by the data export. Street addresses appear only for projects of 5 or more units. (Public records, but individual residences are not needed for the product's purpose.)
- Map accessibility: every point is reachable through the list; keyboard focus moves list to map and back; an always-available data table; arrow-key stepping through results; no information on the map that is not in the list.
- Default view: Cupertino. A toggle widens to Santa Clara County, then statewide cohort clusters.

### 4.4 Explainable prediction (`/predict`)
- Input: a project profile built from entitlement-year fields only (unit category, total and lower-income deed-restricted units, tenure, density-bonus flag, entitlement year, jurisdiction). Prefill from any explorer record via `?from=id`.
- Output (aria-live region): estimated probability that no permit is linked within 730 days and its complement, shown as a point plus interval and a plain sentence ("Among N comparable statewide training projects ...", where N is the training-set count rendered from the API and never typed into the UI), calibration note (what share of projects with similar scores actually had no linked permit), modeled badge.
- Explanation: top contributing factors as a signed horizontal bar chart (method per model card, for example SHAP for the gradient-boosted model), a text version of the same, and the 5 most similar past projects as observed evidence.
- Guardrails always visible: "Estimate from statewide self-reported data. Not a permit decision, not a statement about this project's merits." A "What this cannot tell you" disclosure, and a Cupertino-specific notice that there are 3 local labelled events.
- States: model not trained (disabled form with explanation), validation errors, out-of-distribution warning when inputs fall outside the training range.

### 4.5 Scenario simulator (`/scenarios`)
Two clearly separate modes, both Hypothetical:
1. Project what-if: start from a baseline profile, change model features (for example unit category, share of affordable units, density bonus), see the modeled estimate move with intervals, side by side with the baseline. Language: "associated with", never "will cause". A banner states that feature changes reflect statewide associations, not proven policy effects.
2. Pipeline what-if for a jurisdiction: the user lists hypothetical projects (units, type); the app aggregates modeled permit probabilities into expected lower-income units permitted within 730 days with an interval, compared with the observed remaining target (target minus reported units). The observed target and the hypothetical expectation sit in separate panels with different encodings. Because Cupertino has 3 labelled events, the panel shows the number of comparable statewide training projects behind every estimate and widens intervals accordingly (interval method set by Codex and documented in the model card).
Share state via URL; export a one-page PDF/print brief with all assumptions listed.

### 4.6 Methodology and model evaluation center (`/methodology`)
Tabs: Data (sources, licences, snapshot hashes, row counts, quality metrics); Label and linkage (target definition, 730-day horizon, censoring, linkage v2 rules, audit results: strict precision 91.7% on 60 pairs with the interval, 4 undecidable cases); Model card (algorithm, features, excluded leaky fields, training split); Evaluation (temporal split train 2018-2021, validation 2022, test 2023; Santa Clara holdout; per-unit-category and Los Angeles-separate metrics; calibration plot; baseline comparisons; all numbers rendered from the API, none typed into the UI); Limitations (the five Phase 2 conditions in `HANDOFF.md`, 2023 drift, Cupertino n=3); Audit log (what was independently checked); Glossary. Every limitation here is also surfaced in context on the screen where it matters.

## 5. Design system

Direction: municipal cartography meets editorial data journalism. Calm, paper-like surfaces, precise typography, restrained colour, one accent per provenance state. No gradients-for-decoration, no glassmorphism, no stock photography, no emoji. Dark theme supported from day one.

### 5.1 Typography (all open-licence, self-hosted, `font-display: swap`)
- Display and narrative headlines: Newsreader (serif), 600, optical sizing on.
- UI and body: IBM Plex Sans, 400/500/600.
- Figures, tables, axis labels: IBM Plex Mono with `font-variant-numeric: tabular-nums`.
- Scale (rem, 1.25 ratio): 0.8, 1, 1.25, 1.563, 1.953, 2.441, 3.052; body 1 rem on 1.55 line-height; measure 62 ch; minimum 16px body on mobile.

### 5.2 Colour tokens (contrast ratios computed, WCAG relative luminance)

| Token | Light | Contrast on `#F5F1E8` | Dark | Contrast on `#0F1A24` |
|---|---|---|---|---|
| paper | `#F5F1E8` | - | `#0F1A24` | - |
| surface | `#FFFFFF` | - | `#17232F` | - |
| ink | `#14202B` | 14.65 | `#F2EEE4` | 15.19 |
| ink-muted | `#4A5662` | 6.66 | `#B4BCC4` | 9.16 |
| observed | `#0B5D5B` | 6.82 | `#5FC7C2` | 8.74 |
| modeled | `#4B3FB0` | 7.06 | `#A9A0F2` | 7.54 |
| hypothetical | `#8A4B00` | 6.03 | `#E8A857` | 8.52 |
| alert | `#A4302A` | 6.14 | `#F08A82` | 7.26 |
| link | `#0B4F9E` | 7.09 | `#8CB8F2` | 8.59 |
| border-strong (inputs, focusable edges) | `#6B747D` | 4.22 (4.75 on white) | `#8A949E` | 5.71 (5.17 on `#17232F`) |

On dark `surface` `#17232F` the ink, observed, modeled, hypothetical and alert tokens measure 13.75, 7.92, 6.83, 7.72 and 6.57. All values were computed with the WCAG relative-luminance formula. The build runs an automated contrast test over every token pair (text 4.5:1, non-text 3:1). The three provenance hues have near-identical luminance (observed vs modeled 1.04:1 in light), so hue is never the distinguishing signal: each state also carries a text label and a distinct icon shape, and hatching appears only on chart marks and swatches of 16 px or more, never behind text and never on badges. Sequential ramp for choropleths: single-hue teal in 5 steps; no red-green pairs anywhere.

### 5.3 Spacing, shape, elevation
4px base grid (4, 8, 12, 16, 24, 32, 48, 72); 8px corner radius cards, 4px inputs; decorative dividers 1px in `ink` at 12% opacity (decorative only, never a boundary that conveys meaning); inputs, buttons and focusable edges use `border-strong` (3:1 or better, WCAG 1.4.11); elevation only for drawers and popovers (one soft shadow); focus ring 3px `link` with 2px offset on all interactive elements; sticky headers, drawers and sheets must not obscure the focused element (WCAG 2.4.11 Focus Not Obscured).

### 5.4 Core components
`Provenance`, `Stat` (value, unit, source, provenance), `Chart` frame (headline, plain-language summary, table toggle, CSV, source), `IntervalBar`, `ContributionBars`, `FunnelBars`, `DotPlot`, `ProjectMap`, `ProjectTable`, `ProjectDrawer`, `FilterBar`, `ScenarioPanel`, `ModelStateGate` (renders model-dependent children only when the model is available), `Glossary` term, `DataSnapshotChip`, `PrintBrief`, `EmptyState`/`ErrorState`.

## 6. Motion principles
1. Motion explains state change (a filter applied, a number moving from baseline to scenario), never decorates.
2. Durations 150-250 ms for UI, up to 600 ms for the single landing reveal; ease-out for entrances, ease-in-out for repositioning.
3. Scroll narrative is limited to the landing page; every beat works as static content.
4. No count-up animation: numbers render immediately, because decorative motion contradicts principle 1 and animated Modeled values would imply false precision.
5. `prefers-reduced-motion`: all animation replaced by instant state or a fade under 100 ms; the landing hero becomes a static image of the same data.
6. Animate only `transform` and `opacity`; target 60 fps on a mid-range laptop; no layout-shifting animation.

## 7. Responsive layout
Breakpoints: 360 (mobile), 768 (tablet), 1100 (desktop), 1440 (wide). Dashboard: 1 column on mobile, 2 on tablet, 12-column grid on desktop. Explorer: split pane on desktop, bottom sheet plus Map/List switch on mobile, touch targets at least 44 px. Charts reflow to simplified forms on mobile (dot plot to ranked list). Tables become card lists below 768px. Landscape tablets use the desktop split.

## 8. Accessibility (WCAG 2.2 AA target)
Semantic landmarks, skip link, logical focus order, visible focus, keyboard operation for every control including the map (list-driven focus; pan and zoom buttons as the single-pointer alternative to drag per 2.5.7), 24 px minimum target size (2.5.8) and 44 px on touch, non-colour encoding (1.4.1), 3:1 non-text contrast for map marks and focus (1.4.11), table alternative for every chart and the map, aria-live announcements for prediction results, plain-language summaries, reduced-motion support, and automated checks (axe in CI) plus a manual keyboard and screen-reader pass recorded in the audit log. MapLibre GL JS has no built-in ARIA map semantics, so accessibility is app-level work by design (research subagent found no MapLibre accessibility roadmap).

## 9. Technical architecture

- Stack: Vite, React 19, TypeScript (strict), React Router, TanStack Query for data, Zod for runtime validation of every API response, MapLibre GL JS for the map, d3-scale/d3-array with hand-built SVG charts (small, accessible, themeable), Motion for UI transitions, CSS custom properties for tokens (Tailwind not required). Static build, deployable anywhere; no server-side rendering needed. (Deployment is out of scope and not performed.)
- Data access: a single `api` module that reads Codex exports (static JSON with the same shapes as the API) or, when available, the HTTP API (env flag). All responses are validated by Zod and rejected with a visible error state if the shape or `provenance` field is wrong.
- Static-first model delivery (decision): arbitrary-input endpoints cannot be answered by static files, so Codex must export (a) a precomputed score, interval and contributions for every cohort project and every open-window 2024-2025 entitlement (required; Predict then works as "pick a project and read its estimate") and (b) if the model is simple enough (for example logistic regression with calibration), a portable coefficient file the browser evaluates so the profile editor and the baseline-vs-changed what-if work with no server. If (b) is not delivered, the profile editor and project what-if are disabled behind `ModelStateGate` with an explanation, and `POST /v1/predict` and `/v1/scenario/*` remain optional server features.
- State: URL query string is the source of truth for filters and scenario inputs; no global store beyond TanStack Query cache.
- Folder layout (all under `frontend/`): `src/app` (routes, layout), `src/features/{landing,dashboard,projects,predict,scenarios,methodology}`, `src/components` (design-system primitives), `src/lib` (api, schemas, format, a11y helpers), `src/styles` (tokens, base), `public/fonts`, `tests/` (unit, a11y, e2e).
- Testing: Vitest and Testing Library for components, axe-core on every route, Playwright for the six critical flows plus keyboard-only and reduced-motion runs, a contrast test across all tokens, a type-level test that every data component requires a provenance prop.
- Performance budget: initial JS under 250 kB gzip excluding the lazy-loaded map chunk; LCP under 2.5 s on a throttled mobile profile; map loads only on `/projects` and the landing hero (hero uses SVG, not the map library).
- Fixtures: UI tests may use fixtures clearly named and watermarked `FIXTURE - not data`, excluded from production builds by a build check. No production screen may render a number that did not arrive from the API or a Codex export.
- Basemap: free vector tiles with proper attribution; provider to be chosen and its terms checked at implementation (unresolved, see HANDOFF_CLAUDE.md).

## 10. Proposed API requirements (proposal only; Codex owns the final contract)

Principles: JSON over HTTPS or equivalent static files; every payload includes `as_of`, `snapshot_id` (matches `data/raw/MANIFEST.json` hashes), `provenance` (`observed` | `modeled` | `hypothetical`) and, for modeled data, `model_version`. Response envelope `{ data, meta, error }`. Errors use stable codes (`model_unavailable`, `invalid_input`, `out_of_range`, `not_found`). Pagination for lists. CORS limited to the app origin. No personal data; addresses only for projects of 5 or more units.

| Endpoint | Purpose | Key fields |
|---|---|---|
| `GET /v1/meta` | Snapshot, licences, thresholds, model availability | snapshot ids and hashes, retrieval date, licences, model versions, `model_available` |
| `GET /v1/jurisdictions` | Jurisdictions with cycle 5 and 6 RHNA progress by income band | name, county, targets, reported units, cycle, `units_definition` |
| `GET /v1/jurisdictions/{slug}/pipeline` | Funnel counts for the labelled cohort | entitled, linked within 730 days, no link, window open, n |
| `GET /v1/projects` | Filtered observed project records (bbox, county, year, unit category, label status) | id, public location (coarsened under 5 units), unit category, units, entitlement date, linkage tier and evidence, label status, geocode score, optional model score |
| `GET /v1/projects/{id}` | Detail and similar projects | APR fields, linkage evidence, similar project ids, contributions when available |
| `POST /v1/predict` | Model estimate for a profile | input echo, probability, interval, calibration bin, contributions, similar projects, out-of-range flags |
| `POST /v1/scenario/project` | Baseline vs changed profile | both estimates, deltas, intervals, provenance `hypothetical` |
| `POST /v1/scenario/pipeline` | Aggregate expected units for hypothetical projects vs observed remaining target | per-project estimates, aggregate expectation with interval, comparable-training-n |
| `GET /v1/model/card` | Algorithm, features, exclusions, training data | text blocks, feature list, leakage exclusions |
| `GET /v1/model/evaluation` | Metrics by split, category, region; calibration curve points; baselines | all numbers the Methodology screen shows |
| `GET /v1/model/limitations` and `/v1/audit` | Limitations and audit log entries | structured entries |

Requirements Codex must meet before the frontend can use model screens: leakage-safe feature list published in the model card; interval method documented; calibration data; per-category and Los Angeles-separate metrics; a "comparable training projects" count per request; coarsened coordinates export; a documented `units_definition` for the RHNA progress file.

## 11. Delivery plan and cut line (deadline: 2026-12-04 23:45 PST)

Sequencing (revised after review): this planning task is complete, so Codex tasks C1-C6 start now (see `HANDOFF_CODEX.md`). Claude starts implementation tier 1 immediately against watermarked `FIXTURE - not data` files and swaps to real Codex exports as each is marked READY FOR CLAUDE. Production builds may contain only real exports.

Priority order (cut from the bottom):
1. Tokens, `Provenance`, layout, routing, accessibility scaffolding, light theme.
2. Ship tier: 3-beat static Landing; Dashboard progress strip, statewide card and funnel; Explorer as table plus a simple Cupertino / Santa Clara map; Methodology rendered from exports.
3. If the model arrives: one Predict screen (pick a project, estimate, interval, contributions, similar projects) and the project what-if comparison.
4. Tests kept in scope: axe on every route, two Playwright smoke flows, token contrast test, provenance type test, no-FIXTURE build check.

Cut unless time remains: pipeline what-if mode, print/PDF brief, dark theme (tokens are already defined), statewide clusters, scroll-driven landing motion, extra Playwright flows, Lighthouse and multi-width screenshots (take at least one mobile and one desktop screenshot for the demo).

If the model is not delivered in time, ship tiers 1-2 with honest "model not yet trained" states and present the model as in progress; never fake output.

Submission owner: Claude owns the demo script and submission checklist (rubric doc, demo script, screenshots); target a demo-ready build by 21:00 PST for buffer. A live URL requires deployment, which has not been authorised; the user must approve it.

## 12. Risks and open items
- Originality: existing tools found are descriptive; the closest analogues are the City of Los Angeles Housing Element parcel-level development-probability regression and the UC Davis RHNA audit. Methodology must name both and state the difference (statewide APR-based project conversion within 730 days, aggregated against remaining targets, with explicit provenance). The originality scan opened only one page, so "no California ML shortfall predictor found" is weak evidence and must be worded that way.
- The training set is 2018-2021 entitlements (1,876 events in the metrics file); any "comparable projects" count must come from the API.
- The official rubric (7 criteria, 40 points) is now in `docs/judging-rubric.md`; the earlier 10-criterion mapping was an assumption and is superseded.
- RHNA progress "units" semantics unconfirmed.
- Basemap provider and licence unchosen.
- Model may not beat simple baselines on the temporal test (2023 drift); the UI must report baselines honestly.
- Small-n Cupertino results: every Cupertino view carries a small-sample notice.
