import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Car, Settings, Plus, Wrench, LogOut } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import { signOut } from '@/lib/auth'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/garage', label: 'Garage', icon: Car },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Layout() {
  const { data, setData } = useApp()
  const navigate = useNavigate()

  const activeVehicles = data.vehicles.filter((v) => !v.archived)

  const handleSignOut = async () => {
    await signOut()
    setData((d) => ({ ...d, profile: null, onboarded: false }))
    navigate('/welcome')
  }

  return (
    <div className="min-h-screen bg-surface">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-64 flex-col border-r border-surface-border bg-surface-raised no-print">
        <div className="px-6 pt-7 pb-5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-accent flex items-center justify-center shadow-soft">
            <Wrench className="h-5 w-5 text-accent-foreground" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-ink leading-none">AutoLog</div>
            <div className="text-[11px] text-ink-faint mt-1">Digital service book</div>
          </div>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-4 h-11 rounded-xl text-sm font-semibold transition-colors',
                  isActive ? 'bg-accent/15 text-accent' : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                )
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 pb-5">
          <div className="rounded-2xl bg-surface-muted border border-surface-border p-4 mb-3">
            <div className="text-xs text-ink-faint font-semibold uppercase tracking-wider mb-1">Garage</div>
            <div className="text-2xl font-extrabold text-ink tabular">{activeVehicles.length}</div>
            <div className="text-xs text-ink-muted">{activeVehicles.length === 1 ? 'vehicle' : 'vehicles'}</div>
          </div>
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-full bg-accent/15 text-accent flex items-center justify-center text-sm font-bold shrink-0">
              {(data.profile?.name ?? 'A').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink truncate">{data.profile?.name ?? 'AutoLog'}</div>
              <div className="text-xs text-ink-faint truncate">{data.profile?.email ?? ''}</div>
            </div>
            <button onClick={handleSignOut} title="Sign out" className="h-9 w-9 rounded-xl flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64 pb-24 lg:pb-0">
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-raised/95 backdrop-blur-md border-t border-surface-border pb-safe no-print">
        <div className="grid grid-cols-4 h-16">
          {navItems.slice(0, 2).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => cn('flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors', isActive ? 'text-accent' : 'text-ink-faint')}>
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/garage?new=1" className="flex flex-col items-center justify-center -mt-4">
            <div className="h-12 w-12 rounded-2xl bg-accent text-accent-foreground flex items-center justify-center shadow-lift border-4 border-surface">
              <Plus className="h-6 w-6" />
            </div>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => cn('flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors', isActive ? 'text-accent' : 'text-ink-faint')}>
            <Settings className="h-5 w-5" />
            Settings
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
