import { linkedChance } from "../components/ModelPanel";
import { categoryLabel, int, lowerIncome, pct } from "./data";
import { FACTOR_LABEL, scoreProject, type Evaluation, type Model, type ProjectInput } from "./model";
import type { Snapshot } from "./schema";

/**
 * Rule-based "ask the model" assistant. No LLM and no server: it parses the question, runs the in-browser model,
 * and quotes only figures that exist in the exported files. Anything it cannot answer, it says so.
 */
export interface ChatContext {
  model: Model;
  evaluation: Evaluation | null;
  snapshot: Snapshot | null;
}

export const SUGGESTIONS = [
  "How likely is a 60-unit affordable project in Santa Clara to get a permit?",
  "How accurate is the model?",
  "What does the model look at?",
  "What is the situation in Cupertino?",
  "What are the limits of this?",
];

const TYPE_WORDS: [RegExp, string][] = [
  [/\b(adu|accessory)\b/, "ADU"],
  [/\bmobile\b/, "MH"],
  [/single[- ]family detached|\bsfd\b/, "SFD"],
  [/single[- ]family attached|\bsfa\b|townhome|townhouse/, "SFA"],
  [/\b(duplex|triplex|fourplex|2 to 4)\b/, "2 to 4"],
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+ ]/g, " ").replace(/\s+/g, " ").trim();

// "within 730 days" is the label window, not a home count.
const no730 = (s: string) => s.replace(/\b730[- ]?days?\b/gi, " ");

export function parseProject(question: string, model: Model): { project: ProjectInput; assumed: string[] } | null {
  const q = no730(question);
  const text = norm(q);
  const units = /(\d[\d,]*)\s*(?:-\s*)?(?:affordable|lower|low income|deed|unit|home|apartment|dwelling)/.exec(q.toLowerCase().replace(/,/g, ""))
    ?? /(\d+)/.exec(q.replace(/,/g, ""));
  if (!units) return null;
  const li = Number(units[1]);
  if (!Number.isFinite(li) || li < 1 || li > 5000) return null;

  const assumed: string[] = [];
  let county = Object.keys(model.county_prior).find((c) => text.includes(c.toLowerCase()));
  if (!county && text.includes("cupertino")) county = "SANTA CLARA";
  if (!county) assumed.push("no county named, so the statewide average county history is used");
  const unit_category = TYPE_WORDS.find(([re]) => re.test(text))?.[1] ?? "5+";
  if (unit_category === "5+") assumed.push("treated as a project of 5 or more homes");
  return {
    project: {
      unit_category,
      owner: /\b(owner|ownership|for sale|condo)\b/.test(text),
      li_units: li,
      above_mod_units: 0,
      mod_units: 0,
      density_bonus: text.includes("density bonus"),
      li_ndr_units: 0,
      county: county ?? "",
    },
    assumed,
  };
}

function describeScore(model: Model, project: ProjectInput, assumed: string[]): string[] {
  const est = scoreProject(model, project);
  const { low, high, point } = linkedChance(est);
  const top = [...est.contributions].sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect)).slice(0, 3);
  const where = project.county ? `${project.county.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase())} County` : "an average county";
  return [
    `For ${int(project.li_units)} lower-income ${categoryLabel(project.unit_category).toLowerCase()} in ${where}, the model estimates ${low === high ? `about a ${point}%` : `a ${low}% to ${high}%`} chance that a building permit is linked within 730 days${low === high ? "" : ` (most likely about ${point}%)`}.`,
    `Biggest factors: ${top.map((t) => `${(FACTOR_LABEL[t.feature] ?? t.feature).toLowerCase()} (${t.effect >= 0 ? "raises" : "lowers"} the chance of no permit)`).join("; ")}.`,
    `Based on ${int(est.comparable_training_n)} comparable statewide projects. Assumptions: ${assumed.length ? assumed.join("; ") : "none beyond what you said"}. Other inputs set to zero, so use the Predict form for a full profile. An estimate, not a permit decision.`,
  ];
}

function topFactors(model: Model): string[] {
  const ranked = model.features
    .map((f, i) => ({ f, c: model.coef[i]! }))
    .sort((a, b) => Math.abs(b.c) - Math.abs(a.c))
    .slice(0, 5);
  return [
    "The model weighs only facts known at approval: unit type, owner or rental, how many lower-income, moderate and above-moderate homes, whether a density bonus is used, and the county's history of permits.",
    `Strongest in the fitted model: ${ranked.map((r) => `${(FACTOR_LABEL[r.f] ?? r.f).toLowerCase()} (${r.c >= 0 ? "toward no permit" : "toward a permit"})`).join("; ")}. These are associations in past reports, not causes.`,
  ];
}

