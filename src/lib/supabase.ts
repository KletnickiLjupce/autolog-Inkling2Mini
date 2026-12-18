import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// `import.meta.env` is a Vite feature — fall back to an empty object in Node
// (tests, scripts) so this module can be imported anywhere.
const env = (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env) || {}

const url = env.VITE_SUPABASE_URL as string | undefined
const anonKey = env.VITE_SUPABASE_ANON_KEY as string | undefined

/** True when real credentials are configured (not the placeholder values). */
export const isSupabaseConfigured =
  !!url &&
  !!anonKey &&
  !url.includes('your-project') &&
  !anonKey.startsWith('your-')

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

/** Where Google OAuth should redirect back to. */
export const authRedirectUrl =
  (env.VITE_AUTH_REDIRECT_URL as string | undefined) ??
  (typeof window !== 'undefined' ? `${window.location.origin}/` : undefined)
