import { useMemo, useState } from 'react'
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom'
import { Car, Wrench, CalendarClock, FileText, Fuel, BarChart3, Download, ArrowLeft, Plus, Archive, Pencil, Share2, Gauge } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import { formatMileage } from '@/lib/format'
import { computeReminder } from '@/lib/reminders'
import { Button, Badge, EmptyState, Card } from '@/components/ui'
import { OdometerFormModal } from '@/components/modals'
import { cn } from '@/lib/utils'
import OverviewTab from '@/components/vehicleTabs/OverviewTab'
import ServicesTab from '@/components/vehicleTabs/ServicesTab'
import RemindersTab from '@/components/vehicleTabs/RemindersTab'
import DocumentsTab from '@/components/vehicleTabs/DocumentsTab'
import FuelTab from '@/components/vehicleTabs/FuelTab'
import StatsTab from '@/components/vehicleTabs/StatsTab'
import ExportTab from '@/components/vehicleTabs/ExportTab'

const TABS = [
  { id: 'overview', label: 'Overview', icon: Car },
  { id: 'services', label: 'Services', icon: Wrench },
  { id: 'reminders', label: 'Reminders', icon: CalendarClock },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'fuel', label: 'Fuel & expenses', icon: Fuel },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'export', label: 'Export', icon: Download },
] as const

export type TabId = (typeof TABS)[number]['id']

export default function VehicleDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { data, archiveVehicle, pushToast } = useApp()
  const [odometerOpen, setOdometerOpen] = useState(false)

  const vehicle = data.vehicles.find((v) => v.id === id)

  const activeTab = (searchParams.get('tab') as TabId) || 'overview'

  if (!vehicle) {
    return (
      <div className="max-w-lg mx-auto">
        <Card className="p-6">
          <EmptyState icon={Car} title="Vehicle not found" message="It may have been deleted." action={<Button onClick={() => navigate('/garage')}>Back to garage</Button>} />
        </Card>
      </div>
    )
  }

  const setTab = (tab: TabId) => {
    setSearchParams(tab === 'overview' ? {} : { tab })
  }

  const records = data.serviceRecords.filter((r) => r.vehicleId === vehicle.id)
  const reminders = data.reminders.filter((r) => r.vehicleId === vehicle.id)
  const overdue = reminders.filter((r) => computeReminder(r, vehicle.currentMileage).status === 'overdue').length
  const dueSoon = reminders.filter((r) => computeReminder(r, vehicle.currentMileage).status === 'due-soon').length

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/garage')} className="h-10 w-10 rounded-xl bg-surface-raised border border-surface-border flex items-center justify-center text-ink-muted hover:text-ink transition-colors shrink-0" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink truncate">{vehicle.nickname || `${vehicle.make} ${vehicle.model}`}</h1>
            {vehicle.archived && <Badge tone="muted"><Archive className="h-3 w-3" /> Archived</Badge>}
          </div>
          <p className="text-xs text-ink-muted mt-0.5 truncate">{vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim && `· ${vehicle.trim}`}</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => setOdometerOpen(true)}>
            <Gauge className="h-4 w-4" /> Update odometer
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate(`/garage/${vehicle.id}/edit`)}>
            <Pencil className="h-4 w-4" /> Edit
          </Button>
          {!vehicle.archived && (
            <Button variant="ghost" size="sm" onClick={() => { archiveVehicle(vehicle.id); pushToast('Vehicle archived', 'info'); navigate('/garage') }}>
              <Archive className="h-4 w-4" /> Archive
            </Button>
          )}
        </div>
      </div>

      {/* Photo strip + key stats */}
      <Card className="overflow-hidden">
        <div className="grid sm:grid-cols-[200px_1fr]">
          <div className="h-40 sm:h-full bg-gradient-to-br from-surface-muted to-surface-raised relative">
            {vehicle.photoDataUrl ? (
              <img src={vehicle.photoDataUrl} alt={vehicle.nickname} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Car className="h-14 w-14 text-ink-faint" />
              </div>
            )}
          </div>
          <div className="p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint">Odometer</div>
                <div className="text-xl font-extrabold text-ink tabular mt-1">{formatMileage(vehicle.currentMileage, data.units)}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint">Records</div>
                <div className="text-xl font-extrabold text-ink tabular mt-1">{records.length}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint">Health</div>
                <div className="mt-1">
                  {overdue > 0 ? <Badge tone="danger">{overdue} overdue</Badge> : dueSoon > 0 ? <Badge tone="warn">{dueSoon} soon</Badge> : <Badge tone="ok">All clear</Badge>}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-ink-faint">Plate</div>
                <div className="text-sm font-bold text-ink tabular mt-1.5">{vehicle.licensePlate || '—'}</div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="sticky top-0 z-30 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-surface/95 backdrop-blur-md">
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mb-1" style={{ scrollbarWidth: 'none' }}>
          {TABS.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all shrink-0',
                  active ? 'bg-accent text-accent-foreground shadow-soft' : 'bg-surface-raised border border-surface-border text-ink-muted hover:text-ink hover:border-ink-faint'
                )}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="pb-24 lg:pb-6">
        {activeTab === 'overview' && <OverviewTab vehicle={vehicle} />}
        {activeTab === 'services' && <ServicesTab vehicle={vehicle} />}
        {activeTab === 'reminders' && <RemindersTab vehicle={vehicle} />}
        {activeTab === 'documents' && <DocumentsTab vehicle={vehicle} />}
        {activeTab === 'fuel' && <FuelTab vehicle={vehicle} />}
        {activeTab === 'stats' && <StatsTab vehicle={vehicle} />}
        {activeTab === 'export' && <ExportTab vehicle={vehicle} />}
      </div>

      <OdometerFormModal open={odometerOpen} onClose={() => setOdometerOpen(false)} vehicleId={vehicle.id} />
    </div>
  )
}
