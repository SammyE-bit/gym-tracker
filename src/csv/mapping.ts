// Column mapping (CSV header -> app field) plus the value readers used by the
// importer: dates, numbers and weight units. No UI here.

import type { WeightUnit } from '../data/types'

export type AppField =
  | 'date'
  | 'time'
  | 'workoutName'
  | 'exercise'
  | 'setOrder'
  | 'weight'
  | 'unit'
  | 'reps'
  | 'seconds'
  | 'notes'

export interface AppFieldInfo {
  field: AppField
  label: string
  required: boolean
  help: string
}

export const APP_FIELDS: AppFieldInfo[] = [
  { field: 'date', label: 'Date', required: true, help: 'When the workout happened (may include the time).' },
  { field: 'time', label: 'Time', required: false, help: 'Only if the time is in its own column.' },
  { field: 'workoutName', label: 'Workout name', required: false, help: 'e.g. Push, Legs.' },
  { field: 'exercise', label: 'Exercise', required: true, help: 'Exercise name.' },
  { field: 'setOrder', label: 'Set number', required: false, help: 'Order of the set within the exercise.' },
  { field: 'weight', label: 'Weight', required: false, help: '' },
  { field: 'unit', label: 'Weight unit', required: false, help: 'lb or kg, per row.' },
  { field: 'reps', label: 'Reps', required: false, help: '' },
  { field: 'seconds', label: 'Seconds', required: false, help: 'Hold or set duration in seconds.' },
  { field: 'notes', label: 'Notes', required: false, help: '' },
]

export type ColumnMapping = Record<AppField, string | null>

/** Lowercase and strip everything that isn't a letter or digit: "Workout_Name " -> "workoutname". */
export function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '')
}

// Header names each field recognises, most specific first.
const SYNONYMS: Record<AppField, string[]> = {
  date: ['date', 'starttime', 'startdate', 'datetime', 'workoutdate', 'sessiondate', 'timestamp', 'start', 'day'],
  time: ['time', 'workouttime', 'sessiontime', 'timeofday'],
  workoutName: ['workoutname', 'workout', 'title', 'workouttitle', 'routine', 'routinename', 'sessionname', 'session'],
  exercise: ['exercisename', 'exercise', 'exercisetitle', 'movement', 'lift', 'exercisetype'],
  setOrder: ['setorder', 'setindex', 'setnumber', 'setno', 'setnum', 'set'],
  weight: [
    'weight', 'weightlbs', 'weightlb', 'weightkg', 'weightkgs', 'weightpounds', 'weightkilograms', 'load', 'lbs', 'kg',
  ],
  unit: ['unit', 'units', 'weightunit', 'weightunits'],
  reps: ['reps', 'repetitions', 'rep', 'repcount'],
  seconds: ['seconds', 'durationseconds', 'durationsec', 'durations', 'secs', 'holdseconds', 'duration'],
  notes: ['notes', 'note', 'setnotes', 'exercisenotes', 'comments', 'comment'],
}

/** Guesses which header feeds each app field. Each header is used at most once. */
export function guessMapping(headers: string[]): ColumnMapping {
  const norm = headers.map(normalizeHeader)
  const used = new Set<number>()
  const out = {} as ColumnMapping
  for (const { field } of APP_FIELDS) {
    out[field] = null
    for (const syn of SYNONYMS[field]) {
      const idx = norm.findIndex((n, i) => n === syn && !used.has(i))
      if (idx >= 0) {
        out[field] = headers[idx]
        used.add(idx)
        break
      }
    }
  }
  return out
}

/** Unit implied by a header name, e.g. "weight_lbs" -> 'lb', "Weight (kg)" -> 'kg'. */
export function impliedUnit(header: string | null | undefined): WeightUnit | null {
  if (!header) return null
  const n = normalizeHeader(header)
  if (/(kg|kgs|kilo)/.test(n)) return 'kg'
  if (/(lb|lbs|pound)/.test(n)) return 'lb'
  return null
}

/** Reads a unit cell: lb, lbs, pound(s), kg, kgs, kilo(s), kilogram(s). Anything else -> null. */
export function parseUnit(s: string | null | undefined): WeightUnit | null {
  const n = (s ?? '').trim().toLowerCase().replace(/\.$/, '')
  if (['lb', 'lbs', 'pound', 'pounds', '#'].includes(n)) return 'lb'
  if (['kg', 'kgs', 'kilo', 'kilos', 'kilogram', 'kilograms'].includes(n)) return 'kg'
  return null
}

/**
 * Reads a number cell. Blank -> null. "1,234.5" -> 1234.5. When the file's
 * delimiter isn't a comma, a lone comma is a decimal comma: "62,5" -> 62.5.
 * A trailing unit word is ignored ("135 lb" -> 135). Unreadable -> null.
 */
