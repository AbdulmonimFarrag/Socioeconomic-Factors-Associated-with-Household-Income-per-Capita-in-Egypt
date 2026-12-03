"""Isolated ML Predictor API. Run: python app.py  (default http://127.0.0.1:5055)"""
import os, logging
from flask import Flask, jsonify, request
from flask_cors import CORS
from predictor import Predictor, ValidationError

log = logging.getLogger("ml_predictor")
app = Flask(__name__)
CORS(app, resources={r"/ml/*": {"origins": "*"}})
app.config["JSON_SORT_KEYS"] = False
P = Predictor()  # loaded once at startup; the model is never trained here


@app.get("/ml/health")
def health():
    return jsonify(status="ok", model="Tuned XGBoost pipeline", threshold=P.threshold, classes=P.classes)

@app.get("/ml/schema")
def schema(): return jsonify(P.schema())

@app.get("/ml/metrics")
def metrics():
    if P.metrics is None: return jsonify(error="metrics_unavailable", message="Run build_metrics.py"), 404
    return jsonify(P.metrics)

@app.post("/ml/predict")
def predict():
    body = request.get_json(silent=True)
    if body is None: return jsonify(error="invalid_json", message="Body must be a JSON object"), 400
    try: return jsonify(P.predict(body))
    except ValidationError as e: return jsonify(error="validation_error", fields=e.errors), 422

@app.errorhandler(404)
def nf(_): return jsonify(error="not_found"), 404
@app.errorhandler(405)
def na(_): return jsonify(error="method_not_allowed"), 405
@app.errorhandler(Exception)
def boom(e):
    log.exception("prediction failure"); return jsonify(error="internal_error", message="Prediction failed"), 500

if __name__ == "__main__":
    app.run(host=os.environ.get("ML_HOST", "127.0.0.1"), port=int(os.environ.get("ML_PORT", 5055)))
