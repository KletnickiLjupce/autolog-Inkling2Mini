import { addMonths, differenceInCalendarDays, parseISO, isValid } from 'date-fns'
import type { Reminder } from '@/types'

export type ReminderStatus = 'overdue' | 'due-soon' | 'ok'

export interface ReminderStatusInfo {
  status: ReminderStatus
  /** Remaining in days (time-based) */
  daysLeft: number | null
  /** Remaining in km (mileage-based) */
  kmLeft: number | null
  /** The binding (whichever comes first) */
  effectiveDaysLeft: number | null
  effectiveKmLeft: number | null
  /** 0..1 progress of the binding interval */
  progress: number
  dueDate: string | null
  dueMileage: number | null
}

function parseDate(iso: string) {
  return parseISO(iso.length === 10 ? iso + 'T00:00:00' : iso)
}

/**
 * Compute the status of a reminder given the vehicle's current mileage and today.
 * A reminder is overdue if either interval is exceeded; due soon if within lead time; else ok.
 */
export function computeReminder(r: Reminder, currentMileage: number, today: Date = new Date()): ReminderStatusInfo {
  const lastDate = parseDate(r.lastDate)
  const validLast = isValid(lastDate)

  // One-off reminders use dueDate only
  if (r.oneOff && r.dueDate) {
    const due = parseDate(r.dueDate)
    const daysLeft = isValid(due) ? differenceInCalendarDays(due, today) : null
    return {
      status: daysLeft !== null && daysLeft <= 0 ? 'overdue' : daysLeft !== null && daysLeft <= r.leadTimeDays ? 'due-soon' : 'ok',
      daysLeft,
      kmLeft: null,
      effectiveDaysLeft: daysLeft,
      effectiveKmLeft: null,
      progress: daysLeft !== null ? clamp01(1 - daysLeft / Math.max(r.leadTimeDays, 1)) : 0,
      dueDate: r.dueDate,
      dueMileage: null,
    }
  }

  const intervalKm = r.intervalKm && r.intervalKm > 0 ? r.intervalKm : null
  const intervalMonths = r.intervalMonths && r.intervalMonths > 0 ? r.intervalMonths : null

  const dueDate = intervalMonths && validLast ? addMonths(lastDate, intervalMonths) : null
  const dueMileage = intervalKm ? r.lastMileage + intervalKm : null

  const daysLeft = dueDate ? differenceInCalendarDays(dueDate, today) : null
  const kmLeft = dueMileage !== null ? dueMileage - currentMileage : null

  const daysOverdue = daysLeft !== null && daysLeft <= 0
  const kmOverdue = kmLeft !== null && kmLeft <= 0

  let status: ReminderStatus = 'ok'
  if (daysOverdue || kmOverdue) {
    status = 'overdue'
  } else {
    const daysSoon = daysLeft !== null && daysLeft <= r.leadTimeDays
    const kmSoon = kmLeft !== null && kmLeft <= r.leadTimeKm
    if (daysSoon || kmSoon) status = 'due-soon'
  }

  // Binding interval: whichever runs out first (in proportional terms)
  let effectiveDaysLeft: number | null = daysLeft
  let effectiveKmLeft: number | null = kmLeft
  let progress = 0

  if (intervalKm && dueMileage !== null) {
    const total = intervalKm
    const used = Math.max(0, currentMileage - r.lastMileage)
    progress = clamp01(used / total)
    // Override effective values with the binding one
    const daysRemaining = daysLeft ?? Infinity
    const kmRemaining = kmLeft ?? Infinity
    if (daysRemaining <= kmRemaining) {
      effectiveDaysLeft = daysLeft
      effectiveKmLeft = kmLeft
    } else {
      effectiveDaysLeft = daysLeft
      effectiveKmLeft = kmLeft
    }
  } else if (intervalMonths && dueDate) {
    const totalDays = Math.max(1, differenceInCalendarDays(dueDate, lastDate))
    const used = Math.max(0, differenceInCalendarDays(today, lastDate))
    progress = clamp01(used / totalDays)
  }

  return { status, daysLeft, kmLeft, effectiveDaysLeft, effectiveKmLeft, progress, dueDate: dueDate ? dueDate.toISOString().slice(0, 10) : null, dueMileage }
}

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n))
}

/** Human-friendly "left" text for a reminder */
export function formatRemaining(r: Reminder, currentMileage: number, units: 'km' | 'mi'): string {
  const info = computeReminder(r, currentMileage)
  if (r.oneOff) {
    if (info.daysLeft === null) return '—'
    if (info.daysLeft <= 0) return 'Overdue'
    if (info.daysLeft === 1) return 'Due in 1 day'
    return `Due in ${info.daysLeft} days`
  }
  const parts: string[] = []
  if (info.effectiveKmLeft !== null) {
    const v = units === 'mi' ? Math.round(info.effectiveKmLeft * 0.621371) : Math.round(info.effectiveKmLeft)
    parts.push(`${v.toLocaleString()} ${units}`)
  }
  if (info.effectiveDaysLeft !== null && info.effectiveDaysLeft > 0) {
    parts.push(`${info.effectiveDaysLeft} days`)
  }
  if (info.status === 'overdue') return 'Overdue'
  if (parts.length === 0) return '—'
  return `${parts.join(' or ')} left`
}
