export type Units = 'km' | 'mi'
export type Currency = 'EUR' | 'USD' | 'GBP' | 'MKD' | 'CHF' | 'JPY' | 'CAD' | 'AUD'
export type Theme = 'dark' | 'light'

export interface Profile {
  name: string
  email: string
  createdAt: string
}

export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'lpg' | 'cng'
export type Transmission = 'manual' | 'automatic' | 'cvt' | 'dual-clutch'

export interface Vehicle {
  id: string
  nickname: string
  make: string
  model: string
  year: number
  trim: string
  licensePlate: string
  vin: string
  color: string
  fuelType: FuelType
  engineSize: string // e.g. "2.0"
  horsepower: number
  transmission: Transmission
  purchaseDate: string // ISO date
  purchasePrice: number // in currency units
  mileageAtPurchase: number // km
  currentMileage: number // km
  photoDataUrl: string | null
  notes: string
  archived: boolean
  archivedAt: string | null
  createdAt: string
}

export type ServiceType =
  | 'oil-filter'
  | 'air-filter'
  | 'cabin-filter'
  | 'fuel-filter'
  | 'spark-plugs'
  | 'brake-pads'
  | 'brake-fluid'
  | 'coolant'
  | 'timing-belt'
  | 'transmission-oil'
  | 'battery'
  | 'tires'
  | 'alignment'
  | 'ac-service'
  | 'inspection'
  | 'general-repair'
  | 'bodywork'
  | 'other'

export const SERVICE_TYPES: { value: ServiceType; label: string }[] = [
  { value: 'oil-filter', label: 'Oil & filter change' },
  { value: 'air-filter', label: 'Air filter' },
  { value: 'cabin-filter', label: 'Cabin filter' },
  { value: 'fuel-filter', label: 'Fuel filter' },
  { value: 'spark-plugs', label: 'Spark plugs' },
  { value: 'brake-pads', label: 'Brake pads / discs' },
  { value: 'brake-fluid', label: 'Brake fluid' },
  { value: 'coolant', label: 'Coolant' },
  { value: 'timing-belt', label: 'Timing belt / chain' },
  { value: 'transmission-oil', label: 'Transmission oil' },
  { value: 'battery', label: 'Battery' },
  { value: 'tires', label: 'Tires (change / rotation / swap)' },
  { value: 'alignment', label: 'Wheel alignment' },
  { value: 'ac-service', label: 'A/C service' },
  { value: 'inspection', label: 'Technical inspection' },
  { value: 'general-repair', label: 'General repair' },
  { value: 'bodywork', label: 'Bodywork' },
  { value: 'other', label: 'Other' },
]

export function serviceTypeLabel(value: string): string {
  return SERVICE_TYPES.find((t) => t.value === value)?.label ?? value
}

/** Smart defaults: suggested reminder interval per service type (km / months) */
export const SERVICE_RECOMMENDATIONS: Partial<Record<ServiceType, { km: number; months: number; label: string }>> = {
  'oil-filter': { km: 15000, months: 12, label: 'Oil & filter' },
  'air-filter': { km: 30000, months: 24, label: 'Air filter' },
  'cabin-filter': { km: 30000, months: 24, label: 'Cabin filter' },
  'fuel-filter': { km: 45000, months: 48, label: 'Fuel filter' },
  'spark-plugs': { km: 40000, months: 36, label: 'Spark plugs' },
  'brake-pads': { km: 40000, months: 36, label: 'Brake pads' },
  'brake-fluid': { km: 60000, months: 36, label: 'Brake fluid' },
  'coolant': { km: 60000, months: 60, label: 'Coolant' },
  'timing-belt': { km: 90000, months: 84, label: 'Timing belt' },
  'transmission-oil': { km: 60000, months: 72, label: 'Transmission oil' },
  'battery': { km: 60000, months: 48, label: 'Battery' },
  'tires': { km: 45000, months: 36, label: 'Tires' },
  'alignment': { km: 20000, months: 24, label: 'Alignment' },
  'ac-service': { km: 20000, months: 12, label: 'A/C service' },
  'inspection': { km: 0, months: 24, label: 'Technical inspection' },
}

