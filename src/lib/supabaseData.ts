/**
 * Supabase data layer.
 *
 * Maps the app's camelCase data model to Postgres rows (snake_case) and back.
 * Used by AppContext when Supabase is configured; otherwise the app falls back
 * to localStorage.
 */

import { supabase } from './supabase'
import type {
  AppData,
  Vehicle,
  ServiceRecord,
  Reminder,
  VehicleDocument,
  Workshop,
  FuelLog,
  Expense,
  ShareLink,
  OdometerReading,
  Part,
  Attachment,
} from '@/types'

/* ============ mapping helpers ============ */

const iso = (d: string | null | undefined): string | null => (d ? d : null)

export function rowToVehicle(r: Record<string, any>): Vehicle {
  return {
    id: r.id,
    nickname: r.nickname ?? '',
    make: r.make ?? '',
    model: r.model ?? '',
    year: r.year ?? 2024,
    trim: r.trim ?? '',
    licensePlate: r.license_plate ?? '',
    vin: r.vin ?? '',
    color: r.color ?? '',
    fuelType: r.fuel_type ?? 'petrol',
    engineSize: r.engine_size ?? '',
    horsepower: Number(r.horsepower ?? 0),
    transmission: r.transmission ?? 'automatic',
    purchaseDate: r.purchase_date ?? '',
    purchasePrice: Number(r.purchase_price ?? 0),
    mileageAtPurchase: Number(r.mileage_at_purchase ?? 0),
    currentMileage: Number(r.current_mileage ?? 0),
    photoDataUrl: r.photo_url ?? null,
    notes: r.notes ?? '',
    archived: r.archived ?? false,
    archivedAt: r.archived_at ?? null,
    createdAt: r.created_at ?? new Date().toISOString(),
  }
}

function vehicleToRow(v: Vehicle, userId: string) {
  return {
    id: v.id,
    user_id: userId,
    nickname: v.nickname,
    make: v.make,
    model: v.model,
    year: v.year,
    trim: v.trim,
    license_plate: v.licensePlate,
    vin: v.vin,
    color: v.color,
    fuel_type: v.fuelType,
    engine_size: v.engineSize,
    horsepower: v.horsepower,
    transmission: v.transmission,
    purchase_date: v.purchaseDate || null,
    purchase_price: v.purchasePrice,
    mileage_at_purchase: v.mileageAtPurchase,
    current_mileage: v.currentMileage,
    photo_url: v.photoDataUrl,
    notes: v.notes,
    archived: v.archived,
    archived_at: v.archivedAt,
    created_at: v.createdAt,
  }
}

export function rowToWorkshop(r: Record<string, any>): Workshop {
  return {
    id: r.id,
    name: r.name ?? '',
    address: r.address ?? '',
    phone: r.phone ?? '',
    email: r.email ?? '',
    createdAt: r.created_at ?? new Date().toISOString(),
  }
}

function workshopToRow(w: Workshop, userId: string) {
  return { id: w.id, user_id: userId, name: w.name, address: w.address, phone: w.phone, email: w.email, created_at: w.createdAt }
}

export function rowToRecord(r: Record<string, any>): ServiceRecord {
  const parts: Part[] = (r.service_record_items ?? []).map((p: Record<string, any>) => ({
    id: p.id,
    name: p.name ?? '',
    brand: p.brand ?? '',
    partNumber: p.part_number ?? '',
    qty: Number(p.qty ?? 1),
    unitPrice: Number(p.unit_price ?? 0),
  }))
  const attachments: Attachment[] = (r.attachments ?? []).map((a: Record<string, any>) => ({
    id: a.id,
    name: a.name ?? '',
    type: a.type ?? '',
    size: Number(a.size ?? 0),
    dataUrl: a.file_path ?? null,
  }))
  return {
    id: r.id,
    vehicleId: r.vehicle_id,
    date: r.date,
    mileage: Number(r.mileage ?? 0),
    types: r.types ?? [],
    workshop: r.workshop ?? '',
    workshopId: r.workshop_id ?? null,
    parts,
    laborCost: Number(r.labor_cost ?? 0),
    partsCost: Number(r.parts_cost ?? 0),
    total: Number(r.total ?? 0),
    notes: r.notes ?? '',
    diy: r.diy ?? false,
    attachments,
    createdAt: r.created_at ?? new Date().toISOString(),
    updatedAt: r.updated_at ?? new Date().toISOString(),
  }
}

