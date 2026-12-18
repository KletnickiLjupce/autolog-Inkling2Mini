import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type Dispatch, type SetStateAction } from 'react'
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
  Profile,
  Units,
  Currency,
  Theme,
  ServiceType,
} from '@/types'
import { uid, todayISO } from '@/lib/utils'
import { seedData } from '@/data/seed'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { loadFromSupabase, syncToSupabase } from '@/lib/supabaseData'

const STORAGE_KEY = 'autolog:v1'

const emptyData = (): AppData => ({
  profile: null,
  onboarded: false,
  units: 'km',
  currency: 'EUR',
  language: 'en',
  dateFormat: 'dd/mm/yyyy',
  theme: 'dark',
  vehicles: [],
  serviceRecords: [],
  reminders: [],
  documents: [],
  workshops: [],
  fuelLogs: [],
  expenses: [],
  odometerReadings: [],
  shareLinks: [],
  seeded: false,
})

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppData
      if (parsed && typeof parsed === 'object') {
        return { ...emptyData(), ...parsed }
      }
    }
  } catch (e) {
    console.warn('Failed to load data', e)
  }
  return emptyData()
}

function saveData(data: AppData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (e) {
    console.warn('Failed to save data', e)
  }
}

export interface ToastItem {
  id: string
  message: string
  kind: 'success' | 'error' | 'info'
}

export type SyncStatus = 'idle' | 'loading' | 'syncing' | 'synced' | 'error'

