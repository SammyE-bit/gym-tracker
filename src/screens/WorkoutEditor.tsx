import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { navigate } from '../app/router'
import ExercisePicker from '../components/ExercisePicker'
import { ConfirmSheet, Screen } from '../components/ui'
import { startSession } from '../data/sessions'
import type { WorkoutItem } from '../data/types'
import { addItem, createWorkout, deleteWorkout, getWorkout, removeItem, updateWorkout } from '../data/workouts'

// #/workout/new creates the workout as soon as the name is non-blank, then
// swaps to #/workout/:id. App remounts this screen on that swap, so the new
// screen takes over keyboard focus on the name field.
let focusNameOf: string | null = null

export default function WorkoutEditor(props: { params: string[]; query: URLSearchParams }) {
  const id = props.params[0]
  if (!id || id === 'new') return <NewWorkout />
  return <EditWorkout id={id} />
}

function NewWorkout() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const latest = useRef({ name: '', description: '' })
  const creating = useRef(false)

  async function changeName(v: string) {
    setName(v)
    latest.current.name = v
    if (creating.current || !v.trim()) return
    creating.current = true
    const w = await createWorkout({ name: v, description: latest.current.description })
    // Catch keystrokes typed while the workout was being created.
    const { name: n, description: d } = latest.current
    if ((n.trim() && n.trim() !== w.name) || d !== w.description) {
      await updateWorkout(w.id, { ...(n.trim() ? { name: n } : {}), description: d })
    }
    focusNameOf = w.id
    navigate(`/workout/${encodeURIComponent(w.id)}`, { replace: true })
  }

  return (
    <Screen title="New workout">
      <label>
        Workout name
        <input type="text" value={name} autoFocus onChange={(e) => void changeName(e.target.value)} />
      </label>
      <label>
        Description (optional)
        <textarea
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
            latest.current.description = e.target.value
          }}
        />
      </label>
      <p className="muted">Name the workout to start adding exercises.</p>
    </Screen>
  )
}

function EditWorkout({ id }: { id: string }) {
  const w = useLiveQuery(async () => (await getWorkout(id)) ?? null, [id])
  // Local copies so typing isn't interrupted by the db round trip.
  const [name, setName] = useState<string | null>(null)
  const [description, setDescription] = useState<string | null>(null)
  const [removing, setRemoving] = useState<WorkoutItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [starting, setStarting] = useState(false)

  if (w === undefined) return <Screen title="Workout">{null}</Screen>
  if (w === null)
    return (
      <Screen title="Workout">
        <p>This workout doesn't exist (it may have been deleted).</p>
        <a href="#/">Home</a>
      </Screen>
    )

  const shownName = name ?? w.name
  const shownDescription = description ?? w.description

  return (
    <Screen title={w.name}>
      <label>
        Workout name
        <input
          type="text"
          value={shownName}
          ref={(el) => {
            if (el && focusNameOf === id) {
              focusNameOf = null
              el.focus()
              el.setSelectionRange(el.value.length, el.value.length)
            }
          }}
          onChange={(e) => {
            const v = e.target.value
            setName(v)
            if (v.trim()) void updateWorkout(id, { name: v })
          }}
        />
      </label>
      {!shownName.trim() && <p role="alert">A workout needs a name. The last name is kept until you type one.</p>}
      <label>
        Description (optional)
        <textarea
          value={shownDescription}
          onChange={(e) => {
            setDescription(e.target.value)
            void updateWorkout(id, { description: e.target.value })
          }}
        />
      </label>

      <h2>Exercises</h2>
      {w.items.length === 0 ? (
        <p className="muted">No exercises yet.</p>
      ) : (
        <ul className="list" aria-label="Exercises in this workout">
          {w.items.map((item) => (
            <li key={item.id} className="row">
              {item.exerciseId ? (
                <a className="list-item grow" href={`#/exercise/${encodeURIComponent(item.exerciseId)}`}>
                  {item.name}
                </a>
              ) : (
                <span className="list-item grow">{item.name}</span>
              )}
              <button aria-label={`Remove ${item.name}`} onClick={() => setRemoving(item)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <ExercisePicker workoutId={id} onPick={(p) => addItem(id, p)} />

      <button
        disabled={starting || w.items.length === 0}
        onClick={async () => {
          setStarting(true)
          try {
            const s = await startSession(id)
            navigate(`/session/${encodeURIComponent(s.id)}`)
          } finally {
            setStarting(false)
          }
        }}
      >
        Start session
      </button>

      <button onClick={() => setDeleting(true)}>Delete workout</button>

      {removing && (
        <ConfirmSheet
          title="Remove exercise?"
          message={`Remove ${removing.name} from this workout? Past sessions are not changed.`}
          confirmLabel="Remove"
          onCancel={() => setRemoving(null)}
          onConfirm={async () => {
            await removeItem(id, removing.id)
            setRemoving(null)
          }}
        />
      )}
      {deleting && (
        <ConfirmSheet
          title="Delete workout?"
          message={`Delete "${w.name}"? Sessions you've logged from it are kept in History.`}
          confirmLabel="Delete"
          onCancel={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteWorkout(id)
            navigate('/', { replace: true })
          }}
        />
      )}
    </Screen>
  )
}
