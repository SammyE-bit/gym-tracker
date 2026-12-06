// Core data model. Every record has a stable id, full ISO timestamps with
// timezone offset, and a `source` field (seed prompt section 4b).
// Keep this file free of React and Dexie imports so it can be reused by a
// native wrapper (Capacitor) or analysis code later.

export type ISODateTime = string // e.g. 2026-12-06T07:15:00.000-05:00

/** Where a record came from. 'user' = typed in the app. */
export type RecordSource = 'user' | 'seed' | 'import-json' | `import-csv:${string}` | string

export interface BaseRecord {
  id: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
  source: RecordSource
}

export type MeasurementType =
  | 'weight_reps' // 85 x 8
  | 'reps' // reps only
  | 'assisted' // assistance weight x reps; lower assistance = harder
  | 'time' // isometric hold, seconds
  | 'weight_time' // weight x seconds

export const MEASUREMENT_LABELS: Record<MeasurementType, string> = {
  weight_reps: 'Weight × reps',
  reps: 'Reps only',
  assisted: 'Assisted (less = harder)',
  time: 'Time (hold)',
  weight_time: 'Weight × time',
}

export type SetType = 'warmup' | 'working' | 'drop' | 'cluster'

export const SET_TYPE_LABELS: Record<SetType, string> = {
  warmup: 'Warm-up',
  working: 'Working',
  drop: 'Drop set',
  cluster: 'Cluster',
}

export type Side = 'L' | 'R'

export type WeightUnit = 'lb' | 'kg'

/** Exercise library entry. Seeded entries are fully editable. */
export interface Exercise extends BaseRecord {
  name: string
  aliases: string[]
  description: string
  primaryMuscles: string[] // MuscleId values (see muscles.ts)
  secondaryMuscles: string[]
  equipment: string[] // e.g. 'cable', 'dumbbell'
  movement: string // e.g. 'push', 'pull', 'squat', 'hinge', 'isolation', 'carry', 'core'
  instructions: string[] // steps
  formNotes: string
  measurement: MeasurementType
  perSide: boolean // default L/R logging
  /** true for lifts the user added ("My lifts" section). */
  custom: boolean
  /** Reserved slot for later image/GIF/video. Empty in phase 1. */
  media: { kind: 'image' | 'gif' | 'video'; url: string }[]
  archived?: boolean
  /** Original id in an upstream dataset, if any. */
  externalId?: string
}

/** One exercise slot inside a workout template. */
export interface WorkoutItem {
  id: string
  exerciseId: string
  plannedSets: number
  /** Items sharing the same non-empty supersetGroup are a superset. */
  supersetGroup?: string
  cues: string // personal "my cues"; never shown inside logged sets
  /** Per-workout overrides of library defaults. */
  measurement?: MeasurementType
  perSide?: boolean
}

/** Saved workout template. Editing it never changes past sessions. */
export interface Workout extends BaseRecord {
  name: string
  description: string
  items: WorkoutItem[]
  archived: boolean
  lastUsedAt?: ISODateTime
}

/** A single numeric entry. Drop sets chain several of these. */
export interface SetPart {
  weight?: number | null // load; for 'assisted' this is the assistance weight
  reps?: number | null
  seconds?: number | null
}

export interface LoggedSet {
  id: string
  type: SetType
  /** For per-side lifts, side is set and each side is its own LoggedSet sharing setIndex. */
  side?: Side
  /** Visual set number grouping (L and R of the same set share it). */
  setIndex: number
  /** First part is the main entry; additional parts are drop-set continuations or cluster mini-sets. */
  parts: SetPart[]
  done: boolean
  doneAt?: ISODateTime
  note: string
  /** Optional effort, reps-in-reserve. Hidden behind a setting. */
  rir?: number | null
  unit: WeightUnit
}

export interface SessionExercise {
  id: string
  exerciseId: string
  /** Snapshot of name at log time, so history reads right even if the library changes. */
  exerciseName: string
  measurement: MeasurementType
  perSide: boolean
  supersetGroup?: string
  /** Snapshot of template cues, shown on tap only. */
  cues: string
  skipped: boolean
  sets: LoggedSet[]
  note: string
}

export interface Session extends BaseRecord {
  workoutId?: string
  /** Snapshot of the workout name at start. */
  workoutName: string
  startedAt: ISODateTime
  endedAt?: ISODateTime
  /** 'active' sessions resume on reopen. */
  status: 'active' | 'finished'
  exercises: SessionExercise[]
  note: string
  /** Set when created by an import (CSV or JSON). */
  importId?: string
}

export interface ImportBatch extends BaseRecord {
  kind: 'csv' | 'json'
  label: string // file name or preset name
  importedAt: ISODateTime
  sessionIds: string[]
  exerciseIds: string[] // exercises created by this import
  skippedDuplicates: number
  undone: boolean
}

export interface CsvPreset extends BaseRecord {
  name: string
  mapping: Record<string, string | null> // app field -> csv header
  options: Record<string, unknown>
}

/** Key/value settings and labels. All user-editable. */
export interface Setting {
  key: string
  value: unknown
  updatedAt: ISODateTime
}

export interface AppSettings {
  theme: 'dark' | 'light'
  unit: WeightUnit
  showRir: boolean
  myLiftsLabel: string
  restTimerSeconds: number
  restTimerEnabled: boolean
  weightStep: number
  lastExportAt?: ISODateTime
  exportReminderDismissedAt?: ISODateTime
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  unit: 'lb',
  showRir: false,
  myLiftsLabel: 'My lifts',
  restTimerSeconds: 90,
  restTimerEnabled: false,
  weightStep: 5,
}
