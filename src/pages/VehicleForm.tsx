import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Upload, Camera, X, Car } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import { isValidVin, todayISO } from '@/lib/utils'
import { compressPhoto } from '@/lib/images'
import type { Vehicle, FuelType, Transmission, Units } from '@/types'
import { Button, Input, Textarea, Select, Field, Label, Card, Modal, ConfirmDialog } from '@/components/ui'
import { cn } from '@/lib/utils'

const fuelTypes: { value: FuelType; label: string }[] = [
  { value: 'petrol', label: 'Petrol' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'electric', label: 'Electric' },
  { value: 'lpg', label: 'LPG' },
  { value: 'cng', label: 'CNG' },
]

const transmissions: { value: Transmission; label: string }[] = [
  { value: 'manual', label: 'Manual' },
  { value: 'automatic', label: 'Automatic' },
  { value: 'cvt', label: 'CVT' },
  { value: 'dual-clutch', label: 'Dual-clutch' },
]

interface VehicleFormState {
  nickname: string
  make: string
  model: string
  year: string
  trim: string
  licensePlate: string
  vin: string
  color: string
  fuelType: FuelType
  engineSize: string
  horsepower: string
  transmission: Transmission
  purchaseDate: string
  purchasePrice: string
  mileageAtPurchase: string
  currentMileage: string
  notes: string
  photoDataUrl: string | null
}

const emptyForm: VehicleFormState = {
  nickname: '',
  make: '',
  model: '',
  year: String(new Date().getFullYear()),
  trim: '',
  licensePlate: '',
  vin: '',
  color: '',
  fuelType: 'petrol',
  engineSize: '',
  horsepower: '',
  transmission: 'automatic',
  purchaseDate: todayISO(),
  purchasePrice: '',
  mileageAtPurchase: '',
  currentMileage: '',
  notes: '',
  photoDataUrl: null,
}

