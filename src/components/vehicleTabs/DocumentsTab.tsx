import { useMemo, useState } from 'react'
import { Plus, FileText, Pencil, Trash2, AlertTriangle, Clock, CheckCircle2, Upload } from 'lucide-react'
import type { Vehicle, VehicleDocument } from '@/types'
import { useApp } from '@/store/AppContext'
import { DOCUMENT_TYPES } from '@/types'
import { formatDate, formatBytes } from '@/lib/format'
import { Card, Button, Badge, EmptyState, ConfirmDialog, SectionHeader } from '@/components/ui'
import { DocumentFormModal } from '@/components/modals'
import { cn } from '@/lib/utils'

export default function DocumentsTab({ vehicle }: { vehicle: Vehicle }) {
  const { data, deleteDocument, pushToast } = useApp()
  const { dateFormat } = data

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<VehicleDocument | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<VehicleDocument | null>(null)

  const documents = useMemo(
    () => data.documents.filter((d) => d.vehicleId === vehicle.id).sort((a, b) => b.issueDate.localeCompare(a.issueDate)),
    [data.documents, vehicle.id]
  )

  const handleDelete = (d: VehicleDocument) => {
    deleteDocument(d.id)
    setConfirmDelete(null)
    pushToast('Document deleted', 'info')
  }

  const today = new Date()

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <p className="flex-1 text-sm text-ink-muted">Documents with an expiry date automatically create reminders.</p>
        <Button onClick={() => { setEditing(null); setShowForm(true) }}><Plus className="h-4 w-4" /> Add document</Button>
      </div>

      {documents.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={FileText} title="No documents yet" message="Store registration, insurance, inspection certificates and more." action={<Button onClick={() => { setEditing(null); setShowForm(true) }}>Add your first document</Button>} />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {documents.map((d) => {
            const expiry = d.expiryDate ? new Date(d.expiryDate) : null
            const expired = expiry ? expiry < today : false
            const soon = expiry ? (expiry.getTime() - today.getTime()) / 86400000 <= 60 && !expired : false
            const typeLabel = DOCUMENT_TYPES.find((t) => t.value === d.type)?.label ?? d.type
            return (
              <Card key={d.id} className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className={cn('h-11 w-11 rounded-2xl flex items-center justify-center shrink-0', expired ? 'bg-danger/10 text-danger' : soon ? 'bg-warn/10 text-warn' : 'bg-accent/10 text-accent')}>
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-ink truncate">{d.title}</span>
                      <Badge tone="muted" className="text-[10px]">{typeLabel}</Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-ink-muted flex-wrap">
                      <span>Issued {formatDate(d.issueDate, dateFormat)}</span>
                      {d.expiryDate && <span className={cn(expired ? 'text-danger font-semibold' : soon ? 'text-warn font-semibold' : '')}>Expires {formatDate(d.expiryDate, dateFormat)}</span>}
                      {d.fileName && <span className="text-ink-faint">· {d.fileName}</span>}
                    </div>
                    {d.notes && <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">{d.notes}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {expired ? <Badge tone="danger"><AlertTriangle className="h-3 w-3" /> Expired</Badge> : soon ? <Badge tone="warn"><Clock className="h-3 w-3" /> Expiring</Badge> : <Badge tone="ok"><CheckCircle2 className="h-3 w-3" /> Valid</Badge>}
                    <div className="flex gap-1">
                      {d.fileDataUrl && (
                        <a href={d.fileDataUrl} target="_blank" rel="noreferrer" className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-ink hover:bg-surface-muted transition-colors" aria-label="View file"><Upload className="h-3.5 w-3.5" /></a>
                      )}
                      <button onClick={() => { setEditing(d); setShowForm(true) }} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-ink hover:bg-surface-muted transition-colors" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => setConfirmDelete(d)} className="h-8 w-8 rounded-lg flex items-center justify-center text-ink-faint hover:text-danger hover:bg-danger/10 transition-colors" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <DocumentFormModal open={showForm} onClose={() => { setShowForm(false); setEditing(null) }} vehicleId={vehicle.id} existing={editing} />
      <ConfirmDialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={() => confirmDelete && handleDelete(confirmDelete)} title="Delete document?" message={`"${confirmDelete?.title}" will be deleted and its reminder will be removed. This cannot be undone.`} confirmLabel="Delete" />
    </div>
  )
}
