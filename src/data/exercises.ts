import { db } from './db'
import type { Exercise } from './types'
import { isoNow, newId } from './util'

// Exercise library access plus a typo-tolerant search used by the
// "type an exercise" field. Search is pure (no db access) so the UI can run it
// on every keystroke against an in-memory list.

export async function listExercises(): Promise<Exercise[]> {
  return db.exercises.orderBy('name').toArray()
}

export async function getExercise(id: string): Promise<Exercise | undefined> {
  return db.exercises.get(id)
}

export interface NewCustomExercise {
  name: string
  description?: string
  primaryMuscles?: string[]
  secondaryMuscles?: string[]
  formNotes?: string
}

/** Add an exercise Sammy typed by hand. It lands in the "My lifts" section (custom: true). */
export async function createCustomExercise(input: NewCustomExercise): Promise<Exercise> {
  const name = (input.name ?? '').trim()
  if (!name) throw new Error('Exercise name is required')
  const now = isoNow()
  const ex: Exercise = {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    source: 'user',
    name,
    aliases: [],
    description: input.description?.trim() ?? '',
    primaryMuscles: [...(input.primaryMuscles ?? [])],
    secondaryMuscles: [...(input.secondaryMuscles ?? [])],
    equipment: [],
    instructions: [],
    formNotes: input.formNotes?.trim() ?? '',
    custom: true,
  }
  await db.exercises.add(ex)
  return ex
}

/** Exact match on name or alias, ignoring case and extra whitespace. */
export async function findByName(name: string): Promise<Exercise | undefined> {
  const key = normalizeName(name)
  if (!key) return undefined
  const all = await db.exercises.toArray()
  return all.find((e) => normalizeName(e.name) === key || e.aliases.some((a) => normalizeName(a) === key))
}

export function normalizeName(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ')
}

// ---------------------------------------------------------------- search

interface Prepared {
  texts: { tokens: string[]; joined: string; full: string }[]
}

const cache = new WeakMap<Exercise, Prepared>()

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(stem)
}

/** Very light stemming so "tricep"/"triceps", "curl"/"curls" match. */
function stem(t: string): string {
  return t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t
}

function prepare(e: Exercise): Prepared {
  let p = cache.get(e)
  if (!p) {
    p = {
      texts: [e.name, ...(e.aliases ?? [])].map((t) => {
        const tokens = tokenize(t)
        return { tokens, joined: tokens.join(''), full: tokens.join(' ') }
      }),
    }
    cache.set(e, p)
  }
  return p
}

/** Optimal string alignment distance (Levenshtein + adjacent transpositions), capped. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const n = a.length
  const m = b.length
  let prev2: number[] = []
  let prev: number[] = Array.from({ length: m + 1 }, (_, j) => j)
  for (let i = 1; i <= n; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1)
      cur[j] = v
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return max + 1
    prev2 = prev
    prev = cur
  }
  return prev[m]
}

function allowedTypos(len: number): number {
  if (len <= 3) return 0
  if (len <= 6) return 1
  return 2
}

/** How well one query token matches one candidate token, 0 = no match. */
function tokenScore(q: string, c: string): number {
  if (q === c) return 1
  if (c.startsWith(q)) return 0.85
  if (q.length >= 3 && c.includes(q)) return 0.6
  const max = allowedTypos(q.length)
  if (max === 0) return 0
  const whole = editDistance(q, c, max)
  if (whole <= max) return 0.75 - 0.15 * whole
  // Typo in a prefix ("pulldw" -> "pulldown").
  if (c.length > q.length) {
    const pre = Math.min(editDistance(q, c.slice(0, q.length), max), editDistance(q, c.slice(0, q.length + 1), max))
    if (pre <= max) return 0.6 - 0.15 * pre
  }
  return 0
}

function scoreText(qTokens: string[], qJoined: string, text: Prepared['texts'][number]): number {
  if (!text.tokens.length) return 0
  let sum = 0
  for (const q of qTokens) {
    let best = 0
    for (const c of text.tokens) {
      const s = tokenScore(q, c)
      if (s > best) best = s
      if (best === 1) break
    }
    if (best === 0) {
      // Words typed together or apart ("pull down" vs "pulldown").
      if (q.length >= 4 && text.joined.includes(q)) best = 0.5
      else return 0
    }
    sum += best
  }
  let score = sum / qTokens.length
  if (text.joined === qJoined) score += 1
  else if (text.joined.startsWith(qJoined)) score += 0.3
  // Prefer candidates whose words are mostly covered by the query.
  score += 0.2 * Math.min(1, qTokens.length / text.tokens.length)
  return score
}

/**
 * Rank exercises against what the user typed. Matches names and aliases,
 * partial words, words in any order and small typos. Pure and synchronous.
 */
export function searchExercises(query: string, list: readonly Exercise[], limit = 8): Exercise[] {
  const qTokens = tokenize(query)
  if (!qTokens.length) return []
  const qJoined = qTokens.join('')
  const hits: { e: Exercise; score: number }[] = []
  for (const e of list) {
    const p = prepare(e)
    let best = 0
    for (let i = 0; i < p.texts.length; i++) {
      // Names count slightly more than aliases.
      const s = scoreText(qTokens, qJoined, p.texts[i]) * (i === 0 ? 1 : 0.97)
      if (s > best) best = s
    }
    if (best > 0) hits.push({ e, score: best })
  }
  hits.sort((a, b) => b.score - a.score || a.e.name.length - b.e.name.length || a.e.name.localeCompare(b.e.name))
  return hits.slice(0, limit).map((h) => h.e)
}
