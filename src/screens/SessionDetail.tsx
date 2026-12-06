import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { ConfirmSheet, Screen } from '../components/ui'
import { navigate } from '../app/router'
import { db } from '../data/db'
import { deleteSession } from '../data/sessions'
import { formatDate } from '../data/util'
import { formatSet, sourceLabel } from './sessionFormat'

// #/history/:id  Read-only view of one session.

export default function SessionDetail(props: { params: string[]; query: URLSearchParams }) {
  const id = props.params[0] ?? ''
  const session = useLiveQuery(async () => (await db.sessions.get(id)) ?? null, [id])
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (session === undefined) return <Screen title="Session" backTo="/history">{null}</Screen>
  if (session === null)
    return (
      <Screen title="Session" backTo="/history">
        <p>This session doesn't exist (it may have been deleted).</p>
        <a href="#/history">Go to history</a>
      </Screen>
    )

  const src = sourceLabel(session)
  return (
    <Screen title={session.workoutName} backTo="/history">
      <p className="muted" style={{ margin: 0 }}>
        {formatDate(session.startedAt)}
        {src && ` · ${src}`}
      </p>
      {session.status === 'active' && (
        <p>
          In progress. <a href={`#/session/${session.id}`}>Continue logging</a>
        </p>
      )}
      {session.exercises.length === 0 && <p className="muted">No exercises.</p>}
      {session.exercises.map((se) => (
        <section key={se.id} aria-label={se.name}>
          <h2 style={{ fontSize: 18, margin: '8px 0 4px' }}>{se.name}</h2>
          {se.sets.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              No sets.
            </p>
          ) : (
            <ol style={{ margin: 0 }}>
              {se.sets.map((set) => (
                <li key={set.id}>{formatSet(set)}</li>
              ))}
            </ol>
          )}
        </section>
      ))}
      <button type="button" onClick={() => setConfirmDelete(true)}>
        Delete session
      </button>
      {confirmDelete && (
        <ConfirmSheet
          title="Delete session?"
          message={`Delete ${session.workoutName} from ${formatDate(session.startedAt)}? This can't be undone.`}
          confirmLabel="Delete"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => {
            await deleteSession(session.id)
            navigate('/history', { replace: true })
          }}
        />
      )}
    </Screen>
  )
}
