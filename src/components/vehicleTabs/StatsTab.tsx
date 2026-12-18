import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
} from 'recharts'
import type { Vehicle } from '@/types'
import { useApp } from '@/store/AppContext'
import { serviceTypeLabel, EXPENSE_TYPES, SERVICE_TYPES } from '@/types'
import { formatCurrency, formatDate, formatMileage, monthKey, monthLabel } from '@/lib/format'
import { Card, StatCard, SectionHeader, Select, EmptyState } from '@/components/ui'
import { BarChart3 } from 'lucide-react'
import { cn } from '@/lib/utils'

const COLORS = ['#f5b73c', '#38bdf8', '#a78bfa', '#34d399', '#fb7185', '#fbbf24', '#60a5fa', '#f472b6']

export default function StatsTab({ vehicle }: { vehicle: Vehicle }) {
  const { data } = useApp()
  const { currency, units, dateFormat } = data

  const [range, setRange] = useState<'all' | '12m' | '6m' | '3m'>('all')

  const cutoff = useMemo(() => {
    const now = new Date()
    if (range === '12m') return new Date(now.getFullYear(), now.getMonth() - 12, 1)
    if (range === '6m') return new Date(now.getFullYear(), now.getMonth() - 6, 1)
    if (range === '3m') return new Date(now.getFullYear(), now.getMonth() - 3, 1)
    return new Date(0)
  }, [range])

  const records = useMemo(() => data.serviceRecords.filter((r) => r.vehicleId === vehicle.id && new Date(r.date) >= cutoff), [data.serviceRecords, vehicle.id, cutoff])
  const fuelLogs = useMemo(() => data.fuelLogs.filter((f) => f.vehicleId === vehicle.id && new Date(f.date) >= cutoff), [data.fuelLogs, vehicle.id, cutoff])
  const expenses = useMemo(() => data.expenses.filter((e) => e.vehicleId === vehicle.id && new Date(e.date) >= cutoff), [data.expenses, vehicle.id, cutoff])

  const totalCost = records.reduce((s, r) => s + r.total, 0) + fuelLogs.reduce((s, f) => s + f.total, 0) + expenses.reduce((s, e) => s + e.amount, 0)
  const totalServices = records.reduce((s, r) => s + r.total, 0)
  const totalFuel = fuelLogs.reduce((s, f) => s + f.total, 0)
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0)

  // Spending by category (donut)
  const byCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of records) {
      for (const t of r.types) {
        const label = serviceTypeLabel(t)
        map.set(label, (map.get(label) ?? 0) + r.total / Math.max(1, r.types.length))
      }
    }
    if (totalFuel > 0) map.set('Fuel', (map.get('Fuel') ?? 0) + totalFuel)
    for (const e of expenses) {
      const label = EXPENSE_TYPES.find((t) => t.value === e.type)?.label ?? e.type
      map.set(label, (map.get(label) ?? 0) + e.amount)
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [records, fuelLogs, expenses, totalFuel])

  // Monthly spending (bar)
  const monthly = useMemo(() => {
    const map = new Map<string, number>()
    const add = (date: string, amount: number) => {
      const key = monthKey(date)
      map.set(key, (map.get(key) ?? 0) + amount)
    }
    for (const r of records) add(r.date, r.total)
    for (const f of fuelLogs) add(f.date, f.total)
    for (const e of expenses) add(e.date, e.amount)
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])).slice(-12).map(([key, value]) => ({ key, label: monthLabel(key), value }))
  }, [records, fuelLogs, expenses])

  // Consumption over time (line)
  const consumption = useMemo(() => {
    const full = [...fuelLogs].filter((f) => f.fullTank).sort((a, b) => a.date.localeCompare(b.date))
    const out: { label: string; consumption: number }[] = []
    for (let i = 1; i < full.length; i++) {
      const prev = full[i - 1]
      const cur = full[i]
      const distanceKm = cur.mileage - prev.mileage
      if (distanceKm <= 0) continue
      out.push({ label: monthLabel(monthKey(cur.date)), consumption: (cur.liters / distanceKm) * 100 })
    }
    return out
  }, [fuelLogs])

  // Mileage per month (bar)
  const mileageMonthly = useMemo(() => {
    const points = [
      ...records.map((r) => ({ date: r.date, mileage: r.mileage })),
      ...fuelLogs.map((f) => ({ date: f.date, mileage: f.mileage })),
    ].sort((a, b) => a.date.localeCompare(b.date))
    const map = new Map<string, number>()
    for (let i = 1; i < points.length; i++) {
      const key = monthKey(points[i].date)
      const diff = points[i].mileage - points[i - 1].mileage
      if (diff > 0) map.set(key, (map.get(key) ?? 0) + diff)
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])).slice(-12).map(([key, value]) => ({ key, label: monthLabel(key), value: units === 'mi' ? value * 0.621371 : value }))
  }, [records, fuelLogs, units])

  const kmDriven = Math.max(0, vehicle.currentMileage - vehicle.mileageAtPurchase)
  const costPerKm = kmDriven > 0 ? totalCost / kmDriven : 0

  const isDark = true
  const axisColor = 'rgb(var(--ink-faint))'
  const gridColor = 'rgb(var(--border))'

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SectionHeader title="Statistics" subtitle={`${vehicle.year} ${vehicle.make} ${vehicle.model}`} />
        <Select value={range} onChange={(e) => setRange(e.target.value as never)} className="w-40">
          <option value="all">All time</option>
          <option value="12m">Last 12 months</option>
          <option value="6m">Last 6 months</option>
          <option value="3m">Last 3 months</option>
        </Select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total cost" value={formatCurrency(totalCost, currency)} icon={BarChart3} accent />
        <StatCard label="Cost per km" value={formatCurrency(costPerKm, currency)} hint={`over ${formatMileage(kmDriven, units)}`} icon={ArrowRight} />
        <StatCard label="Services" value={String(records.length)} icon={BarChart3} hint={formatCurrency(totalServices, currency)} />
        <StatCard label="Fuel + expenses" value={formatCurrency(totalFuel + totalExpenses, currency)} icon={BarChart3} />
      </div>

      {records.length + fuelLogs.length + expenses.length === 0 ? (
        <Card className="p-6"><EmptyState icon={BarChart3} title="No data yet" message="Add services, fuel logs or expenses to see statistics." /></Card>
      ) : (
        <>
          <div className="grid lg:grid-cols-2 gap-5">
            {/* Donut */}
            <Card className="p-5">
              <h3 className="text-sm font-bold text-ink mb-4">Spending by category</h3>
              {byCategory.length === 0 ? (
                <p className="text-xs text-ink-faint text-center py-8">No spending in this range</p>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <ResponsiveContainer width="100%" height={180} className="sm:w-48">
                    <PieChart>
                      <Pie data={byCategory.slice(0, 6)} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3} strokeWidth={0}>
                        {byCategory.slice(0, 6).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 w-full space-y-1.5">
                    {byCategory.slice(0, 6).map((d, i) => (
                      <div key={d.name} className="flex items-center gap-2 text-xs">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="text-ink-muted flex-1 truncate">{d.name}</span>
                        <span className="font-bold text-ink tabular">{formatCurrency(d.value, currency)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            {/* Monthly spending bar */}
            <Card className="p-5">
              <h3 className="text-sm font-bold text-ink mb-4">Monthly spending</h3>
              {monthly.length === 0 ? (
                <p className="text-xs text-ink-faint text-center py-8">No spending in this range</p>
              ) : (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={monthly} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} interval={Math.max(0, Math.floor(monthly.length / 4) - 1)} />
                    <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgb(var(--surface-muted))' }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#f5b73c" maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            {/* Consumption line */}
            <Card className="p-5">
              <h3 className="text-sm font-bold text-ink mb-4">Fuel consumption trend</h3>
              {consumption.length === 0 ? (
                <p className="text-xs text-ink-faint text-center py-8">Need at least 2 full-tank fill-ups to show consumption</p>
              ) : (
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={consumption} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={['auto', 'auto']} tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="consumption" stroke="#38bdf8" strokeWidth={2.5} dot={{ fill: '#38bdf8', r: 3 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card>

            {/* Mileage per month */}
            <Card className="p-5">
              <h3 className="text-sm font-bold text-ink mb-4">Mileage driven per month</h3>
              {mileageMonthly.length === 0 ? (
                <p className="text-xs text-ink-faint text-center py-8">Not enough odometer data yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={mileageMonthly} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} interval={Math.max(0, Math.floor(mileageMonthly.length / 4) - 1)} />
                    <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgb(var(--surface-muted))' }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#34d399" maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; payload?: { label?: string } }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-raised border border-surface-border rounded-xl px-3 py-2 shadow-lift">
      {label && <div className="text-[10px] font-bold uppercase tracking-wider text-ink-faint mb-1">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="text-xs font-bold text-ink tabular">{p.name}: {typeof p.value === 'number' ? p.value.toFixed(p.value < 10 ? 1 : 0) : p.value}</div>
      ))}
    </div>
  )
}
