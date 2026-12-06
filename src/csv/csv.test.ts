/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { _resetDbForTests, db } from '../data/db'
import type { Exercise, Session } from '../data/types'
import { isoNow } from '../data/util'
import { buildImport, commitImport, UNNAMED_WORKOUT, type ImportOptions } from './importer'
import {
  guessDateOrder,
  guessMapping,
  impliedUnit,
  parseDate,
  parseDateDetailed,
  parseNumber,
  parseUnit,
  type ColumnMapping,
} from './mapping'
import { detectDelimiter, parseCsv } from './parse'

const opts: ImportOptions = { defaultUnit: 'lb', dateOrder: 'MDY', sourceLabel: 'test.csv' }

function sample(name: string): string {
  return readFileSync(resolve(process.cwd(), 'docs/sample-imports', name), 'utf8')
}

function mapping(partial: Partial<ColumnMapping>): ColumnMapping {
  return {
    date: null, time: null, workoutName: null, exercise: null, setOrder: null,
    weight: null, unit: null, reps: null, seconds: null, notes: null, ...partial,
  }
}

beforeEach(() => {
  _resetDbForTests()
})

describe('parseCsv', () => {
  it('handles quotes, escaped quotes, delimiters and newlines inside quotes', () => {
    const p = parseCsv('a,b,c\n"x, y","say ""hi""","line1\nline2"\n')
    expect(p.headers).toEqual(['a', 'b', 'c'])
    expect(p.rows).toEqual([['x, y', 'say "hi"', 'line1\nline2']])
  })

  it('handles CRLF, CR, BOM, a missing final newline and blank lines', () => {
    const p = parseCsv('\uFEFFDate,Reps\r\n2026-12-01,5\r\n\r\n2026-12-02,6\r2026-12-03,7')
    expect(p.headers).toEqual(['Date', 'Reps'])
    expect(p.rows).toEqual([['2026-12-01', '5'], ['2026-12-02', '6'], ['2026-12-03', '7']])
  })

  it('pads short rows and keeps empty cells', () => {
    const p = parseCsv('a,b,c\n1,,\n2\n,,3')
    expect(p.rows).toEqual([['1', '', ''], ['2', '', ''], ['', '', '3']])
  })

  it('drops rows whose cells are all blank', () => {
    expect(parseCsv('a,b\n,\n , \n1,2').rows).toEqual([['1', '2']])
  })

  it('auto-detects comma, semicolon and tab', () => {
    expect(detectDelimiter('a,b,c\n1,2,3')).toBe(',')
    expect(detectDelimiter('a;b;c\n1,5;2;3')).toBe(';')
    expect(detectDelimiter('a\tb\tc')).toBe('\t')
    expect(detectDelimiter('"x;y",b,c')).toBe(',') // delimiter inside quotes ignored
    expect(parseCsv('a\tb\n1\t"2\t3"').rows).toEqual([['1', '2\t3']])
    expect(parseCsv('\uFEFFa;b\n1;2').delimiter).toBe(';')
  })

  it('handles an empty file', () => {
    expect(parseCsv('')).toEqual({ headers: [], rows: [], delimiter: ',' })
  })
})

describe('guessMapping', () => {
  it('maps the strong-style headers', () => {
    expect(guessMapping(parseCsv(sample('strong-style.csv')).headers)).toEqual(
      mapping({
        date: 'Date', workoutName: 'Workout Name', exercise: 'Exercise Name', setOrder: 'Set Order',
        weight: 'Weight', reps: 'Reps', seconds: 'Seconds', notes: 'Notes',
      }),
    )
  })

  it('maps the hevy-style headers', () => {
    const m = guessMapping(parseCsv(sample('hevy-style.csv')).headers)
    expect(m).toEqual(
      mapping({
        date: 'start_time', workoutName: 'title', exercise: 'exercise_title', setOrder: 'set_index',
        weight: 'weight_lbs', reps: 'reps', seconds: 'duration_seconds', notes: 'exercise_notes',
      }),
    )
    expect(impliedUnit(m.weight)).toBe('lb')
  })

  it('maps the caliber-guess headers, including a separate time column', () => {
    expect(guessMapping(parseCsv(sample('caliber-guess.csv')).headers)).toEqual(
      mapping({
        date: 'Date', time: 'Time', workoutName: 'Workout Name', exercise: 'Exercise Name', setOrder: 'Set Number',
        weight: 'Weight', unit: 'Weight Unit', reps: 'Reps', seconds: 'Seconds', notes: 'Notes',
      }),
    )
  })

  it('maps the european-kg headers', () => {
    expect(guessMapping(parseCsv(sample('european-kg.csv')).headers)).toEqual(
      mapping({
        date: 'Date', workoutName: 'Workout', exercise: 'Exercise', setOrder: 'Set',
        weight: 'Weight', unit: 'Unit', reps: 'Reps', seconds: 'Seconds', notes: 'Notes',
      }),
    )
  })

  it('is case/space/underscore insensitive and uses each header once', () => {
    const m = guessMapping(['WORKOUT_NAME', ' exercise name ', 'Weight (kg)', 'Duration', 'set'])
    expect(m.workoutName).toBe('WORKOUT_NAME')
    expect(m.exercise).toBe(' exercise name ')
    expect(m.weight).toBe('Weight (kg)')
    expect(m.seconds).toBe('Duration')
    expect(m.setOrder).toBe('set')
    expect(m.date).toBeNull()
    expect(impliedUnit('weight_kg')).toBe('kg')
    expect(impliedUnit('Weight')).toBeNull()
  })
})

