import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { X, AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react'

/* ---------- Button ---------- */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading, children, disabled, ...props },
  ref
) {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-150 select-none active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none'
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-accent text-accent-foreground shadow-soft hover:brightness-110',
    secondary: 'bg-surface-raised text-ink border border-surface-border hover:bg-surface-muted',
    outline: 'bg-transparent text-ink border border-surface-border hover:bg-surface-muted',
    ghost: 'bg-transparent text-ink-muted hover:text-ink hover:bg-surface-muted',
    danger: 'bg-danger/10 text-danger border border-danger/30 hover:bg-danger/20',
  }
  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-xs rounded-lg',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-6 text-base rounded-2xl',
    icon: 'h-10 w-10 rounded-xl',
  }
  return (
    <button ref={ref} className={cn(base, variants[variant], sizes[size], className)} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
})

/* ---------- Card ---------- */
export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('bg-surface-raised border border-surface-border rounded-card shadow-soft', className)} {...props}>
      {children}
    </div>
  )
}

/* ---------- Badge ---------- */
export type BadgeTone = 'ok' | 'warn' | 'danger' | 'muted' | 'accent' | 'info'

export function Badge({ tone = 'muted', children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  const tones: Record<BadgeTone, string> = {
    ok: 'bg-ok/10 text-ok border-ok/25',
    warn: 'bg-warn/10 text-warn border-warn/25',
    danger: 'bg-danger/10 text-danger border-danger/25',
    muted: 'bg-surface-muted text-ink-muted border-surface-border',
    accent: 'bg-accent/10 text-accent border-accent/25',
    info: 'bg-sky-500/10 text-sky-500 border-sky-500/25',
  }
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold', tones[tone], className)}>
      {children}
    </span>
  )
}

/* ---------- Input ---------- */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { error?: string }>(
  function Input({ className, error, ...props }, ref) {
    return (
      <div className="w-full">
        <input
          ref={ref}
          className={cn(
            'w-full h-11 px-3.5 rounded-xl bg-surface-muted border border-surface-border text-ink placeholder:text-ink-faint text-sm transition-colors focus:border-accent focus:bg-surface-raised outline-none',
            error && 'border-danger focus:border-danger',
            className
          )}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs text-danger font-medium">{error}</p>}
      </div>
    )
  }
)

/* ---------- Textarea ---------- */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: string }>(
  function Textarea({ className, error, ...props }, ref) {
    return (
      <div className="w-full">
        <textarea
          ref={ref}
          className={cn(
            'w-full min-h-[90px] px-3.5 py-3 rounded-xl bg-surface-muted border border-surface-border text-ink placeholder:text-ink-faint text-sm transition-colors focus:border-accent focus:bg-surface-raised outline-none resize-y',
            error && 'border-danger',
            className
          )}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs text-danger font-medium">{error}</p>}
      </div>
    )
  }
)

