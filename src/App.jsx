import { lazy, Suspense, useCallback, useState } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { EvaluationProvider } from './context/EvaluationContext'
import ErrorBoundary from './components/ErrorBoundary'
import ClearDataButton from './components/ClearDataButton'
import PrivacyPolicy from './components/PrivacyPolicy'
import Home from './pages/Home'
import './App.css'

const Admin = lazy(() => import('./pages/Admin'))
const Privacy = lazy(() => import('./pages/Privacy'))

function App() {
  const [showPrivacy, setShowPrivacy] = useState(false)
  // '모두 지우기'를 하면 화면에 남은 글과 결과도 함께 비운다.
  const [homeKey, setHomeKey] = useState(0)

  const closePrivacy = useCallback(() => setShowPrivacy(false), [])
  const resetHome = useCallback(() => setHomeKey(k => k + 1), [])

  return (
    <AuthProvider>
      <EvaluationProvider>
        <div className="app">
          <header className="header">
            <div className="container header-content">
              <Link to="/" className="logo"><span className="logo-text">ProofAI</span></Link>
              <span className="header-note">AI 대화 평가</span>
            </div>
          </header>

          <main className="main">
            <ErrorBoundary>
              <Suspense fallback={<div className="container">불러오는 중입니다.</div>}>
                <Routes>
                  <Route path="/" element={<Home key={homeKey} />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/privacy" element={<Privacy />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </main>

          <footer className="footer">
            <div className="container footer-content">
              <p className="footer-text">
                대화와 결과는 이 앱의 서버에 저장하지 않아요. 점수 기록은 이 브라우저에만 남아요.
              </p>
              <div className="footer-links">
                <button type="button" className="footer-link" onClick={() => setShowPrivacy(true)}>개인정보 처리방침</button>
                <ClearDataButton className="footer-link" onCleared={resetHome} />
              </div>
            </div>
          </footer>

          {showPrivacy && <PrivacyPolicy onClose={closePrivacy} onCleared={resetHome} />}
        </div>
      </EvaluationProvider>
    </AuthProvider>
  )
}

export default App
