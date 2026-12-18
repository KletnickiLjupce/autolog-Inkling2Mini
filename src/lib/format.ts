import { format, parseISO, isValid } from 'date-fns'
import type { Currency, Units } from '@/types'

export function formatCurrency(amount: number, currency: Currency = 'EUR'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'JPY' ? 0 : 2,
      maximumFractionDigits: currency === 'JPY' ? 0 : 2,
    }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currency}`
  }
}

export function formatMileage(km: number, units: Units = 'km'): string {
  if (units === 'mi') {
    const mi = km * 0.621371
    return `${Math.round(mi).toLocaleString()} mi`
  }
  return `${Math.round(km).toLocaleString()} km`
}

export function formatDistanceShort(km: number, units: Units = 'km'): string {
  if (units === 'mi') return `${Math.round(km * 0.621371).toLocaleString()} mi`
  return `${Math.round(km).toLocaleString()} km`
}

export function kmToUnit(km: number, units: Units = 'km'): number {
  return units === 'mi' ? km * 0.621371 : km
}

export function unitToKm(value: number, units: Units = 'km'): number {
  return units === 'mi' ? value / 0.621371 : value
}

export function formatDate(iso: string | null, pattern: 'dd/mm/yyyy' | 'mm/dd/yyyy' | 'yyyy-mm-dd' = 'dd/mm/yyyy'): string {
  if (!iso) return '—'
  const d = parseISO(iso.length === 10 ? iso + 'T00:00:00' : iso)
  if (!isValid(d)) return '—'
  const fmt = pattern === 'dd/mm/yyyy' ? 'dd/MM/yyyy' : pattern === 'mm/dd/yyyy' ? 'MM/dd/yyyy' : 'yyyy-MM-dd'
  return format(d, fmt)
}

export function formatDateShort(iso: string | null, pattern: 'dd/mm/yyyy' | 'mm/dd/yyyy' | 'yyyy-mm-dd' = 'dd/mm/yyyy'): string {
  if (!iso) return '—'
  const d = parseISO(iso.length === 10 ? iso + 'T00:00:00' : iso)
  if (!isValid(d)) return '—'
  return format(d, 'dd MMM yy')
}

export function formatRelative(iso: string | null): string {
  if (!iso) return '—'
  const d = parseISO(iso.length === 10 ? iso + 'T00:00:00' : iso)
  if (!isValid(d)) return '—'
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const days = Math.round(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 0) {
    const ahead = Math.abs(days)
    if (ahead === 1) return 'Tomorrow'
    if (ahead < 30) return `in ${ahead} days`
    return format(d, 'dd MMM yyyy')
  }
  if (days < 7) return `${days} days ago`
  if (days < 30) return `${Math.round(days / 7)} weeks ago`
  if (days < 365) return `${Math.round(days / 30)} months ago`
  return `${Math.round(days / 365)} years ago`
}

export function formatBytes(bytes: number | null): string {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7) // yyyy-mm
}

export function monthLabel(key: string): string {
  const d = parseISO(key + '-01')
  if (!isValid(d)) return key
  return format(d, 'MMM yyyy')
}
