import os

os.environ["TF_NUM_INTRAOP_THREADS"] = "1"
os.environ["TF_NUM_INTEROP_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
import numpy as np
from PIL import Image
from pathlib import Path
import time

print("[BOOT] Starting app.py import", flush=True)
boot_t0 = time.time()

app = Flask(__name__)
CORS(app, origins=["https://retina-care-mocha.vercel.app", "http://localhost:5173"])
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

# Load trained RetinaCare model
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model" / "retinacare_final.keras"

print(f"[BOOT] Loading model from {MODEL_PATH}", flush=True)
model = tf.keras.models.load_model(MODEL_PATH)
print(f"[BOOT] Model loaded in {time.time() - boot_t0:.2f}s", flush=True)

# DR severity classes
classes = ["No DR", "Mild DR", "Moderate DR", "Severe DR", "Proliferative DR"]


@app.route("/", methods=["GET"])
def home():
    print("[HEALTH] GET / called", flush=True)
    return jsonify({"message": "RetinaCare API is running!"})


@app.route("/predict", methods=["POST"])
def predict():
    t0 = time.time()
    print("[PREDICT] request received", flush=True)

    if "image" not in request.files:
        print("[PREDICT] missing image field", flush=True)
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]

    if file.filename == "":
        print("[PREDICT] empty filename", flush=True)
        return jsonify({"error": "No file selected"}), 400

    try:
        # Read and process image
        image = Image.open(file.stream)

        if image.format not in ["JPEG", "PNG", "WEBP"]:
            print(f"[PREDICT] unsupported format: {image.format}", flush=True)
            return (
                jsonify({"error": "Only JPG, PNG, and WEBP images are allowed."}),
                400,
            )

        image = image.convert("RGB")
        image = image.resize((224, 224))

        image_array = np.array(image, dtype=np.float32)
        image_array = image_array / 255.0
        # Add batch dimension
        image_array = np.expand_dims(image_array, axis=0)
        print(
            f"[PREDICT] preprocessed in {time.time() - t0:.2f}s, shape={image_array.shape}",
            flush=True,
        )

        # Predict
        print("[PREDICT] starting model.predict", flush=True)
        predictions = model.predict(image_array, verbose=0)[0]
        print(f"[PREDICT] inference finished in {time.time() - t0:.2f}s", flush=True)
        print(f"[PREDICT] inference finished in {time.time() - t0:.2f}s", flush=True)

        predicted_index = int(np.argmax(predictions))

        return jsonify(
            {
                "prediction": classes[predicted_index],
                "confidence": round(float(predictions[predicted_index]) * 100, 2),
                "probabilities": {
                    classes[i]: round(float(predictions[i]) * 100, 2)
                    for i in range(len(classes))
                },
                "disclaimer": "For educational purposes only. Not a medical diagnosis.",
            }
        )

    except Exception as e:
        print(f"[PREDICT] error after {time.time() - t0:.2f}s: {e}", flush=True)
        return jsonify({"error": f"Could not process image: {str(e)}"}), 400


@app.errorhandler(413)
def file_too_large(error):
    return (
        jsonify(
            {"error": "File is too large. Please upload an image smaller than 10 MB."}
        ),
        413,
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)
