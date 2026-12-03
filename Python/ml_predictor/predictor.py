"""Loads the ORIGINAL fitted pipeline (no training) and applies the notebook's 0.30 decision rule."""
import joblib, numpy as np, pandas as pd, json
from sklearn.pipeline import Pipeline
from xgboost import XGBClassifier
from pathlib import Path

ART = Path(__file__).parent / "artifacts"
CLASS_ORDER = ["Economically Vulnerable", "Middle Income", "High Income"]  # display order
BINARY = ["has_vehicle", "has_computer", "has_internet", "has_refrigerator", "has_washing_machine", "any_disabled", "any_chronic", "any_covered"]
# (min, max) numeric bounds; wider than the training range but still plausible
INTS = {"household_size": (1, 30), "num_earners": (0, 30), "num_under_14": (0, 30), "num_aged_65_plus": (0, 30), "head_age": (15, 110), "num_rooms": (1, 10)}


class ValidationError(Exception):
    def __init__(self, errors): self.errors = errors


class Predictor:
    def __init__(self):
        meta = json.loads((ART / "model_meta.json").read_text())
        pre = joblib.load(ART / "preprocessor.joblib")            # fitted sklearn preprocessing (original, unchanged)
        clf = XGBClassifier(); clf.load_model(str(ART / "xgb_classifier.ubj"))  # original XGBoost in its portable native format
        self.pipeline = Pipeline([("preprocessor", pre), ("classifier", clf)])
        self.classes, self.features, self.threshold = list(meta["classes"]), list(meta["features"]), float(meta["threshold"])
        ct = self.pipeline.named_steps["preprocessor"]
        cat_cols = list(ct.transformers_[1][2])
        enc = ct.named_transformers_["cat"].named_steps["encoder"]
        self.categories = {c: [str(v) for v in cats] for c, cats in zip(cat_cols, enc.categories_)}
        self.vi = self.classes.index("Economically Vulnerable")
        mp = Path(__file__).parent / "artifacts" / "metrics.json"
        self.metrics = json.loads(mp.read_text()) if mp.exists() else None

    def schema(self):
        f = {}
        for c in self.features:
            if c in self.categories: f[c] = {"type": "category", "options": self.categories[c], "required": True}
            elif c in BINARY: f[c] = {"type": "boolean", "required": True}
            else: f[c] = {"type": "integer", "min": INTS[c][0], "max": INTS[c][1], "required": True}
        return {"features": f, "threshold": self.threshold, "classes": CLASS_ORDER}

    @staticmethod
    def _bool(v):
        if isinstance(v, bool): return v
        if isinstance(v, (int, float)) and v in (0, 1): return bool(v)
        if isinstance(v, str) and v.strip().lower() in ("1", "true", "yes", "y"): return True
        if isinstance(v, str) and v.strip().lower() in ("0", "false", "no", "n"): return False
        raise ValueError("must be true/false (or yes/no, 1/0)")

    def validate(self, rec):
        if not isinstance(rec, dict): raise ValidationError({"_": "record must be a JSON object"})
        err, out = {}, {}
        for k in rec:
            if k not in self.features: err[k] = "unknown field"
        for c in self.features:
            v = rec.get(c)
            if v is None or (isinstance(v, str) and not v.strip()): err[c] = "missing"; continue
            try:
                if c in self.categories:
                    if str(v) not in self.categories[c]: raise ValueError("must be one of: " + ", ".join(self.categories[c]))
                    out[c] = str(v)
                elif c in BINARY: out[c] = self._bool(v)
                else:
                    if isinstance(v, bool): raise ValueError("must be an integer")
                    n = float(v)
                    if not np.isfinite(n) or n != int(n): raise ValueError("must be a whole number")
                    lo, hi = INTS[c]
                    if not lo <= n <= hi: raise ValueError(f"must be between {lo} and {hi}")
                    out[c] = int(n)
            except (ValueError, TypeError) as e:
                err[c] = str(e) if isinstance(e, ValueError) else "invalid value"
        if not err:
            s = out["household_size"]
            for c in ("num_earners", "num_under_14", "num_aged_65_plus"):
                if out[c] > s: err[c] = "cannot exceed household_size"
            if out["num_under_14"] + out["num_aged_65_plus"] > s: err["num_under_14"] = "under-14 plus 65+ cannot exceed household_size"
        if err: raise ValidationError(err)
        return out

    def _frame(self, recs):
        df = pd.DataFrame(recs)[self.features]
        for c in BINARY: df[c] = df[c].astype(bool)
        return df

    def decide(self, P):
        o = P.copy(); o[:, self.vi] = -1
        p = o.argmax(axis=1); p[P[:, self.vi] >= self.threshold] = self.vi
        return p

    def predict_frame(self, X):
        """Raw (already-typed) frame -> (labels, probability matrix in self.classes order)."""
        P = self.pipeline.predict_proba(X[self.features])
        return np.array(self.classes)[self.decide(P)], P

    def predict(self, rec):
        v = self.validate(rec)
        labels, P = self.predict_frame(self._frame([v]))
        pv = float(P[0, self.vi])
        return {"predicted_class": str(labels[0]),
                "probabilities": {c: float(P[0, self.classes.index(c)]) for c in CLASS_ORDER},
                "decision": {"threshold": self.threshold, "vulnerable_probability": pv, "flagged_by_threshold": pv >= self.threshold,
                             "argmax_class": self.classes[int(P[0].argmax())]}}