describe('parseDate', () => {
  const ymdhm = (d: Date | null) =>
    d && [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]

  it('reads ISO forms', () => {
    expect(ymdhm(parseDate('2026-12-06'))).toEqual([2026, 12, 6, 0, 0])
    expect(parseDateDetailed('2026-12-06')!.hasTime).toBe(false)
    expect(ymdhm(parseDate('2026-12-06 07:15:00'))).toEqual([2026, 12, 6, 7, 15])
    expect(ymdhm(parseDate('2026-12-06T07:15'))).toEqual([2026, 12, 6, 7, 15])
    expect(parseDate('2026-12-06T12:15:00Z')!.toISOString()).toBe('2026-12-06T12:15:00.000Z')
    expect(parseDate('2026-12-06T07:15:00.000-05:00')!.toISOString()).toBe('2026-12-06T12:15:00.000Z')
    expect(parseDate('2026-12-06T07:15:00+0530')!.toISOString()).toBe('2026-12-06T01:45:00.000Z')
  })

  it('reads slash dates, month-first by default', () => {
    expect(ymdhm(parseDate('12/06/2026'))).toEqual([2026, 12, 6, 0, 0])
    expect(ymdhm(parseDate('12/06/2026 18:40'))).toEqual([2026, 12, 6, 18, 40])
    expect(ymdhm(parseDate('11/28/2026 6:40 PM'))).toEqual([2026, 11, 28, 18, 40])
    expect(ymdhm(parseDate('1/2/26'))).toEqual([2026, 1, 2, 0, 0])
  })

  it('reads day-first slash dates when unambiguous or when asked', () => {
    expect(ymdhm(parseDate('24/11/2026'))).toEqual([2026, 11, 24, 0, 0])
    expect(ymdhm(parseDate('24/11/2026', 'MDY'))).toEqual([2026, 11, 24, 0, 0])
    expect(ymdhm(parseDate('05/12/2026', 'DMY'))).toEqual([2026, 12, 5, 0, 0])
    expect(ymdhm(parseDate('05/12/2026', 'MDY'))).toEqual([2026, 5, 12, 0, 0])
    expect(guessDateOrder(['05/12/2026', '24/11/2026'])).toBe('DMY')
    expect(guessDateOrder(['05/12/2026', '11/28/2026'])).toBe('MDY')
    expect(guessDateOrder(['05/12/2026'])).toBeNull()
  })

  it('reads month-name dates', () => {
    expect(ymdhm(parseDate('Dec 6, 2026'))).toEqual([2026, 12, 6, 0, 0])
    expect(ymdhm(parseDate('December 6, 2026 7:15 PM'))).toEqual([2026, 12, 6, 19, 15])
    expect(ymdhm(parseDate('6 Dec 2026 07:15'))).toEqual([2026, 12, 6, 7, 15])
    expect(ymdhm(parseDate('6 Dec 2026, 07:15'))).toEqual([2026, 12, 6, 7, 15])
    expect(ymdhm(parseDate('Sun, Dec 6, 2026'))).toEqual([2026, 12, 6, 0, 0])
  })

  it('rejects junk and impossible dates', () => {
    for (const s of ['', 'yesterday', '2026-02-30', '13/13/2026', '2026-12-06 25:00', 'Foo 6, 2026', '12/06/2026 xx']) {
      expect(parseDate(s)).toBeNull()
    }
  })
})

