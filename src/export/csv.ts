import type { ServiceRecord, Vehicle } from '@/types'
import { uid } from '@/lib/utils'

function escapeCsv(value: string | number): string {
  const s = String(value ?? '')
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"'
  }
  return s
}

export function exportServicesCsv(records: ServiceRecord[], vehicle: Vehicle): string {
  const header = ['date', 'mileage', 'types', 'workshop', 'labor_cost', 'parts_cost', 'total', 'notes', 'diy']
  const rows = records.map((r) => [
    r.date,
    r.mileage,
    r.types.join('|'),
    r.workshop,
    r.laborCost.toFixed(2),
    r.partsCost.toFixed(2),
    r.total.toFixed(2),
    r.notes,
    r.diy ? 'yes' : 'no',
  ])
  const lines = [header.join(',')]
  for (const row of rows) lines.push(row.map(escapeCsv).join(','))
  return lines.join('\n')
}

export function exportFullDataJson(data: unknown): string {
  return JSON.stringify(data, null, 2)
}

export function downloadBlob(content: string | Blob, filename: string, mime: string) {
  const blob = typeof content === 'string' ? new Blob([content], { type: mime }) : content
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Simple CSV parser (handles quoted fields with commas/quotes/newlines) */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let current: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0
  while (i < text.length) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i++
        continue
      }
      field += c
      i++
      continue
    }
    if (c === '"') {
      inQuotes = true
      i++
      continue
    }
    if (c === ',') {
      current.push(field)
      field = ''
      i++
      continue
    }
    if (c === '\n') {
      current.push(field)
      rows.push(current)
      current = []
      field = ''
      i++
      continue
    }
    if (c === '\r') {
      i++
      continue
    }
    field += c
    i++
  }
  if (field.length > 0 || current.length > 0) {
    current.push(field)
    rows.push(current)
  }
  return rows.filter((r) => r.length > 1 || r[0] !== '')
}

export interface ImportedRecord {
  vehicleId: string
  date: string
  mileage: number
  types: ServiceRecord['types']
  workshop: string
  workshopId: string | null
  parts: { id: string; name: string; brand: string; partNumber: string; qty: number; unitPrice: number }[]
  laborCost: number
  partsCost: number
  total: number
  notes: string
  diy: boolean
  attachments: []
}

export function parseServicesCsv(text: string, vehicleId: string, validTypes: string[]): { records: ImportedRecord[]; errors: string[] } {
  const rows = parseCsv(text)
  if (rows.length < 2) return { records: [], errors: ['CSV has no data rows.'] }

  const header = rows[0].map((h) => h.trim().toLowerCase())
  const col = (name: string) => header.indexOf(name)

  const errors: string[] = []
  const records: ImportedRecord[] = []

  const dateCol = col('date')
  const mileageCol = col('mileage')
  const typesCol = col('types')
  const workshopCol = col('workshop')
  const laborCol = col('labor_cost')
  const notesCol = col('notes')
  const diyCol = col('diy')

  if (dateCol === -1 || mileageCol === -1) {
    errors.push('CSV must contain "date" and "mileage" columns.')
    return { records: [], errors }
  }

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]
    const lineNo = i + 1
    const date = row[dateCol]?.trim()
    const mileageRaw = row[mileageCol]?.trim()
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      errors.push(`Row ${lineNo}: invalid date "${date ?? ''}". Use YYYY-MM-DD.`)
      continue
    }
    const mileage = Number(mileageRaw)
    if (isNaN(mileage) || mileage < 0) {
      errors.push(`Row ${lineNo}: invalid mileage "${mileageRaw ?? ''}".`)
      continue
    }
    const typesRaw = typesCol >= 0 ? row[typesCol] : ''
    const types = (typesRaw || '')
      .split(/[|;]/)
      .map((t) => t.trim().toLowerCase().replace(/\s+/g, '-'))
      .filter((t) => validTypes.includes(t)) as ServiceRecord['types']
    if (types.length === 0) types.push('other')

    const labor = laborCol >= 0 ? Number(row[laborCol]?.trim()) || 0 : 0
    const diy = diyCol >= 0 ? /^(yes|true|1|y)$/i.test((row[diyCol] ?? '').trim()) : false

    const partsCost = 0
    const total = labor
    records.push({
      vehicleId,
      date,
      mileage,
      types,
      workshop: workshopCol >= 0 ? (row[workshopCol] ?? '').trim() : '',
      workshopId: null,
      parts: [],
      laborCost: labor,
      partsCost,
      total,
      notes: notesCol >= 0 ? (row[notesCol] ?? '').trim() : '',
      diy,
      attachments: [],
    })
  }

  return { records, errors }
}