export interface Part {
  id: string
  name: string
  brand: string
  partNumber: string
  qty: number
  unitPrice: number
}

export interface Attachment {
  id: string
  name: string
  type: string // mime or 'pdf'
  size: number // bytes
  dataUrl: string | null
}

export interface ServiceRecord {
  id: string
  vehicleId: string
  date: string // ISO date
  mileage: number // km
  types: ServiceType[]
  workshop: string
  workshopId: string | null
  parts: Part[]
  laborCost: number
  partsCost: number // computed but stored for display
  total: number // computed
  notes: string
  diy: boolean
  attachments: Attachment[]
  createdAt: string
  updatedAt: string
}

export interface Workshop {
  id: string
  name: string
  address: string
  phone: string
  email: string
  createdAt: string
}

export interface Reminder {
  id: string
  vehicleId: string
  title: string
  serviceType: string | null // matches service record types to auto-reset
  intervalKm: number | null // null = no mileage interval
  intervalMonths: number | null // null = no time interval
  lastDate: string // ISO date of last occurrence
  lastMileage: number // km at last occurrence
  oneOff: boolean // one-off (e.g. registration, insurance, inspection)
  dueDate: string | null // for one-offs
  leadTimeDays: number // default 14
  leadTimeKm: number // default 1000
  createdAt: string
  /** If created automatically from a document expiry, links back to it */
  documentId?: string | null
}

export type DocumentType = 'registration' | 'insurance' | 'inspection' | 'warranty' | 'manual' | 'other'

export const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'registration', label: 'Registration' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'inspection', label: 'Inspection certificate' },
  { value: 'warranty', label: 'Warranty' },
  { value: 'manual', label: 'Manual' },
  { value: 'other', label: 'Other' },
]

export interface VehicleDocument {
  id: string
  vehicleId: string
  type: DocumentType
  title: string
  issueDate: string
  expiryDate: string | null
  fileName: string | null
  fileDataUrl: string | null
  fileSize: number | null
  notes: string
  createdAt: string
}

export interface FuelLog {
  id: string
  vehicleId: string
  date: string // ISO date
  mileage: number // km
  liters: number // or kWh for electric
  pricePerUnit: number // currency per liter/kWh
  total: number // computed
  fullTank: boolean
  station: string
  notes: string
  createdAt: string
}

export type ExpenseType =
  | 'insurance'
  | 'tax'
  | 'parking'
  | 'tolls'
  | 'car-wash'
  | 'fine'
  | 'accessory'
  | 'other'

export const EXPENSE_TYPES: { value: ExpenseType; label: string }[] = [
  { value: 'insurance', label: 'Insurance' },
  { value: 'tax', label: 'Tax' },
  { value: 'parking', label: 'Parking' },
  { value: 'tolls', label: 'Tolls' },
  { value: 'car-wash', label: 'Car wash' },
  { value: 'fine', label: 'Fine' },
  { value: 'accessory', label: 'Accessory' },
  { value: 'other', label: 'Other' },
]

export interface Expense {
  id: string
  vehicleId: string
  date: string // ISO date
  type: ExpenseType
  amount: number
  note: string
  createdAt: string
}

/** A manually recorded odometer reading (e.g. quick update from the vehicle page) */
export interface OdometerReading {
  id: string
  vehicleId: string
  date: string // ISO date
  mileage: number // km
  note: string
  createdAt: string
}

export interface ShareLink {
  id: string
  vehicleId: string
  token: string
  createdAt: string
  revokedAt: string | null
}

export interface AppData {
  profile: Profile | null
  onboarded: boolean
  units: Units
  currency: Currency
  language: string
  dateFormat: 'dd/mm/yyyy' | 'mm/dd/yyyy' | 'yyyy-mm-dd'
  theme: Theme
  vehicles: Vehicle[]
  serviceRecords: ServiceRecord[]
  reminders: Reminder[]
  documents: VehicleDocument[]
  workshops: Workshop[]
  fuelLogs: FuelLog[]
  expenses: Expense[]
  odometerReadings: OdometerReading[]
  shareLinks: ShareLink[]
  seeded: boolean
}
