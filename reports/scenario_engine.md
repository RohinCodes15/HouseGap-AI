# HousingGap affordable housing scenario engine

The calculation engine supports baseline and hypothetical comparisons. Live model-backed responses remain blocked because no approved calibrated predictor is available. The engine accepts probabilities from an upstream caller and never fits or modifies a model.

## Calculation and interpretation

For each canonical project, multiply eligible housing units by its calibrated baseline probability. When a hypothetical replacement probability is supplied, multiply capacity by that value for the scenario. Otherwise reuse the baseline. Return both totals, the signed scenario-minus-baseline difference, and the corresponding per-project values. Use stable project ordering and accurate floating-point summation. Fractional expected units are meaningful and should remain fractional until display.

The modeled event is a building permit linked in self-reported APR within 730 days. Each project contributes its supplied eligible capacity if that event occurs. For a phased project, this assumption can overstate the units covered by the first permit. The result describes expected capacity associated with permit-linked projects. Certificates of occupancy, completed homes, and actual RHNA credits require separate evidence. An explicit probability adjustment is a hypothetical input and carries no causal inference about any policy or intervention. The expected-value sum does not require independence. An aggregate interval would require justified joint uncertainty, so the engine returns null.

## Inputs and integration

Supply one canonical ID per nonoverlapping project, verified eligible capacity for a common income band and accounting scope, and a baseline probability from the same approved calibrated release. Resolve aliases and project revisions before calling the engine. The engine rejects repeated canonical IDs and cannot discover aliases itself. Missing, zero, negative, fractional, or invalid capacity rejects the whole request. Probabilities must be finite numbers in [0, 1], including endpoints. An omitted adjustment means no change. A missing baseline always rejects.

This is internal scenario arithmetic. The approved public contract supports changed profiles and has no direct probability-override request field. The internal adjustment is therefore not exposed as an undocumented public input. No REST route was wired, and no observed target gap is emitted. A future adapter should supply a source-backed remaining target only when jurisdiction, cycle, income band and accounting scope agree and the projects are not already credited.

## Verification

Fifteen tests passed using synthetic inputs. Coverage includes aggregate arithmetic, reproducibility under reordered inputs, 0 and 1 probabilities, an explicit zero override, duplicate IDs, missing capacity, invalid probabilities, and an empty portfolio.

```sh
cd ~/HousingGap
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/tmp/housinggap-scenario .venv/bin/python -m pytest -q -p no:cacheprovider /tmp/housinggap-scenario/tests
```

The calibration report and contract were read from staged copies because the repository copies were unavailable. The repository was outside the writable workspace, so the scenario files are staged separately.
