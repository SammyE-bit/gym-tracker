import { useEffect } from 'react'
import { useRoute } from './app/router'
import { useSettings } from './data/settings'
import Home from './screens/Home'
import WorkoutList from './screens/WorkoutList'
import WorkoutEditor from './screens/WorkoutEditor'
import Library from './screens/Library'
import ExerciseDetail from './screens/ExerciseDetail'
import ExerciseForm from './screens/ExerciseForm'
import SessionLogger from './screens/SessionLogger'
import HistoryList from './screens/HistoryList'
import SessionDetail from './screens/SessionDetail'
import ExerciseHistory from './screens/ExerciseHistory'
import Settings from './screens/Settings'
import CsvImport from './screens/CsvImport'

// Route table. params = path parts after the matched prefix.
//  #/                          Home
//  #/workouts                  saved workouts (Build)
//  #/workout/new | /workout/:id  workout editor
//  #/library                   library browser (?pick=<returnTo> to pick into a workout)
//  #/exercise/new              quick-add / full exercise form (?name=)
//  #/exercise/:id              exercise detail;  #/exercise/:id/edit  edit form
//  #/session/:id               live session logger
//  #/history                   past sessions
//  #/history/:sessionId        session detail
//  #/progress/:exerciseId      per-exercise history (table + chart)
//  #/settings                  settings, backup, imports
//  #/import/csv                CSV importer
export default function App() {
  const route = useRoute()
  const settings = useSettings()

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

  const [head, a, b] = route.parts
  const q = route.query
  switch (head) {
    case undefined:
      return <Home params={[]} query={q} />
    case 'workouts':
      return <WorkoutList params={[]} query={q} />
    case 'workout':
      return <WorkoutEditor key={a} params={[a]} query={q} />
    case 'library':
      return <Library params={[]} query={q} />
    case 'exercise':
      if (a === 'new') return <ExerciseForm params={[]} query={q} />
      if (b === 'edit') return <ExerciseForm key={a} params={[a]} query={q} />
      return <ExerciseDetail key={a} params={[a]} query={q} />
    case 'session':
      return <SessionLogger key={a} params={[a]} query={q} />
    case 'history':
      return a ? <SessionDetail key={a} params={[a]} query={q} /> : <HistoryList params={[]} query={q} />
    case 'progress':
      return <ExerciseHistory key={a} params={[a]} query={q} />
    case 'settings':
      return <Settings params={[]} query={q} />
    case 'import':
      return <CsvImport params={[]} query={q} />
    default:
      return <Home params={[]} query={q} />
  }
}
