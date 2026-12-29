const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:5000").replace(/\/+$/, "");
import { useEffect, useRef, useState } from 'react'
import './App.css'

function App() {
  const [selectedImage, setSelectedImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [statusText, setStatusText] = useState('Analyze Image →')
  const [error, setError] = useState('')
  const wakeTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (wakeTimerRef.current) clearTimeout(wakeTimerRef.current)
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const analyzeImage = async () => {
    if (!selectedImage) {
      setError('Please select an image first.')
      return
    }

    setLoading(true)
    setStatusText('Analyzing...')
    setError('')
    setResult(null)

    wakeTimerRef.current = setTimeout(() => {
      setStatusText('Waking up server (free tier)...')
    }, 8000)

    const formData = new FormData()
    formData.append('image', selectedImage)

    try {
      const response = await fetch(`${API_URL}/predict`, {
        method: 'POST',
        body: formData
      })

      const rawText = await response.text()
      let data = null
      try {
        data = rawText ? JSON.parse(rawText) : null
      } catch {
        data = null
      }

      console.log("AI Response:", data || rawText)

      if (!response.ok) {
        throw new Error(data?.error || `Analysis failed (${response.status}).`)
      }

      if (!data) {
        throw new Error('Empty response received from server.')
      }

      setResult(data)
    } catch (err) {
      setError(err.message || 'Could not connect to the server.')
    } finally {
      if (wakeTimerRef.current) {
        clearTimeout(wakeTimerRef.current)
        wakeTimerRef.current = null
      }
      setLoading(false)
      setStatusText('Analyze Image →')
    }
  }

  return (
    <div className="app">
      <nav className="navbar">
        <h2 className="logo">RetinaCare<span>.</span></h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#upload">Analyze</a>
        </div>

        <a href="#upload" className="nav-button">
          Get Started
        </a>
      </nav>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="tag">AI-POWERED RETINAL IMAGE ANALYSIS</span>

            <h1>
              A clearer view of
              <span> retinal health.</span>
            </h1>

            <p>
              Explore an AI-powered educational tool that classifies
              retinal images into five diabetic retinopathy severity
              categories.
            </p>

            <a href="#upload" className="primary-button">
              Explore RetinaCare →
            </a>

            <p className="disclaimer">
              Educational demonstration only. Not a medical diagnosis.
            </p>
          </div>

          <div className="hero-visual">
            <div className="visual-circle">
              <div className="visual-inner">
                <span>RETINA</span>
                <strong>AI</strong>
                <span>INSIGHTS</span>
              </div>
            </div>
          </div>
        </section>

        <section className="features" id="about">
          <h2>Understanding retinal health</h2>
          <p>
            A simple demonstration of machine learning for retinal
            image classification.
          </p>

          <div className="feature-grid">
            <div className="feature-card">
              <h3>01. Upload</h3>
              <p>Choose a retinal fundus image for analysis.</p>
            </div>

            <div className="feature-card">
              <h3>02. Analyze</h3>
              <p>Our trained deep learning model processes the image.</p>
            </div>

            <div className="feature-card">
              <h3>03. Explore</h3>
              <p>View the predicted category and confidence score.</p>
            </div>
          </div>
        </section>

        <section className="upload-section" id="upload">
          <h2>Analyze a retinal image</h2>
          <p>Upload a retinal fundus image to explore the model's prediction.</p>

          <div className="upload-box">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files[0]

                if (!file) return

                const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

                if (!allowedTypes.includes(file.type)) {
                  setError('Please upload a JPG, PNG, or WEBP image.')
                  e.target.value = ''
                  return
                }

                if (file.size > 10 * 1024 * 1024) {
                  setError('Image size must be less than 10 MB.')
                  e.target.value = ''
                  return
                }

                setSelectedImage(file)
                setPreview(URL.createObjectURL(file))
                setResult(null)
                setError('')
              }}
            />

            <p>Select a retinal image from your device.</p>

            {preview && (
              <div className="image-preview">
                <img src={preview} alt="Selected retinal image" />
                <p>{selectedImage.name}</p>
              </div>
            )}

            <button
              className="analyze-button"
              onClick={analyzeImage}
              disabled={loading || !selectedImage}
            >
              {loading ? statusText : 'Analyze Image →'}
            </button>
          </div>

          {error && (
            <p className="error-message">{error}</p>
          )}

          {result && (
            <div className="result-box">
              <h3>Analysis Result</h3>
              <h2>{result.prediction}</h2>
              <p>Model confidence: {result.confidence}%</p>
              <div className="probability-section">
                <h4>Class-wise probabilities</h4>

                {['No DR', 'Mild DR', 'Moderate DR', 'Severe DR', 'Proliferative DR'].map((className) => (
                  <div className="probability-row" key={className}>
                    <span>{className}</span>

                    <div className="probability-bar">
                      <div
                        className="probability-fill"
                        style={{
                          width: `${result.probabilities[className]}%`
                        }}
                      ></div>
                    </div>

                    <strong>{result.probabilities[className]}%</strong>
                  </div>
                ))}
              </div>
              <p className="result-disclaimer">
                {result.disclaimer}
              </p>
            </div>
          )}
        </section>
      </main>

      <footer>
        <p>© 2026 RetinaCare. Educational project.</p>
      </footer>
    </div>
  )
}

export default App