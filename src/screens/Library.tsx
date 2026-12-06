import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { back, navigate } from '../app/router'
import { Screen } from '../components/ui'
import { db } from '../data/db'
import { searchExercises } from '../data/exercises'
import type { Exercise } from '../data/types'
import { addItem } from '../data/workouts'

function byName(a: Exercise, b: Exercise) {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
}

// #/library            browse
// #/library?pick=<id>  browse and add an exercise to that workout
export default function Library(props: { params: string[]; query: URLSearchParams }) {
  const pick = props.query.get('pick')
  const all = useLiveQuery(() => db.exercises.toArray(), [])
  const workout = useLiveQuery(async () => (pick ? ((await db.workouts.get(pick)) ?? null) : null), [pick])
  const [q, setQ] = useState('')

  const { library, mine } = useMemo(() => {
    const list = all ?? []
    return { library: list.filter((e) => !e.custom).sort(byName), mine: list.filter((e) => e.custom).sort(byName) }
  }, [all])
  const results = useMemo(() => (q.trim() ? searchExercises(q, all ?? [], 50) : null), [q, all])

  async function addToWorkout(e: Exercise) {
    if (!pick) return
    await addItem(pick, { exerciseId: e.id, name: e.name })
    back(`/workout/${encodeURIComponent(pick)}`)
  }

  function rows(list: Exercise[], label: string) {
    return (
      <ul className="list" aria-label={label}>
        {list.map((e) => (
          <li key={e.id} className="row">
            <a className="list-item grow" href={`#/exercise/${encodeURIComponent(e.id)}`}>
              {e.name}
            </a>
            {pick && workout && (
              <button aria-label={`Add ${e.name} to workout`} onClick={() => void addToWorkout(e)}>
                Add to workout
              </button>
            )}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <Screen title={pick ? 'Add from library' : 'Library'}>
      {pick && workout && <p>Adding to: {workout.name}</p>}
      {pick && workout === null && <p role="alert">That workout no longer exists.</p>}
      <label>
        Search
        <input type="search" value={q} autoComplete="off" onChange={(e) => setQ(e.target.value)} />
      </label>
      <button onClick={() => navigate('/exercise/new')}>Add exercise</button>

      {all === undefined ? null : results ? (
        results.length ? (
          rows(results, 'Search results')
        ) : (
          <p className="muted">No matches.</p>
        )
      ) : (
        <>
          <h2>Library</h2>
          {rows(library, 'Library exercises')}
          <h2>My lifts</h2>
          {mine.length ? rows(mine, 'My lifts') : <p className="muted">Exercises you add yourself show up here.</p>}
        </>
      )}
    </Screen>
  )
}