describe('parseNumber and parseUnit', () => {
  it('reads numbers', () => {
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('  ')).toBeNull()
    expect(parseNumber('135')).toBe(135)
    expect(parseNumber('62.5')).toBe(62.5)
    expect(parseNumber('1,234.5')).toBe(1234.5)
    expect(parseNumber('135 lb')).toBe(135)
    expect(parseNumber('abc')).toBeNull()
    expect(parseNumber('-')).toBeNull()
  })

  it('treats a comma as decimal only when the file is not comma-delimited', () => {
    expect(parseNumber('62,5', ';')).toBe(62.5)
    expect(parseNumber('62,5', '\t')).toBe(62.5)
    expect(parseNumber('1.234,5', ';')).toBe(1234.5)
    expect(parseNumber('1,234', ',')).toBe(1234)
  })

  it('reads units', () => {
    for (const s of ['lb', 'lbs', 'LBS', 'pounds', ' Pound ']) expect(parseUnit(s)).toBe('lb')
    for (const s of ['kg', 'KG', 'kgs', 'kilograms', 'kilos']) expect(parseUnit(s)).toBe('kg')
    expect(parseUnit('')).toBeNull()
    expect(parseUnit('stone')).toBeNull()
  })
})

describe('buildImport', () => {
  it('groups rows into sessions by workout and start time, in first-appearance and set order', async () => {
    const p = parseCsv(sample('hevy-style.csv'))
    const { sessions, stats } = await buildImport(p, guessMapping(p.headers), opts)
    expect(sessions.map((s) => s.workoutName)).toEqual(['Legs', 'Isometrics'])
    const legs = sessions[0]
    expect(legs.status).toBe('finished')
    expect(legs.source).toBe('csv:test.csv')
    expect(legs.startedAt).toMatch(/^2026-12-01T06:45:00\.000[+-]\d\d:\d\d$/)
    expect(legs.exercises.map((e) => e.name)).toEqual(['Squat (Barbell)', 'Leg Extension (Machine)', 'Wall Sit'])
    expect(legs.exercises[0].sets.map((s) => [s.weight, s.reps])).toEqual([[185, 5], [205, 5], [205, 5]])
    expect(legs.exercises[0].sets.every((s) => s.unit === 'lb')).toBe(true)
    expect(legs.exercises[2].sets[0]).toMatchObject({ weight: null, reps: null, seconds: 45 })
    expect(sessions[1].exercises[1].sets[0].note).toBe('grip gave out, not shoulders')
    expect(stats.skippedNotStrength).toBe(1)
  })

  it('groups by calendar day when there is no time, and separates workouts on the same day', async () => {
    const p = parseCsv('Date,Workout,Exercise,Reps\n2026-12-01,A,Curl,10\n2026-12-01,A,Curl,8\n2026-12-01,B,Plank,1\n2026-12-02,A,Curl,9')
    const { sessions } = await buildImport(p, guessMapping(p.headers), opts)
    expect(sessions.map((s) => [s.workoutName, s.startedAt.slice(0, 10), s.exercises[0].sets.length])).toEqual([
      ['A', '2026-12-01', 2],
      ['B', '2026-12-01', 1],
      ['A', '2026-12-02', 1],
    ])
  })

  it('combines a separate time column with the date', async () => {
    const p = parseCsv('Date,Time,Exercise,Reps\n12/01/2026,6:40 PM,Curl,10\n12/01/2026,7:30 AM,Curl,8')
    const { sessions } = await buildImport(p, guessMapping(p.headers), opts)
    expect(sessions.map((s) => s.startedAt.slice(0, 16))).toEqual(['2026-12-01T07:30', '2026-12-01T18:40'])
    expect(sessions[0].workoutName).toBe(UNNAMED_WORKOUT)
  })

  it('picks the unit: unit column, then header-implied unit, then the default', async () => {
    const p1 = parseCsv('Date,Exercise,Weight,Unit\n2026-12-01,Curl,20,kg\n2026-12-01,Curl,40,\n2026-12-01,Curl,40,stone')
    const r1 = await buildImport(p1, guessMapping(p1.headers), opts)
    expect(r1.sessions[0].exercises[0].sets.map((s) => s.unit)).toEqual(['kg', 'lb', 'lb'])
    expect(r1.warnings.some((w) => w.includes('stone'))).toBe(true)

    const p2 = parseCsv('Date,Exercise,weight_kg,Unit\n2026-12-01,Curl,20,\n2026-12-01,Curl,40,lbs')
    const r2 = await buildImport(p2, guessMapping(p2.headers), opts)
    expect(r2.sessions[0].exercises[0].sets.map((s) => s.unit)).toEqual(['kg', 'lb'])

    const p3 = parseCsv('Date,Exercise,Weight\n2026-12-01,Curl,20')
    const r3 = await buildImport(p3, guessMapping(p3.headers), { ...opts, defaultUnit: 'kg' })
    expect(r3.sessions[0].exercises[0].sets[0].unit).toBe('kg')
  })

  it('keeps blank cells as null, and counts skipped rows', async () => {
    const p = parseCsv(
      'Date,Exercise,Weight,Reps,Seconds,Notes\n' +
        '2026-12-01,Curl,20,,,\n' + // weight only: kept
        '2026-12-01,,20,10,,\n' + // no exercise
        'not a date,Curl,20,10,,\n' + // bad date
        '2026-12-01,Rowing,,,,5 km\n' + // cardio / nothing to log
        '2026-12-01,Rowing,0,0,0,\n', // zeros only
    )
    const { sessions, stats, warnings } = await buildImport(p, guessMapping(p.headers), opts)
    expect(sessions[0].exercises[0].sets[0]).toMatchObject({ weight: 20, reps: null, seconds: null, note: '' })
    expect(stats).toEqual({
      rows: 5, used: 1, skippedNoExercise: 1, skippedBadDate: 1, skippedNotStrength: 2, duplicateSets: 0,
    })
    expect(warnings.some((w) => w.includes('not a date'))).toBe(true)
  })

  it('counts repeated set numbers but still imports them', async () => {
    const p = parseCsv('Date,Exercise,Set,Reps\n2026-12-01,Curl,1,10\n2026-12-01,Curl,1,10')
    const { sessions, stats } = await buildImport(p, guessMapping(p.headers), opts)
    expect(stats.duplicateSets).toBe(1)
    expect(sessions[0].exercises[0].sets).toHaveLength(2)
  })

  it('links exercises by name or alias, case-insensitive, without creating library entries', async () => {
    const now = isoNow()
    const ex: Exercise = {
      id: 'ex-bench', createdAt: now, updatedAt: now, source: 'seed', name: 'Barbell Bench Press',
      aliases: ['Bench Press'], description: '', primaryMuscles: [], secondaryMuscles: [], equipment: [],
      instructions: [], formNotes: '', custom: false,
    }
    await db.exercises.add(ex)
    const p = parseCsv('Date,Exercise,Reps\n2026-12-01,barbell bench press,5\n2026-12-01,BENCH PRESS,5\n2026-12-02,Mystery Lift,5')
    const { sessions } = await buildImport(p, guessMapping(p.headers), opts)
    expect(sessions[0].exercises.map((e) => [e.name, e.exerciseId])).toEqual([
      ['barbell bench press', 'ex-bench'],
      ['BENCH PRESS', 'ex-bench'],
    ])
    expect(sessions[1].exercises[0].exerciseId).toBeUndefined()
    expect(await db.exercises.count()).toBe(1)
    expect(await db.sessions.count()).toBe(0) // buildImport writes nothing
  })

  it('returns no sessions and a warning when date or exercise is unmapped', async () => {
    const p = parseCsv('Date,Exercise\n2026-12-01,Curl')
    const r = await buildImport(p, mapping({ date: 'Date' }), opts)
    expect(r.sessions).toEqual([])
    expect(r.warnings.length).toBe(1)
  })

  const expected: Record<string, { sessions: number; sets: number[]; stats: Partial<Record<string, number>>; dateOrder?: 'DMY' }> = {
    'strong-style.csv': { sessions: 2, sets: [6, 5], stats: { rows: 12, used: 11, skippedNotStrength: 1 } },
    'hevy-style.csv': { sessions: 2, sets: [6, 3], stats: { rows: 10, used: 9, skippedNotStrength: 1 } },
    'caliber-guess.csv': {
      sessions: 2, sets: [6, 5], stats: { rows: 13, used: 11, skippedNotStrength: 1, skippedNoExercise: 1 },
    },
    'european-kg.csv': { sessions: 3, sets: [5, 3, 1], stats: { rows: 9, used: 9 }, dateOrder: 'DMY' },
  }
  for (const [file, exp] of Object.entries(expected)) {
    it(`imports ${file} into the expected sessions and sets`, async () => {
      const p = parseCsv(sample(file))
      const r = await buildImport(p, guessMapping(p.headers), { ...opts, dateOrder: exp.dateOrder ?? 'MDY' })
      expect(r.sessions).toHaveLength(exp.sessions)
      expect(r.sessions.map((s) => s.exercises.reduce((n, e) => n + e.sets.length, 0))).toEqual(exp.sets)
      expect(r.stats).toMatchObject({ skippedBadDate: 0, duplicateSets: 0, ...exp.stats })
    })
  }

  it('reads the european file: decimal commas, kg, quoted semicolons, DD/MM dates', async () => {
    const p = parseCsv(sample('european-kg.csv'))
    expect(p.delimiter).toBe(';')
    expect(p.headers[0]).toBe('Date')
    expect(guessDateOrder(p.rows.map((r) => r[0]))).toBe('DMY')
    const { sessions } = await buildImport(p, guessMapping(p.headers), { ...opts, dateOrder: 'DMY' })
    expect(sessions[0].startedAt.slice(0, 10)).toBe('2026-11-24')
    const bench = sessions[0].exercises[0].sets
    expect(bench.map((s) => [s.weight, s.unit])).toEqual([[62.5, 'kg'], [62.5, 'kg'], [65, 'kg']])
    expect(bench[2].note).toBe('letzte Wiederholung; langsam')
    expect(sessions.map((s) => s.workoutName)).toEqual(['Push', 'Pull', 'Isometrics'])
    expect(sessions[1].exercises[1].sets[0]).toMatchObject({ weight: null, seconds: 45, note: 'left weaker, "wobbly"' })
  })

  it('reads the strong notes with commas and escaped quotes', async () => {
    const p = parseCsv(sample('strong-style.csv'))
    const { sessions } = await buildImport(p, guessMapping(p.headers), opts)
    expect(sessions[0].exercises[0].sets[2].note).toBe('felt heavy, slowed down')
    expect(sessions[0].exercises[1].sets[1].note).toBe('left side weaker, "pinch" at top')
    expect(sessions[0].exercises[2].sets[0]).toMatchObject({ weight: null, reps: null, seconds: 60 })
  })
})

