import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState, type FormEvent } from 'react'
import { db } from '../data/db'
import { createCustomExercise, findByName, searchExercises } from '../data/exercises'
import type { Exercise } from '../data/types'
import { Sheet } from './ui'

export interface PickedExercise {
  exerciseId?: string
  name: string
}

function byName(a: Exercise, b: Exercise) {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
}

/**
 * Add an exercise to a workout (spec item 3): type with suggestions, choose
 * from a dropdown, or browse the library. A typed name that isn't in the
 * library asks whether to add it to the library.
 */
export default function ExercisePicker(props: { workoutId: string; onPick: (p: PickedExercise) => Promise<unknown> }) {
  const all = useLiveQuery(() => db.exercises.toArray(), [])
  const [text, setText] = useState('')
  const [ask, setAsk] = useState<string | null>(null) // name that matched nothing
  const [form, setForm] = useState<{ name: string; description: string; notes: string } | null>(null)
  const [error, setError] = useState('')

  const { library, mine } = useMemo(() => {
    const list = all ?? []
    return {
      library: list.filter((e) => !e.custom).sort(byName),
      mine: list.filter((e) => e.custom).sort(byName),
    }
  }, [all])
  const suggestions = useMemo(() => searchExercises(text, all ?? []), [text, all])

  async function pick(p: PickedExercise) {
    const before = text
    await props.onPick(p)
    // Don't wipe anything typed while the add was being saved.
    setText((cur) => (cur === before ? '' : cur))
  }

  async function submitTyped(e?: FormEvent) {
    e?.preventDefault()
    const name = text.trim()
    if (!name) return
    const match = await findByName(name)
    if (match) await pick({ exerciseId: match.id, name: match.name })
    else setAsk(name)
  }

  async function saveForm(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    if (!form.name.trim()) {
      setError('Name is required')
      return
    }
    const ex = await createCustomExercise({ name: form.name, description: form.description, formNotes: form.notes })
    setForm(null)
    setError('')
    await pick({ exerciseId: ex.id, name: ex.name })
  }

  return (
    <div>
      <form className="row" onSubmit={submitTyped}>
        <label className="grow">
          Add exercise
          <input
            type="text"
            value={text}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <button type="submit" disabled={!text.trim()}>
          Add
        </button>
      </form>

      {suggestions.length > 0 && (
        <ul className="list" aria-label="Suggestions">
          {suggestions.map((s) => (
            <li key={s.id}>
              <button type="button" className="list-item" onClick={() => pick({ exerciseId: s.id, name: s.name })}>
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <label>
        Or choose from library
        <select
          value=""
          onChange={(e) => {
            const ex = all?.find((x) => x.id === e.target.value)
            if (ex) void pick({ exerciseId: ex.id, name: ex.name })
          }}
        >
          <option value="">Choose…</option>
          <optgroup label="Library">
            {library.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </optgroup>
          {mine.length > 0 && (
            <optgroup label="My lifts">
              {mine.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>

      <p>
        <a href={`#/library?pick=${encodeURIComponent(props.workoutId)}`}>Browse library</a>
      </p>

      {ask !== null && (
        <Sheet title={`Add '${ask}' to your library?`} onClose={() => setAsk(null)}>
          <p className="muted">It isn't in the library yet.</p>
          <button
            onClick={() => {
              setForm({ name: ask, description: '', notes: '' })
              setAsk(null)
            }}
          >
            Yes, add to library
          </button>
          <button
            onClick={async () => {
              const name = ask
              setAsk(null)
              await pick({ name })
            }}
          >
            No, just use the name
          </button>
        </Sheet>
      )}

      {form && (
        <Sheet title="New exercise" onClose={() => setForm(null)}>
          <form onSubmit={saveForm} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label>
              Name
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <label>
              Description (optional)
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label>
              Notes (optional)
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </label>
            <div className="row">
              <button type="button" className="grow" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button type="submit" className="grow">
                Add to library and workout
              </button>
            </div>
          </form>
        </Sheet>
      )}
    </div>
  )
}