interface AppContextValue {
  data: AppData
  setData: Dispatch<SetStateAction<AppData>>
  toasts: ToastItem[]
  pushToast: (message: string, kind?: ToastItem['kind']) => void
  dismissToast: (id: string) => void
  // supabase
  syncStatus: SyncStatus
  supabaseUserId: string | null
  isSupabase: boolean
  demoMode: boolean
  setDemoMode: (v: boolean) => void
  // helpers
  getVehicle: (id: string) => Vehicle | undefined
  getVehicleByToken: (token: string) => { vehicle: Vehicle; link: ShareLink } | undefined
  // domain actions
  updateProfile: (patch: Partial<Profile>) => void
  setOnboarded: (onboarded: boolean) => void
  setUnits: (u: Units) => void
  setCurrency: (c: Currency) => void
  setTheme: (t: Theme) => void
  setDateFormat: (f: AppData['dateFormat']) => void
  addVehicle: (v: Omit<Vehicle, 'id' | 'createdAt' | 'archived' | 'archivedAt'>) => Vehicle
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void
  archiveVehicle: (id: string) => void
  unarchiveVehicle: (id: string) => void
  deleteVehicle: (id: string) => void
  addServiceRecord: (input: Omit<ServiceRecord, 'id' | 'createdAt' | 'updatedAt' | 'partsCost' | 'total'>) => ServiceRecord
  updateServiceRecord: (id: string, patch: Partial<ServiceRecord>) => void
  deleteServiceRecord: (id: string) => void
  addReminder: (input: Omit<Reminder, 'id' | 'createdAt'>) => Reminder
  updateReminder: (id: string, patch: Partial<Reminder>) => void
  deleteReminder: (id: string) => void
  addDocument: (input: Omit<VehicleDocument, 'id' | 'createdAt'>) => VehicleDocument
  updateDocument: (id: string, patch: Partial<VehicleDocument>) => void
  deleteDocument: (id: string) => void
  addWorkshop: (w: Omit<Workshop, 'id' | 'createdAt'>) => Workshop
  updateWorkshop: (id: string, patch: Partial<Workshop>) => void
  deleteWorkshop: (id: string) => void
  addFuelLog: (input: Omit<FuelLog, 'id' | 'createdAt'>) => FuelLog
  updateFuelLog: (id: string, patch: Partial<FuelLog>) => void
  deleteFuelLog: (id: string) => void
  addExpense: (input: Omit<Expense, 'id' | 'createdAt'>) => Expense
  updateExpense: (id: string, patch: Partial<Expense>) => void
  deleteExpense: (id: string) => void
  addOdometerReading: (input: Omit<OdometerReading, 'id' | 'createdAt'>) => OdometerReading
  deleteOdometerReading: (id: string) => void
  createShareLink: (vehicleId: string) => ShareLink
  revokeShareLink: (id: string) => void
  importServiceRecords: (records: Omit<ServiceRecord, 'id' | 'createdAt' | 'updatedAt'>[]) => number
  resetAll: () => void
  loadDemo: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData())
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const [demoMode, setDemoMode] = useState(false)

  // Track whether Supabase load has completed (enables orphan deletion)
  const loadedFromSupabase = useRef(false)
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const syncInFlight = useRef(false)
  const pendingSync = useRef(false)
  const lastSyncedData = useRef<string>('')
  const dataRef = useRef(data)
  useEffect(() => {
    dataRef.current = data
  }, [data])

  // ── Resolve the Supabase session and keep data in sync with auth state ──
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSyncStatus('idle')
      return
    }
    let cancelled = false

    const profileFromUser = (user: { user_metadata?: Record<string, unknown> | null; email?: string; created_at?: string }): Profile => ({
      name: (user.user_metadata?.name as string) ?? user.email?.split('@')[0] ?? 'User',
      email: user.email ?? '',
      createdAt: user.created_at ?? new Date().toISOString(),
    })

    const loadForUser = async (userId: string, profile: Profile) => {
      setSyncStatus('loading')
      try {
        const loaded = await loadFromSupabase(userId)
        if (cancelled) return
        if (loaded) {
          loadedFromSupabase.current = true
          const hasData = (loaded.vehicles?.length ?? 0) > 0
          setData((d) => {
            const merged: AppData = {
              ...d,
              profile,
              onboarded: hasData,
              vehicles: loaded.vehicles ?? [],
              serviceRecords: loaded.serviceRecords ?? [],
              reminders: loaded.reminders ?? [],
              documents: loaded.documents ?? [],
              workshops: loaded.workshops ?? [],
              fuelLogs: loaded.fuelLogs ?? [],
              expenses: loaded.expenses ?? [],
              odometerReadings: loaded.odometerReadings ?? [],
              shareLinks: loaded.shareLinks ?? [],
            }
            lastSyncedData.current = JSON.stringify(merged)
            return merged
          })
          setSyncStatus('synced')
        } else {
          setSyncStatus('error')
        }
      } catch (e) {
        console.warn('Supabase load error', e)
        if (!cancelled) setSyncStatus('error')
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        setSupabaseUserId(null)
        loadedFromSupabase.current = false
        lastSyncedData.current = ''
        setDemoMode(false)
        setSyncStatus('idle')
        // Clear the session identity so the app returns to the welcome screen.
        // Local data is kept (it may be a demo) but is never synced without a session.
        setData((d) => ({ ...d, profile: null, onboarded: false }))
        return
      }
      const user = session.user
      const profile = profileFromUser(user)
      setSupabaseUserId(user.id)
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
        // A real session means we are no longer in local demo mode
        setDemoMode(false)
        loadForUser(user.id, profile)
      }
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Persist locally on every change ──
  useEffect(() => {
    saveData(data)
  }, [data])

  // ── Debounced Supabase sync ──
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !supabaseUserId || demoMode) return
    if (!loadedFromSupabase.current) return

    const snapshot = JSON.stringify(data)
    if (snapshot === lastSyncedData.current) return

    if (syncTimer.current) clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(() => {
      syncNow(snapshot)
    }, 1500)

    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, supabaseUserId, demoMode])

  async function syncNow(snapshot: string) {
    if (syncInFlight.current) {
      pendingSync.current = true
      return
    }
    if (!supabaseUserId) return
    syncInFlight.current = true
    setSyncStatus('syncing')
    try {
      const parsed = JSON.parse(snapshot) as AppData
      const result = await syncToSupabase(parsed, supabaseUserId, true)
      if (result.ok) {
        lastSyncedData.current = snapshot
        setSyncStatus('synced')
      } else {
        console.warn('Sync failed', result.error)
        setSyncStatus('error')
      }
    } catch (e) {
      console.warn('Sync error', e)
      setSyncStatus('error')
    } finally {
      syncInFlight.current = false
      if (pendingSync.current) {
        pendingSync.current = false
        const snap = JSON.stringify(dataRef.current)
        if (snap !== lastSyncedData.current) syncNow(snap)
      }
    }
  }

  const pushToast = (message: string, kind: ToastItem['kind'] = 'success') => {
    const id = uid()
    setToasts((t) => [...t, { id, message, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }

  const dismissToast = (id: string) => setToasts((t) => t.filter((x) => x.id !== id))

  const getVehicle = (id: string) => data.vehicles.find((v) => v.id === id)

  const getVehicleByToken = (token: string) => {
    const link = data.shareLinks.find((l) => l.token === token && !l.revokedAt)
    if (!link) return undefined
    const vehicle = data.vehicles.find((v) => v.id === link.vehicleId)
    if (!vehicle) return undefined
    return { vehicle, link }
  }

  const updateProfile = (patch: Partial<Profile>) => {
    setData((d) => ({ ...d, profile: d.profile ? { ...d.profile, ...patch } : { name: patch.name ?? '', email: patch.email ?? '', createdAt: todayISO() } }))
  }

  const setOnboarded = (onboarded: boolean) => setData((d) => ({ ...d, onboarded }))
  const setUnits = (u: Units) => setData((d) => ({ ...d, units: u }))
  const setCurrency = (c: Currency) => setData((d) => ({ ...d, currency: c }))
  const setTheme = (t: Theme) => setData((d) => ({ ...d, theme: t }))
  const setDateFormat = (f: AppData['dateFormat']) => setData((d) => ({ ...d, dateFormat: f }))

  const addVehicle = (v: Omit<Vehicle, 'id' | 'createdAt' | 'archived' | 'archivedAt'>) => {
    const vehicle: Vehicle = { ...v, id: uid(), archived: false, archivedAt: null, createdAt: new Date().toISOString() }
    setData((d) => ({ ...d, vehicles: [vehicle, ...d.vehicles] }))
    return vehicle
  }

  const updateVehicle = (id: string, patch: Partial<Vehicle>) => {
    setData((d) => ({ ...d, vehicles: d.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)) }))
  }

  const archiveVehicle = (id: string) => {
    setData((d) => ({
      ...d,
      vehicles: d.vehicles.map((v) => (v.id === id ? { ...v, archived: true, archivedAt: new Date().toISOString() } : v)),
    }))
  }

  const unarchiveVehicle = (id: string) => {
    setData((d) => ({
      ...d,
      vehicles: d.vehicles.map((v) => (v.id === id ? { ...v, archived: false, archivedAt: null } : v)),
    }))
  }

  const deleteVehicle = (id: string) => {
    setData((d) => ({
      ...d,
      vehicles: d.vehicles.filter((v) => v.id !== id),
      serviceRecords: d.serviceRecords.filter((r) => r.vehicleId !== id),
      reminders: d.reminders.filter((r) => r.vehicleId !== id),
      documents: d.documents.filter((x) => x.vehicleId !== id),
      fuelLogs: d.fuelLogs.filter((f) => f.vehicleId !== id),
      expenses: d.expenses.filter((e) => e.vehicleId !== id),
      odometerReadings: d.odometerReadings.filter((o) => o.vehicleId !== id),
      shareLinks: d.shareLinks.filter((l) => l.vehicleId !== id),
    }))
  }

  const applyServiceSideEffects = (d: AppData, record: ServiceRecord) => {
    const vehicle = d.vehicles.find((v) => v.id === record.vehicleId)
    const updatedVehicle = vehicle && record.mileage > vehicle.currentMileage
      ? { ...vehicle, currentMileage: record.mileage }
      : vehicle
    const vehicles = d.vehicles.map((v) => (v.id === record.vehicleId ? (updatedVehicle as Vehicle) : v))

    const reminders = d.reminders.map((r) => {
      if (r.vehicleId !== record.vehicleId) return r
      if (r.oneOff) return r
      if (!r.serviceType) return r
      if (!record.types.includes(r.serviceType as ServiceType)) return r
      return { ...r, lastDate: record.date, lastMileage: record.mileage }
    })

    return { ...d, vehicles, reminders }
  }

  const addServiceRecord = (input: Omit<ServiceRecord, 'id' | 'createdAt' | 'updatedAt' | 'partsCost' | 'total'>) => {
    const partsCost = input.parts.reduce((s, p) => s + p.qty * p.unitPrice, 0)
    const total = input.laborCost + partsCost
    const record: ServiceRecord = {
      ...input,
      id: uid(),
      partsCost,
      total,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setData((d) => {
      const withRecord = { ...d, serviceRecords: [record, ...d.serviceRecords] }
      return applyServiceSideEffects(withRecord, record)
    })
    return record
  }

  const updateServiceRecord = (id: string, patch: Partial<ServiceRecord>) => {
    setData((d) => {
      const idx = d.serviceRecords.findIndex((r) => r.id === id)
      if (idx === -1) return d
      const existing = d.serviceRecords[idx]
      const merged: ServiceRecord = { ...existing, ...patch, id: existing.id, updatedAt: new Date().toISOString() }
      const partsCost = merged.parts.reduce((s, p) => s + p.qty * p.unitPrice, 0)
      merged.partsCost = partsCost
      merged.total = merged.laborCost + partsCost
      const next = { ...d, serviceRecords: [...d.serviceRecords.slice(0, idx), merged, ...d.serviceRecords.slice(idx + 1)] }
      return applyServiceSideEffects(next, merged)
    })
  }

  const deleteServiceRecord = (id: string) => {
    setData((d) => ({ ...d, serviceRecords: d.serviceRecords.filter((r) => r.id !== id) }))
  }

  const addReminder = (input: Omit<Reminder, 'id' | 'createdAt'>) => {
    const reminder: Reminder = { ...input, id: uid(), createdAt: new Date().toISOString() }
    setData((d) => ({ ...d, reminders: [reminder, ...d.reminders] }))
    return reminder
  }

  const updateReminder = (id: string, patch: Partial<Reminder>) => {
    setData((d) => ({ ...d, reminders: d.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
  }

  const deleteReminder = (id: string) => {
    setData((d) => ({ ...d, reminders: d.reminders.filter((r) => r.id !== id) }))
  }

  const syncDocumentReminder = (d: AppData, doc: VehicleDocument) => {
    const existing = d.reminders.find((r) => r.documentId === doc.id)
    if (!doc.expiryDate) {
      if (existing) return { ...d, reminders: d.reminders.filter((r) => r.id !== existing.id) }
      return d
    }
    const title = `${doc.title} — ${doc.type} expiry`
    if (existing) {
      return { ...d, reminders: d.reminders.map((r) => (r.id === existing.id ? { ...r, title, dueDate: doc.expiryDate, lastDate: doc.expiryDate ?? r.lastDate, leadTimeDays: r.leadTimeDays } : r)) }
    }
    const reminder: Reminder = {
      id: uid(),
      vehicleId: doc.vehicleId,
      title,
      serviceType: null,
      intervalKm: null,
      intervalMonths: null,
      lastDate: doc.expiryDate,
      lastMileage: 0,
      oneOff: true,
      dueDate: doc.expiryDate,
      leadTimeDays: 30,
      leadTimeKm: 1000,
      createdAt: new Date().toISOString(),
      documentId: doc.id,
    }
    return { ...d, reminders: [reminder, ...d.reminders] }
  }

  const addDocument = (input: Omit<VehicleDocument, 'id' | 'createdAt'>) => {
    const doc: VehicleDocument = { ...input, id: uid(), createdAt: new Date().toISOString() }
    setData((d) => syncDocumentReminder({ ...d, documents: [doc, ...d.documents] }, doc))
    return doc
  }

  const updateDocument = (id: string, patch: Partial<VehicleDocument>) => {
    setData((d) => {
      const idx = d.documents.findIndex((x) => x.id === id)
      if (idx === -1) return d
      const merged = { ...d.documents[idx], ...patch, id: d.documents[idx].id }
      const next = { ...d, documents: [...d.documents.slice(0, idx), merged, ...d.documents.slice(idx + 1)] }
      return syncDocumentReminder(next, merged)
    })
  }

  const deleteDocument = (id: string) => {
    setData((d) => ({
      ...d,
      documents: d.documents.filter((x) => x.id !== id),
      reminders: d.reminders.filter((r) => r.documentId !== id),
    }))
  }

  const addWorkshop = (w: Omit<Workshop, 'id' | 'createdAt'>) => {
    const workshop: Workshop = { ...w, id: uid(), createdAt: new Date().toISOString() }
    setData((d) => ({ ...d, workshops: [workshop, ...d.workshops] }))
    return workshop
  }

  const updateWorkshop = (id: string, patch: Partial<Workshop>) => {
    setData((d) => ({ ...d, workshops: d.workshops.map((w) => (w.id === id ? { ...w, ...patch } : w)) }))
  }

  const deleteWorkshop = (id: string) => {
    setData((d) => ({
      ...d,
      workshops: d.workshops.filter((w) => w.id !== id),
      serviceRecords: d.serviceRecords.map((r) => (r.workshopId === id ? { ...r, workshopId: null, workshop: '' } : r)),
    }))
  }

  const addFuelLog = (input: Omit<FuelLog, 'id' | 'createdAt'>) => {
    const log: FuelLog = { ...input, id: uid(), createdAt: new Date().toISOString() }
    setData((d) => ({ ...d, fuelLogs: [log, ...d.fuelLogs] }))
    setData((d) => ({
      ...d,
      vehicles: d.vehicles.map((v) => (v.id === log.vehicleId && log.mileage > v.currentMileage ? { ...v, currentMileage: log.mileage } : v)),
    }))
    return log
  }

  const updateFuelLog = (id: string, patch: Partial<FuelLog>) => {
    setData((d) => ({ ...d, fuelLogs: d.fuelLogs.map((f) => (f.id === id ? { ...f, ...patch } : f)) }))
  }

  const deleteFuelLog = (id: string) => {
    setData((d) => ({ ...d, fuelLogs: d.fuelLogs.filter((f) => f.id !== id) }))
  }

  const addExpense = (input: Omit<Expense, 'id' | 'createdAt'>) => {
    const expense: Expense = { ...input, id: uid(), createdAt: new Date().toISOString() }
    setData((d) => ({ ...d, expenses: [expense, ...d.expenses] }))
    return expense
  }

  const updateExpense = (id: string, patch: Partial<Expense>) => {
    setData((d) => ({ ...d, expenses: d.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
  }

  const deleteExpense = (id: string) => {
    setData((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id) }))
  }

  const addOdometerReading = (input: Omit<OdometerReading, 'id' | 'createdAt'>) => {
    const reading: OdometerReading = { ...input, id: uid(), createdAt: new Date().toISOString() }
    setData((d) => ({
      ...d,
      odometerReadings: [reading, ...d.odometerReadings],
      vehicles: d.vehicles.map((v) => (v.id === input.vehicleId ? { ...v, currentMileage: input.mileage } : v)),
    }))
    return reading
  }

  const deleteOdometerReading = (id: string) => {
    setData((d) => ({ ...d, odometerReadings: d.odometerReadings.filter((o) => o.id !== id) }))
  }

  const createShareLink = (vehicleId: string) => {
    const link: ShareLink = { id: uid(), vehicleId, token: `${uid()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: new Date().toISOString(), revokedAt: null }
    setData((d) => ({ ...d, shareLinks: [link, ...d.shareLinks] }))
    return link
  }

  const revokeShareLink = (id: string) => {
    setData((d) => ({ ...d, shareLinks: d.shareLinks.map((l) => (l.id === id ? { ...l, revokedAt: new Date().toISOString() } : l)) }))
  }

  const importServiceRecords = (records: Omit<ServiceRecord, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    let count = 0
    setData((d) => {
      let next = { ...d }
      for (const r of records) {
        const partsCost = r.parts.reduce((s, p) => s + p.qty * p.unitPrice, 0)
        const record: ServiceRecord = {
          ...r,
          id: uid(),
          partsCost,
          total: r.laborCost + partsCost,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        next = { ...next, serviceRecords: [record, ...next.serviceRecords] }
        next = applyServiceSideEffects(next, record)
        count++
      }
      return next
    })
    return count
  }

  const resetAll = () => {
    localStorage.removeItem(STORAGE_KEY)
    setData({ ...emptyData(), seeded: true })
  }

  const loadDemo = () => {
    setDemoMode(true)
    setData(seedData())
  }

  const value: AppContextValue = useMemo(
    () => ({
      data,
      setData,
      toasts,
      pushToast,
      dismissToast,
      syncStatus,
      supabaseUserId,
      isSupabase: isSupabaseConfigured,
      demoMode,
      setDemoMode,
      getVehicle,
      getVehicleByToken,
      updateProfile,
      setOnboarded,
      setUnits,
      setCurrency,
      setTheme,
      setDateFormat,
      addVehicle,
      updateVehicle,
      archiveVehicle,
      unarchiveVehicle,
      deleteVehicle,
      addServiceRecord,
      updateServiceRecord,
      deleteServiceRecord,
      addReminder,
      updateReminder,
      deleteReminder,
      addDocument,
      updateDocument,
      deleteDocument,
      addWorkshop,
      updateWorkshop,
      deleteWorkshop,
      addFuelLog,
      updateFuelLog,
      deleteFuelLog,
      addExpense,
      updateExpense,
      deleteExpense,
      addOdometerReading,
      deleteOdometerReading,
      createShareLink,
      revokeShareLink,
      importServiceRecords,
      resetAll,
      loadDemo,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, toasts, syncStatus, supabaseUserId, demoMode]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
