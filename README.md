# HousingGap

**See which approved affordable housing projects in Cupertino are at risk of never getting built.**

**Live site: https://housinggap.vercel.app**

![Cupertino housing map with The Rise selected](docs/screenshots/map.png)

## The problem
Cupertino must plan for **1,880 lower-income homes by 2031**, and state records show **82** reported so far. Approving a project is not the same as building it: statewide, about **two in three approved affordable projects had no building permit two years later**. In Cupertino, 1,201 of the 1,205 lower-income homes approved from 2018 to 2023 are in a single project, The Rise.

## What HousingGap does
- **3D map of Cupertino:** every housing record the city reported to the state (2018–2025) as a coloured block: built, permit issued, waiting, or, for affordable projects still waiting, coloured by AI risk.
- **Find any address:** type any Cupertino address or place, or click anywhere, for a **location report**: nearby approvals, permits and completions with a Strong / Mixed / Weak track-record rating, existing affordable housing nearby, and the AI's risk rating.
- **City progress bar and next steps:** 82 of 1,880 lower-income homes reported; at-risk projects show what the City can do, with a one-click email about that project.
- **Shareable links:** copy a link that opens the map on any project.
- **See the AI at work:** step-by-step view of how the model reaches each estimate.
- **What-if:** click an empty spot, describe a new project, and get its risk instantly.
- **Email the City Council:** a ready-to-send letter (Gmail, Outlook, mail app or copy) to PublicComment@Cupertino.Gov.

| Location report | Email the City Council | How it works |
|---|---|---|
| ![Location report](docs/screenshots/location-report.png) | ![Email page](docs/screenshots/email.png) | ![How it works page](docs/screenshots/how.png) |

## The AI model
A logistic regression **we trained and tuned ourselves** on 2,944 approved affordable projects from California's Housing Element Annual Progress Reports. It predicts the chance an approved project has **no building permit within two years**, using only details known on approval day. It runs entirely in the browser.

| Tested on projects it never saw | Projects | Accuracy | AUC |
|---|---|---|---|
| Santa Clara County | 183 | 77.6% | 0.83 |
| Projects approved in 2023 | 582 | 78.2% | 0.67 |

Why it stays below 80%, and everything else about the data and model, is in the [documentation](docs/DOCUMENTATION.md).

## Documents
| Document | Format |
|---|---|
| One-pager | [Markdown](docs/ONE_PAGER.md) · [Word / Google Docs](docs/HousingGap_One_Pager.docx) |
| Full documentation | [Markdown](docs/DOCUMENTATION.md) · [Word / Google Docs](docs/HousingGap_Documentation.docx) |
| Build history and developer notes | [docs/DEV_NOTES.md](docs/DEV_NOTES.md) |

## Run it locally
```
git clone https://github.com/RohinCodes15/HouseGap-AI.git
cd HouseGap-AI/frontend
npm install
npm run dev        # http://localhost:5173
```

Rebuild the data and model (Python 3, about 400 MB download):
```
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt scikit-learn
cd scripts && ../.venv/bin/python acquire.py && ../.venv/bin/python build_cohort.py && cd ..
.venv/bin/python ml/train.py
.venv/bin/python ml/baseline/cupertino_peers.py
.venv/bin/python ml/baseline/cupertino_map.py
```

Checks: `cd frontend && npm test && npm run build`.

## Repository layout
| Folder | What's inside |
|---|---|
| `frontend/` | The website (React + TypeScript, MapLibre 3D map, in-browser model) |
| `ml/` | Model training (`train.py`) and Cupertino map and comparison data (`baseline/`) |
| `scripts/` | Data download and project/permit matching |
| `api/exports/` | The trained model file the website runs |
| `reports/` | Model evaluation, data audits, verified Cupertino facts |
| `tests/` | Data pipeline tests |
| `docs/` | One-pager, documentation, screenshots, developer notes |

## Data sources
- California HCD Housing Element Annual Progress Reports, Table A2 and RHNA progress reports ([data.ca.gov](https://data.ca.gov), CC0 / public domain)
- City of Cupertino: [The Rise project page](https://www.cupertino.gov/Your-City/Departments/Community-Development/Planning/Major-Projects/The-Rise-Vallco-SB35-Application), [public comment to Council](https://www.cupertino.gov/Your-City/City-Council/Public-Comments-on-the-City-Council-Agenda)
- Map: © OpenStreetMap contributors via [OpenFreeMap](https://openfreemap.org); address search by OpenStreetMap Nominatim
- Existing affordable housing: [HUD Low-Income Housing Tax Credit database](https://hudgis-hud.opendata.arcgis.com/datasets/low-income-housing-tax-credit-properties)

## Limits
"No permit" means none was recorded in state reports within two years, not confirmed failure. The model shows patterns, not causes, and does not decide permits. Cupertino has only 3 projects with a known outcome, so no Cupertino-specific accuracy is claimed. Not an official City of Cupertino tool.

Built for Artificiathon 2026. MIT licence.
