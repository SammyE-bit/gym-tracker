import { db } from './db'
import type { LoggedSet, Session, SessionExercise, WeightUnit } from './types'
import { isoNow, newId } from './util'

// Logging sessions. Every change is written to IndexedDB immediately
// (autosave) inside a read-modify-write transaction, so rapid taps never lose
// an update. Blank (null) numbers are always valid. No prefill from earlier
// sessions (see docs/PROPOSALS.md).

export type SetPatch = Partial<Pick<LoggedSet, 'weight' | 'reps' | 'seconds' | 'note' | 'unit'>>

export function blankSet(unit: WeightUnit = 'lb'): LoggedSet {
  return { id: newId(), weight: null, reps: null, seconds: null, note: '', unit }
}

async function mustGet(id: string): Promise<Session> {
  const s = await db.sessions.get(id)
  if (!s) throw new Error('Session not found: ' + id)
  return s
}

function mustFindExercise(s: Session, seId: string): SessionExercise {
  const se = s.exercises.find((e) => e.id === seId)
  if (!se) throw new Error('Session exercise not found: ' + seId)
  return se
}

/** Read-modify-write one session inside a transaction, bumping updatedAt. */
async function mutate<T>(id: string, fn: (s: Session) => T): Promise<T> {
  return db.transaction('rw', db.sessions, async () => {
    const s = await mustGet(id)
    const result = fn(s)
    s.updatedAt = isoNow()
    await db.sessions.put(s)
    return result
  })
}

/** Start logging from a saved workout. Names are copied so later edits to the workout never change this session. */
export async function startSession(workoutId: string): Promise<Session> {
  return db.transaction('rw', db.workouts, db.sessions, async () => {
    const w = await db.workouts.get(workoutId)
    if (!w) throw new Error('Workout not found: ' + workoutId)
    const now = isoNow()
    const s: Session = {
      id: newId(),
      createdAt: now,
      updatedAt: now,
      source: 'user',
      workoutId: w.id,
      workoutName: w.name,
      startedAt: now,
      status: 'active',
      exercises: w.items.map((item) => {
        const se: SessionExercise = { id: newId(), name: item.name, sets: [blankSet()] }
        if (item.exerciseId) se.exerciseId = item.exerciseId
        return se
      }),
    }
    await db.sessions.add(s)
    return s
  })
}

export async function getSession(id: string): Promise<Session | undefined> {
  return db.sessions.get(id)
}

/** All sessions (active and finished), newest first. */
export async function listSessions(): Promise<Session[]> {
  return db.sessions.orderBy('startedAt').reverse().toArray()
}

/** The most recently started session that is still active, if any. */
export async function getActiveSession(): Promise<Session | undefined> {
  const active = await db.sessions.where('status').equals('active').toArray()
  active.sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0))
  return active[0]
}

export async function addSet(sessionId: string, sessionExerciseId: string): Promise<LoggedSet> {
  return mutate(sessionId, (s) => {
    const se = mustFindExercise(s, sessionExerciseId)
    const set = blankSet()
    se.sets.push(set)
    return set
  })
}

function cleanNumber(v: number | null | undefined): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

export async function updateSet(
  sessionId: string,
  sessionExerciseId: string,
  setId: string,
  patch: SetPatch,
): Promise<LoggedSet> {
  return mutate(sessionId, (s) => {
    const se = mustFindExercise(s, sessionExerciseId)
    const set = se.sets.find((x) => x.id === setId)
    if (!set) throw new Error('Set not found: ' + setId)
    if ('weight' in patch) set.weight = cleanNumber(patch.weight)
    if ('reps' in patch) set.reps = cleanNumber(patch.reps)
    if ('seconds' in patch) set.seconds = cleanNumber(patch.seconds)
    if (patch.note !== undefined) set.note = patch.note
    if (patch.unit !== undefined) set.unit = patch.unit
    return { ...set }
  })
}

export async function removeSet(sessionId: string, sessionExerciseId: string, setId: string): Promise<void> {
  await mutate(sessionId, (s) => {
    const se = mustFindExercise(s, sessionExerciseId)
    se.sets = se.sets.filter((x) => x.id !== setId)
  })
}

export async function finishSession(id: string): Promise<Session> {
  return mutate(id, (s) => {
    s.status = 'finished'
    s.endedAt = isoNow()
    return s
  })
}

export async function deleteSession(id: string): Promise<void> {
  await db.sessions.delete(id)
}
