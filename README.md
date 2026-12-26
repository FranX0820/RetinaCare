# RetinaCare 🩺

### AI-Powered Diabetic Retinopathy Classification

RetinaCare is an educational deep learning project that classifies retinal fundus images into five diabetic retinopathy severity categories using a fine-tuned MobileNetV2 model.

The project combines a TensorFlow/Keras deep learning model with a Flask backend and a React frontend to provide an interactive image classification experience.

> **Disclaimer:** RetinaCare is an educational demonstration, not a clinically validated diagnostic system. It must not be used for medical diagnosis or treatment decisions.
## 🖥️ Application Preview

### Homepage
![RetinaCare Homepage](screenshots/homepage.png)

### Prediction Result
![RetinaCare Prediction Result](screenshots/prediction-result.png)
## ✨ Features

- Upload retinal fundus images.
- Preview selected images before analysis.
- Classify images into five DR severity categories.
- Display model confidence scores.
- Visualize class-wise prediction probabilities.
- Validate uploaded image formats and file sizes.
- Responsive user interface for desktop and mobile.

## 🧠 Classification Categories

| Label | Category |
|---|---|
| 0 | No DR |
| 1 | Mild DR |
| 2 | Moderate DR |
| 3 | Severe DR |
| 4 | Proliferative DR |

## 🛠️ Technology Stack

**Machine Learning**
- Python
- TensorFlow / Keras
- MobileNetV2
- NumPy
- Pillow

**Backend**
- Flask
- Flask-CORS

**Frontend**
- React
- Vite
- HTML
- CSS
- JavaScript

## 📊 Model Performance

The model was evaluated on a held-out test set of 550 images from the APTOS 2019 dataset.

| Metric | Result |
|---|---:|
| Test Accuracy | 76.55% |
| Test Loss | 0.599 |
| Test Images | 550 |

The model performs better on some severity categories than others. In particular, performance is weaker on severe and proliferative DR classes.

These results represent experimental performance on the selected dataset split and do not establish clinical reliability.

## 🏗️ Project Structure

```text
RetinaCare/
│
├── backend/
│   ├── model/
│   │   └── retinacare_final.keras
│   └── app.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Python 3.11
- Node.js and npm

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd RetinaCare
```

### 2. Set up the backend

```powershell
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1
pip install flask flask-cors tensorflow numpy pillow
```

Ensure the trained model is present at:

`backend/model/retinacare_final.keras`

Start the Flask server:

```powershell
cd backend
python app.py
```

Backend runs at:

`http://127.0.0.1:5000`

### 3. Set up the frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 🧪 Dataset

This project uses the **APTOS 2019 Blindness Detection** dataset.

The dataset contains retinal fundus images labeled according to diabetic retinopathy severity.

## ⚠️ Limitations

- The model is trained on a specific dataset and may not generalize to all retinal images.
- Performance varies across severity categories.
- Predictions are not medically validated.
- Model confidence is not equivalent to diagnostic certainty.

## 🔮 Future Improvements

- Improve classification performance for minority classes.
- Explore explainable AI techniques such as Grad-CAM.
- Add more robust image quality checks.
- Deploy the application online.
- Evaluate generalization using additional datasets.

## 👩‍💻 Author

Developed as an academic and portfolio project exploring deep learning, computer vision, and full-stack development.

---

**RetinaCare — Exploring AI for retinal image classification.**