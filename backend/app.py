from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
import numpy as np
from PIL import Image
from pathlib import Path

app = Flask(__name__)
CORS(app, origins=["https://retina-care-mocha.vercel.app", "http://localhost:5173"])
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

# Load trained RetinaCare model
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model" / "retinacare_final.keras"

model = tf.keras.models.load_model(MODEL_PATH)

# DR severity classes
classes = ["No DR", "Mild DR", "Moderate DR", "Severe DR", "Proliferative DR"]


@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "RetinaCare API is running!"})


@app.route("/predict", methods=["POST"])
def predict():

    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]

    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400

    try:
        # Read and process image
        image = Image.open(file.stream)

        if image.format not in ["JPEG", "PNG", "WEBP"]:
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

        # Predict
        predictions = model(image_array, training=False).numpy()[0]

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