describe('commitImport', () => {
  async function existingSession(): Promise<Session> {
    const now = isoNow()
    const s: Session = {
      id: 'existing-1', createdAt: now, updatedAt: now, source: 'user', workoutName: 'Push A',
      startedAt: '2026-11-30T07:15:00.000-05:00', status: 'finished',
      exercises: [{ id: 'e1', name: 'Bench Press (Barbell)', sets: [
        { id: 's1', weight: 135, reps: 10, seconds: null, note: 'mine', unit: 'lb' },
      ] }],
    }
    await db.sessions.add(s)
    return s
  }

  it('adds sessions without touching existing rows', async () => {
    const before = await existingSession()
    const p = parseCsv(sample('strong-style.csv'))
    const { sessions } = await buildImport(p, guessMapping(p.headers), opts)
    const r = await commitImport(sessions)
    expect(r).toEqual({ added: 2, skippedDuplicateSessions: 0 })
    expect(await db.sessions.get('existing-1')).toEqual(before)
    expect(await db.sessions.count()).toBe(3)
    const added = (await db.sessions.toArray()).filter((s) => s.id !== 'existing-1')
    expect(added.every((s) => s.source === 'csv:test.csv' && s.status === 'finished')).toBe(true)
    // fresh ids, not the preview's ids
    expect(added.map((s) => s.id).some((id) => sessions.some((p) => p.id === id))).toBe(false)
  })

  it('skips sessions already imported when the same file is imported again', async () => {
    const p = parseCsv(sample('caliber-guess.csv'))
    const first = await commitImport((await buildImport(p, guessMapping(p.headers), opts)).sessions)
    expect(first).toEqual({ added: 2, skippedDuplicateSessions: 0 })
    const snapshot = await db.sessions.toArray()
    const second = await commitImport((await buildImport(p, guessMapping(p.headers), opts)).sessions)
    expect(second).toEqual({ added: 0, skippedDuplicateSessions: 2 })
    expect(await db.sessions.toArray()).toEqual(snapshot)
  })

  it('does not treat a different session at the same time as a duplicate', async () => {
    const p1 = parseCsv('Date,Exercise,Reps\n2026-12-01 07:00,Curl,10')
    const p2 = parseCsv('Date,Exercise,Reps\n2026-12-01 07:00,Curl,10\n2026-12-01 07:00,Curl,8')
    await commitImport((await buildImport(p1, guessMapping(p1.headers), opts)).sessions)
    const r = await commitImport((await buildImport(p2, guessMapping(p2.headers), opts)).sessions)
    expect(r).toEqual({ added: 1, skippedDuplicateSessions: 0 })
  })
})
