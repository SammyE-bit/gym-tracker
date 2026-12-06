import { beforeEach, describe, expect, it } from 'vitest'
import { _resetDbForTests, db, GymDB } from './db'
import { createCustomExercise, findByName, getExercise, listExercises, searchExercises } from './exercises'
import { ensureSeeded, SEED_EXERCISES, type SeedExercise } from './seed'
import {
  addSet,
  deleteSession,
  finishSession,
  getActiveSession,
  getSession,
  listSessions,
  removeSet,
  startSession,
  updateSet,
} from './sessions'
import type { Exercise } from './types'
import { isoNow } from './util'
import {
  addItem,
  createWorkout,
  deleteWorkout,
  getWorkout,
  listWorkouts,
  removeItem,
  updateWorkout,
} from './workouts'

beforeEach(() => {
  _resetDbForTests()
})

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

function fx(name: string, aliases: string[] = []): Exercise {
  const now = isoNow()
  return {
    id: 'fx-' + name.toLowerCase().replace(/\W+/g, '-'),
    createdAt: now,
    updatedAt: now,
    source: 'seed',
    name,
    aliases,
    description: '',
    primaryMuscles: [],
    secondaryMuscles: [],
    equipment: [],
    instructions: [],
    formNotes: '',
    custom: false,
  }
}

const FIXTURES: Exercise[] = [
  fx('Lat Pulldown', ['Wide-Grip Lat Pulldown', 'Cable Pulldown']),
  fx('Close-Grip Lat Pulldown'),
  fx('Seated Cable Row', ['Cable Row', 'Low Row']),
  fx('Triceps Pushdown', ['Tricep Pushdown', 'Cable Pushdown']),
  fx('Overhead Triceps Extension'),
  fx('Barbell Bench Press', ['Bench Press']),
  fx('Incline Dumbbell Press'),
  fx('Cable Lateral Raise'),
  fx('Dumbbell Lateral Raise', ['Side Raise']),
  fx('Face Pull'),
  fx('Barbell Back Squat', ['Squat']),
  fx('Romanian Deadlift', ['RDL']),
  fx('Cable Crunch'),
  fx('Biceps Curl', ['Dumbbell Curl']),
]

const names = (xs: Exercise[]) => xs.map((x) => x.name)

describe('workouts', () => {
  it('creates, edits and deletes a workout', async () => {
    const w = await createWorkout({ name: '  Push  ', description: 'chest day' })
    expect(w.name).toBe('Push')
    expect(w.items).toEqual([])
    expect(w.source).toBe('user')
    expect(await getWorkout(w.id)).toEqual(w)

    await delay(2)
    const u = await updateWorkout(w.id, { name: 'Push-A', description: '' })
    expect(u.name).toBe('Push-A')
    expect(u.description).toBe('')
    expect(u.updatedAt >= w.updatedAt).toBe(true)
    expect((await getWorkout(w.id))?.name).toBe('Push-A')

    await deleteWorkout(w.id)
    expect(await getWorkout(w.id)).toBeUndefined()
  })

  it('rejects blank names on create and update', async () => {
    await expect(createWorkout({ name: '   ' })).rejects.toThrow()
    await expect(createWorkout({ name: '' })).rejects.toThrow()
    const w = await createWorkout({ name: 'Legs' })
    await expect(updateWorkout(w.id, { name: '  ' })).rejects.toThrow()
    expect((await getWorkout(w.id))?.name).toBe('Legs')
    expect(await db.workouts.count()).toBe(1)
  })

  it('lists workouts by name', async () => {
    await createWorkout({ name: 'Pull' })
    await createWorkout({ name: 'legs' })
    await createWorkout({ name: 'Push' })
    expect((await listWorkouts()).map((w) => w.name)).toEqual(['legs', 'Pull', 'Push'])
  })

  it('adds typed (name-only) and library items, and removes items', async () => {
    const w = await createWorkout({ name: 'Pull' })
    const lib = await createCustomExercise({ name: 'Cable Row Machine' })
    const typed = await addItem(w.id, { name: ' Weird Thing ' })
    const fromLib = await addItem(w.id, { exerciseId: lib.id, name: lib.name })
    let saved = await getWorkout(w.id)
    expect(saved?.items).toEqual([
      { id: typed.id, name: 'Weird Thing' },
      { id: fromLib.id, exerciseId: lib.id, name: 'Cable Row Machine' },
    ])
    expect(saved!.items[0].exerciseId).toBeUndefined()

    await removeItem(w.id, typed.id)
    saved = await getWorkout(w.id)
    expect(saved?.items.map((i) => i.name)).toEqual(['Cable Row Machine'])
    await expect(addItem(w.id, { name: '  ' })).rejects.toThrow()
  })

  it('concurrent addItem calls all persist', async () => {
    const w = await createWorkout({ name: 'Push' })
    await Promise.all(['A', 'B', 'C', 'D', 'E'].map((n) => addItem(w.id, { name: n })))
    expect((await getWorkout(w.id))?.items.map((i) => i.name).sort()).toEqual(['A', 'B', 'C', 'D', 'E'])
  })
})

