import { db } from './db'
import type { Workout, WorkoutItem } from './types'
import { isoNow, newId } from './util'

// Saved, reusable workouts. Every change is written immediately (autosave).
// Sessions copy what they need at start, so nothing here ever touches sessions.

function requireName(name: string | undefined): string {
  const n = (name ?? '').trim()
  if (!n) throw new Error('Workout name is required')
  return n
}

async function mustGet(id: string): Promise<Workout> {
  const w = await db.workouts.get(id)
  if (!w) throw new Error('Workout not found: ' + id)
  return w
}

export async function createWorkout(input: { name: string; description?: string }): Promise<Workout> {
  const now = isoNow()
  const w: Workout = {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    source: 'user',
    name: requireName(input.name),
    description: input.description?.trim() ?? '',
    items: [],
  }
  await db.workouts.add(w)
  return w
}

export async function getWorkout(id: string): Promise<Workout | undefined> {
  return db.workouts.get(id)
}

/** All workouts, sorted by name (case-insensitive). */
export async function listWorkouts(): Promise<Workout[]> {
  const all = await db.workouts.toArray()
  return all.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
}

export async function updateWorkout(id: string, patch: { name?: string; description?: string }): Promise<Workout> {
  return db.transaction('rw', db.workouts, async () => {
    const w = await mustGet(id)
    if (patch.name !== undefined) w.name = requireName(patch.name)
    if (patch.description !== undefined) w.description = patch.description
    w.updatedAt = isoNow()
    await db.workouts.put(w)
    return w
  })
}

/** Add an exercise to the end of a workout. `exerciseId` is omitted for a typed, name-only exercise. */
export async function addItem(workoutId: string, input: { exerciseId?: string; name: string }): Promise<WorkoutItem> {
  const name = (input.name ?? '').trim()
  if (!name) throw new Error('Exercise name is required')
  return db.transaction('rw', db.workouts, async () => {
    const w = await mustGet(workoutId)
    const item: WorkoutItem = { id: newId(), name }
    if (input.exerciseId) item.exerciseId = input.exerciseId
    w.items = [...w.items, item]
    w.updatedAt = isoNow()
    await db.workouts.put(w)
    return item
  })
}

export async function removeItem(workoutId: string, itemId: string): Promise<void> {
  await db.transaction('rw', db.workouts, async () => {
    const w = await mustGet(workoutId)
    w.items = w.items.filter((i) => i.id !== itemId)
    w.updatedAt = isoNow()
    await db.workouts.put(w)
  })
}

/** Delete a saved workout. Past sessions logged from it are kept untouched. */
export async function deleteWorkout(id: string): Promise<void> {
  await db.workouts.delete(id)
}
