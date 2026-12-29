const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:5000").replace(/\/+$/, "");
import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

function App() {
  const [selectedImage, setSelectedImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [statusText, setStatusText] = useState('Analyze Image →')
  const [error, setError] = useState('')
  const wakeTimerRef = useRef(null)

  // Auth & History state
  const [session, setSession] = useState(null)
  const [authMode, setAuthMode] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authMessage, setAuthMessage] = useState('')
  const [authError, setAuthError] = useState('')
  const [scans, setScans] = useState([])
  const [scansLoading, setScansLoading] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session?.user) {
      fetchScans()
    } else {
      setScans([])
    }
  }, [session])

  useEffect(() => {
    return () => {
      if (wakeTimerRef.current) clearTimeout(wakeTimerRef.current)
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const fetchScans = async () => {
    setScansLoading(true)
    const { data, error: fetchError } = await supabase
      .from('scans')
      .select('*')
      .order('created_at', { ascending: false })

    if (!fetchError && data) {
      setScans(data)
    }
    setScansLoading(false)
  }

  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setAuthError('Please enter both your email and password.')
      return
    }
    if (authMode === 'signup' && password.length < 6) {
      setAuthError('Password must be at least 6 characters long.')
      return
    }

    setAuthLoading(true)
    setAuthError('')
    setAuthMessage('')

    if (authMode === 'signup') {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin
        }
      })

      if (signUpError) {
        setAuthError(signUpError.message)
      } else if (data?.session) {
        setEmail('')
        setPassword('')
        setAuthMessage('')
      } else {
        setAuthMessage(
          'Account created! Check your email and click the confirmation link on any device, then sign in here with your email and password.'
        )
        setAuthMode('signin')
        setPassword('')
      }
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      })

      if (signInError) {
        setAuthError(signInError.message)
      } else {
        setEmail('')
        setPassword('')
        setAuthMessage('')
      }
    }

    setAuthLoading(false)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setScans([])
  }

  const handleDeleteScan = async (scanId) => {
    const { error: delError } = await supabase
      .from('scans')
      .delete()
      .eq('id', scanId)

    if (!delError) {
      setScans((prev) => prev.filter((item) => item.id !== scanId))
    }
  }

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

      if (!response.ok) {
        throw new Error(data?.error || `Analysis failed (${response.status}).`)
      }

      if (!data) {
        throw new Error('Empty response received from server.')
      }

      setResult(data)

      // Auto-save to Supabase if signed in
      if (session?.user) {
        const { error: insertError } = await supabase.from('scans').insert({
          user_id: session.user.id,
          image_name: selectedImage.name,
          prediction: data.prediction,
          confidence: data.confidence,
          probabilities: data.probabilities
        })

        if (!insertError) {
          fetchScans()
        } else {
          console.error('Failed to save scan:', insertError.message)
        }
      }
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
          <a href="#account">{session ? 'My Scans' : 'Account'}</a>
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
          <p>
            Upload a retinal fundus image to explore the model's prediction.
            {!session && ' Sign in below to save your results automatically.'}
          </p>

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
              {session && <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>Saved to your account history.</p>}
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

        <section className="upload-section" id="account">
          {!session ? (
            <div className="upload-box" style={{ maxWidth: '460px', margin: '0 auto' }}>
              <h2>{authMode === 'signup' ? 'Create Account' : 'Sign In'}</h2>
              <p>
                {authMode === 'signup'
                  ? 'Verify your email on any device, then sign in anywhere to view your saved scans.'
                  : 'Sign in with your email and password to access your saved scan history.'}
              </p>

              <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{ padding: '12px', borderRadius: '8px', border: '1px solid #444', width: '100%' }}
                />
                <input
                  type="password"
                  placeholder="Password (min. 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ padding: '12px', borderRadius: '8px', border: '1px solid #444', width: '100%' }}
                />
                <button type="submit" className="analyze-button" disabled={authLoading}>
                  {authLoading
                    ? 'Please wait...'
                    : authMode === 'signup'
                      ? 'Create Account →'
                      : 'Sign In →'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'signup' ? 'signin' : 'signup')
                  setAuthError('')
                  setAuthMessage('')
                }}
                style={{
                  marginTop: '12px',
                  background: 'transparent',
                  border: 'none',
                  color: '#0284c7',
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
              >
                {authMode === 'signup'
                  ? 'Already have an account? Sign in'
                  : "Don't have an account? Create one"}
              </button>

              {authMessage && <p style={{ color: '#16a34a', marginTop: '12px' }}>{authMessage}</p>}
              {authError && <p className="error-message" style={{ marginTop: '12px' }}>{authError}</p>}
            </div>
          ) : (
            <div className="result-box" style={{ maxWidth: '720px', margin: '0 auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ marginBottom: '4px' }}>My Scan History</h2>
                  <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>Signed in as {session.user.email}</p>
                </div>
                <button className="nav-button" onClick={handleSignOut} style={{ cursor: 'pointer' }}>
                  Sign Out
                </button>
              </div>

              {scansLoading ? (
                <p style={{ marginTop: '20px' }}>Loading your scans...</p>
              ) : scans.length === 0 ? (
                <p style={{ marginTop: '20px', opacity: 0.8 }}>No saved scans yet. Upload and analyze an image above to save your first result.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '20px', textAlign: 'left' }}>
                  {scans.map((scan) => (
                    <div
                      key={scan.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '14px 16px',
                        borderRadius: '10px',
                        border: '1px solid rgba(255,255,255,0.15)',
                        flexWrap: 'wrap',
                        gap: '10px'
                      }}
                    >
                      <div>
                        <strong>{scan.prediction}</strong> ({scan.confidence}%)
                        <div style={{ fontSize: '0.85rem', opacity: 0.75 }}>
                          {scan.image_name || 'Retinal image'} • {new Date(scan.created_at).toLocaleString()}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteScan(scan.id)}
                        style={{
                          background: 'transparent',
                          border: '1px solid #ef4444',
                          color: '#ef4444',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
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