describe('exercises', () => {
  it('creates a custom exercise with defaults', async () => {
    const e = await createCustomExercise({ name: '  Cable Y Raise ', primaryMuscles: ['side-delts'] })
    expect(e).toMatchObject({
      name: 'Cable Y Raise',
      custom: true,
      source: 'user',
      aliases: [],
      description: '',
      primaryMuscles: ['side-delts'],
      secondaryMuscles: [],
      equipment: [],
      instructions: [],
      formNotes: '',
    })
    expect(await getExercise(e.id)).toEqual(e)
    expect(names(await listExercises())).toEqual(['Cable Y Raise'])
    await expect(createCustomExercise({ name: ' ' })).rejects.toThrow()
  })

  it('findByName matches name or alias ignoring case/whitespace', async () => {
    await db.exercises.bulkAdd(FIXTURES)
    expect((await findByName('  lat   PULLDOWN '))?.name).toBe('Lat Pulldown')
    expect((await findByName('rdl'))?.name).toBe('Romanian Deadlift')
    expect(await findByName('lat pull')).toBeUndefined()
    expect(await findByName('  ')).toBeUndefined()
  })
})

describe('searchExercises', () => {
  const top = (q: string) => searchExercises(q, FIXTURES)[0]?.name

  it('returns nothing for a blank query', () => {
    expect(searchExercises('   ', FIXTURES)).toEqual([])
  })

  it('handles typos', () => {
    expect(top('lat pulldwn')).toBe('Lat Pulldown')
    expect(top('cabel row')).toBe('Seated Cable Row')
    expect(top('tricep pushdown')).toBe('Triceps Pushdown')
    expect(top('romanain deadlift')).toBe('Romanian Deadlift')
  })

  it('matches aliases', () => {
    expect(top('rdl')).toBe('Romanian Deadlift')
    expect(top('side raise')).toBe('Dumbbell Lateral Raise')
    expect(top('bench press')).toBe('Barbell Bench Press')
  })

  it('matches partial words and any word order', () => {
    expect(top('lat pull')).toBe('Lat Pulldown')
    expect(top('pushd')).toBe('Triceps Pushdown')
    expect(top('row cable')).toBe('Seated Cable Row')
    expect(top('raise lateral cable')).toBe('Cable Lateral Raise')
    const cable = names(searchExercises('cable', FIXTURES, 20))
    expect(cable).toEqual(expect.arrayContaining(['Seated Cable Row', 'Cable Lateral Raise', 'Cable Crunch']))
  })

  it('respects the limit and excludes non-matches', () => {
    expect(searchExercises('a', FIXTURES, 3).length).toBeLessThanOrEqual(3)
    expect(searchExercises('zzzzqq', FIXTURES)).toEqual([])
    expect(names(searchExercises('squat', FIXTURES))).not.toContain('Lat Pulldown')
  })

  it('is fast enough for ~1000 entries per keystroke', () => {
    const big: Exercise[] = []
    for (let i = 0; i < 80; i++) for (const f of FIXTURES) big.push({ ...f, id: f.id + i, name: f.name + ' ' + i })
    searchExercises('warm', big) // build cache
    const t = performance.now()
    for (const q of ['l', 'la', 'lat', 'lat p', 'lat pu', 'lat pul', 'lat pulldwn']) searchExercises(q, big)
    expect((performance.now() - t) / 7).toBeLessThan(50)
  })

  it.skipIf(SEED_EXERCISES.length === 0)('finds real library entries', () => {
    const lib = SEED_EXERCISES.map((s) => ({ ...s, custom: false, source: 'seed', createdAt: '', updatedAt: '' }))
    const r1 = names(searchExercises('lat pulldwn', lib)).join(' | ').toLowerCase()
    expect(r1).toContain('pulldown')
    const r2 = names(searchExercises('cabel row', lib)).join(' | ').toLowerCase()
    expect(r2).toContain('row')
  })
})

