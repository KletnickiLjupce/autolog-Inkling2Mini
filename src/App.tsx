import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { AppProvider, useApp } from '@/store/AppContext'
import Layout from '@/components/Layout'
import Welcome from '@/pages/Welcome'
import Onboarding from '@/pages/Onboarding'
import Dashboard from '@/pages/Dashboard'
import Garage from '@/pages/Garage'
import VehicleDetail from '@/pages/VehicleDetail'
import VehicleForm from '@/pages/VehicleForm'
import Settings from '@/pages/Settings'
import SharedView from '@/pages/SharedView'
import { Toasts } from '@/components/ui'

function ThemeEffect() {
  const { data } = useApp()
  useEffect(() => {
    const root = document.documentElement
    if (data.theme === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
    root.style.colorScheme = data.theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', data.theme === 'dark' ? '#0d0f12' : '#ffffff')
  }, [data.theme])
  return null
}

function Splash() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 rounded-2xl border-2 border-accent border-t-transparent animate-spin" />
        <p className="text-xs text-ink-faint tracking-wide">Loading your data…</p>
      </div>
    </div>
  )
}

function AuthGuard({ children }: { children: JSX.Element }) {
  const { data, syncStatus, isSupabase } = useApp()
  const location = useLocation()

  // Share view is public — no auth
  if (location.pathname.startsWith('/shared/')) return <>{children}</>

  // Wait for the Supabase session/data load before deciding — avoids a flash of /welcome
  if (isSupabase && syncStatus === 'loading') return <Splash />

  if (!data.profile) return <Navigate to="/welcome" replace />
  if (!data.onboarded) return <Navigate to="/onboarding" replace />
  return <>{children}</>
}

function AppRoutes() {
  const { data, toasts, dismissToast } = useApp()
  return (
    <>
      <Toasts toasts={toasts} onDismiss={dismissToast} />
      <Routes>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route
          element={
            <AuthGuard>
              <Layout />
            </AuthGuard>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/garage" element={<Garage />} />
          <Route path="/garage/new" element={<VehicleForm />} />
          <Route path="/garage/:id" element={<VehicleDetail />} />
          <Route path="/garage/:id/edit" element={<VehicleForm />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="/shared/:token" element={<SharedView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ThemeEffect />
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  )
}
