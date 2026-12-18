import { useMemo, useRef, useState } from 'react'
import { Plus, Trash2, Paperclip, X, FileText, Image as ImageIcon } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import type { ServiceRecord, ServiceType, Part, Attachment } from '@/types'
import { SERVICE_TYPES, serviceTypeLabel } from '@/types'
import { uid, todayISO } from '@/lib/utils'
import { makeAttachment } from '@/lib/images'
import { formatCurrency, formatBytes } from '@/lib/format'
import { Modal, Button, Input, Textarea, Select, Field, Label, Badge } from '@/components/ui'
import { cn } from '@/lib/utils'

interface Props {
  open: boolean
  onClose: () => void
  vehicleId: string
  existing?: ServiceRecord | null
}

export default function ServiceFormModal({ open, onClose, vehicleId, existing }: Props) {
  const { data, addServiceRecord, updateServiceRecord, addWorkshop, pushToast } = useApp()
  const currency = data.currency

  const vehicle = data.vehicles.find((v) => v.id === vehicleId)

  const [date, setDate] = useState(existing?.date ?? todayISO())
  const [mileage, setMileage] = useState(String(existing?.mileage ?? vehicle?.currentMileage ?? ''))
  const [types, setTypes] = useState<ServiceType[]>(existing?.types ?? [])
  const [workshopId, setWorkshopId] = useState(existing?.workshopId ?? '')
  const [workshopName, setWorkshopName] = useState(existing?.workshop ?? '')
  const [labor, setLabor] = useState(existing?.laborCost ? String(existing.laborCost) : '')
  const [parts, setParts] = useState<Part[]>(existing?.parts ?? [])
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [diy, setDiy] = useState(existing?.diy ?? false)
  const [attachments, setAttachments] = useState<Attachment[]>(existing?.attachments ?? [])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Reset when opening with a different record
  const resetKey = existing?.id ?? 'new'
  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setDate(existing?.date ?? todayISO())
    setMileage(String(existing?.mileage ?? vehicle?.currentMileage ?? ''))
    setTypes(existing?.types ?? [])
    setWorkshopId(existing?.workshopId ?? '')
    setWorkshopName(existing?.workshop ?? '')
    setLabor(existing?.laborCost ? String(existing.laborCost) : '')
    setParts(existing?.parts ?? [])
    setNotes(existing?.notes ?? '')
    setDiy(existing?.diy ?? false)
    setAttachments(existing?.attachments ?? [])
    setErrors({})
  }

  const partsCost = useMemo(() => parts.reduce((s, p) => s + p.qty * p.unitPrice, 0), [parts])
  const total = useMemo(() => (Number(labor) || 0) + partsCost, [labor, partsCost])

  const toggleType = (t: ServiceType) => {
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
    setErrors((e) => { const n = { ...e }; delete n.types; return n })
  }

  const addPart = () => setParts((p) => [...p, { id: uid(), name: '', brand: '', partNumber: '', qty: 1, unitPrice: 0 }])
  const updatePart = (id: string, patch: Partial<Part>) => setParts((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  const removePart = (id: string) => setParts((p) => p.filter((x) => x.id !== id))

  const handleFiles = async (files: FileList | null) => {
    if (!files) return
    const newAttachments: Attachment[] = []
    for (const f of Array.from(files)) {
      const meta = await makeAttachment(f)
      newAttachments.push({ id: uid(), ...meta })
    }
    setAttachments((a) => [...a, ...newAttachments])
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!date) e.date = 'Date is required.'
    if (!mileage || Number(mileage) < 0) e.mileage = 'Enter a valid mileage.'
    if (types.length === 0) e.types = 'Select at least one service type.'
    if (labor && Number(labor) < 0) e.labor = 'Enter a valid labor cost.'
    for (const p of parts) {
      if (!p.name.trim()) e.parts = 'Every part needs a name.'
      if (p.qty <= 0) e.parts = 'Part quantity must be at least 1.'
      if (p.unitPrice < 0) e.parts = 'Unit price cannot be negative.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleWorkshopChange = (value: string) => {
    if (value === '__other') {
      setWorkshopId('')
      setWorkshopName('')
    } else if (value === '') {
      setWorkshopId('')
      setWorkshopName('')
    } else {
      setWorkshopId(value)
      const w = data.workshops.find((x) => x.id === value)
      setWorkshopName(w?.name ?? '')
    }
  }

  const handleSubmit = () => {
    if (!validate()) return
    setBusy(true)
    try {
      // If "Other" workshop with a name, save it as a new workshop
      let finalWorkshopId = workshopId || null
      let finalWorkshopName = workshopName.trim()
      if (!workshopId && workshopName.trim()) {
        const existingW = data.workshops.find((w) => w.name.toLowerCase() === workshopName.trim().toLowerCase())
        if (existingW) {
          finalWorkshopId = existingW.id
          finalWorkshopName = existingW.name
        } else {
          const w = addWorkshop({ name: workshopName.trim(), address: '', phone: '', email: '' })
          finalWorkshopId = w.id
          finalWorkshopName = w.name
        }
      }

      const payload = {
        vehicleId,
        date,
        mileage: Number(mileage),
        types,
        workshop: finalWorkshopName,
        workshopId: finalWorkshopId,
        parts: parts.map((p) => ({ ...p, name: p.name.trim(), brand: p.brand.trim(), partNumber: p.partNumber.trim() })),
        laborCost: labor ? Number(labor) : 0,
        notes: notes.trim(),
        diy,
        attachments,
      }

      if (existing) {
        updateServiceRecord(existing.id, payload)
        pushToast('Service record updated', 'success')
      } else {
        addServiceRecord(payload)
        pushToast('Service record added', 'success')
      }
      onClose()
    } finally {
      setBusy(false)
    }
  }

  const totalParts = partsCost

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit service' : 'Add service'} size="xl">
      <div className="space-y-5">
        {/* Date + mileage */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Date *">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
          </Field>
          <Field label={`Odometer (${data.units}) *`}>
            <Input type="number" placeholder="46800" value={mileage} onChange={(e) => setMileage(e.target.value)} error={errors.mileage} />
          </Field>
        </div>

        {/* Service types */}
        <div>
          <Label>Service types *</Label>
          <div className="flex flex-wrap gap-2">
            {SERVICE_TYPES.map((t) => {
              const active = types.includes(t.value)
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => toggleType(t.value)}
                  className={cn(
                    'px-3 py-1.5 rounded-full border text-xs font-semibold transition-all',
                    active ? 'bg-accent border-accent text-accent-foreground shadow-soft' : 'bg-surface-muted border-surface-border text-ink-muted hover:border-ink-faint hover:text-ink'
                  )}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
          {errors.types && <p className="mt-1.5 text-xs text-danger font-medium">{errors.types}</p>}
        </div>

        {/* Workshop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Workshop">
            <Select value={workshopId || (workshopName ? '__other' : '')} onChange={(e) => handleWorkshopChange(e.target.value)}>
              <option value="">— Not specified —</option>
              {data.workshops.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              <option value="__other">Other…</option>
            </Select>
          </Field>
          {(!workshopId) && (
            <Field label="Workshop name">
              <Input placeholder="AutoCare Munich" value={workshopName} onChange={(e) => setWorkshopName(e.target.value)} />
            </Field>
          )}
        </div>

        {/* Parts */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Label>Parts used</Label>
            <Button type="button" variant="ghost" size="sm" onClick={addPart}><Plus className="h-3.5 w-3.5" /> Add part</Button>
          </div>
          {parts.length === 0 ? (
            <p className="text-xs text-ink-faint py-3 text-center border border-dashed border-surface-border rounded-xl">No parts — just enter labor cost below</p>
          ) : (
            <div className="space-y-2.5">
              {parts.map((p, i) => (
                <div key={p.id} className="bg-surface-muted border border-surface-border rounded-xl p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-ink-faint w-6">{i + 1}</span>
                    <Input placeholder="Part name *" value={p.name} onChange={(e) => updatePart(p.id, { name: e.target.value })} className="h-9 text-sm" />
                    <button type="button" onClick={() => removePart(p.id)} className="h-9 w-9 rounded-lg flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 shrink-0" aria-label="Remove part">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Input placeholder="Brand" value={p.brand} onChange={(e) => updatePart(p.id, { brand: e.target.value })} className="h-9 text-xs" />
                    <Input placeholder="Part #" value={p.partNumber} onChange={(e) => updatePart(p.id, { partNumber: e.target.value })} className="h-9 text-xs" />
                    <Input type="number" min="1" placeholder="Qty" value={p.qty || ''} onChange={(e) => updatePart(p.id, { qty: Number(e.target.value) || 1 })} className="h-9 text-xs" />
                    <Input type="number" step="0.01" min="0" placeholder="Unit price" value={p.unitPrice || ''} onChange={(e) => updatePart(p.id, { unitPrice: Number(e.target.value) || 0 })} className="h-9 text-xs" />
                  </div>
                  <div className="text-right text-xs text-ink-muted tabular">{p.qty} × {formatCurrency(p.unitPrice, currency)} = <span className="font-bold text-ink">{formatCurrency(p.qty * p.unitPrice, currency)}</span></div>
                </div>
              ))}
            </div>
          )}
          {errors.parts && <p className="mt-1.5 text-xs text-danger font-medium">{errors.parts}</p>}
        </div>

        {/* Labor + DIY */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <Field label={`Labor cost (${currency})`}>
            <Input type="number" step="0.01" min="0" placeholder="0.00" value={labor} onChange={(e) => setLabor(e.target.value)} error={errors.labor} />
          </Field>
          <label className="flex items-center gap-3 cursor-pointer h-11 px-4 rounded-xl bg-surface-muted border border-surface-border hover:border-ink-faint transition-colors">
            <input type="checkbox" checked={diy} onChange={(e) => setDiy(e.target.checked)} className="h-4 w-4 rounded accent-[#f5b73c]" />
            <span className="text-sm font-semibold text-ink">Done by myself (DIY)</span>
          </label>
        </div>

        {/* Total */}
        <div className="flex items-center justify-between bg-accent/10 border border-accent/25 rounded-xl px-4 py-3">
          <div className="text-sm text-ink-muted">
            Parts <span className="text-ink font-bold tabular">{formatCurrency(totalParts, currency)}</span>
            {' + '}
            Labor <span className="text-ink font-bold tabular">{formatCurrency(Number(labor) || 0, currency)}</span>
          </div>
          <div className="text-xl font-extrabold text-accent tabular">{formatCurrency(total, currency)}</div>
        </div>

        {/* Notes */}
        <Field label="Notes">
          <Textarea placeholder="Anything worth remembering…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>

        {/* Attachments */}
        <div>
          <Label>Attachments</Label>
          <div className="flex flex-wrap gap-2">
            {attachments.map((a) => (
              <div key={a.id} className="flex items-center gap-2 bg-surface-muted border border-surface-border rounded-xl px-3 py-2">
                {a.type.startsWith('image/') ? <ImageIcon className="h-4 w-4 text-accent" /> : <FileText className="h-4 w-4 text-accent" />}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink truncate max-w-[140px]">{a.name}</div>
                  <div className="text-[10px] text-ink-faint">{formatBytes(a.size)}</div>
                </div>
                {a.dataUrl && <a href={a.dataUrl} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-accent hover:underline">View</a>}
                <button type="button" onClick={() => setAttachments((x) => x.filter((y) => y.id !== a.id))} className="text-ink-faint hover:text-danger" aria-label="Remove attachment">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-surface-border text-xs font-semibold text-ink-faint hover:border-accent hover:text-accent transition-colors">
              <Paperclip className="h-3.5 w-3.5" /> Add file
            </button>
            <input ref={fileRef} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-1 pb-2">
          <Button className="flex-1" size="lg" loading={busy} onClick={handleSubmit}>{existing ? 'Save changes' : 'Add service'}</Button>
          <Button variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </Modal>
  )
}
