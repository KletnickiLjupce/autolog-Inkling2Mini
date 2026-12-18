import { useMemo, useState } from 'react'
import { Plus, CalendarClock, Pencil, Trash2, AlertTriangle, CheckCircle2, Clock } from 'lucide-react'
import type { Vehicle, Reminder } from '@/types'
import { useApp } from '@/store/AppContext'
import { computeReminder } from '@/lib/reminders'
import { formatDate, formatMileage } from '@/lib/format'
import { Card, Button, Badge, EmptyState, ConfirmDialog, Progress, SectionHeader } from '@/components/ui'
import { ReminderFormModal } from '@/components/modals'
import { cn } from '@/lib/utils'

export default function RemindersTab({ vehicle }: { vehicle: Vehicle }) {
  const { data, updateReminder, deleteReminder, pushToast } = useApp()
  const { units, dateFormat } = data

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Reminder | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Reminder | null>(null)

  const reminders = useMemo(
    () => data.reminders.filter((r) => r.vehicleId === vehicle.id).sort((a, b) => {
      const ai = computeReminder(a, vehicle.currentMileage)
      const bi = computeReminder(b, vehicle.currentMileage)
      const order = { overdue: 0, 'due-soon': 1, ok: 2 } as const
      return order[ai.status] - order[bi.status]
    }),
    [data.reminders, vehicle.id, vehicle.currentMileage]
  )

  const handleDelete = (r: Reminder) => {
    deleteReminder(r.id)
    setConfirmDelete(null)
    pushToast('Reminder deleted', 'info')
  }

  const overdue = reminders.filter((r) => computeReminder(r, vehicle.currentMileage).status === 'overdue').length
  const dueSoon = reminders.filter((r) => computeReminder(r, vehicle.currentMileage).status === 'due-soon').length

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 flex items-center gap-3">
          <Badge tone="danger" className="hidden sm:inline-flex"><AlertTriangle className="h-3 w-3" /> {overdue} overdue</Badge>
          <Badge tone="warn" className="hidden sm:inline-flex"><Clock className="h-3 w-3" /> {dueSoon} due soon</Badge>
          {overdue === 0 && dueSoon === 0 && <Badge tone="ok"><CheckCircle2 className="h-3 w-3" /> All clear</Badge>}
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }}><Plus className="h-4 w-4" /> Add reminder</Button>
      </div>

      {reminders.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={CalendarClock} title="No reminders yet" message="Set reminders by time, mileage or both." action={<Button onClick={() => { setEditing(null); setShowForm(true) }}>Add your first reminder</Button>} />
        </Card>
      ) : (
        <div className="space-y-3">
          {reminders.map((r) => {
            const info = computeReminder(r, vehicle.currentMileage)
            const tone = info.status === 'overdue' ? 'danger' : info.status === 'due-soon' ? 'warn' : 'ok'
            const progressTone = info.status === 'overdue' ? 'danger' : info.status === 'due-soon' ? 'warn' : 'ok'
            return (
              <Card key={r.id} className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className={cn('h-11 w-11 rounded-2xl flex items-center justify-center shrink-0', info.status === 'overdue' ? 'bg-danger/10 text-danger' : info.status === 'due-soon' ? 'bg-warn/10 text-warn' : 'bg-ok/10 text-ok')}>
                    {info.status === 'overdue' ? <AlertTriangle className="h-5 w-5" /> : info.status === 'due-soon' ? <Clock className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-bold text-ink">{r.title}</span>
                      {r.oneOff && <Badge tone="muted" className="text-[10px]">One-off</Badge>}
                      {r.serviceType && <Badge tone="accent" className="text-[10px]">Auto-resets</Badge>}
                    </div>
                    <div className="text-xs text-ink-muted mt-1">
                      {r.oneOff ? (
                        <>Due {info.dueDate ? formatDate(info.dueDate, dateFormat) : '—'}</>
                      ) : (
                        <>
                          {r.intervalKm ? `Every ${formatMileage(r.intervalKm, units)}` : ''}{r.intervalKm && r.intervalMonths ? ' or ' : ''}{r.intervalMonths ? `every ${r.intervalMonths} months` : ''}
                          {' · '}Last: {formatDate(r.lastDate, dateFormat)}{r.lastMileage > 0 ? ` · ${formatMileage(r.lastMileage, units)}` : ''}
                        </>
                      )}
                    </div>
                    {/* Progress */}
                    <div className="mt-2.5 flex items-center gap-3">
                      <Progress value={info.progress} tone={progressTone as never} className="flex-1" />
                      <span className="text-xs font-semibold text-ink-muted tabular shrink-0">
                        {info.status === 'overdue'
                          ? 'Overdue'
                          : info.effectiveKmLeft !== null
                            ? `${units === 'mi' ? Math.round(info.effectiveKmLeft * 0.621371).toLocaleString() + ' mi' : Math.round(info.effectiveKmLeft).toLocaleString() + ' km'} left`
                            : info.daysLeft !== null
                              ? `${info.daysLeft} days left`
                              : 'On track'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <Badge tone={tone as never}>{info.status === 'overdue' ? 'Overdue' : info.status === 'due-soon' ? 'Due soon' : 'OK'}</Badge>
                    <button onClick={() => { setEditing(r); setShowForm(true) }} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-ink hover:bg-surface-muted transition-colors" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                    <button onClick={() => setConfirmDelete(r)} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ReminderFormModal open={showForm} onClose={() => { setShowForm(false); setEditing(null) }} vehicleId={vehicle.id} existing={editing} />
      <ConfirmDialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => confirmDelete && handleDelete(confirmDelete)} title="Delete reminder?" message={`"${confirmDelete?.title}" will be deleted. This cannot be undone.`} confirmLabel="Delete" />
    </div>
  )
}
