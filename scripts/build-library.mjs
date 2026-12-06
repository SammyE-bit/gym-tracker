// Builds src/data/library/exercises.json (the bundled seed library).
//
// Usage:  node scripts/build-library.mjs [path/to/free-exercise-db/dist/exercises.json]
// Default input: .scratch/fedb/exercises.json (download it first, see docs/LIBRARY.md).
//
// Inputs:
//  - yuhonas/free-exercise-db dist/exercises.json (The Unlicense), read as data only.
//  - src/data/library/overrides.json: per-dataset-id extra aliases, form notes and
//    corrections (keys: aliases, description, instructions, formNotes,
//    primaryMuscles, secondaryMuscles).
//  - src/data/library/authored.json: entries written for this app (ids "gt:<slug>").
// Output: an array of SeedExercise objects (src/data/seed.ts), nothing else.
// No dependencies; runs on plain node.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const libDir = path.join(root, 'src/data/library')
const input = path.resolve(process.argv[2] ?? path.join(root, '.scratch/fedb/exercises.json'))

const KEEP_CATEGORIES = new Set(['strength', 'powerlifting', 'olympic weightlifting', 'strongman'])

// Muscle ids from src/data/muscles.ts (kept in sync by library.test.ts).
const MUSCLE_IDS = new Set([
  'chest', 'front-delts', 'side-delts', 'rear-delts', 'biceps', 'triceps', 'forearms',
  'abdominals', 'obliques', 'lats', 'middle-back', 'traps', 'lower-back', 'glutes',
  'abductors', 'adductors', 'quadriceps', 'hamstrings', 'calves', 'neck',
])

const PLAIN = {
  'front-delts': 'front delts', 'side-delts': 'side delts', 'rear-delts': 'rear delts',
  abdominals: 'abs', 'middle-back': 'middle back', 'lower-back': 'lower back',
}

const DIRECT = {
  abdominals: 'abdominals', 'middle back': 'middle-back', 'lower back': 'lower-back',
  abductors: 'abductors', adductors: 'adductors', biceps: 'biceps', calves: 'calves',
  chest: 'chest', forearms: 'forearms', glutes: 'glutes', hamstrings: 'hamstrings',
  lats: 'lats', neck: 'neck', quadriceps: 'quadriceps', traps: 'traps', triceps: 'triceps',
}

// "shoulders" in the dataset is split into delt heads using the exercise name.
function deltsFor(text) {
  if (/rear|face pull|reverse (fly|flye|machine fly)|back fly|external rotation|internal rotation|pull[- ]?apart|bent[- ]over.*(lateral|raise|fly)/.test(text)) return ['rear-delts']
  if (/lateral|side raise|upright.*row|iron cross/.test(text)) {
    return /front raise/.test(text) ? ['side-delts', 'front-delts'] : ['side-delts']
  }
  // Rows and vertical pulls: the rear delts assist.
  if (/\brows?\b|pull-?downs?|pull-?ups?|\bchins?\b|chin-?up|bench pull/.test(text)) return ['rear-delts']
  return ['front-delts'] // presses, front raises, flyes, pushes, throws, cleans
}

const OBLIQUE_RE = /wood ?chop|side bend|oblique|twist/

function mapMuscles(list, text) {
  const out = []
  for (const m of list ?? []) {
    const ids = m === 'shoulders' ? deltsFor(text) : [DIRECT[m]]
    if (!ids[0]) throw new Error(`Unknown dataset muscle "${m}" (${text})`)
    for (const id of ids) if (!out.includes(id)) out.push(id)
  }
  return out
}

const article = (w) => (/^[aeiou]/i.test(w) ? 'An' : 'A')
function joinWords(ws) {
  return ws.length <= 1 ? ws.join('') : `${ws.slice(0, -1).join(', ')} and ${ws.at(-1)}`
}
function makeDescription(equipment, primary) {
  const target = joinWords(primary.map((m) => PLAIN[m] ?? m))
  const eq = equipment === 'body only' ? 'bodyweight' : equipment
  const kind = !eq || eq === 'other' ? 'An exercise' : `${article(eq)} ${eq} exercise`
  return `${kind} for the ${target}.`
}

