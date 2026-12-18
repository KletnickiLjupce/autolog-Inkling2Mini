import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, AlertTriangle, CheckCircle2, Clock, Plus, Car, TrendingUp, CalendarClock, DollarSign, Wrench, Fuel } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import { computeReminder } from '@/lib/reminders'
import { formatCurrency, formatDateShort, formatMileage } from '@/lib/format'
import type { Vehicle } from '@/types'
import { Card, StatCard, SectionHeader, Badge, Button, EmptyState } from '@/components/ui'
import { cn } from '@/lib/utils'

export default function Dashboard() {
  const { data, getVehicle } = useApp()
  const navigate = useNavigate()
  const { currency, units, dateFormat } = data

  const activeVehicles = data.vehicles.filter((v) => !v.archived)

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startOfYear = new Date(now.getFullYear(), 0, 1)

  const spentThisMonth = useMemo(() => {
    const svc = data.serviceRecords.filter((r) => new Date(r.date) >= startOfMonth).reduce((s, r) => s + r.total, 0)
    const fuel = data.fuelLogs.filter((f) => new Date(f.date) >= startOfMonth).reduce((s, f) => s + f.total, 0)
    const exp = data.expenses.filter((e) => new Date(e.date) >= startOfMonth).reduce((s, e) => s + e.amount, 0)
    return svc + fuel + exp
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const spentThisYear = useMemo(() => {
    const svc = data.serviceRecords.filter((r) => new Date(r.date) >= startOfYear).reduce((s, r) => s + r.total, 0)
    const fuel = data.fuelLogs.filter((f) => new Date(f.date) >= startOfYear).reduce((s, f) => s + f.total, 0)
    const exp = data.expenses.filter((e) => new Date(e.date) >= startOfYear).reduce((s, e) => s + e.amount, 0)
    return svc + fuel + exp
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  // Reminders across all cars
  const allReminders = useMemo(() => {
    const list: { reminder: any; vehicle: Vehicle; info: ReturnType<typeof computeReminder> }[] = []
    for (const v of activeVehicles) {
      for (const r of data.reminders.filter((x) => x.vehicleId === v.id)) {
        list.push({ reminder: r, vehicle: v, info: computeReminder(r, v.currentMileage) })
      }
    }
    // Sort: overdue first, then due-soon, then ok
    const order = { overdue: 0, 'due-soon': 1, ok: 2 } as const
    return list.sort((a, b) => order[a.info.status] - order[b.info.status])
  }, [data, activeVehicles.length])

  // Recent activity (last 8 entries across all sources)
  const recentActivity = useMemo(() => {
    const items: { date: string; title: string; sub: string; icon: 'service' | 'fuel' | 'expense'; vehicleId: string }[] = []
    for (const r of data.serviceRecords) {
      const v = getVehicle(r.vehicleId)
      if (!v) continue
      items.push({ date: r.date, title: `${r.types.length} service${r.types.length > 1 ? 's' : ''} · ${v.nickname || v.make}`, sub: `${formatMileage(r.mileage, units)} · ${formatCurrency(r.total, currency)}`, icon: 'service', vehicleId: v.id })
    }
    for (const f of data.fuelLogs) {
      const v = getVehicle(f.vehicleId)
      if (!v) continue
      items.push({ date: f.date, title: `Fuel · ${v.nickname || v.make}`, sub: `${f.liters} L · ${formatCurrency(f.total, currency)}`, icon: 'fuel', vehicleId: v.id })
    }
    for (const e of data.expenses) {
      const v = getVehicle(e.vehicleId)
      if (!v) continue
      items.push({ date: e.date, title: `${e.type} · ${v.nickname || v.make}`, sub: formatCurrency(e.amount, currency), icon: 'expense', vehicleId: v.id })
    }
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  }, [data, getVehicle, currency, units])

  const firstName = (data.profile?.name ?? '').split(' ')[0] || 'there'

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-sm text-ink-faint font-semibold uppercase tracking-wider mb-1">Dashboard</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">Hi, {firstName} 👋</h1>
          <p className="text-sm text-ink-muted mt-1">{activeVehicles.length} {activeVehicles.length === 1 ? 'vehicle' : 'vehicles'} in your garage.</p>
        </div>
        <Button onClick={() => navigate('/garage/new')} className="shrink-0">
          <Plus className="h-4 w-4" /> Add vehicle
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Spent this month" value={formatCurrency(spentThisMonth, currency)} icon={DollarSign} accent />
        <StatCard label="Spent this year" value={formatCurrency(spentThisYear, currency)} icon={TrendingUp} />
        <StatCard label="Vehicles" value={String(activeVehicles.length)} icon={Car} hint={`${data.vehicles.filter(v => v.archived).length} archived`} />
        <StatCard
          label="Reminders due"
          value={String(allReminders.filter((r) => r.info.status !== 'ok').length)}
          icon={CalendarClock}
          hint={`${allReminders.filter((r) => r.info.status === 'overdue').length} overdue`}
          accent={allReminders.some((r) => r.info.status === 'overdue')}
        />
      </div>

      {/* Reminders */}
      <section>
        <SectionHeader
          title="Maintenance reminders"
          subtitle="What needs attention across your garage"
          action={
            <Link to="/garage" className="text-sm font-semibold text-accent hover:underline flex items-center gap-1">
              View garage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        {allReminders.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="No reminders yet" message="Add reminders to stay on top of maintenance." />
        ) : (
          <Card className="divide-y divide-surface-border overflow-hidden">
            {allReminders.slice(0, 6).map(({ reminder, vehicle, info }) => (
              <Link key={reminder.id} to={`/garage/${vehicle.id}?tab=reminders`} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-surface-muted transition-colors">
                <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', info.status === 'overdue' ? 'bg-danger/10 text-danger' : info.status === 'due-soon' ? 'bg-warn/10 text-warn' : 'bg-ok/10 text-ok')}>
                  {info.status === 'overdue' ? <AlertTriangle className="h-5 w-5" /> : info.status === 'due-soon' ? <Clock className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink truncate">{reminder.title}</span>
                    <span className="text-xs text-ink-faint truncate hidden sm:inline">· {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}</span>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    {info.status === 'overdue'
                      ? 'Overdue'
                      : info.status === 'due-soon'
                        ? `Due soon${info.daysLeft !== null ? ` · ${info.daysLeft} days` : ''}`
                        : info.effectiveKmLeft !== null
                          ? `${units === 'mi' ? Math.round(info.effectiveKmLeft * 0.621371).toLocaleString() + ' mi' : Math.round(info.effectiveKmLeft).toLocaleString() + ' km'} left`
                          : 'On track'}
                  </div>
                </div>
                <Badge tone={info.status === 'overdue' ? 'danger' : info.status === 'due-soon' ? 'warn' : 'ok'} className="shrink-0">
                  {info.status === 'overdue' ? 'Overdue' : info.status === 'due-soon' ? 'Soon' : 'OK'}
                </Badge>
              </Link>
            ))}
          </Card>
        )}
      </section>

      {/* Garage cards + activity */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section>
          <SectionHeader
            title="Your garage"
            action={<Link to="/garage" className="text-sm font-semibold text-accent hover:underline flex items-center gap-1">All vehicles <ArrowRight className="h-3.5 w-3.5" /></Link>}
          />
          <div className="space-y-3">
            {activeVehicles.length === 0 ? (
              <EmptyState icon={Car} title="No vehicles yet" message="Add your first car to start tracking its service history." action={<Button onClick={() => navigate('/garage/new')}>Add your first car</Button>} />
            ) : (
              activeVehicles.map((v) => {
                const vehicleReminders = data.reminders.filter((r) => r.vehicleId === v.id)
                const vehicleRecords = data.serviceRecords.filter((r) => r.vehicleId === v.id)
                const overdue = vehicleReminders.filter((r) => computeReminder(r, v.currentMileage).status === 'overdue').length
                const dueSoon = vehicleReminders.filter((r) => computeReminder(r, v.currentMileage).status === 'due-soon').length
                return (
                  <Link key={v.id} to={`/garage/${v.id}`}>
                    <Card className="p-4 hover:shadow-lift transition-all hover:-translate-y-0.5 cursor-pointer">
                      <div className="flex items-center gap-3.5">
                        <div className="h-14 w-14 rounded-2xl bg-surface-muted border border-surface-border flex items-center justify-center overflow-hidden shrink-0">
                          {v.photoDataUrl ? (
                            <img src={v.photoDataUrl} alt={v.nickname} className="h-full w-full object-cover" />
                          ) : (
                            <Car className="h-6 w-6 text-ink-faint" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-base font-bold text-ink truncate">{v.nickname || `${v.make} ${v.model}`}</span>
                          </div>
                          <div className="text-xs text-ink-muted mt-0.5">{v.year} {v.make} {v.model} · {v.licensePlate || 'No plate'}</div>
                          <div className="text-xs text-ink-faint mt-1 tabular">{formatMileage(v.currentMileage, units)} · {vehicleRecords.length} records</div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          {overdue > 0 ? <Badge tone="danger">{overdue} overdue</Badge> : dueSoon > 0 ? <Badge tone="warn">{dueSoon} soon</Badge> : <Badge tone="ok">OK</Badge>}
                        </div>
                      </div>
                    </Card>
                  </Link>
                )
              })
            )}
          </div>
        </section>

        <section>
          <SectionHeader title="Recent activity" subtitle="Latest services, fuel and expenses" />
          <Card className="divide-y divide-surface-border overflow-hidden">
            {recentActivity.length === 0 ? (
              <EmptyState icon={Clock} title="No activity yet" message="Services, fuel-ups and expenses will show up here." />
            ) : (
              recentActivity.map((a, i) => (
                <Link key={i} to={`/garage/${a.vehicleId}?tab=services`} className="flex items-center gap-3 px-4 sm:px-5 py-3 hover:bg-surface-muted transition-colors">
                  <div className={cn('h-9 w-9 rounded-xl flex items-center justify-center shrink-0', a.icon === 'service' ? 'bg-accent/10 text-accent' : a.icon === 'fuel' ? 'bg-sky-500/10 text-sky-500' : 'bg-violet-500/10 text-violet-500')}>
                    {a.icon === 'service' ? <WrenchIcon /> : a.icon === 'fuel' ? <FuelIcon /> : <DollarIcon />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-ink truncate">{a.title}</div>
                    <div className="text-xs text-ink-muted mt-0.5 truncate">{a.sub}</div>
                  </div>
                  <span className="text-xs text-ink-faint shrink-0">{formatDateShort(a.date, dateFormat)}</span>
                </Link>
              ))
            )}
          </Card>
        </section>
      </div>
    </div>
  )
}

function WrenchIcon() { return <Wrench className="h-5 w-5" /> }
function FuelIcon() { return <Fuel className="h-5 w-5" /> }
function DollarIcon() { return <DollarSign className="h-5 w-5" /> }
