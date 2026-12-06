import { useRoute } from './app/router'
import Home from './screens/Home'
import WorkoutEditor from './screens/WorkoutEditor'
import Library from './screens/Library'
import ExerciseDetail from './screens/ExerciseDetail'
import ExerciseForm from './screens/ExerciseForm'
import SessionLogger from './screens/SessionLogger'
import HistoryList from './screens/HistoryList'
import SessionDetail from './screens/SessionDetail'
import CsvImport from './screens/CsvImport'

// Route table (hash routes):
//  #/                      Home: plain list of workouts + links (no designed layout)
//  #/workout/new           new workout
//  #/workout/:id           edit / load a saved workout, start a session from it
//  #/library               browse the library (custom "My lifts" at the bottom)
//  #/exercise/new?name=    add an exercise to the library by hand
//  #/exercise/:id          exercise detail (description, muscles, how-to, form notes, muscle map)
//  #/session/:id           log a session
//  #/history               past sessions
//  #/history/:id           one past session
//  #/import                CSV import
export default function App() {
  const route = useRoute()
  const [head, a] = route.parts
  const q = route.query
  switch (head) {
    case 'workout':
      return <WorkoutEditor key={a} params={[a]} query={q} />
    case 'library':
      return <Library params={[]} query={q} />
    case 'exercise':
      return a === 'new' ? <ExerciseForm params={[]} query={q} /> : <ExerciseDetail key={a} params={[a]} query={q} />
    case 'session':
      return <SessionLogger key={a} params={[a]} query={q} />
    case 'history':
      return a ? <SessionDetail key={a} params={[a]} query={q} /> : <HistoryList params={[]} query={q} />
    case 'import':
      return <CsvImport params={[]} query={q} />
    default:
      return <Home params={[]} query={q} />
  }
}
