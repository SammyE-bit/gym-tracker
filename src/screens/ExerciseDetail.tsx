import { useLiveQuery } from 'dexie-react-hooks'
import MuscleMap from '../components/MuscleMap'
import { Screen } from '../components/ui'
import { getExercise } from '../data/exercises'
import { muscleLabel } from '../data/muscles'

// Spec item 3: description, muscles targeted, how to do it, form and technique
// notes, and a visual of the muscles worked. No images/GIFs/video yet.
export default function ExerciseDetail(props: { params: string[]; query: URLSearchParams }) {
  const id = props.params[0]
  const ex = useLiveQuery(async () => (await getExercise(id)) ?? null, [id])

  if (ex === undefined) return <Screen title="Exercise">{null}</Screen>
  if (ex === null)
    return (
      <Screen title="Exercise">
        <p>This exercise isn't in the library.</p>
      </Screen>
    )

  const labels = (ids: string[]) => (ids.length ? ids.map(muscleLabel).join(', ') : 'None listed')

  return (
    <Screen title={ex.name}>
      {ex.custom && <p className="muted">My lift (added by you)</p>}

      <section aria-labelledby="ex-desc">
        <h2 id="ex-desc">Description</h2>
        <p>{ex.description || <span className="muted">No description.</span>}</p>
      </section>

      <section aria-labelledby="ex-muscles">
        <h2 id="ex-muscles">Muscles targeted</h2>
        <p>
          Primary: {labels(ex.primaryMuscles)}
          <br />
          Secondary: {labels(ex.secondaryMuscles)}
        </p>
        <MuscleMap primary={ex.primaryMuscles} secondary={ex.secondaryMuscles} />
      </section>

      <section aria-labelledby="ex-how">
        <h2 id="ex-how">How to do it</h2>
        {ex.instructions.length ? (
          <ol>
            {ex.instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        ) : (
          <p className="muted">No steps written yet.</p>
        )}
      </section>

      <section aria-labelledby="ex-form">
        <h2 id="ex-form">Form and technique</h2>
        {ex.formNotes ? (
          <p style={{ whiteSpace: 'pre-wrap' }}>{ex.formNotes}</p>
        ) : (
          <p className="muted">No form notes yet.</p>
        )}
      </section>
    </Screen>
  )
}
