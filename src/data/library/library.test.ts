import { describe, expect, it } from 'vitest'
import { MUSCLE_IDS } from '../muscles'
import library from './exercises.json'
import authored from './authored.json'
import rawLibrary from './exercises.json?raw'
import buildScript from '../../../scripts/build-library.mjs?raw'

type Entry = {
  id: string
  name: string
  aliases: string[]
  description: string
  primaryMuscles: string[]
  secondaryMuscles: string[]
  equipment: string[]
  instructions: string[]
  formNotes: string
  externalId?: string
}

const entries = library as Entry[]
const ALLOWED_KEYS = new Set([
  'id', 'name', 'aliases', 'description', 'primaryMuscles', 'secondaryMuscles',
  'equipment', 'instructions', 'formNotes', 'externalId',
])
const lc = (s: string) => s.trim().toLowerCase()

// The cable (and other) exercises Sammy logs, from docs/SEED-PROMPT.md 3.6.
// Each string must equal an entry's name or one of its aliases.
const REQUIRED = [
  'seated cable row', 'standing cable row', 'single-arm cable row',
  'v-bar pulldown', 'close-grip lat pulldown', 'wide-grip lat pulldown', 'single-arm lat pulldown',
  'face pull',
  'cable chest press high', 'cable chest press middle', 'cable chest press low',
  'single arm cable chest press high', 'single arm cable chest press middle', 'single arm cable chest press low',
  'cable fly high to low', 'cable fly low to high',
  'single arm cable fly high to low', 'single arm cable fly low to high',
  'rope pushdown', 'bar pushdown', 'tricep pushdown', 'rope pressdown', 'cable crossover',
  'cable rope curl', 'cable hammer curl', 'cable bar curl',
  'cable lateral raise', 'cable front raise', 'cable rear delt fly',
  'cable squat', 'cable romanian deadlift', 'cable rdl', 'cable pull-through', 'cable shrug',
  'cable woodchopper high to low', 'cable woodchopper low to high', 'cable side bend',
  'assisted pull-up', 'seated calf raise', 'leg curl', 'leg extension', 'dumbbell shrug',
]

describe('bundled exercise library', () => {
  it('has a sensible size', () => {
    expect(entries.length).toBeGreaterThan(600)
    expect(new TextEncoder().encode(rawLibrary).length).toBeLessThan(1_500_000)
  })

  it('every entry has a name, a unique id and only allowed keys', () => {
    const ids = new Set<string>()
    for (const e of entries) {
      expect(e.name.trim(), e.id).not.toBe('')
      expect(e.id).toMatch(/^(fedb|gt):\S+$/)
      expect(ids.has(e.id), e.id).toBe(false)
      ids.add(e.id)
      for (const k of Object.keys(e)) expect(ALLOWED_KEYS.has(k), `${e.id}.${k}`).toBe(true)
      expect(typeof e.description).toBe('string')
      expect(typeof e.formNotes).toBe('string')
      for (const k of ['aliases', 'primaryMuscles', 'secondaryMuscles', 'equipment', 'instructions'] as const) {
        expect(Array.isArray(e[k]), `${e.id}.${k}`).toBe(true)
      }
    }
  })

  it('uses only known muscle ids', () => {
    const known = new Set(MUSCLE_IDS)
    for (const e of entries) {
      expect(e.primaryMuscles.length, e.id).toBeGreaterThan(0)
      for (const m of [...e.primaryMuscles, ...e.secondaryMuscles]) expect(known.has(m), `${e.id}: ${m}`).toBe(true)
    }
  })

  it('build script muscle list matches muscles.ts', () => {
    const script = buildScript
    const block = script.slice(script.indexOf('const MUSCLE_IDS'), script.indexOf('])', script.indexOf('const MUSCLE_IDS')))
    const ids = [...block.matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
    expect(ids.sort()).toEqual([...MUSCLE_IDS].sort())
  })

  it('has no duplicate names (case-insensitive), and no alias equals another entry name', () => {
    const byName = new Map<string, string>()
    for (const e of entries) {
      expect(byName.has(lc(e.name)), e.name).toBe(false)
      byName.set(lc(e.name), e.id)
    }
    for (const e of entries) {
      for (const a of e.aliases) {
        const hit = byName.get(lc(a))
        if (hit) expect(hit, `${e.id} alias "${a}"`).toBe(e.id)
      }
    }
  })

  it('finds every required exercise by name or alias', () => {
    const terms = new Set<string>()
    for (const e of entries) {
      terms.add(lc(e.name))
      for (const a of e.aliases) terms.add(lc(a))
    }
    const missing = REQUIRED.filter((r) => !terms.has(lc(r)))
    expect(missing).toEqual([])
  })

  it('authored entries are complete', () => {
    for (const a of authored as Entry[]) {
      const e = entries.find((x) => x.id === a.id)
      expect(e, a.id).toBeDefined()
      expect(a.id).toMatch(/^gt:[a-z0-9-]+$/)
      expect(a.description.length).toBeGreaterThan(10)
      expect(a.instructions.length).toBeGreaterThanOrEqual(4)
      expect(a.instructions.length).toBeLessThanOrEqual(7)
      expect(a.formNotes.length).toBeGreaterThan(10)
      expect(a.aliases.length).toBeGreaterThan(0)
      expect(a.equipment.length).toBeGreaterThan(0)
    }
  })

  it('maps dataset muscles into the delt heads and obliques', () => {
    const get = (id: string) => entries.find((e) => e.id === id)!
    expect(get('fedb:Face_Pull').primaryMuscles).toEqual(['rear-delts'])
    expect(get('fedb:Side_Lateral_Raise').primaryMuscles).toEqual(['side-delts'])
    expect(get('fedb:Barbell_Shoulder_Press').primaryMuscles).toEqual(['front-delts'])
    expect(get('fedb:Standing_Cable_Wood_Chop').primaryMuscles).toEqual(['obliques'])
    expect(get('fedb:Seated_Cable_Rows').primaryMuscles).toEqual(['middle-back'])
  })
})
