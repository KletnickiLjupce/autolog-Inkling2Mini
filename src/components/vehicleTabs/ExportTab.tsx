import { useMemo, useRef, useState } from 'react'
import { Download, FileText, Share2, RefreshCw, Link as LinkIcon, Copy, Trash2, Check, Upload, Shield, Eye, EyeOff, Lock } from 'lucide-react'
import type { Vehicle } from '@/types'
import { useApp } from '@/store/AppContext'
import { exportServiceBookPdf } from '@/export/pdf'
import { exportServicesCsv, exportFullDataJson, downloadBlob, parseServicesCsv, type ImportedRecord } from '@/export/csv'
import { SERVICE_TYPES } from '@/types'
import { Card, Button, Badge, EmptyState, SectionHeader, ConfirmDialog } from '@/components/ui'
import { cn } from '@/lib/utils'

export default function ExportTab({ vehicle }: { vehicle: Vehicle }) {
  const { data, importServiceRecords, createShareLink, revokeShareLink, pushToast } = useApp()
  const { currency, units, dateFormat } = data

  const [hideCosts, setHideCosts] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const [confirmRevoke, setConfirmRevoke] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [importErrors, setImportErrors] = useState<string[]>([])

  const records = useMemo(() => data.serviceRecords.filter((r) => r.vehicleId === vehicle.id), [data.serviceRecords, vehicle.id])
  const reminders = useMemo(() => data.reminders.filter((r) => r.vehicleId === vehicle.id), [data.reminders, vehicle.id])
  const documents = useMemo(() => data.documents.filter((d) => d.vehicleId === vehicle.id), [data.documents, vehicle.id])
  const fuelLogs = useMemo(() => data.fuelLogs.filter((f) => f.vehicleId === vehicle.id), [data.fuelLogs, vehicle.id])
  const expenses = useMemo(() => data.expenses.filter((e) => e.vehicleId === vehicle.id), [data.expenses, vehicle.id])
  const workshops = useMemo(() => data.workshops, [data.workshops])

  const activeLinks = data.shareLinks.filter((l) => l.vehicleId === vehicle.id && !l.revokedAt)

  const handlePdf = async () => {
    try {
      await exportServiceBookPdf(vehicle, records, reminders, documents, fuelLogs, expenses, workshops, { hideCosts, units, currency, dateFormat })
      pushToast('PDF exported', 'success')
    } catch (e) {
      console.error(e)
      pushToast('PDF export failed', 'error')
    }
  }

  const handleCsv = () => {
    const csv = exportServicesCsv(records, vehicle)
    downloadBlob(csv, `autolog-services-${vehicle.make}-${vehicle.model}.csv`.replace(/\s+/g, '-').toLowerCase(), 'text/csv')
    pushToast('CSV exported', 'success')
  }

  const handleJson = () => {
    const json = exportFullDataJson({
      vehicle,
      serviceRecords: records,
      reminders,
      documents,
      fuelLogs,
      expenses,
      odometerReadings: data.odometerReadings.filter((o) => o.vehicleId === vehicle.id),
      workshops,
      exportedAt: new Date().toISOString(),
    })
    downloadBlob(json, `autolog-${vehicle.make}-${vehicle.model}.json`.replace(/\s+/g, '-').toLowerCase(), 'application/json')
    pushToast('JSON exported', 'success')
  }

  const handleImport = async (file: File | null) => {
    if (!file) return
    setImportErrors([])
    try {
      const text = await file.text()
      const validTypes = SERVICE_TYPES.map((t) => t.value)
      const { records: parsed, errors } = parseServicesCsv(text, vehicle.id, validTypes)
      if (errors.length) setImportErrors(errors)
      if (parsed.length === 0) {
        pushToast('No valid records found', 'error')
        return
      }
      const count = importServiceRecords(parsed as ImportedRecord[])
      pushToast(`Imported ${count} service ${count === 1 ? 'record' : 'records'}`, 'success')
    } catch {
      pushToast('Import failed', 'error')
    }
  }

  const handleCreateShare = () => {
    createShareLink(vehicle.id)
    setShowShare(true)
    pushToast('Share link created', 'success')
  }

  const handleCopy = (token: string) => {
    const url = `${window.location.origin}/shared/${token}`
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const handleRevoke = (id: string) => {
    revokeShareLink(id)
    setConfirmRevoke(null)
    pushToast('Share link revoked', 'info')
  }

  return (
    <div className="space-y-6">
      {/* PDF */}
      <section>
        <SectionHeader title="Service book PDF" subtitle="A professionally formatted export — perfect for selling" />
        <Card className="p-5 space-y-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={hideCosts} onChange={(e) => setHideCosts(e.target.checked)} className="h-4 w-4 rounded accent-[#f5b73c]" />
            <span className="text-sm font-semibold text-ink">Hide costs</span>
            <span className="text-xs text-ink-faint">— useful when selling to a private buyer</span>
          </label>
          <Button onClick={handlePdf} size="lg" className="w-full sm:w-auto">
            {hideCosts ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            Export PDF
          </Button>
          <p className="text-xs text-ink-faint">Includes cover page with car photo and details, service history table, reminders and documents.</p>
        </Card>
      </section>

      {/* CSV / JSON */}
      <section>
        <SectionHeader title="Data export" subtitle="Download your data in portable formats" />
        <div className="grid sm:grid-cols-3 gap-3">
          <Card className="p-4 flex flex-col gap-2 hover:shadow-lift transition-shadow">
            <FileText className="h-6 w-6 text-accent" />
            <h3 className="text-sm font-bold text-ink">Services CSV</h3>
            <p className="text-xs text-ink-muted">{records.length} records · spreadsheet-friendly</p>
            <Button variant="outline" size="sm" onClick={handleCsv} className="mt-auto"><Download className="h-3.5 w-3.5" /> Download</Button>
          </Card>
          <Card className="p-4 flex flex-col gap-2 hover:shadow-lift transition-shadow">
            <Download className="h-6 w-6 text-accent" />
            <h3 className="text-sm font-bold text-ink">Full data JSON</h3>
            <p className="text-xs text-ink-muted">Complete vehicle record · backup</p>
            <Button variant="outline" size="sm" onClick={handleJson} className="mt-auto"><Download className="h-3.5 w-3.5" /> Download</Button>
          </Card>
          <Card className="p-4 flex flex-col gap-2 hover:shadow-lift transition-shadow">
            <Upload className="h-6 w-6 text-accent" />
            <h3 className="text-sm font-bold text-ink">Import CSV</h3>
            <p className="text-xs text-ink-muted">Add services from a CSV file</p>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} className="mt-auto"><Upload className="h-3.5 w-3.5" /> Choose file</Button>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => handleImport(e.target.files?.[0] ?? null)} />
          </Card>
        </div>
        {importErrors.length > 0 && (
          <Card className="p-4 mt-3 border-danger/30">
            <div className="text-xs font-bold text-danger mb-2">Import errors</div>
            <ul className="space-y-1">
              {importErrors.slice(0, 8).map((e, i) => <li key={i} className="text-xs text-ink-muted">· {e}</li>)}
            </ul>
          </Card>
        )}
      </section>

      {/* Share link */}
      <section>
        <SectionHeader title="Share link" subtitle="Read-only public view of the service history — revocable anytime" />
        <Card className="p-5">
          <div className="flex items-start gap-3 mb-4">
            <div className="h-11 w-11 rounded-2xl bg-accent/10 text-accent flex items-center justify-center shrink-0"><Share2 className="h-5 w-5" /></div>
            <div>
              <h3 className="text-sm font-bold text-ink">Public service book</h3>
              <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">A read-only page with the vehicle's service history. Anyone with the link can view it — costs are shown unless you hide them in the PDF export.</p>
            </div>
          </div>

          {activeLinks.length > 0 && (
            <div className="space-y-2.5 mb-4">
              {activeLinks.map((l) => {
                const url = `${window.location.origin}/shared/${l.token}`
                return (
                  <div key={l.id} className="flex items-center gap-2 bg-surface-muted border border-surface-border rounded-xl px-3 py-2">
                    <LinkIcon className="h-4 w-4 text-ink-faint shrink-0" />
                    <span className="flex-1 text-xs text-ink truncate font-mono">{url}</span>
                    <button onClick={() => handleCopy(l.token)} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-accent hover:bg-accent/10 transition-colors" aria-label="Copy">
                      {copied ? <Check className="h-4 w-4 text-ok" /> : <Copy className="h-4 w-4" />}
                    </button>
                    <button onClick={() => setConfirmRevoke(l.id)} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors" aria-label="Revoke"><Trash2 className="h-4 w-4" /></button>
                  </div>
                )
              })}
            </div>
          )}

          <Button variant="outline" onClick={handleCreateShare}>
            <Share2 className="h-4 w-4" /> {activeLinks.length > 0 ? 'Create another link' : 'Create share link'}
          </Button>
          <p className="text-xs text-ink-faint mt-3 leading-relaxed">Note: when Supabase is configured, share links are readable by anyone with the link on any device. Without Supabase, links only work on this device.</p>
        </Card>
      </section>

      <ConfirmDialog open={!!confirmRevoke} onClose={() => setConfirmRevoke(null)} onConfirm={() => confirmRevoke && handleRevoke(confirmRevoke)} title="Revoke share link?" message="Anyone with this link will no longer be able to view the service history. This cannot be undone." confirmLabel="Revoke" />
    </div>
  )
}
