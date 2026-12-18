import { useMemo, useRef, useState } from 'react'
import { Plus, Trash2, Paperclip, X, FileText, Image as ImageIcon } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import type { Reminder, VehicleDocument, DocumentType, FuelLog, Expense, ExpenseType, Workshop, FuelType } from '@/types'
import { DOCUMENT_TYPES, EXPENSE_TYPES, SERVICE_TYPES, SERVICE_RECOMMENDATIONS } from '@/types'
import { uid, todayISO } from '@/lib/utils'
import { uploadDocumentFile } from '@/lib/images'
import { formatBytes, formatCurrency } from '@/lib/format'
import { Modal, Button, Input, Textarea, Select, Field, Label, Badge } from '@/components/ui'
import { cn } from '@/lib/utils'

/* ============ Reminder form ============ */
export function ReminderFormModal({ open, onClose, vehicleId, existing }: { open: boolean; onClose: () => void; vehicleId: string; existing?: Reminder | null }) {
  const { data, addReminder, updateReminder, pushToast } = useApp()
  const currency = data.currency
  const units = data.units

  const [title, setTitle] = useState(existing?.title ?? '')
  const [serviceType, setServiceType] = useState(existing?.serviceType ?? '')
  const [oneOff, setOneOff] = useState(existing?.oneOff ?? false)
  const [intervalKm, setIntervalKm] = useState(existing?.intervalKm ? String(existing.intervalKm) : '')
  const [intervalMonths, setIntervalMonths] = useState(existing?.intervalMonths ? String(existing.intervalMonths) : '')
  const [lastDate, setLastDate] = useState(existing?.lastDate ?? todayISO())
  const [lastMileage, setLastMileage] = useState(String(existing?.lastMileage ?? 0))
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? '')
  const [leadTimeDays, setLeadTimeDays] = useState(String(existing?.leadTimeDays ?? 30))
  const [leadTimeKm, setLeadTimeKm] = useState(String(existing?.leadTimeKm ?? 1000))
  const [errors, setErrors] = useState<Record<string, string>>({})

  const resetKey = existing?.id ?? 'new'
  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setTitle(existing?.title ?? '')
    setServiceType(existing?.serviceType ?? '')
    setOneOff(existing?.oneOff ?? false)
    setIntervalKm(existing?.intervalKm ? String(existing.intervalKm) : '')
    setIntervalMonths(existing?.intervalMonths ? String(existing.intervalMonths) : '')
    setLastDate(existing?.lastDate ?? todayISO())
    setLastMileage(String(existing?.lastMileage ?? 0))
    setDueDate(existing?.dueDate ?? '')
    setLeadTimeDays(String(existing?.leadTimeDays ?? 30))
    setLeadTimeKm(String(existing?.leadTimeKm ?? 1000))
    setErrors({})
  }

  const smartDefaults = useMemo(() => {
    if (!serviceType) return null
    const rec = SERVICE_RECOMMENDATIONS[serviceType as keyof typeof SERVICE_RECOMMENDATIONS]
    return rec ?? null
  }, [serviceType])

  const applySmartDefault = () => {
    if (!smartDefaults) return
    if (smartDefaults.km > 0) setIntervalKm(String(smartDefaults.km))
    if (smartDefaults.months > 0) setIntervalMonths(String(smartDefaults.months))
    if (!title) setTitle(smartDefaults.label)
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required.'
    if (oneOff) {
      if (!dueDate) e.dueDate = 'Due date is required.'
    } else {
      if (!intervalKm && !intervalMonths) e.interval = 'Set at least one interval (distance or time).'
      if (intervalKm && Number(intervalKm) <= 0) e.intervalKm = 'Must be greater than 0.'
      if (intervalMonths && Number(intervalMonths) <= 0) e.intervalMonths = 'Must be greater than 0.'
      if (!lastDate) e.lastDate = 'Last date is required.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    const payload: Omit<Reminder, 'id' | 'createdAt'> = {
      vehicleId,
      title: title.trim(),
      serviceType: serviceType || null,
      intervalKm: oneOff ? null : intervalKm ? Number(intervalKm) : null,
      intervalMonths: oneOff ? null : intervalMonths ? Number(intervalMonths) : null,
      lastDate: oneOff ? dueDate : lastDate,
      lastMileage: oneOff ? 0 : Number(lastMileage) || 0,
      oneOff,
      dueDate: oneOff ? dueDate : null,
      leadTimeDays: Number(leadTimeDays) || 30,
      leadTimeKm: Number(leadTimeKm) || 1000,
      documentId: existing?.documentId ?? null,
    }
    if (existing) {
      updateReminder(existing.id, payload)
      pushToast('Reminder updated', 'success')
    } else {
      addReminder(payload)
      pushToast('Reminder added', 'success')
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit reminder' : 'Add reminder'} size="lg">
      <div className="space-y-4">
        <Field label="Title *">
          <Input placeholder="Oil change" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} />
        </Field>

        <Field label="Service type" hint="Auto-resets when matching service is logged">
          <div className="flex gap-2">
            <Select value={serviceType} onChange={(e) => setServiceType(e.target.value)} className="flex-1">
              <option value="">— None (one-off / manual) —</option>
              {SERVICE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
            {smartDefaults && (
              <Button type="button" variant="secondary" size="sm" className="shrink-0 h-11" onClick={applySmartDefault}>Use defaults</Button>
            )}
          </div>
          {smartDefaults && (
            <p className="mt-1.5 text-xs text-ink-faint">Suggested: every {smartDefaults.km > 0 ? `${smartDefaults.km.toLocaleString()} km` : ''}{smartDefaults.km > 0 && smartDefaults.months > 0 ? ' or ' : ''}{smartDefaults.months > 0 ? `${smartDefaults.months} months` : ''}</p>
          )}
        </Field>

        <label className="flex items-center gap-3 cursor-pointer px-4 py-3 rounded-xl bg-surface-muted border border-surface-border hover:border-ink-faint transition-colors">
          <input type="checkbox" checked={oneOff} onChange={(e) => setOneOff(e.target.checked)} className="h-4 w-4 rounded accent-[#f5b73c]" />
          <span className="text-sm font-semibold text-ink">One-off reminder</span>
          <span className="text-xs text-ink-faint ml-auto">e.g. registration, insurance, inspection</span>
        </label>

        {oneOff ? (
          <Field label="Due date *">
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} error={errors.dueDate} />
          </Field>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Field label={`Interval (${units})`}>
                <Input type="number" placeholder="15000" value={intervalKm} onChange={(e) => setIntervalKm(e.target.value)} error={errors.intervalKm} />
              </Field>
              <Field label="Interval (months)">
                <Input type="number" placeholder="12" value={intervalMonths} onChange={(e) => setIntervalMonths(e.target.value)} error={errors.intervalMonths} />
              </Field>
            </div>
            {errors.interval && <p className="text-xs text-danger font-medium -mt-1">{errors.interval}</p>}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Last date">
                <Input type="date" value={lastDate} onChange={(e) => setLastDate(e.target.value)} error={errors.lastDate} />
              </Field>
              <Field label={`Last mileage (${units})`}>
                <Input type="number" placeholder="0" value={lastMileage} onChange={(e) => setLastMileage(e.target.value)} />
              </Field>
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Lead time (days)" hint="Warn when within this many days">
            <Input type="number" value={leadTimeDays} onChange={(e) => setLeadTimeDays(e.target.value)} />
          </Field>
          <Field label={`Lead time (${units})`} hint="Warn when within this distance">
            <Input type="number" value={leadTimeKm} onChange={(e) => setLeadTimeKm(e.target.value)} />
          </Field>
        </div>

        <div className="flex gap-3 pt-2 pb-2">
          <Button className="flex-1" size="lg" onClick={handleSubmit}>{existing ? 'Save changes' : 'Add reminder'}</Button>
          <Button variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </Modal>
  )
}

/* ============ Document form ============ */
export function DocumentFormModal({ open, onClose, vehicleId, existing }: { open: boolean; onClose: () => void; vehicleId: string; existing?: VehicleDocument | null }) {
  const { data, addDocument, updateDocument, pushToast } = useApp()
  const [type, setType] = useState<DocumentType>(existing?.type ?? 'registration')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [issueDate, setIssueDate] = useState(existing?.issueDate ?? todayISO())
  const [expiryDate, setExpiryDate] = useState(existing?.expiryDate ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [fileName, setFileName] = useState(existing?.fileName ?? '')
  const [fileSize, setFileSize] = useState(existing?.fileSize ?? null)
  const [fileDataUrl, setFileDataUrl] = useState(existing?.fileDataUrl ?? null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)

  const resetKey = existing?.id ?? 'new'
  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setType(existing?.type ?? 'registration')
    setTitle(existing?.title ?? '')
    setIssueDate(existing?.issueDate ?? todayISO())
    setExpiryDate(existing?.expiryDate ?? '')
    setNotes(existing?.notes ?? '')
    setFileName(existing?.fileName ?? '')
    setFileSize(existing?.fileSize ?? null)
    setFileDataUrl(existing?.fileDataUrl ?? null)
    setErrors({})
  }

  const handleFile = async (file: File | null) => {
    if (!file) return
    const meta = await uploadDocumentFile(file)
    setFileName(meta.fileName)
    setFileSize(meta.fileSize)
    setFileDataUrl(meta.fileDataUrl)
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required.'
    if (!issueDate) e.issueDate = 'Issue date is required.'
    if (expiryDate && expiryDate < issueDate) e.expiryDate = 'Expiry cannot be before issue date.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    const payload = {
      vehicleId,
      type,
      title: title.trim(),
      issueDate,
      expiryDate: expiryDate || null,
      fileName: fileName || null,
      fileSize: fileSize ?? null,
      fileDataUrl: fileDataUrl ?? null,
      notes: notes.trim(),
    }
    if (existing) {
      updateDocument(existing.id, payload)
      pushToast('Document updated', 'success')
    } else {
      addDocument(payload)
      pushToast('Document added', 'success')
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit document' : 'Add document'} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Document type *">
            <Select value={type} onChange={(e) => setType(e.target.value as DocumentType)}>
              {DOCUMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
          </Field>
          <Field label="Title *">
            <Input placeholder="Registration certificate" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Issue date *">
            <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} error={errors.issueDate} />
          </Field>
          <Field label="Expiry date" hint="Optional — creates a reminder">
            <Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} error={errors.expiryDate} />
          </Field>
        </div>

        <Field label="Attachment">
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Paperclip className="h-4 w-4" /> {fileName ? 'Change file' : 'Upload file'}
            </Button>
            {fileName ? (
              <div className="flex items-center gap-2 text-xs text-ink-muted min-w-0">
                <FileText className="h-4 w-4 text-accent shrink-0" />
                <span className="truncate">{fileName}</span>
                <span className="text-ink-faint">{formatBytes(fileSize)}</span>
                <button type="button" onClick={() => { setFileName(''); setFileSize(null); setFileDataUrl(null) }} className="text-ink-faint hover:text-danger" aria-label="Remove file"><X className="h-3.5 w-3.5" /></button>
              </div>
            ) : (
              <span className="text-xs text-ink-faint">PDF or image</span>
            )}
            <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
          </div>
        </Field>

        <Field label="Notes">
          <Textarea placeholder="Anything worth remembering…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>

        <div className="flex gap-3 pt-2 pb-2">
          <Button className="flex-1" size="lg" onClick={handleSubmit}>{existing ? 'Save changes' : 'Add document'}</Button>
          <Button variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </Modal>
  )
}

