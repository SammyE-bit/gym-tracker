import { useLiveQuery } from 'dexie-react-hooks'
import { navigate } from '../app/router'
import { Screen } from '../components/ui'
import { getActiveSession } from '../data/sessions'
import { listWorkouts } from '../data/workouts'

// Plain list on purpose: Sammy designs the home screen later (docs/SCOPE-CORRECTION.md).
export default function Home(_props: { params: string[]; query: URLSearchParams }) {
  const workouts = useLiveQuery(() => listWorkouts(), [])
  const active = useLiveQuery(() => getActiveSession(), [])

  return (
    <Screen title="Gym Tracker" backTo={false}>
      {active && (
        <p>
          <a href={`#/session/${encodeURIComponent(active.id)}`}>Continue session in progress</a>
        </p>
      )}

      <h2>Workouts</h2>
      {workouts && workouts.length === 0 && <p className="muted">No workouts yet.</p>}
      {workouts && workouts.length > 0 && (
        <ul className="list" aria-label="Workouts">
          {workouts.map((w) => (
            <li key={w.id}>
              <a className="list-item" href={`#/workout/${encodeURIComponent(w.id)}`}>
                {w.name}
              </a>
            </li>
          ))}
        </ul>
      )}
      <button onClick={() => navigate('/workout/new')}>New workout</button>

      <ul>
        <li>
          <a href="#/library">Library</a>
        </li>
        <li>
          <a href="#/history">History</a>
        </li>
        <li>
          <a href="#/import">Import CSV</a>
        </li>
      </ul>
    </Screen>
  )
}
