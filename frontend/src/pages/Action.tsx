import { useState } from "react";
import { int, pct } from "../lib/format";
import { scoreProject, useModel } from "../lib/model";
import { usePeers } from "../lib/peers";

const RISE_URL = "https://www.cupertino.gov/Your-City/Departments/Community-Development/Planning/Major-Projects/The-Rise-Vallco-SB35-Application";
const STAFF_URL = "https://cupertino.legistar.com/View.ashx?G=74359C04-A5F0-4CB2-A97A-0032996BB90E&GUID=DB468042-0FF2-4FCC-9238-8CE07F4E2ACE&ID=15329284&M=F#page=20";

export default function Action() {
  const peers = usePeers().data;
  const model = useModel().data;
  const [copied, setCopied] = useState(false);

  const cup6 = peers?.rhna.cycle6.rows.find((r) => r.jurisdiction === "CUPERTINO");
  const rank = peers?.rhna.cycle6.focus_rank;
  const of = peers?.rhna.cycle6.of;
  const tenure = peers?.statewide.by_tenure;
  const owner = tenure?.find((t) => t.tenure === "Owner");
  const renter = tenure?.find((t) => t.tenure === "Renter");
  const base = { unit_category: "5+", li_units: 80, above_mod_units: 0, mod_units: 0, density_bonus: false, li_ndr_units: 0, county: "SANTA CLARA" };
  const rental = model ? scoreProject(model, { ...base, owner: false }).p_no_linked_permit : undefined;
  const sale = model ? scoreProject(model, { ...base, owner: true }).p_no_linked_permit : undefined;

  const letter = cup6
    ? `Dear Mayor and Members of the Cupertino City Council,

Cupertino must plan for ${int(cup6.target)} lower-income homes by 2031. State records show ${int(cup6.permitted)} reported so far (${pct(cup6.share ?? 0, 1)}), ${rank}th of ${of} places in Santa Clara County. Almost all of the affordable homes the city approved from 2018 to 2023 are in one project, The Rise, whose affordable count was cut from 890 to 356 in February 2026.

Our model, trained on about 3,000 approved affordable projects across California, shows that approval alone does not mean homes get built: most approved projects had no building permit on record two years later.

We ask the Council to:
1. Review every approved affordable project 12 months after approval, starting with those the model rates high risk.
2. Identify backup sites now for the lower-income homes that depend on The Rise.
3. Favour rental affordable projects in upcoming approvals and funding decisions.
4. Publish a yearly approved-to-permitted report for affordable projects.

Thank you for your time.`
    : "";

  return (
    <>
      <h1>Action plan for the City of Cupertino</h1>
      <p className="lead">
        Four steps the City Council can take, each tied to what the data and our model show. None of them needs new software or a large budget.
      </p>

      <ol className="actions">
        <li>
          <h2>Check every approved affordable project at 12 months</h2>
          <p>
            Statewide, most approved affordable projects have no building permit on record two years after approval. A 12-month check
            gives staff a year to find the problem (funding gap, plan review, financing) and help. Start with projects our model rates
            high risk.
          </p>
          <p className="why">Evidence: about 68% of 2,944 approved affordable projects statewide (2018 to 2023) had no permit linked within two years.</p>
        </li>
        <li>
          <h2>Line up backup sites now</h2>
          <p>
            Almost all of Cupertino&rsquo;s approved affordable homes sit in one project, The Rise, and its affordable count was cut from
            890 to 356 in February 2026. The city should identify replacement sites for those homes before the 2031 deadline, not after.
          </p>
          <p className="why">
            Evidence: 1,201 of 1,205 approved lower-income homes in one project (state reports); <a href={RISE_URL}>City project page</a>.
            City staff already estimate a lower-income site shortfall of about 350 homes in one scenario (<a href={STAFF_URL}>March 2026 staff report</a>).
          </p>
        </li>
        <li>
          <h2>Favour rental affordable projects</h2>
          <p>
            Projects whose homes are sold, like The Rise as first reported, end up without a permit more often than rental projects.
            When choosing where to put staff time and local funding, rental projects are the safer bet.
          </p>
          <p className="why">
            Evidence:{" "}
            {owner && renter
              ? `${pct(owner.no_permit_730d_share ?? 0)} of ${int(owner.projects)} for-sale buildings had no permit within two years, versus ${pct(renter.no_permit_730d_share ?? 0)} of ${int(renter.projects)} rental buildings.`
              : "loading…"}{" "}
            {rental !== undefined && sale !== undefined &&
              `For an 80-home affordable building in Santa Clara County, the model gives ${pct(sale)} risk if sold and ${pct(rental)} if rented.`}
          </p>
        </li>
        <li>
          <h2>Publish a yearly approved-to-permitted report</h2>
          <p>
            Cupertino already reports its approvals and permits to the state every year. Matching the two for each affordable project, and
            posting the result, lets residents and the Council see which approvals are turning into homes.
          </p>
          <p className="why">
            Evidence: in the state data only 16.5% of approved affordable projects could be matched to their permit by the city&rsquo;s own
            tracking number. A consistent project ID would fix this at no cost.
          </p>
        </li>
      </ol>

      {letter && (
        <section className="letter">
          <h2>Ask the Council</h2>
          <p>Copy this letter and send it to the Cupertino City Council, or bring it to public comment.</p>
          <textarea readOnly value={letter} rows={18} aria-label="Letter to the City Council" />
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(letter).then(() => setCopied(true));
            }}
          >
            {copied ? "Copied" : "Copy letter"}
          </button>
        </section>
      )}
    </>
  );
}
