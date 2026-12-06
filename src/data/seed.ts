import { db } from './db'
import type { Exercise } from './types'
import { isoNow } from './util'
import seedData from './library/exercises.json'

// Seed library entries are bundled with the app (no runtime fetch).
// Rules:
// - A seed entry is inserted only if its id is not already in the database.
// - Existing rows are never overwritten, so user edits to seeded entries survive.
// - Deleted/archived seed entries are not resurrected: we remember which seed
//   ids were ever inserted in the `seededIds` setting.

export type SeedExercise = Omit<Exercise, 'createdAt' | 'updatedAt' | 'source' | 'custom' | 'media'> &
  Partial<Pick<Exercise, 'media'>>

export const SEED_EXERCISES = seedData as unknown as SeedExercise[]

export async function ensureSeeded(): Promise<number> {
  return db.transaction('rw', db.exercises, db.settings, async () => {
    const row = await db.settings.get('seededIds')
    const already = new Set<string>((row?.value as string[] | undefined) ?? [])
    const now = isoNow()
    const toAdd: Exercise[] = []
    for (const s of SEED_EXERCISES) {
      if (already.has(s.id)) continue
      already.add(s.id)
      if (await db.exercises.get(s.id)) continue
      toAdd.push({ media: [], ...s, custom: false, source: 'seed', createdAt: now, updatedAt: now })
    }
    if (toAdd.length) await db.exercises.bulkAdd(toAdd)
    await db.settings.put({ key: 'seededIds', value: [...already], updatedAt: now })
    return toAdd.length
  })
}
