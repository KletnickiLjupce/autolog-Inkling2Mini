import type { AppData, Vehicle, ServiceRecord, Reminder, VehicleDocument, FuelLog, Expense, Workshop, ShareLink, OdometerReading } from '@/types'
import { uid } from '@/lib/utils'

/**
 * Seed the app with one demo vehicle and sample service history so the UI looks
 * complete on first run.
 */
export function seedData(): AppData {
  const vehicleId = uid()
  const workshopId = uid()
  const workshopId2 = uid()

  const vehicle: Vehicle = {
    id: vehicleId,
    nickname: 'Black Magic',
    make: 'Audi',
    model: 'A4 Avant',
    year: 2021,
    trim: '40 TDI S line',
    licensePlate: 'AB-1234-CD',
    vin: 'WAUZZZ4H3NA123456',
    color: 'Daytona Gray',
    fuelType: 'diesel',
    engineSize: '2.0',
    horsepower: 190,
    transmission: 'automatic',
    purchaseDate: '2021-03-15',
    purchasePrice: 32400,
    mileageAtPurchase: 3200,
    currentMileage: 46800,
    photoDataUrl: null,
    notes: 'Family wagon — mainly long trips.',
    archived: false,
    archivedAt: null,
    createdAt: '2021-03-15T09:00:00.000Z',
  }

  const workshops: Workshop[] = [
    {
      id: workshopId,
      name: 'AutoCare Munich',
      address: 'Werkstraße 14, 80331 Munich',
      phone: '+49 89 1234 567',
      email: 'service@autocare-munich.de',
      createdAt: '2021-03-20T09:00:00.000Z',
    },
    {
      id: workshopId2,
      name: 'Premium Brakes Berlin',
      address: 'Kurfürstendamm 88, 10707 Berlin',
      phone: '+49 30 9876 543',
      email: '',
      createdAt: '2021-03-20T09:00:00.000Z',
    },
  ]

  const workshop = (name: string) => ({ id: name === 'AutoCare Munich' ? workshopId : workshopId2, name })

  const recs: ServiceRecord[] = [
    makeRec(vehicleId, workshop('AutoCare Munich'), '2021-05-20', 5100, ['oil-filter'], [
      { name: 'Oil filter', brand: 'Mann-Filter', partNumber: 'WK 7003', qty: 1, unitPrice: 9.5 },
      { name: 'Engine oil 5W-30', brand: 'Castrol', partNumber: 'EDX-5W30', qty: 4, unitPrice: 27.5 },
    ], 110, false, 'Routine oil change.'),
    makeRec(vehicleId, workshop('AutoCare Munich'), '2021-11-08', 11400, ['air-filter'], [
      { name: 'Air filter', brand: 'Bosch', partNumber: '1 457 429 010', qty: 1, unitPrice: 32.5 },
    ], 60, false, ''),
    makeRec(vehicleId, workshop('Premium Brakes Berlin'), '2022-04-15', 18900, ['brake-pads'], [
      { name: 'Front brake pads', brand: 'Brembo', partNumber: 'BP-F-201', qty: 1, unitPrice: 168 },
      { name: 'Rear brake pads', brand: 'Brembo', partNumber: 'BP-R-201', qty: 1, unitPrice: 152 },
    ], 240, false, 'Front axle replaced, rear inspected.'),
    makeRec(vehicleId, workshop('AutoCare Munich'), '2022-10-03', 26300, ['cabin-filter', 'coolant'], [
      { name: 'Cabin filter', brand: 'Mahle', partNumber: 'LH 44 021', qty: 1, unitPrice: 42 },
      { name: 'Coolant', brand: 'G12+', partNumber: 'GL-12+', qty: 5, unitPrice: 20.5 },
    ], 95, false, ''),
    makeRec(vehicleId, workshop('AutoCare Munich'), '2023-03-22', 33700, ['oil-filter', 'spark-plugs'], [
      { name: 'Engine oil 5W-30', brand: 'Castrol', partNumber: 'EDX-5W30', qty: 4, unitPrice: 27.5 },
      { name: 'Spark plugs', brand: 'NGK', partNumber: 'BKR7E-11', qty: 4, unitPrice: 22.5 },
    ], 190, false, 'Spark plugs replaced as recommended.'),
    makeRec(vehicleId, workshop('AutoCare Munich'), '2023-11-12', 41200, ['timing-belt'], [
      { name: 'Timing belt', brand: 'INA', partNumber: '518 0308 10', qty: 1, unitPrice: 145 },
      { name: 'Tensioner', brand: 'INA', partNumber: '518 0307 10', qty: 1, unitPrice: 95 },
      { name: 'Water pump', brand: 'SKF', partNumber: 'VK 60 103', qty: 1, unitPrice: 210 },
    ], 620, false, 'Full timing belt kit replaced.'),
    makeRec(vehicleId, workshop('AutoCare Munich'), '2024-09-05', 46100, ['tires'], [
      { name: 'Summer tires 225/45 R18', brand: 'Continental', partNumber: 'TS-18-225', qty: 4, unitPrice: 112.5 },
    ], 150, false, 'Seasonal swap.'),
    makeRec(vehicleId, workshop('AutoCare Munich'), '2026-01-14', 45000, ['oil-filter'], [
      { name: 'Engine oil 5W-30', brand: 'Castrol', partNumber: 'EDX-5W30', qty: 4, unitPrice: 27.5 },
      { name: 'Oil filter', brand: 'Mann-Filter', partNumber: 'WK 7003', qty: 1, unitPrice: 9.5 },
    ], 130, false, 'Routine oil change.'),
    makeRec(vehicleId, workshop('AutoCare Munich'), '2026-03-02', 45900, ['ac-service'], [], 90, false, 'A/C re-gassed and inspected.'),
  ]

  const reminders: Reminder[] = [
    {
      id: uid(),
      vehicleId,
      title: 'Oil change',
      serviceType: 'oil-filter',
      intervalKm: 15000,
      intervalMonths: 12,
      lastDate: '2026-01-14',
      lastMileage: 45000,
      oneOff: false,
      dueDate: null,
      leadTimeDays: 30,
      leadTimeKm: 1000,
      createdAt: '2026-01-14T09:00:00.000Z',
      documentId: null,
    },
    {
      id: uid(),
      vehicleId,
      title: 'Technical inspection',
      serviceType: 'inspection',
      intervalKm: null,
      intervalMonths: 24,
      lastDate: '2024-08-12',
      lastMileage: 43800,
      oneOff: false,
      dueDate: null,
      leadTimeDays: 30,
      leadTimeKm: 1000,
      createdAt: '2024-08-12T09:00:00.000Z',
      documentId: null,
    },
    {
      id: uid(),
      vehicleId,
      title: 'Insurance renewal',
      serviceType: null,
      intervalKm: null,
      intervalMonths: null,
      lastDate: '2026-01-15',
      lastMileage: 0,
      oneOff: true,
      dueDate: '2026-12-20',
      leadTimeDays: 30,
      leadTimeKm: 1000,
      createdAt: '2026-01-15T09:00:00.000Z',
      documentId: null,
    },
    {
      id: uid(),
      vehicleId,
      title: 'Registration renewal',
      serviceType: null,
      intervalKm: null,
      intervalMonths: null,
      lastDate: '2025-11-30',
      lastMileage: 0,
      oneOff: true,
      dueDate: '2026-11-30',
      leadTimeDays: 30,
      leadTimeKm: 1000,
      createdAt: '2025-11-30T09:00:00.000Z',
      documentId: null,
    },
    {
      id: uid(),
      vehicleId,
      title: 'Tire rotation / replacement',
      serviceType: 'tires',
      intervalKm: 45000,
      intervalMonths: 36,
      lastDate: '2024-09-05',
      lastMileage: 46100,
      oneOff: false,
      dueDate: null,
      leadTimeDays: 30,
      leadTimeKm: 2000,
      createdAt: '2024-09-05T09:00:00.000Z',
      documentId: null,
    },
  ]

  const documents: VehicleDocument[] = [
    {
      id: uid(),
      vehicleId,
      type: 'registration',
      title: 'Vehicle registration certificate',
      issueDate: '2021-03-15',
      expiryDate: '2027-03-15',
      fileName: 'registration.pdf',
      fileDataUrl: null,
      fileSize: 482113,
      notes: 'Issued by the DMV.',
      createdAt: '2021-03-15T09:00:00.000Z',
    },
    {
      id: uid(),
      vehicleId,
      type: 'insurance',
      title: 'Insurance policy (liability + comprehensive)',
      issueDate: '2026-01-15',
      expiryDate: '2027-01-15',
      fileName: 'insurance-2026.pdf',
      fileDataUrl: null,
      fileSize: 312044,
      notes: 'Allianz — comprehensive coverage.',
      createdAt: '2026-01-15T09:00:00.000Z',
    },
    {
      id: uid(),
      vehicleId,
      type: 'warranty',
      title: 'Manufacturer warranty',
      issueDate: '2021-03-15',
      expiryDate: '2026-03-15',
      fileName: 'warranty.pdf',
      fileDataUrl: null,
      fileSize: 210445,
      notes: 'Expired 2026-03.',
      createdAt: '2021-03-15T09:00:00.000Z',
    },
    {
      id: uid(),
      vehicleId,
      type: 'inspection',
      title: 'Technical inspection certificate',
      issueDate: '2024-08-12',
      expiryDate: '2026-08-12',
      fileName: 'inspection-2024.pdf',
      fileDataUrl: null,
      fileSize: 187342,
      notes: 'Passed — no major defects.',
      createdAt: '2024-08-12T09:00:00.000Z',
    },
    {
      id: uid(),
      vehicleId,
      type: 'manual',
      title: 'Owner manual (English)',
      issueDate: '2021-03-15',
      expiryDate: null,
      fileName: 'owner-manual.pdf',
      fileDataUrl: null,
      fileSize: 8421134,
      notes: '',
      createdAt: '2021-03-15T09:00:00.000Z',
    },
  ]

  const fuelLogs: FuelLog[] = [
    { id: uid(), vehicleId, date: '2025-06-01', mileage: 42300, liters: 48.0, pricePerUnit: 1.79, total: 85.92, fullTank: true, station: 'Shell', notes: '', createdAt: '2025-06-01T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2025-07-12', mileage: 42950, liters: 47.6, pricePerUnit: 1.75, total: 83.30, fullTank: true, station: 'BP', notes: '', createdAt: '2025-07-12T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2025-08-24', mileage: 43600, liters: 48.2, pricePerUnit: 1.72, total: 82.80, fullTank: true, station: 'Shell', notes: '', createdAt: '2025-08-24T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2025-10-10', mileage: 44250, liters: 47.4, pricePerUnit: 1.80, total: 85.32, fullTank: true, station: 'TotalEnergies', notes: '', createdAt: '2025-10-10T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2025-12-02', mileage: 44900, liters: 48.0, pricePerUnit: 1.78, total: 85.44, fullTank: true, station: 'Shell', notes: '', createdAt: '2025-12-02T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-01-28', mileage: 45550, liters: 47.8, pricePerUnit: 1.74, total: 83.17, fullTank: true, station: 'BP', notes: '', createdAt: '2026-01-28T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-03-15', mileage: 46200, liters: 48.1, pricePerUnit: 1.71, total: 82.17, fullTank: true, station: 'Shell', notes: '', createdAt: '2026-03-15T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-05-30', mileage: 46500, liters: 22.5, pricePerUnit: 1.69, total: 38.03, fullTank: false, station: 'BP', notes: 'Top-up', createdAt: '2026-05-30T10:00:00.000Z' },
  ]

  const expenses: Expense[] = [
    { id: uid(), vehicleId, date: '2025-12-05', type: 'insurance', amount: 680, note: 'Annual premium', createdAt: '2025-12-05T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-01-10', type: 'tax', amount: 120, note: 'Road tax', createdAt: '2026-01-10T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-02-15', type: 'tolls', amount: 42, note: 'Motorway', createdAt: '2026-02-15T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-04-02', type: 'parking', amount: 18, note: 'City parking', createdAt: '2026-04-02T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-05-20', type: 'fine', amount: 95, note: 'Speeding — appealed', createdAt: '2026-05-20T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-07-11', type: 'car-wash', amount: 12, note: '', createdAt: '2026-07-11T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-08-25', type: 'accessory', amount: 89, note: 'Roof rack', createdAt: '2026-08-25T10:00:00.000Z' },
  ]

  const odometerReadings: OdometerReading[] = [
    { id: uid(), vehicleId, date: '2026-03-15', mileage: 44000, note: 'Spring check', createdAt: '2026-03-15T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-06-10', mileage: 45500, note: '', createdAt: '2026-06-10T10:00:00.000Z' },
    { id: uid(), vehicleId, date: '2026-09-05', mileage: 46300, note: 'Summer drive', createdAt: '2026-09-05T10:00:00.000Z' },
  ]

  const shareLinks: ShareLink[] = [
    { id: uid(), vehicleId, token: 'demo-' + uid(), createdAt: '2026-01-20T09:00:00.000Z', revokedAt: null },
  ]

  return {
    profile: { name: 'Ljupcho', email: 'ljupcho@example.com', createdAt: '2021-03-15T09:00:00.000Z' },
    onboarded: true,
    units: 'km',
    currency: 'EUR',
    language: 'en',
    dateFormat: 'dd/mm/yyyy',
    theme: 'dark',
    vehicles: [vehicle],
    serviceRecords: recs,
    reminders,
    documents,
    workshops,
    fuelLogs,
    expenses,
    odometerReadings,
    shareLinks,
    seeded: true,
  }
}

function makeRec(
  vehicleId: string,
  workshop: { id: string; name: string },
  date: string,
  mileage: number,
  types: ServiceRecord['types'],
  parts: { name: string; brand: string; partNumber: string; qty: number; unitPrice: number }[],
  laborCost: number,
  diy: boolean,
  notes: string
): ServiceRecord {
  const partsWithIds = parts.map((p) => ({ id: uid(), ...p }))
  const partsCost = partsWithIds.reduce((s, p) => s + p.qty * p.unitPrice, 0)
  const total = laborCost + partsCost
  return {
    id: uid(),
    vehicleId,
    date,
    mileage,
    types,
    workshop: workshop.name,
    workshopId: workshop.id,
    parts: partsWithIds,
    laborCost,
    partsCost,
    total,
    notes,
    diy,
    attachments: [],
    createdAt: `${date}T10:00:00.000Z`,
    updatedAt: `${date}T10:00:00.000Z`,
  }
}
