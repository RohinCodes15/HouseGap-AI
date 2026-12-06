# HousingGap: full documentation

Artificiathon 2026 entry. A self-trained model and web app that flags which approved affordable housing projects in Cupertino are at risk of not getting a building permit, and turns that into actions for the City Council.

Short version: [`ONE_PAGER.md`](ONE_PAGER.md).

---

## 1. The problem

| Fact | Value | Source |
|---|---|---|
| Lower-income homes Cupertino must plan for, 2023 to 2031 | 1,880 (very low 1,193 + low 687) | HCD RHNA progress file, cycle 6 |
| Reported so far | 82 (4.4%) | same |
| Rank in Santa Clara County | 13th of 16 (neighbour median 8.0%) | same, computed in `ml/baseline/cupertino_peers.py` |
| Previous cycle (2015 to 2023) | 67 of 563 (11.9%), 15th of 16 | HCD RHNA progress file, cycle 5 |
| Approved lower-income homes 2018 to 2023 in one project | 1,201 of 1,205 (99.7%), The Rise / Vallco | HCD Annual Progress Reports, Table A2 |
| The Rise affordable homes over time | 1,201 (2018 approval) → 890 (Feb 2024) → 356 (Feb 2026) | HCD letter (2021); [City of Cupertino project page](https://www.cupertino.gov/Your-City/Departments/Community-Development/Planning/Major-Projects/The-Rise-Vallco-SB35-Application) |

Statewide, about **68% of approved affordable projects (2018 to 2023) had no building permit linked within two years**. Cities find out late, after the deadline has passed.

## 2. What the app does

Three tabs.

### Map (the demo)
- **3D block map of Cupertino.** Grey blocks are real buildings from OpenStreetMap (OpenFreeMap tiles, no API key). Drag to move, right-drag or Ctrl-drag to tilt and turn, scroll to zoom.
- **Coloured blocks** are every housing record Cupertino reported to the state from 2018 to 2025 (575 places). Taller blocks have more homes.

  | Colour | Meaning | Count |
  |---|---|---|
  | Red / orange / yellow | Affordable project waiting for a permit, coloured by model risk (high ≥ 75%, medium 55 to 75%, lower < 55%) | 1 / 3 / 0 |
  | Grey | Approved, waiting for a permit (no affordable homes) | 33 |
  | Blue | Permit issued (being built) | 205 |
  | Green | Built | 333 |

- **Click a block or search an address.** The panel shows the project's homes and dates; the model's estimate (from the details known on approval day), with a likely range and the main reasons; what actually happened; and how other Cupertino homes of the same type turned out. Affordable projects still waiting show **What the City can do**, with a one-click email about that project.
- **Location report for any address, place or clicked spot.** Housing approvals, permits and completions within half a mile since 2018, a track-record rating (Strong if 85% or more of nearby homes have a permit or are built, Mixed from 60%, Weak below, Not enough local data with fewer than 3 projects), the closest records, existing affordable housing nearby from HUD's tax-credit database, and the AI's rating for an affordable project there.
- **Progress bar** (82 of 1,880 lower-income homes, deadline 2031) and **shareable project links**.
- **"Our AI model at work."** Above the map, the model's own arithmetic is replayed for the selected project. It starts from a typical project, adds each factor in order of size, shows how the risk moves at each step, and ends at the final estimate. It defaults to The Rise.
- **Click an empty spot** to describe a new project there (affordable homes, market-rate homes, rental, density bonus) and watch the risk update.
- **Privacy:** records with fewer than 5 homes (mostly backyard homes and single houses) show only the street name, at a location rounded to about 100 m.

### Email the City Council
Two ready-made letters, each previewed live:
1. **Make approvals more reliable:** asks the Council to review approved affordable projects at 12 months, use one consistent project ID, and line up backup sites.
2. **Ask about one project:** pick any project of 5 or more homes; the letter includes its status and the model's risk, and asks for its permit timeline and what the City is doing.

The button opens the user's email app with the message addressed to **PublicComment@Cupertino.Gov**, which the [City says](https://www.cupertino.gov/Your-City/City-Council/Public-Comments-on-the-City-Council-Agenda) reaches every councilmember, the City Manager and the City Clerk. Nothing is sent until the user presses Send.

### How it works
The data, the model, the accuracy table and the limits, in plain language.

## 3. Data

| Source | What we use | Licence |
|---|---|---|
| HCD Annual Progress Report, Table A2 (928,175 rows, 2018 to 2025) | Approvals, permits and completions by project | CC0 (data.ca.gov) |
| HCD RHNA progress, cycles 5 and 6 | Targets and reported progress by city | Public domain (data.ca.gov) |
| OpenStreetMap via OpenFreeMap | Basemap and building blocks | ODbL / OpenMapTiles |
| HUD Low-Income Housing Tax Credit database | Existing affordable housing near a searched address | Public (HUD eGIS) |
| OpenStreetMap Nominatim | Turning a typed address into a map location | ODbL |

**Pipeline** (`scripts/`, owned by the data track):
1. `acquire.py` downloads pinned files and records SHA-256 hashes in `data/raw/MANIFEST.json`.
2. `build_cohort.py` builds the cohort. It keeps approvals with deed-restricted lower-income homes, entitled 2018 to 2023, and links each to a later building permit by parcel number (leading zeros stripped) and the city tracking number. Each permit is credited to only one approval. Projects whose two-year window is not fully observed are excluded, not labelled.
3. The result is **3,301 approved affordable projects; 2,944 in the main labelled set; 68.2% with no linked permit within 730 days.**

**Quality checks:**
- Two independent audits reproduced the cohort counts.
- A hand review of 60 sampled permit matches found 55 clearly correct (91.7%), against a pre-registered threshold of 90%.
- Features come only from the approval-year record. Permit dates, completion dates, notes and project names are never model inputs, because they would leak the answer.

## 4. The model

**What it predicts:** the chance that an approved affordable project has **no building permit linked within 730 days** of approval.

**Type:** logistic regression trained and tuned by us (`ml/train.py`, scikit-learn). It is not a pre-trained model.

**Inputs (13), all known on approval day:**
- Housing type: building of 5+ homes, 2 to 4 homes, townhouse, house, backyard home, mobile home.
- Number of lower-income, moderate and market-rate homes (log scale).
- Lower-income share of all homes.
- Uses a state density bonus.
- Owner (for sale) or rental.
- Other lower-income homes without a deed restriction.
- County's past permit record (a smoothed average, so small counties are not over-trusted).

**Training and tuning:**
1. Regularisation strength chosen by training on 2018 to 2021 and checking log loss on 2022 (grid 0.01 to 1.0; chosen C = 0.01).
2. Refit on 2018 to 2022 and tested once on 2023.
3. Separately trained without Santa Clara County and tested on it (geographic holdout).
4. 100 bootstrap refits give each estimate a likely range (10th to 90th percentile).
5. Exported as plain coefficients (`api/exports/model.json`) and scored in the browser (`frontend/src/lib/model.ts`). A test checks the browser matches Python on 25 real rows.

**Explanations:** each factor's contribution is its standardised value times its coefficient. The "AI model at work" panel adds them one by one to the starting point, which reproduces the model's exact output.

## 5. Results

| Test | Projects | Accuracy | AUC (95% range) |
|---|---|---|---|
| Santa Clara County (held out) | 183 | **77.6%** | **0.83** (0.78 to 0.89) |
| 2023 (future year) | 582 | 78.2% | 0.67 (0.62 to 0.72) |

- Among buildings of 5+ homes in Santa Clara, AUC is 0.74. Much of the county-level ranking comes from telling backyard homes apart from large buildings.
- Calibration on 2023: predictions are a little low in every fifth of the data (for example, predicted 72% vs observed 81% in the middle fifth). This is consistent with the 2023 drift described below.

## 6. Why accuracy cannot honestly reach 80%

We tried to raise it, and we did not tune on the test data. These are the reasons accuracy stays below 80%.

1. **Imbalanced outcome.** Most past projects had no permit on record, so even a "model" that always says "no permit" would look accurate while being useless. That is why we also report the ranking score (AUC), which shows real skill: 0.83 on Santa Clara, 0.67 on 2023.
2. **Noisy labels.** "No permit" in state data also includes permits that were never reported or could not be matched. Our data track's label review (`reports/provisional_holdout_evaluation.md`) found that about 90% of "no permit" cases in the test sets have no evidence either way in later reports. No model can be more accurate than its labels, and those labels cap it.
3. **Time drift.** The share with no permit rose from about 65% (2018 to 2021) to 78% (2023), partly because late reports had not arrived. A model trained on earlier years under-predicts the newest year.
4. **Missing causes.** The real drivers of delay (financing gaps, land and construction costs, lawsuits, developer track record) are not in the state data, so the model cannot see them.
5. **What we tried, tuned only on 2022:**

   | Attempt | Santa Clara | 2023 |
   |---|---|---|
   | Current logistic regression, 50% cut-off | 77.6% | 78.2% |
   | Cut-off tuned on 2022 (0.56) | 78.1% | 76.3% |
   | Gradient boosting, tuned on 2022 | 73.8% | 75.9% |

   None reached 80%. The only way to report 80% would be to pick the cut-off or model by looking at the test projects. That inflates the number and makes it unreliable, so we report the honest figure.

**What would raise it:** matching permits by address as well as parcel number (about 6% of "no permit" labels may flip), waiting a year for late reports, and adding financing data (for example, state tax-credit awards).

## 7. Action plan for the City (with evidence)

| Ask | Evidence |
|---|---|
| Review every approved affordable project 12 months after approval, starting with high-risk ones | 68% of approved affordable projects statewide had no permit within two years |
| Identify backup sites now for homes that depend on The Rise | 99.7% of approved lower-income homes in one project; affordable count cut to 356; a City staff scenario shows a lower-income site shortfall of about 350 ([March 2026 staff report](https://cupertino.legistar.com/View.ashx?G=74359C04-A5F0-4CB2-A97A-0032996BB90E&GUID=DB468042-0FF2-4FCC-9238-8CE07F4E2ACE&ID=15329284&M=F#page=20)) |
| Favour rental affordable projects | Buildings of 5+ homes: 87% of 135 for-sale vs 71% of 2,364 rental had no permit within two years |
| Use one project ID from approval to completion | Only 16.5% of approved affordable projects matched their permit by the city's own tracking number |

**Feasibility:** a static website with no server, no API keys and no cost. It uses data the City already files every year and can be re-run each year in minutes.

## 8. Limits and responsible use
- The label is "no permit linked within 730 days in self-reported data", not confirmed stalling.
- Factors are associations, not causes. The model is not a permit decision tool.
- Cupertino has only 3 labelled projects, so there is no Cupertino-specific accuracy claim. The model learned statewide and uses county, not street, so location inside Cupertino does not change a score.
- Projects with no affordable homes (most map blocks) are outside the training set; their model numbers are marked as a rough check.
- Small projects are shown at street level only, at about 100 m precision.

## 9. Run it

```
git clone https://github.com/RohinCodes15/HouseGap-AI.git
cd HouseGap-AI/frontend
npm install
npm run dev        # http://localhost:5173
```

Rebuild data and model (needs Python 3 and about 400 MB download):
```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt scikit-learn
cd scripts && ../.venv/bin/python acquire.py && ../.venv/bin/python build_cohort.py && cd ..
.venv/bin/python ml/train.py                       # model + evaluation
.venv/bin/python ml/baseline/cupertino_peers.py    # neighbour comparison
.venv/bin/python ml/baseline/cupertino_map.py      # map records
```

Checks: `npm test`, `npx tsc --noEmit`, `npx eslint .`, `npm run build`.

## 10. Code map

| Path | What |
|---|---|
| `scripts/` | Download, cohort build, validation (data track) |
| `ml/train.py` | Model training, tuning, evaluation, export |
| `ml/baseline/cupertino_peers.py` | Cupertino vs Santa Clara County comparison |
| `ml/baseline/cupertino_map.py` | Cupertino records for the map |
| `api/exports/model.json` | Exported model the browser runs |
| `reports/model_evaluation.json` | All test metrics |
| `frontend/src/pages/MapPage.tsx` | Map tab |
| `frontend/src/components/CityMap.tsx` | 3D map (MapLibre) |
| `frontend/src/components/ModelTrace.tsx` | "AI model at work" panel |
| `frontend/src/pages/Email.tsx` | Email the City Council |
| `frontend/src/pages/How.tsx` | How it works |
| `frontend/src/lib/model.ts` | In-browser scoring |