function recordToRow(r: ServiceRecord, userId: string) {
  return {
    id: r.id,
    user_id: userId,
    vehicle_id: r.vehicleId,
    date: r.date,
    mileage: r.mileage,
    types: r.types,
    workshop: r.workshop,
    workshop_id: r.workshopId,
    labor_cost: r.laborCost,
    parts_cost: r.partsCost,
    total: r.total,
    notes: r.notes,
    diy: r.diy,
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  }
}

export function rowToReminder(r: Record<string, any>): Reminder {
  return {
    id: r.id,
    vehicleId: r.vehicle_id,
    title: r.title ?? '',
    serviceType: r.service_type ?? null,
    intervalKm: r.interval_km != null ? Number(r.interval_km) : null,
    intervalMonths: r.interval_months != null ? Number(r.interval_months) : null,
    lastDate: r.last_date ?? '',
    lastMileage: Number(r.last_mileage ?? 0),
    oneOff: r.one_off ?? false,
    dueDate: r.due_date ?? null,
    leadTimeDays: Number(r.lead_time_days ?? 30),
    leadTimeKm: Number(r.lead_time_km ?? 1000),
    createdAt: r.created_at ?? new Date().toISOString(),
    documentId: r.document_id ?? null,
  }
}

function reminderToRow(r: Reminder, userId: string) {
  return {
    id: r.id,
    user_id: userId,
    vehicle_id: r.vehicleId,
    title: r.title,
    service_type: r.serviceType,
    interval_km: r.intervalKm,
    interval_months: r.intervalMonths,
    last_date: r.lastDate,
    last_mileage: r.lastMileage,
    one_off: r.oneOff,
    due_date: r.dueDate,
    lead_time_days: r.leadTimeDays,
    lead_time_km: r.leadTimeKm,
    document_id: r.documentId ?? null,
    created_at: r.createdAt,
  }
}

export function rowToDocument(r: Record<string, any>): VehicleDocument {
  return {
    id: r.id,
    vehicleId: r.vehicle_id,
    type: r.type ?? 'other',
    title: r.title ?? '',
    issueDate: r.issue_date ?? '',
    expiryDate: r.expiry_date ?? null,
    fileName: r.file_name ?? null,
    fileDataUrl: r.file_path ?? null,
    fileSize: r.file_size != null ? Number(r.file_size) : null,
    notes: r.notes ?? '',
    createdAt: r.created_at ?? new Date().toISOString(),
  }
}

function documentToRow(d: VehicleDocument, userId: string) {
  return {
    id: d.id,
    user_id: userId,
    vehicle_id: d.vehicleId,
    type: d.type,
    title: d.title,
    issue_date: d.issueDate || null,
    expiry_date: d.expiryDate,
    file_name: d.fileName,
    file_size: d.fileSize,
    file_path: d.fileDataUrl,
    notes: d.notes,
    created_at: d.createdAt,
  }
}

function rowToFuelLog(r: Record<string, any>): FuelLog {
  return {
    id: r.id,
    vehicleId: r.vehicle_id,
    date: r.date,
    mileage: Number(r.mileage ?? 0),
    liters: Number(r.liters ?? 0),
    pricePerUnit: Number(r.price_per_unit ?? 0),
    total: Number(r.total ?? 0),
    fullTank: r.full_tank ?? true,
    station: r.station ?? '',
    notes: r.notes ?? '',
    createdAt: r.created_at ?? new Date().toISOString(),
  }
}

function fuelLogToRow(f: FuelLog, userId: string) {
  return {
    id: f.id,
    user_id: userId,
    vehicle_id: f.vehicleId,
    date: f.date,
    mileage: f.mileage,
    liters: f.liters,
    price_per_unit: f.pricePerUnit,
    total: f.total,
    full_tank: f.fullTank,
    station: f.station,
    notes: f.notes,
    created_at: f.createdAt,
  }
}

function rowToExpense(r: Record<string, any>): Expense {
  return {
    id: r.id,
    vehicleId: r.vehicle_id,
    date: r.date,
    type: r.type ?? 'other',
    amount: Number(r.amount ?? 0),
    note: r.note ?? '',
    createdAt: r.created_at ?? new Date().toISOString(),
  }
}

function expenseToRow(e: Expense, userId: string) {
  return { id: e.id, user_id: userId, vehicle_id: e.vehicleId, date: e.date, type: e.type, amount: e.amount, note: e.note, created_at: e.createdAt }
}

