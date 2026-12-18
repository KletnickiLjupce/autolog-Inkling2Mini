import { useMemo, useState } from 'react'
import { Plus, Fuel, TrendingUp, Pencil, Trash2, DollarSign, AlertCircle } from 'lucide-react'
import type { Vehicle, FuelLog, Expense } from '@/types'
import { useApp } from '@/store/AppContext'
import { EXPENSE_TYPES } from '@/types'
import { formatCurrency, formatDate, formatMileage, monthKey, monthLabel } from '@/lib/format'
import { Card, Button, Badge, EmptyState, ConfirmDialog, StatCard, SectionHeader } from '@/components/ui'
import { FuelLogFormModal, ExpenseFormModal } from '@/components/modals'
import { cn } from '@/lib/utils'

function consumptionBetween(logs: FuelLog[]): { date: string; consumption: number; distanceKm: number }[] {
  const full = [...logs].filter((l) => l.fullTank).sort((a, b) => a.date.localeCompare(b.date))
  const out: { date: string; consumption: number; distanceKm: number }[] = []
  for (let i = 1; i < full.length; i++) {
    const prev = full[i - 1]
    const cur = full[i]
    const distanceKm = cur.mileage - prev.mileage
    if (distanceKm <= 0) continue
    const consumption = (cur.liters / distanceKm) * 100
    out.push({ date: cur.date, consumption, distanceKm })
  }
  return out
}