export function parseNumber(s: string | null | undefined, delimiter: string = ','): number | null {
  let t = (s ?? '').trim().replace(/\s*[a-zA-Z#]+\.?$/, '').replace(/\s/g, '')
  if (t === '') return null
  const lastComma = t.lastIndexOf(',')
  const lastDot = t.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    // Whichever separator comes last is the decimal point.
    t = lastComma > lastDot ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')
  } else if (lastComma >= 0) {
    t = delimiter !== ',' && t.indexOf(',') === lastComma ? t.replace(',', '.') : t.replace(/,/g, '')
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

export type DateOrder = 'MDY' | 'DMY'

export interface ParsedDate {
  date: Date
  /** false when the text held only a calendar day (the Date is local midnight). */
  hasTime: boolean
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
}

function monthFromName(name: string): number | null {
  const n = name.toLowerCase().replace(/\.$/, '')
  return MONTHS[n] ?? MONTHS[n.slice(0, 3)] ?? null
}

export interface ParsedTime {
  h: number
  m: number
  s: number
}

/** Reads a time of day: "07:15", "7:15:30", "6:40 PM", "6:40pm". */
export function parseTime(str: string | null | undefined): ParsedTime | null {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*([ap]\.?m\.?)?$/i.exec((str ?? '').trim())
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2])
  const s = m[3] ? Number(m[3]) : 0
  const ap = m[4]?.toLowerCase().replace(/\./g, '')
  if (ap) {
    if (h < 1 || h > 12) return null
    if (ap === 'pm' && h !== 12) h += 12
    if (ap === 'am' && h === 12) h = 0
  }
  if (h > 23 || min > 59 || s > 59) return null
  return { h, m: min, s }
}

function localDate(y: number, mo: number, d: number, t: ParsedTime | null): Date | null {
  if (y < 100) y += 2000
  const date = new Date(y, mo - 1, d, t?.h ?? 0, t?.m ?? 0, t?.s ?? 0)
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null
  return date
}

/** Like parseDate, but also says whether the text included a time of day. */
export function parseDateDetailed(str: string | null | undefined, dateOrder: DateOrder = 'MDY'): ParsedDate | null {
  const s = (str ?? '').trim()
  if (!s) return null
  let m: RegExpExecArray | null

  // ISO: 2026-12-06, 2026-12-06 07:15:00, 2026-12-06T07:15:00.000-05:00, ...Z
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?\s*(Z|[+-]\d{2}:?\d{2})?)?$/i.exec(s)
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    if (m[4] === undefined) {
      const date = localDate(y, mo, d, null)
      return date ? { date, hasTime: false } : null
    }
    const t = { h: Number(m[4]), m: Number(m[5]), s: m[6] ? Number(m[6]) : 0 }
    if (t.h > 23 || t.m > 59 || t.s > 59) return null
    const ms = m[7] ? Number(m[7].padEnd(3, '0')) : 0
    if (!m[8]) {
      const date = localDate(y, mo, d, t)
      if (!date) return null
      date.setMilliseconds(ms)
      return { date, hasTime: true }
    }
    const check = localDate(y, mo, d, null) // validates the calendar day
    if (!check) return null
    let offMin = 0
    if (m[8].toUpperCase() !== 'Z') {
      const om = /([+-])(\d{2}):?(\d{2})/.exec(m[8])!
      offMin = (om[1] === '-' ? -1 : 1) * (Number(om[2]) * 60 + Number(om[3]))
    }
    const date = new Date(Date.UTC(y, mo - 1, d, t.h, t.m, t.s, ms) - offMin * 60000)
    return { date, hasTime: true }
  }

  // Slashes (or dots/dashes): 12/06/2026, 6/12/26 07:15, 12/06/2026 6:40 PM
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?:[\sT,]+(.+))?$/.exec(s)
  if (m) {
    const a = Number(m[1])
    const b = Number(m[2])
    const y = Number(m[3])
    let order = dateOrder
    if (a > 12 && b <= 12) order = 'DMY'
    else if (b > 12 && a <= 12) order = 'MDY'
    const [mo, d] = order === 'MDY' ? [a, b] : [b, a]
    const t = m[4] ? parseTime(m[4]) : null
    if (m[4] && !t) return null
    const date = localDate(y, mo, d, t)
    return date ? { date, hasTime: !!t } : null
  }

  // Month names: "Dec 6, 2026", "December 6 2026 7:15 PM", "6 Dec 2026 07:15", "6 Dec 2026, 07:15"
  m = /^(?:[a-z]+,?\s+)??([a-z]{3,9}\.?)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})(?:[\s,T]+(?:at\s+)?(.+))?$/i.exec(s)
  let parts: { mo: number | null; d: number; y: number; time?: string } | null = null
  if (m) parts = { mo: monthFromName(m[1]), d: Number(m[2]), y: Number(m[3]), time: m[4] }
  else {
    m = /^(?:[a-z]+,?\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9}\.?),?\s+(\d{4})(?:[\s,T]+(?:at\s+)?(.+))?$/i.exec(s)
    if (m) parts = { mo: monthFromName(m[2]), d: Number(m[1]), y: Number(m[3]), time: m[4] }
  }
  if (parts && parts.mo) {
    const t = parts.time ? parseTime(parts.time) : null
    if (parts.time && !t) return null
    const date = localDate(parts.y, parts.mo, parts.d, t)
    return date ? { date, hasTime: !!t } : null
  }
  return null
}

/** Reads a date (optionally with time). Returns null if it can't be read with confidence. */
export function parseDate(str: string | null | undefined, dateOrder: DateOrder = 'MDY'): Date | null {
  return parseDateDetailed(str, dateOrder)?.date ?? null
}

/**
 * Looks at a column of date cells and says whether slash dates are
 * day-first ('DMY') or month-first ('MDY'). Null when nothing settles it.
 */
export function guessDateOrder(values: string[]): DateOrder | null {
  for (const v of values) {
    const m = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}/.exec(v)
    if (!m) continue
    const a = Number(m[1])
    const b = Number(m[2])
    if (a > 12 && b <= 12) return 'DMY'
    if (b > 12 && a <= 12) return 'MDY'
  }
  return null
}