describe('sessions', () => {
  async function pushWorkout() {
    const w = await createWorkout({ name: 'Push' })
    const lib = await createCustomExercise({ name: 'Cable Fly' })
    await addItem(w.id, { exerciseId: lib.id, name: lib.name })
    await addItem(w.id, { name: 'Wall Sit' })
    return (await getWorkout(w.id))!
  }

  it('starts a session from a workout with one blank set per exercise', async () => {
    const w = await pushWorkout()
    const s = await startSession(w.id)
    expect(s.status).toBe('active')
    expect(s.workoutId).toBe(w.id)
    expect(s.workoutName).toBe('Push')
    expect(s.startedAt).toMatch(/[+-]\d\d:\d\d$/)
    expect(s.exercises.map((e) => e.name)).toEqual(['Cable Fly', 'Wall Sit'])
    expect(s.exercises[0].exerciseId).toBe(w.items[0].exerciseId)
    expect(s.exercises[1].exerciseId).toBeUndefined()
    for (const e of s.exercises) {
      expect(e.sets).toHaveLength(1)
      expect(e.sets[0]).toMatchObject({ weight: null, reps: null, seconds: null, note: '', unit: 'lb' })
    }
    expect(await getSession(s.id)).toEqual(s)
    expect((await getActiveSession())?.id).toBe(s.id)
    await expect(startSession('missing')).rejects.toThrow()
  })

  it('updates, adds and removes sets, and autosaves each change', async () => {
    const w = await pushWorkout()
    const s = await startSession(w.id)
    const se = s.exercises[0]
    const set1 = se.sets[0].id

    await updateSet(s.id, se.id, set1, { weight: 135, reps: 8 })
    await updateSet(s.id, se.id, set1, { note: 'L felt weaker' })
    const added = await addSet(s.id, se.id)
    expect(added).toMatchObject({ weight: null, reps: null, seconds: null, note: '', unit: 'lb' })
    await updateSet(s.id, se.id, added.id, { seconds: 45, unit: 'kg' })
    await updateSet(s.id, se.id, added.id, { weight: null })

    let saved = await getSession(s.id)
    expect(saved!.exercises[0].sets).toEqual([
      { id: set1, weight: 135, reps: 8, seconds: null, note: 'L felt weaker', unit: 'lb' },
      { id: added.id, weight: null, reps: null, seconds: 45, note: '', unit: 'kg' },
    ])
    expect(saved!.updatedAt >= s.updatedAt).toBe(true)

    // Clearing a value back to blank is valid.
    await updateSet(s.id, se.id, set1, { reps: null })
    await removeSet(s.id, se.id, added.id)
    saved = await getSession(s.id)
    expect(saved!.exercises[0].sets).toHaveLength(1)
    expect(saved!.exercises[0].sets[0].reps).toBeNull()
    expect(saved!.exercises[0].sets[0].weight).toBe(135)

    // Simulate closing and reopening the app: a brand-new connection to the same database.
    const reopened = new GymDB(db.name)
    const again = await reopened.sessions.get(s.id)
    expect(again!.exercises[0].sets[0]).toMatchObject({ weight: 135, reps: null, note: 'L felt weaker' })
    expect(again!.status).toBe('active')
    reopened.close()
  })

  it('concurrent updateSet calls do not lose updates', async () => {
    const w = await pushWorkout()
    const s = await startSession(w.id)
    const [a, b] = s.exercises
    const a2 = await addSet(s.id, a.id)
    await Promise.all([
      updateSet(s.id, a.id, a.sets[0].id, { weight: 100 }),
      updateSet(s.id, a.id, a.sets[0].id, { reps: 10 }),
      updateSet(s.id, a.id, a2.id, { weight: 90 }),
      updateSet(s.id, a.id, a2.id, { reps: 12 }),
      updateSet(s.id, b.id, b.sets[0].id, { seconds: 60 }),
      updateSet(s.id, b.id, b.sets[0].id, { note: 'hold' }),
      addSet(s.id, b.id),
    ])
    const saved = (await getSession(s.id))!
    expect(saved.exercises[0].sets[0]).toMatchObject({ weight: 100, reps: 10 })
    expect(saved.exercises[0].sets[1]).toMatchObject({ weight: 90, reps: 12 })
    expect(saved.exercises[1].sets[0]).toMatchObject({ seconds: 60, note: 'hold' })
    expect(saved.exercises[1].sets).toHaveLength(2)
  })

  it('finishes a session; lists newest first; deletes', async () => {
    const w = await pushWorkout()
    const s1 = await startSession(w.id)
    await delay(5)
    const s2 = await startSession(w.id)
    expect((await getActiveSession())?.id).toBe(s2.id)

    const done = await finishSession(s2.id)
    expect(done.status).toBe('finished')
    expect(done.endedAt).toBeTruthy()
    expect((await getSession(s2.id))?.status).toBe('finished')
    expect((await getActiveSession())?.id).toBe(s1.id)

    expect((await listSessions()).map((s) => s.id)).toEqual([s2.id, s1.id])

    await finishSession(s1.id)
    expect(await getActiveSession()).toBeUndefined()
    expect(await listSessions()).toHaveLength(2)

    await deleteSession(s1.id)
    expect((await listSessions()).map((s) => s.id)).toEqual([s2.id])
  })

  it('editing or deleting the workout afterwards never changes the session', async () => {
    const w = await pushWorkout()
    const s = await startSession(w.id)
    await updateSet(s.id, s.exercises[0].id, s.exercises[0].sets[0].id, { weight: 50, reps: 12 })
    await finishSession(s.id)
    const before = await getSession(s.id)

    await updateWorkout(w.id, { name: 'Push-B' })
    await removeItem(w.id, w.items[0].id)
    await addItem(w.id, { name: 'Dips' })
    expect(await getSession(s.id)).toEqual(before)
    expect(before!.workoutName).toBe('Push')

    await deleteWorkout(w.id)
    expect(await getWorkout(w.id)).toBeUndefined()
    expect(await getSession(s.id)).toEqual(before)
    expect(await listSessions()).toHaveLength(1)
  })
})

