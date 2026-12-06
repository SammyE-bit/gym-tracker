import Dexie, { type EntityTable } from 'dexie'
import type { Exercise, Session, Setting, Workout } from './types'

// Versioned IndexedDB schema. RULES (see DECISIONS.md):
// - Never edit or delete a published version block. To change the schema, add
//   `this.version(n + 1).stores(...)` with an `.upgrade()` that transforms rows
//   in place. Never drop a table that holds data.
// - Only indexed fields are listed; all other fields are stored as-is, so adding
//   optional fields needs no migration.

export const DB_NAME = 'gym-tracker'

export const SCHEMA_V1 = {
  exercises: 'id, name, custom, source',
  workouts: 'id, name, updatedAt',
  sessions: 'id, startedAt, status, workoutId, source',
  settings: 'key',
}

export const CURRENT_SCHEMA_VERSION = 1

export class GymDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>
  workouts!: EntityTable<Workout, 'id'>
  sessions!: EntityTable<Session, 'id'>
  settings!: EntityTable<Setting, 'key'>

  constructor(name = DB_NAME) {
    super(name)
    this.version(1).stores(SCHEMA_V1)
  }
}

export let db = new GymDB()

/** Tests only: point the module at a fresh, empty database. */
export function _resetDbForTests(name = DB_NAME + '-test-' + Math.random().toString(36).slice(2)): GymDB {
  db = new GymDB(name)
  return db
}
