import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { GuestRoute, ProtectedRoute } from '../auth/ProtectedRoute'
import { useAuth } from '../auth/useAuth'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { LandingPage } from '../features/landing/LandingPage'
import { LibraryPage } from '../features/library/LibraryPage'
import { EditorPage } from '../features/editor/EditorPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { SpotifyCallbackPage } from '../features/settings/SpotifyCallbackPage'
import { usePageViews } from '../lib/analytics'
import { AppShell } from './AppShell'

function AppBoundary() {
  const { user } = useAuth()
  const { pathname } = useLocation()

  if (!user && pathname === '/') {
    return <LandingPage />
  }

  return <ProtectedRoute />
}

export function App() {
  usePageViews()

  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<AppBoundary />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<LibraryPage />} />
          <Route path="/playlists/new" element={<EditorPage />} />
          <Route path="/playlists/:id" element={<EditorPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/spotify/callback" element={<SpotifyCallbackPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
