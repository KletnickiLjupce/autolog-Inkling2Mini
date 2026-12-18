import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Wrench, Car, ShieldCheck, CalendarClock, Loader2 } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import { isSupabaseConfigured } from '@/lib/supabase'
import { fetchSharedVehicle, type SharedVehicleData } from '@/lib/supabaseData'
import { formatCurrency, formatDate, formatMileage } from '@/lib/format'
import { serviceTypeLabel } from '@/types'
import { computeReminder } from '@/lib/reminders'
import { Card, Badge } from '@/components/ui'

export default function SharedView() {
  const { token } = useParams<{ token: string }>()
  const { data, getVehicleByToken } = useApp()
  const { currency, units, dateFormat } = data

  const [remote, setRemote] = useState<SharedVehicleData | null | undefined>(undefined) // undefined = loading

  // When Supabase is configured, fetch the shared vehicle publicly via the RPC
  // (works on any device, no account needed). Otherwise use local data.
  useEffect(() => {
    if (!isSupabaseConfigured || !token) return
    let cancelled = false
    setRemote(undefined)
    fetchSharedVehicle(token).then((r) => {
      if (!cancelled) setRemote(r)
    })
    return () => {
      cancelled = true
    }
  }, [token])

  const local = token && !isSupabaseConfigured ? getVehicleByToken(token) : undefined
  const isLoading = isSupabaseConfigured && remote === undefined

  const result: SharedVehicleData | undefined = isSupabaseConfigured
    ? (remote ?? undefined)
    : local
      ? { vehicle: local.vehicle, records: data.serviceRecords.filter((r) => r.vehicleId === local.vehicle.id).sort((a, b) => b.date.localeCompare(a.date)), reminders: data.reminders.filter((r) => r.vehicleId === local.vehicle.id), documents: data.documents.filter((d) => d.vehicleId === local.vehicle.id) }
      : undefined

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-accent animate-spin" />
          <p className="text-xs text-ink-faint tracking-wide">Loading shared service book…</p>
        </div>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="max-w-md w-full p-8 text-center">
          <div className="h-16 w-16 rounded-3xl bg-surface-muted border border-surface-border flex items-center justify-center mx-auto mb-5">
            <ShieldCheck className="h-8 w-8 text-ink-faint" />
          </div>
          <h1 className="text-xl font-extrabold text-ink mb-2">Link not found</h1>
          <p className="text-sm text-ink-muted leading-relaxed">This share link may have been revoked or never existed.</p>
        </Card>
      </div>
    )
  }

  const { vehicle, records, reminders, documents } = result
  const totalSpent = records.reduce((s, r) => s + r.total, 0)

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="h-12 w-12 rounded-2xl bg-accent flex items-center justify-center shadow-soft">
            <Wrench className="h-6 w-6 text-accent-foreground" />
          </div>
          <div>
            <div className="text-xl font-extrabold tracking-tight text-ink">AutoLog</div>
            <div className="text-xs text-ink-faint">Shared service book</div>
          </div>
        </div>

        {/* Vehicle card */}
        <Card className="overflow-hidden mb-6">
          <div className="h-48 bg-gradient-to-br from-surface-muted to-surface-raised relative">
            {vehicle.photoDataUrl ? (
              <img src={vehicle.photoDataUrl} alt={vehicle.nickname} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Car className="h-16 w-16 text-ink-faint" />
              </div>
            )}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-5">
              <div className="text-white font-extrabold text-2xl">{vehicle.nickname || `${vehicle.make} ${vehicle.model}`}</div>
              <div className="text-white/70 text-sm">{vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim && `· ${vehicle.trim}`}</div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-5">
            <Stat label="Mileage" value={formatMileage(vehicle.currentMileage, units)} />
            <Stat label="Plate" value={vehicle.licensePlate || '—'} />
            <Stat label="Color" value={vehicle.color || '—'} />
            <Stat label="Fuel" value={vehicle.fuelType} />
          </div>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <Card className="p-4 text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-ink-faint mb-1">Records</div>
            <div className="text-2xl font-extrabold text-ink tabular">{records.length}</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-ink-faint mb-1">Total spent</div>
            <div className="text-2xl font-extrabold text-accent tabular">{formatCurrency(totalSpent, currency)}</div>
          </Card>
          <Card className="p-4 text-center col-span-2 sm:col-span-1">
            <div className="text-xs font-bold uppercase tracking-widest text-ink-faint mb-1">Reminders</div>
            <div className="text-2xl font-extrabold text-ink tabular">{reminders.filter((r) => computeReminder(r, vehicle.currentMileage).status === 'ok').length}/{reminders.length} OK</div>
          </Card>
        </div>

        {/* Service history */}
        <h2 className="text-lg font-extrabold text-ink mb-3">Service history</h2>
        <div className="space-y-2.5 mb-8">
          {records.length === 0 ? (
            <Card className="p-6 text-center text-sm text-ink-faint">No service records yet.</Card>
          ) : (
            records.map((r) => (
              <Card key={r.id} className="p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {r.types.map((t) => <Badge key={t} tone="accent" className="text-[10px]">{serviceTypeLabel(t)}</Badge>)}
                  </div>
                  <div className="text-xs text-ink-muted mt-1.5">{formatDate(r.date, dateFormat)} · {formatMileage(r.mileage, units)}{r.workshop && <> · {r.workshop}</>}</div>
                </div>
                <span className="text-base font-extrabold text-ink tabular shrink-0">{formatCurrency(r.total, currency)}</span>
              </Card>
            ))
          )}
        </div>

        {/* Reminders */}
        {reminders.length > 0 && (
          <>
            <h2 className="text-lg font-extrabold text-ink mb-3 flex items-center gap-2"><CalendarClock className="h-5 w-5 text-accent" /> Maintenance status</h2>
            <div className="space-y-2 mb-8">
              {reminders.map((r) => {
                const info = computeReminder(r, vehicle.currentMileage)
                return (
                  <Card key={r.id} className="p-4 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-ink truncate">{r.title}</div>
                      <div className="text-xs text-ink-muted mt-0.5">
                        {info.status === 'overdue' ? 'Overdue' : info.status === 'due-soon' ? 'Due soon' : 'On track'}
                        {info.dueDate && <> · due {formatDate(info.dueDate, dateFormat)}</>}
                      </div>
                    </div>
                    <Badge tone={info.status === 'overdue' ? 'danger' : info.status === 'due-soon' ? 'warn' : 'ok'}>
                      {info.status === 'overdue' ? 'Overdue' : info.status === 'due-soon' ? 'Soon' : 'OK'}
                    </Badge>
                  </Card>
                )
              })}
            </div>
          </>
        )}

        {/* Documents */}
        {documents.length > 0 && (
          <>
            <h2 className="text-lg font-extrabold text-ink mb-3">Documents</h2>
            <Card className="divide-y divide-surface-border overflow-hidden mb-8">
              {documents.map((d) => (
                <div key={d.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-ink truncate">{d.title}</span>
                  <span className="text-xs text-ink-faint shrink-0">{d.expiryDate ? `Expires ${formatDate(d.expiryDate, dateFormat)}` : 'No expiry'}</span>
                </div>
              ))}
            </Card>
          </>
        )}

        <div className="text-center text-xs text-ink-faint pt-4 border-t border-surface-border">
          Shared with AutoLog · <a href="/" className="text-accent font-semibold hover:underline">Create your own service book</a>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint">{label}</div>
      <div className="text-sm font-bold text-ink tabular mt-1 truncate">{value}</div>
    </div>
  )
}
