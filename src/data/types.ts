// Core data model, built to Sammy's spec (docs/SCOPE-CORRECTION.md).
// Every record has a stable id, full ISO timestamps with timezone offset, and a
// `source` field (seed prompt section 4b). No React or Dexie imports here, so
// the model can be reused by a native wrapper (Capacitor) or analysis later.

export type ISODateTime = string // e.g. 2026-12-06T07:15:00.000-05:00

/** Where a record came from: 'user' (typed in the app), 'seed' (bundled library), 'csv:<file name>'. */
export type RecordSource = string

export interface BaseRecord {
  id: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
  source: RecordSource
}

export type WeightUnit = 'lb' | 'kg'

/** Exercise library entry. */
export interface Exercise extends BaseRecord {
  name: string
  aliases: string[]
  description: string
  primaryMuscles: string[] // muscle ids, see muscles.ts
  secondaryMuscles: string[]
  equipment: string[]
  instructions: string[] // how to do it, step by step
  formNotes: string // form and technique notes
  /** true for exercises Sammy added by hand ("My lifts", bottom of the library). */
  custom: boolean
  /** Id in the upstream dataset, if any. */
  externalId?: string
}

/**
 * One exercise in a saved workout. `exerciseId` is empty when Sammy typed a
 * name that isn't in the library and chose not to add it.
 */
export interface WorkoutItem {
  id: string
  exerciseId?: string
  name: string
}

/** Saved, reusable workout. Sessions copy from it, so editing it never changes past sessions. */
export interface Workout extends BaseRecord {
  name: string
  description: string
  items: WorkoutItem[]
}

/** One set: weight and reps, optionally seconds and a short note. Blank values are null. */
export interface LoggedSet {
  id: string
  weight: number | null
  reps: number | null
  seconds: number | null
  note: string
  unit: WeightUnit
}

export interface SessionExercise {
  id: string
  exerciseId?: string
  /** Name copied at session start, so history reads right if the library changes. */
  name: string
  sets: LoggedSet[]
}

export interface Session extends BaseRecord {
  workoutId?: string
  /** Workout name copied at session start. */
  workoutName: string
  startedAt: ISODateTime
  endedAt?: ISODateTime
  /** 'active' = still being logged (autosaved); 'finished' = saved and done. */
  status: 'active' | 'finished'
  exercises: SessionExercise[]
}

/** Key/value store for small app state (e.g. which seed entries were inserted). */
export interface Setting {
  key: string
  value: unknown
  updatedAt: ISODateTime
}