export default function VehicleForm() {
  const { id } = useParams<{ id: string }>()
  const editing = id ? '/garage/' + id : null
  const { data, addVehicle, updateVehicle, pushToast } = useApp()
  const navigate = useNavigate()
  const isEdit = !!id

  const existing = isEdit ? data.vehicles.find((v) => v.id === id) : null

  const [form, setForm] = useState<VehicleFormState>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (existing) {
      setForm({
        nickname: existing.nickname,
        make: existing.make,
        model: existing.model,
        year: String(existing.year),
        trim: existing.trim,
        licensePlate: existing.licensePlate,
        vin: existing.vin,
        color: existing.color,
        fuelType: existing.fuelType,
        engineSize: existing.engineSize,
        horsepower: String(existing.horsepower || ''),
        transmission: existing.transmission,
        purchaseDate: existing.purchaseDate,
        purchasePrice: String(existing.purchasePrice || ''),
        mileageAtPurchase: String(existing.mileageAtPurchase || ''),
        currentMileage: String(existing.currentMileage || ''),
        notes: existing.notes,
        photoDataUrl: existing.photoDataUrl,
      })
    }
  }, [existing])

  const set = <K extends keyof VehicleFormState>(key: K, value: VehicleFormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => { const next = { ...e }; delete next[key]; return next })
  }

  const handlePhoto = async (file: File | null) => {
    setPhotoError('')
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file.')
      return
    }
    setPhotoBusy(true)
    try {
      const url = await compressPhoto(file)
      if (url) set('photoDataUrl', url)
      else setPhotoError('Could not process this image. Try another file.')
    } catch {
      setPhotoError('Could not process this image. Try another file.')
    } finally {
      setPhotoBusy(false)
    }
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!form.make.trim()) e.make = 'Make is required.'
    if (!form.model.trim()) e.model = 'Model is required.'
    const year = Number(form.year)
    if (!year || year < 1950 || year > new Date().getFullYear() + 1) e.year = 'Enter a valid year.'
    if (form.vin.trim() && !isValidVin(form.vin)) e.vin = 'VIN must be 17 characters (no I, O, Q).'
    const price = Number(form.purchasePrice)
    if (form.purchasePrice && (isNaN(price) || price < 0)) e.purchasePrice = 'Enter a valid price.'
    const mp = Number(form.mileageAtPurchase)
    if (form.mileageAtPurchase && (isNaN(mp) || mp < 0)) e.mileageAtPurchase = 'Enter a valid mileage.'
    const cm = Number(form.currentMileage)
    if (form.currentMileage && (isNaN(cm) || cm < 0)) e.currentMileage = 'Enter a valid mileage.'
    if (cm >= 0 && mp >= 0 && cm < mp) e.currentMileage = 'Current mileage cannot be below mileage at purchase.'
    const hp = Number(form.horsepower)
    if (form.horsepower && (isNaN(hp) || hp <= 0)) e.horsepower = 'Enter a valid horsepower.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    const mileageAtPurchase = form.mileageAtPurchase ? Number(form.mileageAtPurchase) : 0
    const currentMileage = form.currentMileage ? Number(form.currentMileage) : mileageAtPurchase
    const payload = {
      nickname: form.nickname.trim(),
      make: form.make.trim(),
      model: form.model.trim(),
      year: Number(form.year),
      trim: form.trim.trim(),
      licensePlate: form.licensePlate.trim().toUpperCase(),
      vin: form.vin.trim().toUpperCase(),
      color: form.color.trim(),
      fuelType: form.fuelType,
      engineSize: form.engineSize.trim(),
      horsepower: form.horsepower ? Number(form.horsepower) : 0,
      transmission: form.transmission,
      purchaseDate: form.purchaseDate || todayISO(),
      purchasePrice: form.purchasePrice ? Number(form.purchasePrice) : 0,
      mileageAtPurchase,
      currentMileage,
      photoDataUrl: form.photoDataUrl,
      notes: form.notes.trim(),
    }
    if (isEdit && existing) {
      updateVehicle(existing.id, payload)
      pushToast('Vehicle updated', 'success')
      navigate(`/garage/${existing.id}`)
    } else {
      const v = addVehicle(payload)
      pushToast('Vehicle added', 'success')
      navigate(`/garage/${v.id}`)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate(-1)} className="h-10 w-10 rounded-xl bg-surface-raised border border-surface-border flex items-center justify-center text-ink-muted hover:text-ink transition-colors" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">{isEdit ? 'Edit vehicle' : 'Add vehicle'}</h1>
          <p className="text-xs text-ink-muted mt-0.5">{isEdit ? 'Update the details below' : 'Fill in the details of your vehicle'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Photo */}
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative h-28 w-36 rounded-2xl overflow-hidden bg-surface-muted border border-surface-border flex items-center justify-center shrink-0">
              {form.photoDataUrl ? (
                <>
                  <img src={form.photoDataUrl} alt="Vehicle" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => set('photoDataUrl', null)} className="absolute top-1.5 right-1.5 h-7 w-7 rounded-lg bg-black/60 text-white flex items-center justify-center hover:bg-danger transition-colors" aria-label="Remove photo">
                    <X className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center text-ink-faint">
                  <Camera className="h-7 w-7" />
                  <span className="text-[10px] uppercase tracking-widest font-bold mt-1">Photo</span>
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <Button type="button" variant="outline" size="sm" loading={photoBusy} onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" /> {form.photoDataUrl ? 'Replace photo' : 'Upload photo'}
              </Button>
              <p className="text-xs text-ink-faint mt-2 leading-relaxed">Photos are compressed before saving. Max recommended: 1200px wide.</p>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handlePhoto(e.target.files?.[0] ?? null)} />
              {photoError && <p className="text-xs text-danger font-medium mt-2">{photoError}</p>}
            </div>
          </div>
        </Card>

        {/* Identity */}
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-ink-faint">Identity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nickname" hint="Optional — e.g. “Black Magic”">
              <Input placeholder="Black Magic" value={form.nickname} onChange={(e) => set('nickname', e.target.value)} />
            </Field>
            <Field label="Color">
              <Input placeholder="Daytona Gray" value={form.color} onChange={(e) => set('color', e.target.value)} />
            </Field>
            <Field label="Make *">
              <Input placeholder="Audi" value={form.make} onChange={(e) => set('make', e.target.value)} error={errors.make} />
            </Field>
            <Field label="Model *">
              <Input placeholder="A4 Avant" value={form.model} onChange={(e) => set('model', e.target.value)} error={errors.model} />
            </Field>
            <Field label="Year *">
              <Input type="number" placeholder="2021" value={form.year} onChange={(e) => set('year', e.target.value)} error={errors.year} />
            </Field>
            <Field label="Trim / version">
              <Input placeholder="40 TDI S line" value={form.trim} onChange={(e) => set('trim', e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="License plate">
              <Input placeholder="AB-1234-CD" value={form.licensePlate} onChange={(e) => set('licensePlate', e.target.value)} />
            </Field>
            <Field label="VIN" hint="17 characters, optional">
              <Input placeholder="WAUZZZ4H3NA1234567" value={form.vin} onChange={(e) => set('vin', e.target.value)} error={errors.vin} className="uppercase" />
            </Field>
          </div>
        </Card>

        {/* Technical */}
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-ink-faint">Technical</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Fuel type">
              <Select value={form.fuelType} onChange={(e) => set('fuelType', e.target.value as FuelType)}>
                {fuelTypes.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </Select>
            </Field>
            <Field label="Transmission">
              <Select value={form.transmission} onChange={(e) => set('transmission', e.target.value as Transmission)}>
                {transmissions.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </Field>
            <Field label="Engine size (L)">
              <Input placeholder="2.0" value={form.engineSize} onChange={(e) => set('engineSize', e.target.value)} />
            </Field>
            <Field label="Horsepower">
              <Input type="number" placeholder="190" value={form.horsepower} onChange={(e) => set('horsepower', e.target.value)} error={errors.horsepower} />
            </Field>
          </div>
        </Card>

        {/* Purchase */}
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-ink-faint">Purchase</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Purchase date">
              <Input type="date" value={form.purchaseDate} onChange={(e) => set('purchaseDate', e.target.value)} />
            </Field>
            <Field label={`Purchase price (${data.currency})`}>
              <Input type="number" step="0.01" placeholder="32400" value={form.purchasePrice} onChange={(e) => set('purchasePrice', e.target.value)} error={errors.purchasePrice} />
            </Field>
            <Field label={`Mileage at purchase (${data.units})`}>
              <Input type="number" placeholder="3200" value={form.mileageAtPurchase} onChange={(e) => set('mileageAtPurchase', e.target.value)} error={errors.mileageAtPurchase} />
            </Field>
            <Field label={`Current odometer (${data.units})`} hint="Auto-updates from logged services">
              <Input type="number" placeholder="46800" value={form.currentMileage} onChange={(e) => set('currentMileage', e.target.value)} error={errors.currentMileage} />
            </Field>
          </div>
        </Card>

        {/* Notes */}
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-ink-faint">Notes</h2>
          <Textarea placeholder="Anything worth remembering about this vehicle…" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </Card>

        <div className="flex items-center gap-3 pb-6">
          <Button type="submit" size="lg" className="flex-1">{isEdit ? 'Save changes' : 'Add vehicle'}</Button>
          <Button type="button" variant="secondary" size="lg" onClick={() => navigate(-1)}>Cancel</Button>
        </div>
      </form>
    </div>
  )
}
