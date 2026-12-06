import { useState, type FormEvent } from 'react'
import { navigate } from '../app/router'
import { Screen } from '../components/ui'
import { createCustomExercise } from '../data/exercises'
import { MUSCLES } from '../data/muscles'

// #/exercise/new?name=  Add an exercise to the library by hand ("My lifts").
export default function ExerciseForm(props: { params: string[]; query: URLSearchParams }) {
  const [name, setName] = useState(props.query.get('name') ?? '')
  const [description, setDescription] = useState('')
  const [primary, setPrimary] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Name is required')
      return
    }
    setBusy(true)
    try {
      const ex = await createCustomExercise({ name, description, primaryMuscles: primary, formNotes: notes })
      navigate(`/exercise/${encodeURIComponent(ex.id)}`, { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen title="Add exercise">
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          Name
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <label>
          Description (optional)
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <fieldset>
          <legend>Primary muscles (optional)</legend>
          {MUSCLES.map((m) => (
            <label key={m.id} className="row">
              <input
                type="checkbox"
                style={{ width: 'auto' }}
                checked={primary.includes(m.id)}
                onChange={(e) =>
                  setPrimary((p) => (e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id)))
                }
              />
              {m.label}
            </label>
          ))}
        </fieldset>
        <label>
          Notes (optional)
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <button type="submit" disabled={busy}>
          Add to library
        </button>
      </form>
    </Screen>
  )
}
