// CSV import core: turns parsed rows + a column mapping into finished
// sessions, and adds them to the database without touching existing data.

import { db } from '../data/db'
import type { Exercise, LoggedSet, Session, SessionExercise, WeightUnit } from '../data/types'
import { isoNow, newId, toLocalIso } from '../data/util'
import {
  type ColumnMapping,
  type DateOrder,
  impliedUnit,
  parseDateDetailed,
  parseNumber,
  parseTime,
  parseUnit,
} from './mapping'
import type { ParsedCsv } from './parse'

export interface ImportOptions {
  defaultUnit: WeightUnit
  dateOrder: DateOrder
  /** Usually the file name; stored as source 'csv:<sourceLabel>'. */
  sourceLabel: string
}

export interface ImportStats {
  /** Data rows in the file (blank lines excluded). */
  rows: number
  /** Rows that became a set. */
  used: number
  skippedNoExercise: number
  skippedBadDate: number
  /** Rows with no weight, reps or seconds (e.g. cardio rows). */
  skippedNotStrength: number
  /** Rows repeating a set number already seen for that exercise in that session. They are still imported. */
  duplicateSets: number
}

export interface ImportPreview {
  sessions: Session[]
  stats: ImportStats
  warnings: string[]
}

/** Name given to imported sessions whose file had no workout name. */
export const UNNAMED_WORKOUT = 'Imported workout'

const MAX_WARNINGS_PER_KIND = 5

