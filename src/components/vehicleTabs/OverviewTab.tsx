import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Gauge, Wrench, CalendarClock, FileText, Fuel, TrendingUp, DollarSign, MapPin, Clock, ArrowRight, Trash2, Plus } from 'lucide-react'
import type { Vehicle } from '@/types'
import { useApp } from '@/store/AppContext'
import { computeReminder } from '@/lib/reminders'
import { formatCurrency, formatDate, formatMileage, formatRelative, formatBytes } from '@/lib/format'
import { Card, Badge, StatCard, SectionHeader, EmptyState, Button } from '@/components/ui'
import { OdometerFormModal } from '@/components/modals'
import { cn } from '@/lib/utils'

export default function OverviewTab({ vehicle }: { vehicle: Vehicle }) {
  const { data, deleteOdometerReading, pushToast } = useApp()
  const { currency, units, dateFormat } = data
  const [odometerOpen, setOdometerOpen] = useState(false)

  const records = data.serviceRecords.filter((r) => r.vehicleId === vehicle.id).sort((a, b) => b.date.localeCompare(a.date))
  const reminders = data.reminders.filter((r) => r.vehicleId === vehicle.id)
  const documents = data.documents.filter((d) => d.vehicleId === vehicle.id)
  const fuelLogs = data.fuelLogs.filter((f) => f.vehicleId === vehicle.id)
  const expenses = data.expenses.filter((e) => e.vehicleId === vehicle.id)
  const odometerReadings = data.odometerReadings.filter((o) => o.vehicleId === vehicle.id).sort((a, b) => b.date.localeCompare(a.date))

  const totalService = records.reduce((s, r) => s + r.total, 0)
  const totalFuel = fuelLogs.reduce((s, f) => s + f.total, 0)
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0)
  const totalCost = totalService + totalFuel + totalExpenses
  const kmDriven = Math.max(0, vehicle.currentMileage - vehicle.mileageAtPurchase)
  const costPerKm = kmDriven > 0 ? totalCost / kmDriven : 0

  const recentRecords = records.slice(0, 4)
  const overdue = reminders.filter((r) => computeReminder(r, vehicle.currentMileage).status === 'overdue')

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total cost" value={formatCurrency(totalCost, currency)} icon={DollarSign} accent />
        <StatCard label="Cost per km" value={formatCurrency(costPerKm, currency)} hint={kmDriven > 0 ? `over ${formatMileage(kmDriven, units)}` : 'No mileage yet'} icon={TrendingUp} />
        <StatCard label="Services" value={String(records.length)} icon={Wrench} hint={`${formatCurrency(totalService, currency)} total`} />
        <StatCard label="Documents" value={String(documents.length)} icon={FileText} hint={`${documents.filter((d) => d.expiryDate && new Date(d.expiryDate) < new Date()).length} expired`} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Recent records */}
        <section>
          <SectionHeader title="Recent services" action={<Link to={`/garage/${vehicle.id}?tab=services`} className="text-sm font-semibold text-accent hover:underline flex items-center gap-1">View all <ArrowRight className="h-3.5 w-3.5" /></Link>} />
          {recentRecords.length === 0 ? (
            <Card className="p-6"><EmptyState icon={Wrench} title="No services logged" message="Log your first service to start the book." /></Card>
          ) : (
            <Card className="divide-y divide-surface-border overflow-hidden">
              {recentRecords.map((r) => (
                <Link key={r.id} to={`/garage/${vehicle.id}?tab=services`} className="flex items-center gap-3 px-4 sm:px-5 py-3 hover:bg-surface-muted transition-colors">
                  <div className="h-9 w-9 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0"><Wrench className="h-4 w-4" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-ink truncate">{r.types.map((t) => t.replace(/-/g, ' ')).join(' · ')}</div>
                    <div className="text-xs text-ink-muted mt-0.5">{formatDate(r.date, dateFormat)} · {formatMileage(r.mileage, units)}</div>
                  </div>
                  <span className="text-sm font-bold text-ink tabular">{formatCurrency(r.total, currency)}</span>
                </Link>
              ))}
            </Card>
          )}
        </section>

        {/* Details */}
        <section>
          <SectionHeader title="Details" />
          <Card className="p-5 space-y-3">
            <DetailRow label="Make / model" value={`${vehicle.make} ${vehicle.model}`} />
            <DetailRow label="Year" value={String(vehicle.year)} />
            <DetailRow label="Trim" value={vehicle.trim || '—'} />
            <DetailRow label="Fuel" value={vehicle.fuelType} />
            <DetailRow label="Engine" value={vehicle.engineSize ? `${vehicle.engineSize}L · ${vehicle.horsepower}hp` : '—'} />
            <DetailRow label="Transmission" value={vehicle.transmission} />
            <DetailRow label="Color" value={vehicle.color || '—'} />
            <DetailRow label="VIN" value={vehicle.vin || '—'} mono />
            <DetailRow label="Purchased" value={vehicle.purchaseDate ? `${formatDate(vehicle.purchaseDate, dateFormat)} · ${formatCurrency(vehicle.purchasePrice, currency)}` : '—'} />
            <DetailRow label="Mileage at purchase" value={vehicle.mileageAtPurchase ? formatMileage(vehicle.mileageAtPurchase, units) : '—'} />
            {vehicle.notes && <DetailRow label="Notes" value={vehicle.notes} />}
          </Card>
        </section>
      </div>

      {/* Overdue reminders */}
      {overdue.length > 0 && (
        <section>
          <SectionHeader title="Needs attention" subtitle="Overdue reminders for this vehicle" />
          <Card className="divide-y divide-surface-border overflow-hidden">
            {overdue.map((r) => {
              const info = computeReminder(r, vehicle.currentMileage)
              return (
                <Link key={r.id} to={`/garage/${vehicle.id}?tab=reminders`} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-surface-muted transition-colors">
                  <div className="h-10 w-10 rounded-xl bg-danger/10 text-danger flex items-center justify-center shrink-0"><CalendarClock className="h-5 w-5" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-ink truncate">{r.title}</div>
                    <div className="text-xs text-danger mt-0.5">{info.status === 'overdue' ? 'Overdue' : ''}{info.dueDate ? ` · was due ${formatDate(info.dueDate, dateFormat)}` : ''}</div>
                  </div>
                  <Badge tone="danger">Overdue</Badge>
                </Link>
              )
            })}
          </Card>
        </section>
      )}

      {/* Fuel summary */}
      <section>
        <SectionHeader title="Fuel & expenses summary" action={<Link to={`/garage/${vehicle.id}?tab=fuel`} className="text-sm font-semibold text-accent hover:underline flex items-center gap-1">Open <ArrowRight className="h-3.5 w-3.5" /></Link>} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <StatCard label="Fuel spend" value={formatCurrency(totalFuel, currency)} icon={Fuel} />
          <StatCard label="Expenses" value={formatCurrency(totalExpenses, currency)} icon={TrendingUp} />
          <StatCard label="Fuel logs" value={String(fuelLogs.length)} icon={Fuel} />
        </div>
      </section>

      {/* Odometer history */}
      <section>
        <SectionHeader
          title="Odometer"
          subtitle="Manual readings — the odometer also auto-updates from services and fuel logs"
          action={
            <Button variant="outline" size="sm" onClick={() => setOdometerOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Update odometer
            </Button>
          }
        />
        {odometerReadings.length === 0 ? (
          <Card className="p-6"><EmptyState icon={Gauge} title="No readings yet" message="Update the odometer to record a reading." /></Card>
        ) : (
          <Card className="divide-y divide-surface-border overflow-hidden">
            {odometerReadings.slice(0, 6).map((o) => (
              <div key={o.id} className="flex items-center gap-3 px-4 sm:px-5 py-3 group">
                <div className="h-9 w-9 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0"><Gauge className="h-4 w-4" /></div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-ink tabular">{formatMileage(o.mileage, units)}</div>
                  <div className="text-xs text-ink-muted mt-0.5 truncate">{formatDate(o.date, dateFormat)}{o.note && <> · {o.note}</>}</div>
                </div>
                <button
                  onClick={() => { deleteOdometerReading(o.id); pushToast('Reading removed', 'info') }}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors"
                  aria-label="Delete reading"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </Card>
        )}
      </section>

      <OdometerFormModal open={odometerOpen} onClose={() => setOdometerOpen(false)} vehicleId={vehicle.id} />
    </div>
  )
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint shrink-0">{label}</span>
      <span className={cn('text-sm text-ink text-right truncate', mono && 'font-mono text-xs')}>{value}</span>
    </div>
  )
}