function rowToShareLink(r: Record<string, any>): ShareLink {
  return {
    id: r.id,
    vehicleId: r.vehicle_id,
    token: r.token,
    createdAt: r.created_at ?? new Date().toISOString(),
    revokedAt: r.revoked_at ?? null,
  }
}

function shareLinkToRow(l: ShareLink, userId: string) {
  return { id: l.id, user_id: userId, vehicle_id: l.vehicleId, token: l.token, created_at: l.createdAt, revoked_at: l.revokedAt }
}

/* ============ load ============ */

export async function loadFromSupabase(userId: string): Promise<Partial<AppData> | null> {
  if (!supabase) return null
  try {
    const [vehicles, workshops, serviceRecords, reminders, documents, fuelLogs, expenses, odometerReadings, shareLinks] = await Promise.all([
      supabase.from('vehicles').select('*').eq('user_id', userId),
      supabase.from('workshops').select('*').eq('user_id', userId),
      supabase
        .from('service_records')
        .select('*, service_record_items(*), attachments(*)')
        .eq('user_id', userId),
      supabase.from('reminders').select('*').eq('user_id', userId),
      supabase.from('documents').select('*').eq('user_id', userId),
      supabase.from('fuel_logs').select('*').eq('user_id', userId),
      supabase.from('expenses').select('*').eq('user_id', userId),
      supabase.from('odometer_readings').select('*').eq('user_id', userId),
      supabase.from('share_links').select('*').eq('user_id', userId),
    ])

    const err = [vehicles, workshops, serviceRecords, reminders, documents, fuelLogs, expenses, odometerReadings, shareLinks].find((r) => r.error)?.error
    if (err) {
      console.warn('Supabase load error', err)
      return null
    }

    return {
      vehicles: (vehicles.data ?? []).map(rowToVehicle),
      workshops: (workshops.data ?? []).map(rowToWorkshop),
      serviceRecords: (serviceRecords.data ?? []).map(rowToRecord),
      reminders: (reminders.data ?? []).map(rowToReminder),
      documents: (documents.data ?? []).map(rowToDocument),
      fuelLogs: (fuelLogs.data ?? []).map(rowToFuelLog),
      expenses: (expenses.data ?? []).map(rowToExpense),
      odometerReadings: (odometerReadings.data ?? []).map(rowToOdometerReading),
      shareLinks: (shareLinks.data ?? []).map(rowToShareLink),
    }
  } catch (e) {
    console.warn('Supabase load error', e)
    return null
  }
}

/* ============ sync ============ */