export default function FuelTab({ vehicle }: { vehicle: Vehicle }) {
  const { data, deleteFuelLog, deleteExpense, pushToast } = useApp()
  const { currency, units, dateFormat } = data
  const isElectric = vehicle.fuelType === 'electric'

  const [showFuel, setShowFuel] = useState(false)
  const [showExpense, setShowExpense] = useState(false)
  const [editingFuel, setEditingFuel] = useState<FuelLog | null>(null)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [confirmFuel, setConfirmFuel] = useState<FuelLog | null>(null)
  const [confirmExpense, setConfirmExpense] = useState<Expense | null>(null)

  const fuelLogs = useMemo(() => data.fuelLogs.filter((f) => f.vehicleId === vehicle.id).sort((a, b) => b.date.localeCompare(a.date)), [data.fuelLogs, vehicle.id])
  const expenses = useMemo(() => data.expenses.filter((e) => e.vehicleId === vehicle.id).sort((a, b) => b.date.localeCompare(a.date)), [data.expenses, vehicle.id])

  const totalFuel = fuelLogs.reduce((s, f) => s + f.total, 0)
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0)
  const consumption = consumptionBetween(fuelLogs)
  const avgConsumption = consumption.length ? consumption.reduce((s, c) => s + c.consumption, 0) / consumption.length : null

  // Monthly fuel spend
  const monthlyFuel = useMemo(() => {
    const map = new Map<string, number>()
    for (const f of fuelLogs) map.set(monthKey(f.date), (map.get(monthKey(f.date)) ?? 0) + f.total)
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [fuelLogs])

  const handleDeleteFuel = (f: FuelLog) => { deleteFuelLog(f.id); setConfirmFuel(null); pushToast('Fuel log deleted', 'info') }
  const handleDeleteExpense = (e: Expense) => { deleteExpense(e.id); setConfirmExpense(null); pushToast('Expense deleted', 'info') }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Fuel spend" value={formatCurrency(totalFuel, currency)} icon={Fuel} accent />
        <StatCard label="Avg consumption" value={avgConsumption ? `${avgConsumption.toFixed(1)} L/100km` : '—'} hint={isElectric ? 'kWh shown' : 'Between full tanks'} icon={TrendingUp} />
        <StatCard label="Expenses" value={formatCurrency(totalExpenses, currency)} icon={DollarSign} hint={`${expenses.length} entries`} />
        <StatCard label="Fuel logs" value={String(fuelLogs.length)} icon={Fuel} hint={`${fuelLogs.filter((f) => f.fullTank).length} full tanks`} />
      </div>

      {/* Fuel logs */}
      <section>
        <SectionHeader title="Fuel log" action={<Button size="sm" onClick={() => { setEditingFuel(null); setShowFuel(true) }}><Plus className="h-4 w-4" /> Add fuel</Button>} />
        {fuelLogs.length === 0 ? (
          <Card className="p-6"><EmptyState icon={Fuel} title="No fuel logged" message="Log fuel-ups to track consumption." action={<Button onClick={() => { setEditingFuel(null); setShowFuel(true) }}>Add fuel log</Button>} /></Card>
        ) : (
          <div className="space-y-2.5">
            {fuelLogs.map((f) => (
              <Card key={f.id} className="p-3.5 sm:p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0"><Fuel className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-ink">{formatDate(f.date, dateFormat)}</span>
                    {f.fullTank ? <Badge tone="ok" className="text-[10px]">Full</Badge> : <Badge tone="muted" className="text-[10px]">Partial</Badge>}
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    {f.liters.toFixed(1)} {isElectric ? 'kWh' : 'L'} · {formatMileage(f.mileage, units)}
                    {f.station && <span> · {f.station}</span>}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold text-ink tabular">{formatCurrency(f.total, currency)}</div>
                  <div className="text-[10px] text-ink-faint tabular">{formatCurrency(f.pricePerUnit, currency)}/{isElectric ? 'kWh' : 'L'}</div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button onClick={() => { setEditingFuel(f); setShowFuel(true) }} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-ink hover:bg-surface-muted transition-colors" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => setConfirmFuel(f)} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Consumption history */}
      {consumption.length > 0 && (
        <section>
          <SectionHeader title="Consumption trend" subtitle="Between full tanks" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {consumption.slice(-8).map((c, i) => (
              <div key={i} className="bg-surface-raised border border-surface-border rounded-xl p-3 text-center">
                <div className="text-lg font-extrabold text-accent tabular">{c.consumption.toFixed(1)}</div>
                <div className="text-[10px] text-ink-faint uppercase tracking-wider font-bold">L/100km</div>
                <div className="text-[10px] text-ink-faint mt-1">{formatDate(c.date, dateFormat)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Monthly fuel spend */}
      {monthlyFuel.length > 1 && (
        <section>
          <SectionHeader title="Monthly fuel spend" />
          <Card className="p-4 sm:p-5">
            <div className="space-y-2.5">
              {monthlyFuel.slice(-6).map(([key, total]) => {
                const max = Math.max(...monthlyFuel.map(([, v]) => v))
                const pct = max > 0 ? (total / max) * 100 : 0
                return (
                  <div key={key} className="flex items-center gap-3">
                    <span className="text-xs text-ink-muted w-20 shrink-0">{monthLabel(key)}</span>
                    <div className="flex-1 h-2 bg-surface-muted rounded-full overflow-hidden">
                      <div className="h-full bg-sky-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs font-bold text-ink tabular w-20 text-right">{formatCurrency(total, currency)}</span>
                  </div>
                )
              })}
            </div>
          </Card>
        </section>
      )}

      {/* Expenses */}
      <section>
        <SectionHeader title="Expenses" action={<Button size="sm" onClick={() => { setEditingExpense(null); setShowExpense(true) }}><Plus className="h-4 w-4" /> Add expense</Button>} />
        {expenses.length === 0 ? (
          <Card className="p-6"><EmptyState icon={DollarSign} title="No expenses logged" message="Track insurance, taxes, tolls and more." action={<Button onClick={() => { setEditingExpense(null); setShowExpense(true) }}>Add expense</Button>} /></Card>
        ) : (
          <div className="space-y-2.5">
            {expenses.map((e) => (
              <Card key={e.id} className="p-3.5 sm:p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center shrink-0"><DollarSign className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{EXPENSE_TYPES.find((t) => t.value === e.type)?.label ?? e.type}</span>
                    <Badge tone="muted" className="text-[10px]">{formatDate(e.date, dateFormat)}</Badge>
                  </div>
                  {e.note && <div className="text-xs text-ink-muted mt-0.5 truncate">{e.note}</div>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-base font-extrabold text-ink tabular">{formatCurrency(e.amount, currency)}</span>
                  <button onClick={() => { setEditingExpense(e); setShowExpense(true) }} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-ink hover:bg-surface-muted transition-colors" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => setConfirmExpense(e)} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Modals */}
      <FuelLogFormModal open={showFuel} onClose={() => { setShowFuel(false); setEditingFuel(null) }} vehicleId={vehicle.id} existing={editingFuel} />
      <ExpenseFormModal open={showExpense} onClose={() => { setShowExpense(false); setEditingExpense(null) }} vehicleId={vehicle.id} existing={editingExpense} />
      <ConfirmDialog open={!!confirmFuel} onClose={() => setConfirmFuel(null)} onConfirm={() => confirmFuel && handleDeleteFuel(confirmFuel)} title="Delete fuel log?" message={`This permanently deletes the ${formatDate(confirmFuel?.date ?? '', dateFormat)} fuel log. This cannot be undone.`} confirmLabel="Delete" />
      <ConfirmDialog open={!!confirmExpense} onClose={() => setConfirmExpense(null)} onConfirm={() => confirmExpense && handleDeleteExpense(confirmExpense)} title="Delete expense?" message={`This permanently deletes this expense. This cannot be undone.`} confirmLabel="Delete" />
    </div>
  )
}
