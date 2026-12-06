import { useLiveQuery } from 'dexie-react-hooks'
import { Screen } from '../components/ui'
import { listSessions } from '../data/sessions'
import { formatDate } from '../data/util'
import { sourceLabel } from './sessionFormat'

// #/history  Past sessions, newest first. Sessions still being logged are
// marked "in progress" and link back to the logger.

export default function HistoryList(_props: { params: string[]; query: URLSearchParams }) {
  const sessions = useLiveQuery(() => listSessions(), [])

  return (
    <Screen title="History" backTo="/">
      {sessions === undefined ? null : sessions.length === 0 ? (
        <p className="muted">No sessions yet.</p>
      ) : (
        <ul className="list">
          {sessions.map((s) => {
            const active = s.status === 'active'
            const src = sourceLabel(s)
            return (
              <li key={s.id}>
                <a className="list-item" href={active ? `#/session/${s.id}` : `#/history/${s.id}`}>
                  <div>
                    <strong>{s.workoutName}</strong>
                    {active && <span> · in progress</span>}
                  </div>
                  <div className="muted">
                    {formatDate(s.startedAt)}
                    {src && ` · ${src}`}
                  </div>
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </Screen>
  )
}