/* ---------- Select ---------- */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { error?: string }>(
  function Select({ className, error, children, ...props }, ref) {
    return (
      <div className="w-full">
        <select
          ref={ref}
          className={cn(
            'w-full h-11 px-3.5 rounded-xl bg-surface-muted border border-surface-border text-ink text-sm transition-colors focus:border-accent focus:bg-surface-raised outline-none appearance-none bg-no-repeat bg-right pr-10 cursor-pointer',
            error && 'border-danger',
            className
          )}
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='rgb(var(--ink-muted))' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`, backgroundSize: '16px', backgroundPosition: 'right 14px center' }}
          {...props}
        >
          {children}
        </select>
        {error && <p className="mt-1.5 text-xs text-danger font-medium">{error}</p>}
      </div>
    )
  }
)

/* ---------- Label ---------- */
export function Label({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return <label htmlFor={htmlFor} className="block text-xs font-semibold uppercase tracking-wider text-ink-faint mb-1.5">{children}</label>
}

/* ---------- Field (label + control + error) ---------- */
export function Field({ label, hint, children, className }: { label?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('w-full', className)}>
      {label && <Label>{label}</Label>}
      {children}
      {hint && <p className="mt-1.5 text-xs text-ink-faint">{hint}</p>}
    </div>
  )
}

/* ---------- Progress bar ---------- */
export function Progress({ value, className, tone = 'accent' }: { value: number; className?: string; tone?: 'accent' | 'ok' | 'warn' | 'danger' }) {
  const clamped = Math.min(1, Math.max(0, value))
  const toneClass = {
    accent: 'bg-accent',
    ok: 'bg-ok',
    warn: 'bg-warn',
    danger: 'bg-danger',
  }[tone]
  return (
    <div className={cn('h-2 w-full rounded-full bg-surface-muted overflow-hidden', className)}>
      <div className={cn('h-full rounded-full transition-all duration-500', toneClass)} style={{ width: `${clamped * 100}%` }} />
    </div>
  )
}

/* ---------- Modal ---------- */
export function Modal({ open, onClose, title, children, wide, size }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; wide?: boolean; size?: 'sm' | 'md' | 'lg' | 'xl' | 'full' }) {
  if (!open) return null
  const sizeClass = size === 'full' ? 'max-w-full h-full rounded-none' : size === 'xl' ? 'max-w-5xl' : size === 'lg' ? 'max-w-2xl' : size === 'sm' ? 'max-w-md' : 'max-w-lg'
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className={cn('relative w-full bg-surface-raised border border-surface-border rounded-t-3xl sm:rounded-2xl shadow-lift animate-slide-up flex flex-col max-h-[92vh] sm:max-h-[88vh]', sizeClass, wide && 'sm:max-w-3xl')}>
        {(title || true) && (
          <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-surface-border shrink-0">
            <h2 className="text-lg font-bold text-ink truncate">{title}</h2>
            <button onClick={onClose} className="h-9 w-9 rounded-xl flex items-center justify-center text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="overflow-y-auto px-5 sm:px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

/* ---------- Confirm dialog ---------- */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete', tone = 'danger', loading }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string; confirmLabel?: string; tone?: 'danger' | 'primary'; loading?: boolean }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-surface-raised border border-surface-border rounded-2xl shadow-lift animate-scale-in p-6">
        <div className={cn('h-12 w-12 rounded-2xl flex items-center justify-center mb-4', tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-accent/10 text-accent')}>
          {tone === 'danger' ? <AlertCircle className="h-6 w-6" /> : <CheckCircle2 className="h-6 w-6" />}
        </div>
        <h3 className="text-lg font-bold text-ink mb-1.5">{title}</h3>
        <p className="text-sm text-ink-muted leading-relaxed mb-5">{message}</p>
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} className="flex-1" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  )
}

/* ---------- Toasts ---------- */
export function Toasts({ toasts, onDismiss }: { toasts: { id: string; message: string; kind: 'success' | 'error' | 'info' }[]; onDismiss: (id: string) => void }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => onDismiss(t.id)}
          className={cn(
            'pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lift text-sm font-medium animate-slide-up text-left',
            t.kind === 'success' && 'bg-surface-raised border-ok/30 text-ink',
            t.kind === 'error' && 'bg-surface-raised border-danger/30 text-ink',
            t.kind === 'info' && 'bg-surface-raised border-accent/30 text-ink'
          )}
        >
          <span className={cn('h-8 w-8 rounded-lg flex items-center justify-center shrink-0', t.kind === 'success' && 'bg-ok/10 text-ok', t.kind === 'error' && 'bg-danger/10 text-danger', t.kind === 'info' && 'bg-accent/10 text-accent')}>
            {t.kind === 'success' && <CheckCircle2 className="h-5 w-5" />}
            {t.kind === 'error' && <AlertCircle className="h-5 w-5" />}
            {t.kind === 'info' && <Info className="h-5 w-5" />}
          </span>
          <span className="flex-1">{t.message}</span>
        </button>
      ))}
    </div>
  )
}

/* ---------- Skeleton ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-surface-muted', className)} />
}

/* ---------- Empty state ---------- */
export function EmptyState({ icon: Icon, title, message, action }: { icon: React.ComponentType<{ className?: string }>; title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="h-16 w-16 rounded-3xl bg-surface-muted border border-surface-border flex items-center justify-center mb-4">
        <Icon className="h-7 w-7 text-ink-faint" />
      </div>
      <h3 className="text-base font-bold text-ink mb-1.5">{title}</h3>
      {message && <p className="text-sm text-ink-muted max-w-sm leading-relaxed mb-4">{message}</p>}
      {action}
    </div>
  )
}

/* ---------- Stat ---------- */
export function StatCard({ label, value, hint, icon: Icon, accent }: { label: string; value: string; hint?: string; icon: React.ComponentType<{ className?: string }>; accent?: boolean }) {
  return (
    <div className="bg-surface-raised border border-surface-border rounded-card p-4 sm:p-5 shadow-soft">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">{label}</span>
        <Icon className={cn('h-5 w-5', accent ? 'text-accent' : 'text-ink-faint')} />
      </div>
      <div className={cn('text-2xl sm:text-3xl font-extrabold tracking-tight tabular', accent ? 'text-accent' : 'text-ink')}>{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-faint">{hint}</div>}
    </div>
  )
}

/* ---------- Section header ---------- */
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">{title}</h2>
        {subtitle && <p className="text-sm text-ink-muted mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