function nameKey(s: string): string {
  return s.trim().replace(/\s+/g, ' ').toLowerCase()
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

/** Exercise lookup by exact (case-insensitive) name or alias. */
async function loadExerciseIndex(): Promise<Map<string, Exercise>> {
  const index = new Map<string, Exercise>()
  const all = await db.exercises.toArray()
  for (const ex of all) if (!index.has(nameKey(ex.name))) index.set(nameKey(ex.name), ex)
  for (const ex of all) for (const a of ex.aliases ?? []) if (!index.has(nameKey(a))) index.set(nameKey(a), ex)
  return index
}

interface RowSet {
  order: number | null
  row: number
  set: LoggedSet
}

interface Group {
  workoutName: string
  start: Date
  exercises: Map<string, { name: string; exerciseId?: string; sets: RowSet[]; orders: Set<number> }>
}

/**
 * Builds sessions from parsed CSV rows. Nothing is written to the database.
 * Rows are grouped into sessions by (workout name, start date-time), or by
 * (workout name, calendar day) when the file has no time of day.
 */
export async function buildImport(parsed: ParsedCsv, mapping: ColumnMapping, opts: ImportOptions): Promise<ImportPreview> {
  const stats: ImportStats = {
    rows: parsed.rows.length,
    used: 0,
    skippedNoExercise: 0,
    skippedBadDate: 0,
    skippedNotStrength: 0,
    duplicateSets: 0,
  }
  const warnings: string[] = []
  const warnCounts = new Map<string, number>()
  const warn = (kind: string, msg: string) => {
    const n = (warnCounts.get(kind) ?? 0) + 1
    warnCounts.set(kind, n)
    if (n <= MAX_WARNINGS_PER_KIND) warnings.push(msg)
  }

  const col = (field: keyof ColumnMapping): number => {
    const h = mapping[field]
    return h == null ? -1 : parsed.headers.indexOf(h)
  }
  const c = {
    date: col('date'),
    time: col('time'),
    workoutName: col('workoutName'),
    exercise: col('exercise'),
    setOrder: col('setOrder'),
    weight: col('weight'),
    unit: col('unit'),
    reps: col('reps'),
    seconds: col('seconds'),
    notes: col('notes'),
  }
  if (c.date < 0 || c.exercise < 0) {
    if (c.date < 0) warnings.push('Choose which column holds the date.')
    if (c.exercise < 0) warnings.push('Choose which column holds the exercise name.')
    return { sessions: [], stats, warnings }
  }

  const fieldUnit = impliedUnit(mapping.weight)
  const exIndex = await loadExerciseIndex()
  const groups = new Map<string, Group>()
  const cell = (row: string[], i: number) => (i < 0 ? '' : (row[i] ?? '').trim())

  parsed.rows.forEach((row, r) => {
    const line = r + 2 // header is line 1
    const exName = cell(row, c.exercise).replace(/\s+/g, ' ')
    if (!exName) {
      stats.skippedNoExercise++
      return
    }

    const dateText = cell(row, c.date)
    const pd = parseDateDetailed(dateText, opts.dateOrder)
    let start = pd?.date ?? null
    let hasTime = pd?.hasTime ?? false
    const timeText = cell(row, c.time)
    if (start && timeText) {
      const t = parseTime(timeText)
      if (!t) {
        warn('time', `Line ${line}: couldn't read time "${timeText}"; used the date only.`)
      } else if (!hasTime) {
        start = new Date(start.getFullYear(), start.getMonth(), start.getDate(), t.h, t.m, t.s)
        hasTime = true
      }
    }
    if (!start) {
      stats.skippedBadDate++
      warn('date', `Line ${line}: couldn't read date "${dateText}"; row skipped.`)
      return
    }

    const weight = parseNumber(cell(row, c.weight), parsed.delimiter)
    const reps = parseNumber(cell(row, c.reps), parsed.delimiter)
    const seconds = parseNumber(cell(row, c.seconds), parsed.delimiter)
    if (!weight && !reps && !seconds) {
      stats.skippedNotStrength++
      return
    }

    const unitText = cell(row, c.unit)
    const rowUnit = parseUnit(unitText)
    if (unitText && !rowUnit) warn('unit', `Line ${line}: unknown unit "${unitText}"; used ${fieldUnit ?? opts.defaultUnit}.`)
    const unit: WeightUnit = rowUnit ?? fieldUnit ?? opts.defaultUnit

    const workoutName = cell(row, c.workoutName).replace(/\s+/g, ' ') || UNNAMED_WORKOUT
    const key = nameKey(workoutName) + '|' + (hasTime ? String(start.getTime()) : 'day:' + dayKey(start))
    let g = groups.get(key)
    if (!g) {
      g = { workoutName, start, exercises: new Map() }
      groups.set(key, g)
    }
    const exKey = nameKey(exName)
    let ex = g.exercises.get(exKey)
    if (!ex) {
      ex = { name: exName, exerciseId: exIndex.get(exKey)?.id, sets: [], orders: new Set() }
      g.exercises.set(exKey, ex)
    }
    const order = parseNumber(cell(row, c.setOrder))
    if (order !== null) {
      if (ex.orders.has(order)) {
        stats.duplicateSets++
        warn('dup', `Line ${line}: set ${order} of ${exName} appears more than once; both kept.`)
      }
      ex.orders.add(order)
    }
    ex.sets.push({
      order,
      row: r,
      set: { id: newId(), weight, reps, seconds, note: cell(row, c.notes), unit },
    })
    stats.used++
  })

  for (const [kind, n] of warnCounts) {
    if (n > MAX_WARNINGS_PER_KIND) warnings.push(`…and ${n - MAX_WARNINGS_PER_KIND} more like that (${kind}).`)
  }

  const now = isoNow()
  const sessions: Session[] = [...groups.values()]
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .map((g) => ({
      id: newId(),
      createdAt: now,
      updatedAt: now,
      source: 'csv:' + opts.sourceLabel,
      workoutName: g.workoutName,
      startedAt: toLocalIso(g.start),
      status: 'finished' as const,
      exercises: [...g.exercises.values()].map(
        (ex): SessionExercise => ({
          id: newId(),
          ...(ex.exerciseId ? { exerciseId: ex.exerciseId } : {}),
          name: ex.name,
          sets: ex.sets
            .slice()
            .sort((a, b) => {
              // Numbered sets in set order; rows without a number keep file order.
              if (a.order !== null && b.order !== null && a.order !== b.order) return a.order - b.order
              return a.row - b.row
            })
            .map((s) => s.set),
        }),
      ),
    }))

  return { sessions, stats, warnings }
}

/** Identity of a session for duplicate detection: start minute, workout name, exercises and their set counts. */
export function sessionSignature(s: Session): string {
  const d = new Date(s.startedAt)
  const when = `${dayKey(d)} ${d.getHours()}:${d.getMinutes()}`
  const ex = s.exercises.map((e) => `${nameKey(e.name)}#${e.sets.length}`).join('|')
  return `${when}\n${nameKey(s.workoutName)}\n${ex}`
}

export interface CommitResult {
  added: number
  skippedDuplicateSessions: number
}

/**
 * Adds imported sessions. Never overwrites or modifies existing data: only
 * adds rows with fresh ids, all in one transaction. A session that matches an
 * existing one (same start minute, workout name, exercise names and set
 * counts) is skipped, so importing the same file twice doesn't double history.
 */
export async function commitImport(sessions: Session[]): Promise<CommitResult> {
  return db.transaction('rw', db.sessions, async () => {
    const seen = new Set((await db.sessions.toArray()).map(sessionSignature))
    const toAdd: Session[] = []
    let skipped = 0
    for (const s of sessions) {
      const sig = sessionSignature(s)
      if (seen.has(sig)) {
        skipped++
        continue
      }
      seen.add(sig)
      toAdd.push({
        ...s,
        id: newId(),
        exercises: s.exercises.map((e) => ({ ...e, id: newId(), sets: e.sets.map((st) => ({ ...st, id: newId() })) })),
      })
    }
    if (toAdd.length) await db.sessions.bulkAdd(toAdd)
    return { added: toAdd.length, skippedDuplicateSessions: skipped }
  })
}
