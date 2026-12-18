/**
 * Authentication.
 *
 * When Supabase is configured (.env with VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY),
 * this uses real Supabase auth: email/password sign-up & sign-in, password reset,
 * and Google OAuth. Otherwise it falls back to local demo auth (credentials in
 * localStorage, SHA-256 hashed) so the app still works offline.
 */

import { supabase, isSupabaseConfigured, authRedirectUrl } from './supabase'

const AUTH_KEY = 'autolog:auth:v1'

export interface AuthRecord {
  name: string
  email: string
  passwordHash?: string
  createdAt: string
}

async function hashPassword(password: string): Promise<string> {
  const enc = new TextEncoder().encode(password)
  const buf = await crypto.subtle.digest('SHA-256', enc)
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function getLocalAuthRecord(email?: string): AuthRecord | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const all: Record<string, AuthRecord> = JSON.parse(raw)
    if (!email) return Object.values(all)[0] ?? null
    return all[email.toLowerCase()] ?? null
  } catch {
    return null
  }
}

async function localSignUp(name: string, email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const key = email.toLowerCase().trim()
  if (!name.trim()) return { ok: false, error: 'Please enter your name.' }
  if (!key || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(key)) return { ok: false, error: 'Please enter a valid email address.' }
  if (password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' }
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    const all: Record<string, AuthRecord> = raw ? JSON.parse(raw) : {}
    if (all[key]) return { ok: false, error: 'An account with this email already exists. Try signing in.' }
    all[key] = { name: name.trim(), email: key, passwordHash: await hashPassword(password), createdAt: new Date().toISOString() }
    localStorage.setItem(AUTH_KEY, JSON.stringify(all))
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not save your account.' }
  }
}

async function localSignIn(email: string, password: string): Promise<{ ok: boolean; error?: string; record?: AuthRecord }> {
  const key = email.toLowerCase().trim()
  if (!key) return { ok: false, error: 'Please enter your email.' }
  if (!password) return { ok: false, error: 'Please enter your password.' }
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    const all: Record<string, AuthRecord> = raw ? JSON.parse(raw) : {}
    const record = all[key]
    if (!record) return { ok: false, error: 'No account found with this email.' }
    const hash = await hashPassword(password)
    if (hash !== record.passwordHash) return { ok: false, error: 'Incorrect password.' }
    return { ok: true, record }
  } catch {
    return { ok: false, error: 'Sign-in failed. Please try again.' }
  }
}

/* ============ Public API (Supabase-backed when configured) ============ */

export async function signUp(name: string, email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseConfigured && supabase) {
    const key = email.toLowerCase().trim()
    if (!name.trim()) return { ok: false, error: 'Please enter your name.' }
    if (!key || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(key)) return { ok: false, error: 'Please enter a valid email address.' }
    if (password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' }
    const { error } = await supabase.auth.signUp({
      email: key,
      password,
      options: { data: { name: name.trim() } },
    })
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }
  return localSignUp(name, email, password)
}

export async function signIn(email: string, password: string): Promise<{ ok: boolean; error?: string; record?: AuthRecord }> {
  if (isSupabaseConfigured && supabase) {
    const key = email.toLowerCase().trim()
    if (!key) return { ok: false, error: 'Please enter your email.' }
    if (!password) return { ok: false, error: 'Please enter your password.' }
    const { data, error } = await supabase.auth.signInWithPassword({ email: key, password })
    if (error) return { ok: false, error: error.message }
    const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>
    return {
      ok: true,
      record: {
        name: (meta.name as string) ?? key.split('@')[0],
        email: data.user?.email ?? key,
        createdAt: data.user?.created_at ?? new Date().toISOString(),
      },
    }
  }
  return localSignIn(email, password)
}

/** Google OAuth — only available when Supabase is configured. */
export async function signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured. Add credentials to .env to enable Google sign-in.' }
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: authRedirectUrl,
      queryParams: { prompt: 'select_account' },
    },
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true } // browser will be redirected
}

/** Send a password-reset email — Supabase handles it; local mode clears the account. */
export async function resetPassword(email: string): Promise<{ ok: boolean; error?: string }> {
  const key = email.toLowerCase().trim()
  if (!key) return { ok: false, error: 'Enter your email address.' }
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.resetPasswordForEmail(key, {
      redirectTo: authRedirectUrl,
    })
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }
  // Local demo: clear the local account so the user can sign up again
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return { ok: false, error: 'No account found with this email.' }
    const all: Record<string, AuthRecord> = JSON.parse(raw)
    if (!all[key]) return { ok: false, error: 'No account found with this email.' }
    delete all[key]
    localStorage.setItem(AUTH_KEY, JSON.stringify(all))
    return { ok: true }
  } catch {
    return { ok: false, error: 'Reset failed. Please try again.' }
  }
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut()
  } else {
    localStorage.removeItem(AUTH_KEY)
  }
}

/** Fetch the current authenticated user (Supabase), or the local demo record. */
export async function getCurrentUser(): Promise<AuthRecord | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) return null
    const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>
    return {
      name: (meta.name as string) ?? data.user.email?.split('@')[0] ?? 'User',
      email: data.user.email ?? '',
      createdAt: data.user.created_at ?? new Date().toISOString(),
    }
  }
  return getLocalAuthRecord()
}

export { isSupabaseConfigured }