const stats = { read: 0, dropped: {}, kept: 0, authored: 0, overridden: 0, shoulderSplit: {} }

const raw = JSON.parse(fs.readFileSync(input, 'utf8'))
const overrides = JSON.parse(fs.readFileSync(path.join(libDir, 'overrides.json'), 'utf8'))
const authored = JSON.parse(fs.readFileSync(path.join(libDir, 'authored.json'), 'utf8'))

const out = []
const seenOverride = new Set()
for (const e of raw) {
  stats.read++
  if (!KEEP_CATEGORIES.has(e.category)) {
    stats.dropped[e.category] = (stats.dropped[e.category] ?? 0) + 1
    continue
  }
  const ov = overrides[e.id] ?? {}
  if (overrides[e.id]) { seenOverride.add(e.id); stats.overridden++ }
  const name = String(e.name).trim()
  const aliases = ov.aliases ?? []
  const text = [name, ...aliases].join(' | ').toLowerCase()

  let primary = mapMuscles(e.primaryMuscles, text)
  let secondary = mapMuscles(e.secondaryMuscles, text)
  if (OBLIQUE_RE.test(text) && primary.includes('abdominals')) {
    if (/crunch|sit-?up/.test(text)) primary.push('obliques')
    else {
      primary = primary.map((m) => (m === 'abdominals' ? 'obliques' : m))
      if (!secondary.includes('abdominals')) secondary.unshift('abdominals')
    }
  }
  if (ov.primaryMuscles) primary = ov.primaryMuscles
  if (ov.secondaryMuscles) secondary = [...new Set([...secondary, ...ov.secondaryMuscles])]
  secondary = secondary.filter((m) => !primary.includes(m))
  if (e.primaryMuscles?.includes('shoulders') || e.secondaryMuscles?.includes('shoulders')) {
    for (const d of deltsFor(text)) stats.shoulderSplit[d] = (stats.shoulderSplit[d] ?? 0) + 1
  }

  const equipment = e.equipment ? [String(e.equipment)] : []
  out.push({
    id: `fedb:${e.id}`,
    name,
    aliases,
    description: ov.description ?? makeDescription(e.equipment, primary),
    primaryMuscles: primary,
    secondaryMuscles: secondary,
    equipment,
    instructions: ov.instructions ?? (e.instructions ?? []).map((s) => String(s).trim()).filter(Boolean),
    formNotes: ov.formNotes ?? '',
    externalId: e.id,
  })
  stats.kept++
}

const missingOverrides = Object.keys(overrides).filter((k) => !seenOverride.has(k))
if (missingOverrides.length) throw new Error(`overrides.json ids not in kept dataset: ${missingOverrides.join(', ')}`)

for (const a of authored) {
  out.push({
    id: a.id,
    name: a.name,
    aliases: a.aliases ?? [],
    description: a.description,
    primaryMuscles: a.primaryMuscles,
    secondaryMuscles: a.secondaryMuscles ?? [],
    equipment: a.equipment ?? [],
    instructions: a.instructions,
    formNotes: a.formNotes ?? '',
  })
  stats.authored++
}

// Sanity checks (library.test.ts repeats these against the committed file).
const ids = new Set()
const names = new Map()
for (const x of out) {
  if (ids.has(x.id)) throw new Error(`duplicate id ${x.id}`)
  ids.add(x.id)
  const n = x.name.toLowerCase()
  if (names.has(n)) throw new Error(`duplicate name "${x.name}" (${names.get(n)} / ${x.id})`)
  names.set(n, x.id)
  for (const m of [...x.primaryMuscles, ...x.secondaryMuscles]) {
    if (!MUSCLE_IDS.has(m)) throw new Error(`unknown muscle ${m} in ${x.id}`)
  }
}
for (const x of out) {
  for (const al of x.aliases) {
    const hit = names.get(al.toLowerCase())
    if (hit && hit !== x.id) throw new Error(`alias "${al}" of ${x.id} is the name of ${hit}`)
  }
}

const target = path.join(libDir, 'exercises.json')
// One entry per line keeps git diffs readable.
fs.writeFileSync(target, '[\n' + out.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n')
console.log(JSON.stringify({ ...stats, total: out.length, bytes: fs.statSync(target).size }, null, 2))
