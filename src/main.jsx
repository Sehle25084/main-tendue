import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import './styles.css'
import { AuthProvider } from './lib/auth'
import { ToastProvider } from './components/ui'
import Layout from './components/Layout'
import Home from './pages/Home'
import Initiatives from './pages/Initiatives'
import InitiativeDetail from './pages/InitiativeDetail'
import CreateInitiative from './pages/CreateInitiative'
import Profile from './pages/Profile'
import Leaderboard from './pages/Leaderboard'
import Auth from './pages/Auth'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <ScrollTop />
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/initiatives" element={<Initiatives />} />
              <Route path="/initiatives/:id" element={<InitiativeDetail />} />
              <Route path="/creer" element={<CreateInitiative />} />
              <Route path="/profil" element={<Profile />} />
              <Route path="/classement" element={<Leaderboard />} />
              <Route path="/connexion" element={<Auth />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
