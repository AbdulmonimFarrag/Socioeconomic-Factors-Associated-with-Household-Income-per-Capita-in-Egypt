# ML Predictor API (isolated)
Serves the ORIGINAL fitted tuned-XGBoost pipeline exported from the notebook (`artifacts/preprocessor.joblib` + `artifacts/xgb_classifier.ubj` (split from the original joblib by `split_artifact.py`; original kept in `artifacts/original/`, not loaded at runtime)). Nothing is trained at runtime. Independent of Thoth AI / `gemini-server.js`.

**Run:** `pip install -r requirements-ml.txt` (pins scikit-learn==1.6.1, xgboost==3.4.1; the artifact will not load on other sklearn versions) then `python app.py` → `http://127.0.0.1:5055` (env `ML_HOST`, `ML_PORT`).
**Validate:** `python tests/test_api.py` (replays all 2,493 held-out rows through the API). **Metrics:** `python build_metrics.py` regenerates `artifacts/metrics.json` from the original model + X_test/y_test.

## Decision rule (from notebook, threshold 0.30)
If P(Economically Vulnerable) ≥ 0.30 → Economically Vulnerable; otherwise the more probable of Middle Income / High Income. Probabilities returned are the model's raw `predict_proba`.

## Endpoints (CORS enabled for `/ml/*`)
| Method | Path | Purpose |
|---|---|---|
| GET | `/ml/health` | status, threshold, classes |
| GET | `/ml/schema` | all 24 fields with types, allowed options, bounds |
| GET | `/ml/metrics` | held-out test metrics + confusion matrix (3x3, rows = actual) |
| POST | `/ml/predict` | one household → prediction |

## Input (`POST /ml/predict`, JSON object, all 24 fields required, no extras)
- Categorical (exact strings, see `/ml/schema`): `region, urban_rural, head_gender, head_education_level, head_employment_status, dwelling_type, dwelling_tenure, has_electricity, water_facility, toilet_facility`
- Integers: `household_size` 1–30, `num_earners` / `num_under_14` / `num_aged_65_plus` 0–30, `head_age` 15–110, `num_rooms` 1–10 (numeric, as after the notebook's cleaning). Earners, under-14, 65+ cannot exceed `household_size`; under-14 + 65+ cannot exceed it either.
- Booleans (true/false, yes/no, 1/0): `has_vehicle, has_computer, has_internet, has_refrigerator, has_washing_machine, any_disabled, any_chronic, any_covered`

## Output (200)
```json
{"predicted_class": "Middle Income",
 "probabilities": {"Economically Vulnerable": 0.0, "Middle Income": 0.0, "High Income": 0.0},
 "decision": {"threshold": 0.3, "vulnerable_probability": 0.0, "flagged_by_threshold": false, "argmax_class": "Middle Income"}}
```
## Errors
| Status | `error` | When |
|---|---|---|
| 400 | `invalid_json` | body missing / not JSON |
| 422 | `validation_error` | `fields` maps each bad field → reason (missing, unknown, bad category, out of range, non-integer, bad boolean, inconsistent counts) |
| 404 / 405 | `not_found` / `method_not_allowed` | |
| 500 | `internal_error` | unexpected failure (logged server-side, no internals leaked) |