function accuracy(ev: Evaluation | null, model: Model): string[] {
  if (!ev) return ["Evaluation figures are not loaded, so I will not quote any accuracy."];
  const t = ev.test_2023;
  const sc = ev.santa_clara_holdout;
  return [
    `On projects entitled in 2023 (${int(t.model.n)} projects, not used for fitting), the ranking score (AUC) is ${t.model.auc?.toFixed(2)} (95% range ${t.model.auc_95ci_bootstrap[0].toFixed(2)} to ${t.model.auc_95ci_bootstrap[1].toFixed(2)}). That is modest: a coin flip is 0.50. Prediction error (Brier) is ${t.model.brier.toFixed(3)} versus ${t.global_rate.brier.toFixed(3)} for always guessing the average, so it is better but not sharp.`,
    `On Santa Clara County, which the model never saw during fitting (${int(sc.model.n)} projects), AUC is ${sc.model.auc?.toFixed(2)} versus ${sc.unit_category_rate.auc?.toFixed(2)} for a unit-type-only baseline. Much of that comes from telling accessory units apart from large buildings.`,
    `Trained on ${int(model.training_n)} labelled projects. 2023 had more projects without a linked permit (${pct(t.model.stalled_share, 0)}) than earlier years, partly reporting lag, so treat 2023 numbers with care. Cupertino has too few labelled projects to test on.`,
  ];
}

function cupertino(s: Snapshot | null): string[] {
  if (!s) return ["The Cupertino snapshot is not loaded."];
  const { target, reported } = lowerIncome(s.rhna.cupertino_cycle6);
  const rows = s.cohort.cupertino;
  const big = [...rows].sort((a, b) => b.lower_income_units - a.lower_income_units)[0];
  return [
    `Cupertino's cycle 6 lower-income RHNA target is ${int(target)} homes; ${int(reported)} are reported so far, leaving ${int(target - reported)} (the RHNA "units" definition is still unconfirmed, so treat this as provisional).`,
    `The data has ${rows.length} labelled Cupertino entitlements, all with no linked permit in 730 days. The largest has ${big ? int(big.lower_income_units) : "?"} lower-income homes. Three events is a case study, not evidence of any Cupertino-specific rate.`,
  ];
}

const LIMITS = [
  "The label is \"no permit linked within 730 days in self-reported state data\". A permit that was never reported or never matched counts the same as a real stall.",
  "A permit is not a completed home.",
  "The model is statewide and associational. It does not show that any action would change the outcome, and it is not a permit decision tool.",
];

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase());

/** "What if 10 more homes": re-run the model on the last project with one change and show old and new ranges. Null if nothing changed. */
export function whatIf(question: string, prev: ProjectInput, model: Model): { paragraphs: string[]; next: ProjectInput } | null {
  const q = question.toLowerCase().replace(/,/g, "");
  if (!/what if|instead|more|fewer|less|make it|change|density bonus|owner/.test(q)) return null;
  const next = { ...prev };
  const more = /(\d+)\s*(?:more|extra|additional)/.exec(q);
  const fewer = /(\d+)\s*(?:fewer|less)/.exec(q);
  const set = /(?:make it|instead|with|to|have)\s+(\d+)\s*(?:homes|units|apartments|affordable)?/.exec(q);
  if (more) next.li_units = prev.li_units + Number(more[1]);
  else if (fewer) next.li_units = Math.max(1, prev.li_units - Number(fewer[1]));
  else if (set) next.li_units = Number(set[1]);
  if (/density bonus/.test(q)) next.density_bonus = !/\b(no|without|remove)\b/.test(q);
  if (/\bowner/.test(q)) next.owner = true;
  const county = Object.keys(model.county_prior).find((c) => q.includes(c.toLowerCase()));
  if (county) next.county = county;
  if (next.li_units < 1 || next.li_units > 5000 || JSON.stringify(next) === JSON.stringify(prev)) return null;
  const a = linkedChance(scoreProject(model, prev));
  const b = linkedChance(scoreProject(model, next));
  const range = (r: typeof a) => (r.low === r.high ? `about ${r.point}%` : `${r.low}% to ${r.high}% (most likely about ${r.point}%)`);
  const paragraphs = [
    `Before: ${int(prev.li_units)} lower-income homes, ${range(a)} chance a permit is linked within 730 days. After the change: ${int(next.li_units)} homes${next.density_bonus && !prev.density_bonus ? " with a density bonus" : ""}${next.county !== prev.county ? ` in ${titleCase(next.county)} County` : ""}, ${range(b)}.`,
    "That is a what-if on past patterns, not a forecast, and other inputs stay at zero. Use the Predict form for a full profile.",
  ];
  return { paragraphs, next };
}