export async function syncToSupabase(data: AppData, userId: string, allowDelete = false): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' }
  try {
    // 1. Parent tables (upsert)
    const upserts: PromiseLike<any>[] = []
    if (data.vehicles.length) upserts.push(supabase.from('vehicles').upsert(data.vehicles.map((v) => vehicleToRow(v, userId))))
    if (data.workshops.length) upserts.push(supabase.from('workshops').upsert(data.workshops.map((w) => workshopToRow(w, userId))))
    if (data.serviceRecords.length) upserts.push(supabase.from('service_records').upsert(data.serviceRecords.map((r) => recordToRow(r, userId))))
    if (data.reminders.length) upserts.push(supabase.from('reminders').upsert(data.reminders.map((r) => reminderToRow(r, userId))))
    if (data.documents.length) upserts.push(supabase.from('documents').upsert(data.documents.map((d) => documentToRow(d, userId))))
    if (data.fuelLogs.length) upserts.push(supabase.from('fuel_logs').upsert(data.fuelLogs.map((f) => fuelLogToRow(f, userId))))
    if (data.expenses.length) upserts.push(supabase.from('expenses').upsert(data.expenses.map((e) => expenseToRow(e, userId))))
    if (data.odometerReadings.length) upserts.push(supabase.from('odometer_readings').upsert(data.odometerReadings.map((o) => odometerReadingToRow(o, userId))))
    if (data.shareLinks.length) upserts.push(supabase.from('share_links').upsert(data.shareLinks.map((l) => shareLinkToRow(l, userId))))

    const results = await Promise.all(upserts)
    const failed = results.find((r) => r?.error)?.error
    if (failed) return { ok: false, error: failed.message ?? String(failed) }

    // 2. Child rows: delete + re-insert (idempotent)
    const recordIds = data.serviceRecords.map((r) => r.id)
    if (recordIds.length) {
      await supabase.from('service_record_items').delete().in('service_record_id', recordIds)
      await supabase.from('attachments').delete().in('service_record_id', recordIds)

      const items = data.serviceRecords.flatMap((r) =>
        r.parts.map((p, i) => ({
          id: p.id,
          user_id: userId,
          service_record_id: r.id,
          name: p.name,
          brand: p.brand,
          part_number: p.partNumber,
          qty: p.qty,
          unit_price: p.unitPrice,
          sort: i,
        }))
      )
      const attachments = data.serviceRecords.flatMap((r) =>
        r.attachments.map((a) => ({
          id: a.id,
          user_id: userId,
          service_record_id: r.id,
          name: a.name,
          type: a.type,
          size: a.size,
          file_path: a.dataUrl,
          created_at: r.createdAt,
        }))
      )
      if (items.length) {
        const { error } = await supabase.from('service_record_items').insert(items)
        if (error) return { ok: false, error: error.message }
      }
      if (attachments.length) {
        const { error } = await supabase.from('attachments').insert(attachments)
        if (error) return { ok: false, error: error.message }
      }
    }

    // 3. Delete rows that no longer exist locally (only after a confirmed load)
    if (allowDelete) await deleteOrphans(data, userId)

    return { ok: true }
  } catch (e) {
    console.warn('Supabase sync error', e)
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

async function deleteOrphans(data: AppData, userId: string) {
  if (!supabase) return
  const vehicleIds = data.vehicles.map((v) => v.id)
  const workshops = data.workshops.map((w) => w.id)
  const records = data.serviceRecords.map((r) => r.id)
  const reminders = data.reminders.map((r) => r.id)
  const documents = data.documents.map((d) => d.id)
  const fuel = data.fuelLogs.map((f) => f.id)
  const expenses = data.expenses.map((e) => e.id)
  const odometerReadings = data.odometerReadings.map((o) => o.id)
  const links = data.shareLinks.map((l) => l.id)

  const deletes: PromiseLike<any>[] = []
  const inList = (ids: string[]) => (ids.length ? `(${ids.map((i) => `"${i}"`).join(',')})` : '("__none__")')
  deletes.push(supabase.from('vehicles').delete().eq('user_id', userId).not('id', 'in', inList(vehicleIds)))
  deletes.push(supabase.from('workshops').delete().eq('user_id', userId).not('id', 'in', inList(workshops)))
  deletes.push(supabase.from('service_records').delete().eq('user_id', userId).not('id', 'in', inList(records)))
  deletes.push(supabase.from('reminders').delete().eq('user_id', userId).not('id', 'in', inList(reminders)))
  deletes.push(supabase.from('documents').delete().eq('user_id', userId).not('id', 'in', inList(documents)))
  deletes.push(supabase.from('fuel_logs').delete().eq('user_id', userId).not('id', 'in', inList(fuel)))
  deletes.push(supabase.from('expenses').delete().eq('user_id', userId).not('id', 'in', inList(expenses)))
  deletes.push(supabase.from('odometer_readings').delete().eq('user_id', userId).not('id', 'in', inList(odometerReadings)))
  deletes.push(supabase.from('share_links').delete().eq('user_id', userId).not('id', 'in', inList(links)))
  await Promise.all(deletes)
}

/* ============ public share link =============== */

export interface SharedVehicleData {
  vehicle: Vehicle
  records: ServiceRecord[]
  reminders: Reminder[]
  documents: VehicleDocument[]
}

/** Public read of a shared vehicle via the SECURITY DEFINER RPC (no auth required). */
export async function fetchSharedVehicle(token: string): Promise<SharedVehicleData | null> {
  if (!supabase) return null
  try {
    const { data, error } = await supabase.rpc('get_shared_vehicle', { p_token: token })
    if (error || !data) return null
    return {
      vehicle: rowToVehicle(data.vehicle),
      records: (data.records ?? []).map(rowToRecord),
      reminders: (data.reminders ?? []).map(rowToReminder),
      documents: (data.documents ?? []).map(rowToDocument),
    }
  } catch (e) {
    console.warn('Shared vehicle fetch error', e)
    return null
  }
}

function rowToOdometerReading(r: Record<string, any>): OdometerReading {
  return {
    id: r.id,
    vehicleId: r.vehicle_id,
    date: r.date,
    mileage: Number(r.mileage ?? 0),
    note: r.note ?? '',
    createdAt: r.created_at ?? new Date().toISOString(),
  }
}

function odometerReadingToRow(o: OdometerReading, userId: string) {
  return {
    id: o.id,
    user_id: userId,
    vehicle_id: o.vehicleId,
    date: o.date,
    mileage: o.mileage,
    note: o.note,
    created_at: o.createdAt,
  }
}
