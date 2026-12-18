import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sun, Moon, Gauge, DollarSign, CalendarDays, Bell, Trash2, LogOut, Database, CloudOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import { signOut } from '@/lib/auth'
import type { Units, Currency, AppData } from '@/types'
import { Button, Card, Badge, SectionHeader, ConfirmDialog, Input, Label } from '@/components/ui'
import { cn } from '@/lib/utils'

const currencies: { value: Currency; label: string }[] = [
  { value: 'EUR', label: 'Euro (€)' },
  { value: 'USD', label: 'US Dollar ($)' },
  { value: 'GBP', label: 'British Pound (£)' },
  { value: 'MKD', label: 'Macedonian Denar (ден)' },
  { value: 'CHF', label: 'Swiss Franc (CHF)' },
  { value: 'JPY', label: 'Japanese Yen (¥)' },
  { value: 'CAD', label: 'Canadian Dollar (C$)' },
  { value: 'AUD', label: 'Australian Dollar (A$)' },
]

const dateFormats: { value: AppData['dateFormat']; label: string }[] = [
  { value: 'dd/mm/yyyy', label: 'DD/MM/YYYY' },
  { value: 'mm/dd/yyyy', label: 'MM/DD/YYYY' },
  { value: 'yyyy-mm-dd', label: 'YYYY-MM-DD' },
]