describe('seed', () => {
  it('inserts once and never overwrites an edited seed row', async () => {
    // Use the real bundled list plus one fixture entry, so this runs even if the bundled list is empty.
    const extra: SeedExercise = {
      id: 'test-seed-fixture',
      name: 'Seed Fixture Press',
      aliases: [],
      description: 'original',
      primaryMuscles: ['chest'],
      secondaryMuscles: [],
      equipment: [],
      instructions: [],
      formNotes: '',
    }
    SEED_EXERCISES.push(extra)
    try {
      const expected = SEED_EXERCISES.length
      expect(await ensureSeeded()).toBe(expected)
      expect(await db.exercises.count()).toBe(expected)
      expect((await getExercise(extra.id))?.source).toBe('seed')

      await db.exercises.update(extra.id, { description: 'edited by Sammy' })
      expect(await ensureSeeded()).toBe(0)
      expect((await getExercise(extra.id))?.description).toBe('edited by Sammy')
      expect(await db.exercises.count()).toBe(expected)

      // A deleted seed row is not resurrected.
      await db.exercises.delete(extra.id)
      expect(await ensureSeeded()).toBe(0)
      expect(await getExercise(extra.id)).toBeUndefined()
    } finally {
      SEED_EXERCISES.pop()
    }
  })
})