/* ============ Fuel log form ============ */
export function FuelLogFormModal({ open, onClose, vehicleId, existing }: { open: boolean; onClose: () => void; vehicleId: string; existing?: FuelLog | null }) {
  const { data, addFuelLog, updateFuelLog, pushToast } = useApp()
  const currency = data.currency
  const vehicle = data.vehicles.find((v) => v.id === vehicleId)
  const isElectric = vehicle?.fuelType === 'electric'

  const [date, setDate] = useState(existing?.date ?? todayISO())
  const [mileage, setMileage] = useState(String(existing?.mileage ?? vehicle?.currentMileage ?? ''))
  const [liters, setLiters] = useState(existing?.liters ? String(existing.liters) : '')
  const [pricePerUnit, setPricePerUnit] = useState(existing?.pricePerUnit ? String(existing.pricePerUnit) : '')
  const [fullTank, setFullTank] = useState(existing?.fullTank ?? true)
  const [station, setStation] = useState(existing?.station ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const resetKey = existing?.id ?? 'new'
  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setDate(existing?.date ?? todayISO())
    setMileage(String(existing?.mileage ?? vehicle?.currentMileage ?? ''))
    setLiters(existing?.liters ? String(existing.liters) : '')
    setPricePerUnit(existing?.pricePerUnit ? String(existing.pricePerUnit) : '')
    setFullTank(existing?.fullTank ?? true)
    setStation(existing?.station ?? '')
    setNotes(existing?.notes ?? '')
    setErrors({})
  }

  const total = useMemo(() => (Number(liters) || 0) * (Number(pricePerUnit) || 0), [liters, pricePerUnit])

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!date) e.date = 'Date is required.'
    if (!mileage || Number(mileage) < 0) e.mileage = 'Enter a valid mileage.'
    if (!liters || Number(liters) <= 0) e.liters = 'Enter a valid amount.'
    if (!pricePerUnit || Number(pricePerUnit) <= 0) e.pricePerUnit = 'Enter a valid price.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    const payload = {
      vehicleId,
      date,
      mileage: Number(mileage),
      liters: Number(liters),
      pricePerUnit: Number(pricePerUnit),
      total,
      fullTank,
      station: station.trim(),
      notes: notes.trim(),
    }
    if (existing) {
      updateFuelLog(existing.id, payload)
      pushToast('Fuel log updated', 'success')
    } else {
      addFuelLog(payload)
      pushToast('Fuel log added', 'success')
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit fuel log' : 'Add fuel log'} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date *"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} /></Field>
          <Field label={`Odometer (${data.units}) *`}><Input type="number" value={mileage} onChange={(e) => setMileage(e.target.value)} error={errors.mileage} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label={isElectric ? 'kWh *' : 'Liters *'}><Input type="number" step="0.1" placeholder="48.0" value={liters} onChange={(e) => setLiters(e.target.value)} error={errors.liters} /></Field>
          <Field label={`Price / ${isElectric ? 'kWh' : 'L'} *`}><Input type="number" step="0.01" placeholder="1.79" value={pricePerUnit} onChange={(e) => setPricePerUnit(e.target.value)} error={errors.pricePerUnit} /></Field>
        </div>
        <div className="flex items-center justify-between bg-accent/10 border border-accent/25 rounded-xl px-4 py-3">
          <span className="text-sm text-ink-muted">Total</span>
          <span className="text-xl font-extrabold text-accent tabular">{formatCurrency(total, currency)}</span>
        </div>
        <label className="flex items-center gap-3 cursor-pointer px-4 py-3 rounded-xl bg-surface-muted border border-surface-border hover:border-ink-faint transition-colors">
          <input type="checkbox" checked={fullTank} onChange={(e) => setFullTank(e.target.checked)} className="h-4 w-4 rounded accent-[#f5b73c]" />
          <span className="text-sm font-semibold text-ink">Full tank</span>
          <span className="text-xs text-ink-faint ml-auto">Used to calculate consumption</span>
        </label>
        <Field label="Station">
          <Input placeholder="Shell" value={station} onChange={(e) => setStation(e.target.value)} />
        </Field>
        <Field label="Notes">
          <Textarea placeholder="Anything worth remembering…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <div className="flex gap-3 pt-2 pb-2">
          <Button className="flex-1" size="lg" onClick={handleSubmit}>{existing ? 'Save changes' : 'Add fuel log'}</Button>
          <Button variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </Modal>
  )
}