export interface HomeLink { label: string; href: string }
const ADDRESS = /\b\d{1,6}\s+[A-Za-z0-9.' ]{2,40}?\s(?:st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|ln|lane|way|ct|court|pl|place|ter|terrace|cir|circle|pkwy)\b\.?(?:,\s*[A-Za-z .]{2,30})?/i;
const WANTS_LINKS = /zillow|redfin|listing|for sale|for rent|photos|virtual tour|walk ?through|see inside|see the (?:home|house|property)|looking at (?:a|the|this|that) (?:\w+ )?(?:home|house|property|apartment|condo)/i;
export const findAddress = (q: string) => ADDRESS.exec(q)?.[0]?.trim();

/**
 * Zillow and Redfin search links, built here (never by the language model) from a place the user gave. Nothing is sent
 * to either site unless the user clicks. The Redfin link is a web search limited to redfin.com because Redfin has no
 * stable search URL for a free-text place.
 */
export function homeLinks(question: string, project?: ProjectInput): { text: string; links: HomeLink[] } | null {
  const addr = findAddress(question);
  if (!addr && !WANTS_LINKS.test(question)) return null;
  const place = addr ?? (project?.county ? `${titleCase(project.county)} County` : /cupertino/i.test(question) ? "Cupertino" : "");
  if (!place) return { text: "Tell me an address, city or county and I will make Zillow and Redfin links for it.", links: [] };
  const where = /,\s*ca\b/i.test(place) ? place : `${place}, CA`;
  return {
    text: "These links open Zillow and Redfin in a new tab so you can look at the place yourself. The model scores approved affordable-housing projects from state records, not individual listings. The place is sent to those sites only if you click.",
    links: [
      { label: `Zillow: ${place}`, href: `https://www.zillow.com/homes/${encodeURIComponent(where.replace(/[,.]/g, " ").trim().replace(/\s+/g, "-"))}_rb/` },
      { label: `Redfin: ${place} (web search of redfin.com)`, href: `https://www.google.com/search?q=${encodeURIComponent(`site:redfin.com ${where}`)}` },
    ],
  };
}

/** The 60-second Cupertino tour: one step per click, every number from the exported snapshot and model. */
export function tourSteps(ctx: ChatContext): string[][] {
  const s = ctx.snapshot;
  if (!s) return [["The Cupertino snapshot is not loaded, so I cannot run the tour."]];
  const rows = s.cohort.cupertino;
  const big = [...rows].sort((a, b) => b.lower_income_units - a.lower_income_units)[0];
  const sc = big ? scoreProject(ctx.model, { unit_category: big.unit_category, owner: false, li_units: big.lower_income_units, above_mod_units: 0, mod_units: 0, density_bonus: false, li_ndr_units: 0, county: "SANTA CLARA" }) : null;
  const r = sc ? linkedChance(sc) : null;
  return [
    cupertino(s).slice(0, 1),
    [`The state record has ${rows.length} labelled lower-income entitlements for Cupertino, 2018 to 2023. ${rows.every((x) => x.no_linked_permit) ? "None has a linked building permit within 730 days." : "Not all lack a linked permit."} Three records are a case study, not a trend.`],
    big ? [`One entitlement carries the weight: ${int(big.lower_income_units)} lower-income homes approved ${big.entitled.slice(0, 10)}. The other records are tiny by comparison.`] : ["No Cupertino entitlements found."],
    r ? [`For a project that size in Santa Clara County, the statewide model estimates ${r.low === r.high ? `about ${r.point}%` : `${r.low}% to ${r.high}%`} chance a permit is linked within 730 days. Cupertino has too few records to test the model locally, so treat this as context only.`] : [],
    [...LIMITS.slice(0, 2), "That is the tour. Ask me anything else, or try the Predict form."],
  ].filter((x) => x.length);
}

/** Returned when no rule matched; the UI sends such questions to the language-model route instead. */
export const FALLBACK = [
  "I can estimate a project (try \"40 affordable homes in Santa Clara\"), explain the model's factors, its accuracy, its limits, or the Cupertino numbers. I only quote figures from the exported data and will not guess.",
];

export function answerQuestion(question: string, ctx: ChatContext): string[] {
  const q = norm(no730(question));
  if (!q) return ["Ask me about a project, the model's accuracy, its inputs, or Cupertino."];
  const wantsScore =
    (/\b(likely|chance|odds|predict|estimate|score|permit|will)\b/.test(q) && /\d/.test(q)) ||
    /\d\s*(affordable|lower|low income|units?|homes?|apartments?)\b/.test(q);
  if (wantsScore) {
    const parsed = parseProject(question, ctx.model);
    if (parsed) return describeScore(ctx.model, parsed.project, parsed.assumed);
  }
  if (/accura|auc|how good|validat|trust|reliab|test|baseline|calibrat/.test(q)) return accuracy(ctx.evaluation, ctx.model);
  if (/cupertino|rhna|vallco|target|shortfall/.test(q)) return cupertino(ctx.snapshot);
  if (/limit|caveat|weak|wrong|honest|cannot|can t|not|risk/.test(q) && !/\d/.test(q)) return LIMITS;
  if (/factor|input|feature|look at|model use|why|how does|explain|weigh/.test(q)) return topFactors(ctx.model);
  if (/data|source|label|stall|730|where/.test(q))
    return [
      "Source: California HCD Annual Progress Reports (self-reported by cities). A project is labelled by whether a building permit could be linked within 730 days of entitlement, using parcel numbers and tracking ids.",
      ...LIMITS.slice(0, 1),
    ];
  return FALLBACK;
}
