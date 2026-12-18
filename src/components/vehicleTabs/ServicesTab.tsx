import { useMemo, useState } from 'react'
import { Plus, Wrench, Search, Pencil, Trash2, Paperclip, ChevronDown, ChevronUp, X } from 'lucide-react'
import type { Vehicle, ServiceRecord } from '@/types'
import { useApp } from '@/store/AppContext'
import { SERVICE_TYPES, serviceTypeLabel } from '@/types'
import { formatCurrency, formatDate, formatMileage, formatBytes } from '@/lib/format'
import { Card, Button, Input, Badge, EmptyState, ConfirmDialog, SectionHeader } from '@/components/ui'
import ServiceFormModal from '@/components/ServiceFormModal'
import { cn } from '@/lib/utils'

export default function ServicesTab({ vehicle }: { vehicle: Vehicle }) {
  const { data, updateServiceRecord, deleteServiceRecord, pushToast } = useApp()
  const { currency, units, dateFormat } = data
  const currencySymbol = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(0).replace(/[\d.,]/g, '').replace(/\s+/g, '').trim() || currency

  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [workshopFilter, setWorkshopFilter] = useState<string>('')
  const [costFilter, setCostFilter] = useState<'all' | 'under100' | 'under500' | 'over500'>('all')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ServiceRecord | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<ServiceRecord | null>(null)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const records = useMemo(() => {
    let list = data.serviceRecords.filter((r) => r.vehicleId === vehicle.id)
    if (typeFilter) list = list.filter((r) => r.types.includes(typeFilter as never))
    if (workshopFilter) list = list.filter((r) => r.workshopId === workshopFilter)
    if (costFilter === 'under100') list = list.filter((r) => r.total < 100)
    if (costFilter === 'under500') list = list.filter((r) => r.total >= 100 && r.total < 500)
    if (costFilter === 'over500') list = list.filter((r) => r.total >= 500)
    if (query) {
      const q = query.toLowerCase()
      list = list.filter((r) => [r.workshop, r.notes, r.types.map(serviceTypeLabel).join(' ')].join(' ').toLowerCase().includes(q))
    }
    return list.sort((a, b) => b.date.localeCompare(a.date))
  }, [data.serviceRecords, vehicle.id, query, typeFilter, workshopFilter, costFilter])

  const workshops = useMemo(() => {
    const ids = new Set(records.map((r) => r.workshopId).filter(Boolean))
    return data.workshops.filter((w) => ids.has(w.id))
  }, [records, data.workshops])

  // Group by year
  const byYear = useMemo(() => {
    const groups = new Map<string, ServiceRecord[]>()
    for (const r of records) {
      const year = r.date.slice(0, 4)
      if (!groups.has(year)) groups.set(year, [])
      groups.get(year)!.push(r)
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [records])

  const toggleExpanded = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleDelete = (r: ServiceRecord) => {
    deleteServiceRecord(r.id)
    setConfirmDelete(null)
    pushToast('Service record deleted', 'info')
  }

  const hasFilters = query || typeFilter || workshopFilter || costFilter !== 'all'

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-ink-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input placeholder="Search services, workshops, notes…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" />
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }}>
          <Plus className="h-4 w-4" /> Add service
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-9 px-3 rounded-xl bg-surface-muted border border-surface-border text-xs font-semibold text-ink outline-none">
          <option value="">All types</option>
          {SERVICE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select value={workshopFilter} onChange={(e) => setWorkshopFilter(e.target.value)} className="h-9 px-3 rounded-xl bg-surface-muted border border-surface-border text-xs font-semibold text-ink outline-none">
          <option value="">All workshops</option>
          {workshops.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select value={costFilter} onChange={(e) => setCostFilter(e.target.value as never)} className="h-9 px-3 rounded-xl bg-surface-muted border border-surface-border text-xs font-semibold text-ink outline-none">
          <option value="all">All costs</option>
          <option value="under100">Under {currencySymbol}100</option>
          <option value="under500">{currencySymbol}100 – {currencySymbol}500</option>
          <option value="over500">Over {currencySymbol}500</option>
        </select>
        {hasFilters && (
          <button onClick={() => { setQuery(''); setTypeFilter(''); setWorkshopFilter(''); setCostFilter('all') }} className="h-9 px-3 rounded-xl text-xs font-semibold text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors flex items-center gap-1.5">
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Timeline */}
      {byYear.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Wrench} title={hasFilters ? 'No matching services' : 'No services logged yet'} message={hasFilters ? 'Try adjusting the filters.' : 'Log your first service to start the book.'} action={!hasFilters && <Button onClick={() => { setEditing(null); setShowForm(true) }}><Plus className="h-4 w-4" /> Add service</Button>} />
        </Card>
      ) : (
        <div className="space-y-6">
          {byYear.map(([year, yearRecords]) => (
            <div key={year}>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-sm font-extrabold text-ink tabular tracking-tight">{year}</span>
                <div className="flex-1 h-px bg-surface-border" />
                <span className="text-xs text-ink-faint">{yearRecords.length} {yearRecords.length === 1 ? 'record' : 'records'}</span>
              </div>
              <div className="space-y-2.5">
                {yearRecords.map((r) => {
                  const isOpen = expanded.has(r.id)
                  return (
                    <Card key={r.id} className="overflow-hidden">
                      <button onClick={() => toggleExpanded(r.id)} className="w-full text-left p-4 sm:p-5 hover:bg-surface-muted/50 transition-colors">
                        <div className="flex items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {r.types.map((t) => (
                                <Badge key={t} tone="accent" className="text-[10px]">{serviceTypeLabel(t)}</Badge>
                              ))}
                              {r.diy && <Badge tone="muted" className="text-[10px]">DIY</Badge>}
                            </div>
                            <div className="flex items-center gap-3 mt-2 text-xs text-ink-muted">
                              <span className="font-semibold text-ink">{formatDate(r.date, dateFormat)}</span>
                              <span className="tabular">{formatMileage(r.mileage, units)}</span>
                              {r.workshop && <span className="truncate">· {r.workshop}</span>}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span className="text-lg font-extrabold text-ink tabular">{formatCurrency(r.total, currency)}</span>
                            <span className="text-ink-faint">{isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</span>
                          </div>
                        </div>
                      </button>
                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-4 pt-0 border-t border-surface-border animate-fade-in">
                          <div className="pt-4 grid sm:grid-cols-2 gap-4">
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint mb-2">Parts</div>
                              {r.parts.length === 0 ? (
                                <p className="text-xs text-ink-faint">No parts used</p>
                              ) : (
                                <div className="space-y-1.5">
                                  {r.parts.map((p) => (
                                    <div key={p.id} className="flex items-center justify-between gap-3 text-xs">
                                      <div className="min-w-0">
                                        <span className="font-semibold text-ink">{p.name}</span>
                                        {p.brand && <span className="text-ink-faint"> · {p.brand}</span>}
                                        {p.partNumber && <span className="text-ink-faint font-mono"> · {p.partNumber}</span>}
                                      </div>
                                      <span className="text-ink-muted tabular shrink-0">{p.qty}× {formatCurrency(p.unitPrice, currency)}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint mb-2">Costs</div>
                              <div className="space-y-1 text-xs">
                                <div className="flex justify-between"><span className="text-ink-muted">Labor</span><span className="text-ink tabular">{formatCurrency(r.laborCost, currency)}</span></div>
                                <div className="flex justify-between"><span className="text-ink-muted">Parts</span><span className="text-ink tabular">{formatCurrency(r.partsCost, currency)}</span></div>
                                <div className="flex justify-between pt-1 border-t border-surface-border"><span className="font-bold text-ink">Total</span><span className="font-extrabold text-accent tabular">{formatCurrency(r.total, currency)}</span></div>
                              </div>
                            </div>
                          </div>
                          {r.notes && (
                            <div className="mt-3">
                              <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint mb-1">Notes</div>
                              <p className="text-xs text-ink-muted leading-relaxed">{r.notes}</p>
                            </div>
                          )}
                          {r.attachments.length > 0 && (
                            <div className="mt-3">
                              <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint mb-1.5">Attachments</div>
                              <div className="flex flex-wrap gap-2">
                                {r.attachments.map((a) => (
                                  <a key={a.id} href={a.dataUrl ?? '#'} target={a.dataUrl ? '_blank' : undefined} rel="noreferrer" className={cn('flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-surface-border bg-surface-muted text-xs text-ink-muted', !a.dataUrl && 'cursor-default opacity-70')}>
                                    <Paperclip className="h-3 w-3 text-accent" /> {a.name} <span className="text-ink-faint">{formatBytes(a.size)}</span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-surface-border">
                            <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); setEditing(r); setShowForm(true) }}>
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </Button>
                            <Button variant="danger" size="sm" onClick={(e) => { e.stopPropagation(); setConfirmDelete(r) }}>
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </Button>
                            <span className="ml-auto text-[10px] text-ink-faint">{r.diy ? 'DIY' : r.workshop || '—'}</span>
                          </div>
                        </div>
                      )}
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary footer */}
      {records.length > 0 && (
        <div className="flex items-center justify-between text-xs text-ink-muted pt-2">
          <span>{records.length} {records.length === 1 ? 'record' : 'records'}</span>
          <span>Total <span className="font-bold text-ink tabular">{formatCurrency(records.reduce((s, r) => s + r.total, 0), currency)}</span></span>
        </div>
      )}

      {/* Modals */}
      <ServiceFormModal open={showForm} onClose={() => { setShowForm(false); setEditing(null) }} vehicleId={vehicle.id} existing={editing} />
      <ConfirmDialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => confirmDelete && handleDelete(confirmDelete)} title="Delete service record?" message={`This permanently deletes the ${formatDate(confirmDelete?.date ?? '', dateFormat)} record (${formatCurrency(confirmDelete?.total ?? 0, currency)}). This cannot be undone.`} confirmLabel="Delete" />
    </div>
  )
}
