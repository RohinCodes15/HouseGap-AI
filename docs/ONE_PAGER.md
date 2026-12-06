# HousingGap: one-pager

**Artificiathon 2026 · City of Cupertino · Affordable housing**

## The problem
Cupertino must plan for **1,880 lower-income homes** between 2023 and 2031. State records show **82 reported so far (4.4%)**, 13th of 16 places in Santa Clara County. A city can approve an affordable project and then wait years for a building permit, and some projects never get one. Today, city staff have no simple early warning for which approved projects are at risk.

Cupertino is especially exposed. **1,201 of the 1,205 lower-income homes it approved from 2018 to 2023 (99.7%) sit in one project**, The Rise (formerly Vallco). The City's own project page shows its affordable count was cut from 890 to **356** in February 2026.

## What we built
A web app with a **self-trained AI model** that estimates, for any approved affordable housing project, the chance it has **no building permit on record within two years**, and explains why.

- **3D map of Cupertino.** Every housing record the city reported to the state (2018 to 2025, 575 places) appears as a coloured block: built, permit issued, waiting, or, for affordable projects still waiting, coloured by the model's risk. Click a block to see its numbers.
- **"AI model at work" panel.** Replays the model's own maths for the selected project, factor by factor (for example, "uses a density bonus: raises risk 49% → 54%").
- **Any address.** Search any Cupertino address or place, or click anywhere, for a location report (nearby approvals, permits and completions with a track-record rating, and existing affordable housing) plus the AI's risk rating for a new project there.
- **Email the City Council.** Builds a ready-to-send message to PublicComment@Cupertino.Gov, either asking the City to track approvals until they are built or asking about one specific project.

## The model
- **Data:** California HCD Annual Progress Reports (928,175 records). From these we built 3,301 approved affordable projects, 2,944 of them with a full two-year window. Each approval is matched to its permit by parcel number and tracking number. A hand check found 55 of 60 sampled matches clearly correct (92%).
- **Model:** a logistic regression we trained and tuned ourselves with scikit-learn (no pre-trained model). Inputs are only what is known on approval day: housing type, number of homes by income level, affordable share, rental or for sale, density bonus, and the county's past record. It is refit 100 times on resampled data to give a likely range, and it runs entirely in the browser.

## How accurate is it, and why not 80%?

| Test (never used for training) | Projects | Model accuracy | Ranking score (AUC) |
|---|---|---|---|
| Santa Clara County | 183 | **77.6%** | **0.83** |
| Projects approved in 2023 | 582 | 78.2% | 0.67 |

**Why it stays below 80%:**
1. **Accuracy is a poor yardstick here.** Most approved projects had no permit on record, so a model that always answers "no permit" would also score well without being useful. We report the ranking score (AUC) as well: 0.5 is a coin flip and 1.0 is perfect.
2. **The labels are noisy.** "No permit" in state data also includes permits a city never reported or that could not be matched. Some of the answers the model learns from are wrong, which caps any model's accuracy.
3. **Recent years drift.** 78% of 2023 projects had no permit, compared with about 65% earlier, partly because late reports had not yet arrived.
4. **We did not tune on the test data.** We tried a decision cut-off tuned on 2022 (78.1% on Santa Clara, 76.3% on 2023) and gradient boosting tuned on 2022 (73.8% and 75.9%). Neither reached 80%. The only way to get there would be to tune on the test projects, which would make the number meaningless.
5. **The project details are limited.** The state reports do not include financing, land cost or developer history, which are likely the strongest real causes of delay.

## Action plan for the City
1. Check every approved affordable project 12 months after approval, starting with those the model rates high risk.
2. Identify backup sites now for the affordable homes that depend on The Rise.
3. Favour rental affordable projects. For-sale buildings had no permit within two years 87% of the time, against 71% for rentals.
4. Use one project ID from approval to permit to completion. Only 16.5% of approved affordable projects could be matched to their permit by the city's own tracking number.

**Feasibility:** the app is free to run (a static website, with no server or keys), uses data Cupertino already files with the state every year, and can be re-run each spring when the new annual report is published.

## Honest limits
"No permit" means none was linked in self-reported state data within two years; it is not confirmed stalling. The model's reasons are patterns, not proven causes. It learned from projects statewide, and Cupertino has only 3 labelled projects, so we make **no Cupertino-specific accuracy claim**. It flags projects for attention and does not decide permits.