/* ============ Expense form ============ */
export function ExpenseFormModal({ open, onClose, vehicleId, existing }: { open: boolean; onClose: () => void; vehicleId: string; existing?: Expense | null }) {
  const { data, addExpense, updateExpense, pushToast } = useApp()
  const currency = data.currency

  const [date, setDate] = useState(existing?.date ?? todayISO())
  const [type, setType] = useState<ExpenseType>(existing?.type ?? 'other')
  const [amount, setAmount] = useState(existing?.amount ? String(existing.amount) : '')
  const [note, setNote] = useState(existing?.note ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const resetKey = existing?.id ?? 'new'
  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setDate(existing?.date ?? todayISO())
    setType(existing?.type ?? 'other')
    setAmount(existing?.amount ? String(existing.amount) : '')
    setNote(existing?.note ?? '')
    setErrors({})
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!date) e.date = 'Date is required.'
    if (!amount || Number(amount) <= 0) e.amount = 'Enter a valid amount.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    const payload = { vehicleId, date, type, amount: Number(amount), note: note.trim() }
    if (existing) {
      updateExpense(existing.id, payload)
      pushToast('Expense updated', 'success')
    } else {
      addExpense(payload)
      pushToast('Expense added', 'success')
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit expense' : 'Add expense'} size="md">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date *"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} /></Field>
          <Field label={`Amount (${currency}) *`}><Input type="number" step="0.01" placeholder="120.00" value={amount} onChange={(e) => setAmount(e.target.value)} error={errors.amount} /></Field>
        </div>
        <Field label="Type *">
          <Select value={type} onChange={(e) => setType(e.target.value as ExpenseType)}>
            {EXPENSE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        </Field>
        <Field label="Note">
          <Textarea placeholder="Anything worth remembering…" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="flex gap-3 pt-2 pb-2">
          <Button className="flex-1" size="lg" onClick={handleSubmit}>{existing ? 'Save changes' : 'Add expense'}</Button>
          <Button variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </Modal>
  )
}

/* ============ Workshop form ============ */
export function WorkshopFormModal({ open, onClose, existing }: { open: boolean; onClose: () => void; existing?: Workshop | null }) {
  const { data, addWorkshop, updateWorkshop, pushToast } = useApp()

  const [name, setName] = useState(existing?.name ?? '')
  const [address, setAddress] = useState(existing?.address ?? '')
  const [phone, setPhone] = useState(existing?.phone ?? '')
  const [email, setEmail] = useState(existing?.email ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const resetKey = existing?.id ?? 'new'
  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setName(existing?.name ?? '')
    setAddress(existing?.address ?? '')
    setPhone(existing?.phone ?? '')
    setEmail(existing?.email ?? '')
    setErrors({})
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Name is required.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    const payload = { name: name.trim(), address: address.trim(), phone: phone.trim(), email: email.trim() }
    if (existing) {
      updateWorkshop(existing.id, payload)
      pushToast('Workshop updated', 'success')
    } else {
      addWorkshop(payload)
      pushToast('Workshop added', 'success')
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit workshop' : 'Add workshop'} size="md">
      <div className="space-y-4">
        <Field label="Name *"><Input placeholder="AutoCare Munich" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} /></Field>
        <Field label="Address"><Input placeholder="Street 14, City" value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Phone"><Input placeholder="+49 …" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          <Field label="Email"><Input placeholder="service@…" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        </div>
        <div className="flex gap-3 pt-2 pb-2">
          <Button className="flex-1" size="lg" onClick={handleSubmit}>{existing ? 'Save changes' : 'Add workshop'}</Button>
          <Button variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </Modal>
  )
}

/* ============ Odometer update ============ */
export function OdometerFormModal({ open, onClose, vehicleId }: { open: boolean; onClose: () => void; vehicleId: string }) {
  const { data, addOdometerReading, pushToast } = useApp()
  const vehicle = data.vehicles.find((v) => v.id === vehicleId)
  const units = data.units

  const [mileage, setMileage] = useState(String(vehicle?.currentMileage ?? ''))
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const resetKey = `${vehicleId}-${open}`
  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setMileage(String(vehicle?.currentMileage ?? ''))
    setDate(todayISO())
    setNote('')
    setErrors({})
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    const m = Number(mileage)
    if (!mileage || isNaN(m) || m < 0) e.mileage = 'Enter a valid mileage.'
    else if (vehicle && m < vehicle.mileageAtPurchase) e.mileage = `Cannot be below mileage at purchase (${vehicle.mileageAtPurchase.toLocaleString()} ${units}).`
    if (!date) e.date = 'Date is required.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    addOdometerReading({ vehicleId, date, mileage: Number(mileage), note: note.trim() })
    pushToast('Odometer updated', 'success')
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Update odometer" size="md">
      <div className="space-y-4">
        {vehicle && (
          <p className="text-xs text-ink-faint leading-relaxed">
            Current: <span className="font-bold text-ink tabular">{vehicle.currentMileage.toLocaleString()} {units}</span>
            {' · '}Mileage at purchase: <span className="tabular">{vehicle.mileageAtPurchase.toLocaleString()} {units}</span>
          </p>
        )}
        <Field label={`Mileage (${units}) *`}>
          <Input type="number" min={0} placeholder={String(vehicle?.currentMileage ?? '')} value={mileage} onChange={(e) => setMileage(e.target.value)} error={errors.mileage} autoFocus />
        </Field>
        <Field label="Date" hint="Defaults to today">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
        </Field>
        <Field label="Note (optional)">
          <Input placeholder="e.g. Summer drive" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="flex gap-3 pt-2 pb-2">
          <Button className="flex-1" size="lg" onClick={handleSubmit}>Save</Button>
          <Button variant="secondary" size="lg" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </Modal>
  )
}
