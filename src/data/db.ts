import Dexie, { type EntityTable } from 'dexie'
import type { CsvPreset, Exercise, ImportBatch, Session, Setting, Workout } from './types'

// Versioned IndexedDB schema. RULES (see DECISIONS.md):
// - Never delete a version block. Add a new `this.version(n)` with an
//   `upgrade` that transforms data in place. Never drop a table that holds data.
// - Only indexed fields are listed in the schema strings; every other field is
//   stored as-is, so adding optional fields needs no migration.

export const DB_NAME = 'gym-tracker'

export const SCHEMA_V1 = {
  exercises: 'id, name, custom, updatedAt',
  workouts: 'id, name, archived, updatedAt',
  sessions: 'id, startedAt, status, workoutId, importId',
  settings: 'key',
}

export const SCHEMA_V2 = {
  ...SCHEMA_V1,
  exercises: 'id, name, custom, source, updatedAt',
  sessions: 'id, startedAt, status, workoutId, importId, source',
  importBatches: 'id, importedAt, kind',
  csvPresets: 'id, name',
}

export class GymDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>
  workouts!: EntityTable<Workout, 'id'>
  sessions!: EntityTable<Session, 'id'>
  settings!: EntityTable<Setting, 'key'>
  importBatches!: EntityTable<ImportBatch, 'id'>
  csvPresets!: EntityTable<CsvPreset, 'id'>

  constructor(name = DB_NAME) {
    super(name)
    this.version(1).stores(SCHEMA_V1)
    this.version(2)
      .stores(SCHEMA_V2)
      .upgrade(async (tx) => {
        // v2 adds `source` to every record. Backfill without touching anything else.
        await tx
          .table('exercises')
          .toCollection()
          .modify((e: Record<string, unknown>) => {
            if (!e.source) e.source = e.custom ? 'user' : 'seed'
          })
        for (const t of ['workouts', 'sessions']) {
          await tx
            .table(t)
            .toCollection()
            .modify((r: Record<string, unknown>) => {
              if (!r.source) r.source = 'user'
            })
        }
      })
  }
}

export let db = new GymDB()

/** Tests only: point the module at a fresh database. */
export function _resetDbForTests(name = DB_NAME + '-test-' + Math.random().toString(36).slice(2)): GymDB {
  db = new GymDB(name)
  return db
}

export const CURRENT_SCHEMA_VERSION = 2
