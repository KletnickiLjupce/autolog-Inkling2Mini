import { useMemo, useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Car, Plus, Archive, ArrowRight, Wrench, AlertTriangle, CheckCircle2, Clock, Search, Filter, Gauge, CalendarClock } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import { computeReminder } from '@/lib/reminders'
import { formatMileage } from '@/lib/format'
import type { Vehicle } from '@/types'
import { Card, Badge, Button, EmptyState, SectionHeader, Input, Select, Label, Modal, ConfirmDialog } from '@/components/ui'
import { cn } from '@/lib/utils'

export default function Garage() {
  const { data, archiveVehicle, unarchiveVehicle, deleteVehicle, pushToast } = useApp()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'archived'>('active')
  const [confirmArchive, setConfirmArchive] = useState<Vehicle | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Vehicle | null>(null)

  const activeVehicles = data.vehicles.filter((v) => !v.archived)
  const archivedVehicles = data.vehicles.filter((v) => v.archived)

  // Handle "new" param from the + FAB
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      navigate('/garage/new')
      setSearchParams({})
    }
  }, [searchParams, navigate, setSearchParams])

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    const base = filter === 'archived' ? archivedVehicles : activeVehicles
    return base.filter((v) => {
      if (!q) return true
      return [v.nickname, v.make, v.model, v.licensePlate, v.vin, String(v.year)].join(' ').toLowerCase().includes(q)
    })
  }, [filter, query, data.vehicles])

  const handleArchive = (v: Vehicle) => {
    archiveVehicle(v.id)
    setConfirmArchive(null)
    pushToast(`${v.nickname || v.make} archived`, 'info')
  }

  const handleUnarchive = (v: Vehicle) => {
    unarchiveVehicle(v.id)
    pushToast(`${v.nickname || v.make} restored`, 'success')
  }

  const handleDelete = (v: Vehicle) => {
    deleteVehicle(v.id)
    setConfirmDelete(null)
    pushToast(`${v.nickname || v.make} deleted`, 'info')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-sm text-ink-faint font-semibold uppercase tracking-wider mb-1">Garage</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">Your vehicles</h1>
          <p className="text-sm text-ink-muted mt-1">{activeVehicles.length} active · {archivedVehicles.length} archived</p>
        </div>
        <Button onClick={() => navigate('/garage/new')} className="shrink-0">
          <Plus className="h-4 w-4" /> Add vehicle
        </Button>
      </div>

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-ink-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input placeholder="Search by name, make, model or plate…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" />
        </div>
        <div className="flex gap-1 p-1 bg-surface-muted rounded-xl w-fit">
          {(['active', 'archived', 'all'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cn('px-4 h-9 rounded-lg text-xs font-semibold capitalize transition-colors', filter === f ? 'bg-surface-raised text-ink shadow-soft' : 'text-ink-faint hover:text-ink-muted')}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle cards */}
      {filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Car} title={query ? 'No vehicles match your search' : 'No vehicles yet'} message={query ? 'Try a different search.' : 'Add your first vehicle to start tracking its service history.'} action={!query && <Button onClick={() => navigate('/garage/new')}>Add your first car</Button>} />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((v) => {
            const reminders = data.reminders.filter((r) => r.vehicleId === v.id)
            const records = data.serviceRecords.filter((r) => r.vehicleId === v.id)
            const fuelCount = data.fuelLogs.filter((f) => f.vehicleId === v.id).length
            const overdue = reminders.filter((r) => computeReminder(r, v.currentMileage).status === 'overdue').length
            const dueSoon = reminders.filter((r) => computeReminder(r, v.currentMileage).status === 'due-soon').length
            const totalSpent = records.reduce((s, r) => s + r.total, 0) + data.fuelLogs.filter((f) => f.vehicleId === v.id).reduce((s, f) => s + f.total, 0) + data.expenses.filter((e) => e.vehicleId === v.id).reduce((s, e) => s + e.amount, 0)
            return (
              <Card key={v.id} className="overflow-hidden hover:shadow-lift transition-all">
                <Link to={`/garage/${v.id}`} className="block">
                  <div className="h-36 bg-gradient-to-br from-surface-muted to-surface-raised relative flex items-center justify-center overflow-hidden border-b border-surface-border">
                    {v.photoDataUrl ? (
                      <img src={v.photoDataUrl} alt={v.nickname} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center text-ink-faint">
                        <Car className="h-14 w-14" />
                        <span className="text-[10px] uppercase tracking-widest font-bold mt-2">No photo</span>
                      </div>
                    )}
                    {v.archived && (
                      <div className="absolute top-3 left-3">
                        <Badge tone="muted"><Archive className="h-3 w-3" /> Archived</Badge>
                      </div>
                    )}
                    <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
                      {overdue > 0 && <Badge tone="danger"><AlertTriangle className="h-3 w-3" /> {overdue} overdue</Badge>}
                      {dueSoon > 0 && <Badge tone="warn"><Clock className="h-3 w-3" /> {dueSoon} soon</Badge>}
                      {overdue === 0 && dueSoon === 0 && <Badge tone="ok"><CheckCircle2 className="h-3 w-3" /> All clear</Badge>}
                    </div>
                  </div>
                  <div className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg font-extrabold text-ink truncate">{v.nickname || `${v.make} ${v.model}`}</h3>
                        <p className="text-xs text-ink-muted mt-0.5">{v.year} {v.make} {v.model} {v.trim && `· ${v.trim}`}</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-ink-faint shrink-0 mt-1" />
                    </div>

                    <div className="flex items-center gap-4 mt-3 text-xs text-ink-muted">
                      <span className="flex items-center gap-1.5"><Gauge className="h-3.5 w-3.5 text-ink-faint" /> {formatMileage(v.currentMileage, data.units)}</span>
                      <span className="flex items-center gap-1.5"><Wrench className="h-3.5 w-3.5 text-ink-faint" /> {records.length} records</span>
                      {fuelCount > 0 && <span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5 text-ink-faint" /> {fuelCount} fuel</span>}
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-surface-border">
                      <span className="text-xs text-ink-faint">Plate · {v.licensePlate || '—'}</span>
                      <span className="text-xs font-bold text-ink tabular">{v.vin ? 'VIN ✓' : 'No VIN'}</span>
                    </div>
                  </div>
                </Link>

                <div className="px-4 sm:px-5 pb-4 flex items-center gap-2 border-t border-surface-border pt-3">
                  <Button variant="ghost" size="sm" onClick={() => navigate(`/garage/${v.id}`)} className="flex-1">Details</Button>
                  <Button variant="outline" size="sm" onClick={() => navigate(`/garage/${v.id}/edit`)}>Edit</Button>
                  {v.archived ? (
                    <Button variant="secondary" size="sm" onClick={() => handleUnarchive(v)}>Restore</Button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => setConfirmArchive(v)} className="text-ink-faint"><Archive className="h-3.5 w-3.5" /> Archive</Button>
                  )}
                  <button onClick={() => setConfirmDelete(v)} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors" title="Delete vehicle">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Confirm dialogs */}
      <ConfirmDialog open={!!confirmArchive} onClose={() => setConfirmArchive(null)} onConfirm={() => confirmArchive && handleArchive(confirmArchive)} title="Archive vehicle?" message={`"${confirmArchive?.nickname || confirmArchive?.make}" will be archived. Its history will be kept and can be restored at any time.`} confirmLabel="Archive" tone="primary" />
      <ConfirmDialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => confirmDelete && handleDelete(confirmDelete)} title="Delete vehicle?" message={`This permanently deletes "${confirmDelete?.nickname || confirmDelete?.make}" and ALL its service records, reminders, documents, fuel and expenses. This cannot be undone.`} confirmLabel="Delete forever" />
    </div>
  )
}