export default function Settings() {
  const { data, updateProfile, setUnits, setCurrency, setTheme, setDateFormat, resetAll, pushToast, setData, isSupabase, syncStatus, demoMode } = useApp()
  const navigate = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editName, setEditName] = useState(data.profile?.name ?? '')

  const handleSignOut = async () => {
    await signOut()
    setData((d) => ({ ...d, profile: null, onboarded: false }))
    navigate('/welcome')
  }

  const handleDeleteAccount = async () => {
    await signOut()
    resetAll()
    setConfirmDelete(false)
    navigate('/welcome')
  }

  const saveProfile = () => {
    updateProfile({ name: editName.trim() })
    pushToast('Profile saved', 'success')
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <div className="text-sm text-ink-faint font-semibold uppercase tracking-wider mb-1">Settings</div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">Preferences</h1>
      </div>

      {/* Profile */}
      <section>
        <SectionHeader title="Profile" subtitle="Your account details" />
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-accent/15 text-accent flex items-center justify-center text-2xl font-extrabold shrink-0">
              {(data.profile?.name ?? 'A').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-lg font-bold text-ink truncate">{data.profile?.name ?? 'AutoLog'}</div>
              <div className="text-sm text-ink-muted truncate">{data.profile?.email ?? ''}</div>
              <div className="text-xs text-ink-faint mt-0.5">Member since {data.profile?.createdAt ? new Date(data.profile.createdAt).getFullYear() : '—'}</div>
            </div>
          </div>
          <div>
            <Label>Name</Label>
            <div className="flex gap-2">
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Your name" className="flex-1" />
              <Button variant="secondary" size="sm" onClick={saveProfile}>Save</Button>
            </div>
          </div>
        </Card>
      </section>

      {/* Preferences */}
      <section>
        <SectionHeader title="Preferences" subtitle="Units, currency and display" />
        <Card className="p-5 space-y-4">
          {/* Theme */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {data.theme === 'dark' ? <Moon className="h-5 w-5 text-accent" /> : <Sun className="h-5 w-5 text-accent" />}
              <div>
                <div className="text-sm font-semibold text-ink">Appearance</div>
                <div className="text-xs text-ink-faint">Dark or light theme</div>
              </div>
            </div>
            <div className="flex gap-1 p-1 bg-surface-muted rounded-xl">
              <button onClick={() => setTheme('dark')} className={cn('h-9 px-4 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors', data.theme === 'dark' ? 'bg-surface-raised text-ink shadow-soft' : 'text-ink-faint')}>
                <Moon className="h-3.5 w-3.5" /> Dark
              </button>
              <button onClick={() => setTheme('light')} className={cn('h-9 px-4 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors', data.theme === 'light' ? 'bg-surface-raised text-ink shadow-soft' : 'text-ink-faint')}>
                <Sun className="h-3.5 w-3.5" /> Light
              </button>
            </div>
          </div>

          {/* Units */}
          <div className="flex items-center justify-between gap-4 border-t border-surface-border pt-4">
            <div className="flex items-center gap-3">
              <Gauge className="h-5 w-5 text-accent" />
              <div>
                <div className="text-sm font-semibold text-ink">Units</div>
                <div className="text-xs text-ink-faint">Distance unit shown across the app</div>
              </div>
            </div>
            <div className="flex gap-1 p-1 bg-surface-muted rounded-xl">
              {(['km', 'mi'] as Units[]).map((u) => (
                <button key={u} onClick={() => setUnits(u)} className={cn('h-9 px-4 rounded-lg text-xs font-semibold transition-colors', data.units === u ? 'bg-surface-raised text-ink shadow-soft' : 'text-ink-faint')}>
                  {u === 'km' ? 'Kilometres' : 'Miles'}
                </button>
              ))}
            </div>
          </div>

          {/* Currency */}
          <div className="flex items-center justify-between gap-4 border-t border-surface-border pt-4">
            <div className="flex items-center gap-3">
              <DollarSign className="h-5 w-5 text-accent" />
              <div>
                <div className="text-sm font-semibold text-ink">Currency</div>
                <div className="text-xs text-ink-faint">Used for all costs</div>
              </div>
            </div>
            <select value={data.currency} onChange={(e) => setCurrency(e.target.value as Currency)} className="h-10 px-3 rounded-xl bg-surface-muted border border-surface-border text-sm font-semibold text-ink outline-none">
              {currencies.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          {/* Date format */}
          <div className="flex items-center justify-between gap-4 border-t border-surface-border pt-4">
            <div className="flex items-center gap-3">
              <CalendarDays className="h-5 w-5 text-accent" />
              <div>
                <div className="text-sm font-semibold text-ink">Date format</div>
                <div className="text-xs text-ink-faint">How dates are displayed</div>
              </div>
            </div>
            <select value={data.dateFormat} onChange={(e) => setDateFormat(e.target.value as AppData['dateFormat'])} className="h-10 px-3 rounded-xl bg-surface-muted border border-surface-border text-sm font-semibold text-ink outline-none">
              {dateFormats.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
        </Card>
      </section>

      {/* Notifications */}
      <section>
        <SectionHeader title="Notifications" subtitle="Reminder alerts" />
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-accent" />
            <div className="flex-1">
              <div className="text-sm font-semibold text-ink">Browser reminders</div>
              <div className="text-xs text-ink-faint leading-relaxed mt-0.5">In-app status badges show overdue and due-soon reminders. Email and push notifications require a backend job (e.g. a Supabase Edge Function) — see README.</div>
            </div>
            <Badge tone="muted">Local demo</Badge>
          </div>
        </Card>
      </section>

      {/* Cloud sync */}
      {isSupabase && (
        <section>
          <SectionHeader title="Cloud sync" subtitle="Supabase connection status" />
          <Card className="p-5">
            <div className="flex items-center gap-3">
              {syncStatus === 'synced' && <CheckCircle2 className="h-5 w-5 text-ok" />}
              {syncStatus === 'syncing' && <Loader2 className="h-5 w-5 text-accent animate-spin" />}
              {syncStatus === 'loading' && <Loader2 className="h-5 w-5 text-accent animate-spin" />}
              {syncStatus === 'error' && <AlertCircle className="h-5 w-5 text-danger" />}
              {syncStatus === 'idle' && <CloudOff className="h-5 w-5 text-ink-faint" />}
              <div className="flex-1">
                <div className="text-sm font-semibold text-ink">
                  {syncStatus === 'synced' && 'All changes synced'}
                  {syncStatus === 'syncing' && 'Syncing…'}
                  {syncStatus === 'loading' && 'Loading…'}
                  {syncStatus === 'error' && 'Sync failed — changes are saved locally'}
                  {syncStatus === 'idle' && 'Not connected'}
                </div>
                <div className="text-xs text-ink-faint leading-relaxed mt-0.5">
                  {demoMode
                    ? 'You are viewing local demo data — it is not synced to your account.'
                    : 'Your data is stored in Supabase and synced automatically.'}
                </div>
              </div>
              <Badge tone={syncStatus === 'synced' ? 'ok' : syncStatus === 'error' ? 'danger' : 'muted'}>
                {syncStatus === 'synced' ? 'Synced' : syncStatus === 'error' ? 'Error' : syncStatus === 'idle' ? 'Local' : 'Syncing'}
              </Badge>
            </div>
          </Card>
        </section>
      )}

      {/* Data */}
      <section>
        <SectionHeader title="Data" subtitle="Backup and reset" />
        <Card className="p-5 space-y-3">
          {!isSupabase && (
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Database className="h-5 w-5 text-accent" />
                <div>
                  <div className="text-sm font-semibold text-ink">Demo data</div>
                  <div className="text-xs text-ink-faint">Re-seed the app with the demo vehicle and history</div>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => { resetAll(); pushToast('Demo data restored', 'success') }}>Re-seed</Button>
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <LogOut className="h-5 w-5 text-accent" />
              <div>
                <div className="text-sm font-semibold text-ink">Sign out</div>
                <div className="text-xs text-ink-faint">Sign out of this device</div>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={handleSignOut}>Sign out</Button>
          </div>
        </Card>
      </section>

      {/* Danger zone */}
      <section>
        <SectionHeader title="Danger zone" subtitle="Irreversible actions" />
        <Card className="p-5 border-danger/30">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Trash2 className="h-5 w-5 text-danger" />
              <div>
                <div className="text-sm font-semibold text-danger">Delete account & all data</div>
                <div className="text-xs text-ink-faint">Permanently removes all vehicles, records and settings</div>
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>Delete everything</Button>
          </div>
        </Card>
      </section>

      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={handleDeleteAccount} title="Delete everything?" message="This permanently deletes your profile, all vehicles, service history, reminders, documents, fuel logs and expenses. This cannot be undone." confirmLabel="Delete forever" />
    </div>
  )
}
