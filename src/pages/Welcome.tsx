import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wrench, ArrowRight, Car, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import { signIn, signUp, signInWithGoogle, resetPassword, isSupabaseConfigured } from '@/lib/auth'
import { Button, Input, Field } from '@/components/ui'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.1C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.28c-.25-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.1z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.94 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.1C6.22 6.86 8.87 4.75 12 4.75z" />
    </svg>
  )
}

export default function Welcome() {
  const { updateProfile, setOnboarded, loadDemo } = useApp()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const resetForm = () => {
    setError('')
    setNotice('')
    setPassword('')
  }

  const handleSignIn = async () => {
    setError('')
    setBusy(true)
    try {
      const res = await signIn(email, password)
      if (!res.ok) {
        setError(res.error ?? 'Sign-in failed.')
        return
      }
      updateProfile({ name: res.record!.name, email: res.record!.email })
      navigate('/')
    } finally {
      setBusy(false)
    }
  }

  const handleSignUp = async () => {
    setError('')
    setBusy(true)
    try {
      const res = await signUp(name, email, password)
      if (!res.ok) {
        setError(res.error ?? 'Sign-up failed.')
        return
      }
      updateProfile({ name: name.trim(), email: email.trim().toLowerCase() })
      setOnboarded(false)
      navigate('/onboarding')
    } finally {
      setBusy(false)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setBusy(true)
    try {
      const res = await signInWithGoogle()
      if (!res.ok) {
        setError(res.error ?? 'Google sign-in failed.')
        setBusy(false)
      }
      // On success the browser is redirected to Google — keep busy state.
    } finally {
      // If we get here without a redirect, reset busy.
      setBusy(false)
    }
  }

  const handleReset = async () => {
    setError('')
    setNotice('')
    if (!email.trim()) {
      setError('Enter your email address.')
      return
    }
    setBusy(true)
    try {
      const res = await resetPassword(email)
      if (res.ok) {
        setNotice(
          isSupabaseConfigured
            ? 'If an account exists for this email, a reset link is on its way. Check your inbox.'
            : 'Account cleared. Sign up again to create a new one.'
        )
        if (!isSupabaseConfigured) setMode('signup')
        setPassword('')
      } else {
        setError(res.error ?? 'Reset failed.')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleDemo = () => {
    loadDemo()
    navigate('/')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 relative overflow-hidden">
      {/* background glow */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 rounded-3xl bg-accent flex items-center justify-center shadow-lift mb-4">
            <Wrench className="h-8 w-8 text-accent-foreground" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">AutoLog</h1>
          <p className="text-sm text-ink-muted mt-2 text-center max-w-xs">The digital service book in your pocket — log services, get reminders, sell with confidence.</p>
        </div>

        <div className="bg-surface-raised border border-surface-border rounded-3xl shadow-soft p-6 sm:p-7">
          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-surface-muted rounded-xl mb-5">
            <button onClick={() => { setMode('signin'); resetForm() }} className={`flex-1 h-10 rounded-lg text-sm font-semibold transition-colors ${mode === 'signin' ? 'bg-surface-raised text-ink shadow-soft' : 'text-ink-faint hover:text-ink-muted'}`}>Sign in</button>
            <button onClick={() => { setMode('signup'); resetForm() }} className={`flex-1 h-10 rounded-lg text-sm font-semibold transition-colors ${mode === 'signup' ? 'bg-surface-raised text-ink shadow-soft' : 'text-ink-faint hover:text-ink-muted'}`}>Create account</button>
          </div>

          {error && (
            <div className="flex items-center gap-2.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 mb-4">
              <AlertCircle className="h-4 w-4 text-danger shrink-0" />
              <span className="text-xs text-danger font-medium">{error}</span>
            </div>
          )}
          {notice && (
            <div className="flex items-center gap-2.5 rounded-xl border border-ok/30 bg-ok/10 px-3.5 py-2.5 mb-4">
              <Sparkles className="h-4 w-4 text-ok shrink-0" />
              <span className="text-xs text-ok font-medium">{notice}</span>
            </div>
          )}

          {isSupabaseConfigured && (
            <div className="space-y-3 mb-5">
              <Button variant="secondary" size="lg" className="w-full" loading={busy} onClick={handleGoogle}>
                <GoogleIcon /> Continue with Google
              </Button>
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-ink-faint">
                <span className="h-px flex-1 bg-surface-border" />
                or
                <span className="h-px flex-1 bg-surface-border" />
              </div>
            </div>
          )}

          {mode === 'signin' && (
            <div className="space-y-4">
              <Field label="Email">
                <Input type="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label="Password">
                <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSignIn()} />
              </Field>
              <Button className="w-full" size="lg" loading={busy} onClick={handleSignIn}>
                Sign in <ArrowRight className="h-4 w-4" />
              </Button>
              <button onClick={() => { setMode('reset'); resetForm() }} className="w-full text-center text-xs text-ink-faint hover:text-accent transition-colors">Forgot password?</button>
            </div>
          )}

          {mode === 'signup' && (
            <div className="space-y-4">
              <Field label="Name">
                <Input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Email">
                <Input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label="Password" hint="At least 8 characters">
                <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSignUp()} />
              </Field>
              <Button className="w-full" size="lg" loading={busy} onClick={handleSignUp}>
                Create account <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {mode === 'reset' && (
            <div className="space-y-4">
              <p className="text-sm text-ink-muted leading-relaxed">
                {isSupabaseConfigured
                  ? "Enter your email and we'll send you a password-reset link."
                  : "Enter your email and we'll clear the local account so you can sign up fresh."}
              </p>
              <Field label="Email">
                <Input type="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Button className="w-full" size="lg" loading={busy} onClick={handleReset}>Reset password</Button>
              <button onClick={() => { setMode('signin'); resetForm() }} className="w-full text-center text-xs text-ink-faint hover:text-accent transition-colors">Back to sign in</button>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between">
          <div className="text-xs text-ink-faint">
            {isSupabaseConfigured ? 'Sign in to sync your data.' : 'Local demo — data stays in your browser.'}
          </div>
          <Button variant="ghost" size="sm" onClick={handleDemo}>
            <Car className="h-4 w-4" /> Explore demo
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-2.5 text-center">
          <div className="flex items-center justify-center gap-2 text-xs text-ink-faint">
            <ShieldCheck className="h-3.5 w-3.5" />
            {isSupabaseConfigured ? 'Your data is stored securely with row-level security.' : 'Private by design — your data never leaves your device.'}
          </div>
        </div>
      </div>
    </div>
  )
}
