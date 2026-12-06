import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import NumberField from '../components/NumberField'
import { ConfirmSheet, Screen } from '../components/ui'
import { navigate } from '../app/router'
import { db } from '../data/db'
import { addSet, finishSession, removeSet, updateSet, type SetPatch } from '../data/sessions'
import type { LoggedSet, Session, SessionExercise } from '../data/types'
import { formatDate } from '../data/util'

// #/session/:id  Log a session started from a saved workout. Every change is
// saved immediately (autosave). No timers, no previous numbers, no prefill.

// Two fields side by side when there is room, stacked on narrow phones.
const FIELD = { flex: '1 1 170px', minWidth: 0 }

function SetRow(props: {
  sessionId: string
  se: SessionExercise
  set: LoggedSet
  index: number
  onRemove: () => void
}) {
  const { sessionId, se, set, index } = props
  const n = index + 1
  const [extra, setExtra] = useState(set.seconds !== null || set.note !== '')
  const [note, setNote] = useState(set.note)
  const [noteFocused, setNoteFocused] = useState(false)
  const showExtra = extra || set.seconds !== null || set.note !== ''

  const save = (patch: SetPatch) => {
    void updateSet(sessionId, se.id, set.id, patch)
  }
  const label = (what: string) => `${what} set ${n} ${se.name}`

  return (
    <li style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="row">
        <strong className="grow">Set {n}</strong>
        <button
          type="button"
          aria-expanded={showExtra}
          aria-label={`Seconds and note set ${n} ${se.name}`}
          onClick={() => setExtra(!showExtra)}
        >
          + seconds / note
        </button>
        <button type="button" aria-label={`Remove set ${n} ${se.name}`} onClick={props.onRemove}>
          Remove
        </button>
      </div>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <div style={FIELD}>
          <NumberField
            label={label('Weight')}
            value={set.weight}
            step={5}
            mode="decimal"
            unit={set.unit}
            onChange={(v) => save({ weight: v })}
          />
        </div>
        <div style={FIELD}>
          <NumberField
            label={label('Reps')}
            value={set.reps}
            step={1}
            mode="numeric"
            unit="reps"
            onChange={(v) => save({ reps: v })}
          />
        </div>
      </div>
      {showExtra && (
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <div style={FIELD}>
            <NumberField
              label={label('Seconds')}
              value={set.seconds}
              step={5}
              mode="numeric"
              unit="s"
              onChange={(v) => save({ seconds: v })}
            />
          </div>
          <input
            style={FIELD}
            type="text"
            aria-label={label('Note')}
            placeholder="Note"
            value={noteFocused ? note : set.note}
            onFocus={() => {
              setNote(set.note)
              setNoteFocused(true)
            }}
            onBlur={() => setNoteFocused(false)}
            onChange={(e) => {
              setNote(e.target.value)
              save({ note: e.target.value })
            }}
          />
        </div>
      )}
    </li>
  )
}

export default function SessionLogger(props: { params: string[]; query: URLSearchParams }) {
  const id = props.params[0] ?? ''
  // undefined = still loading, null = not found
  const session = useLiveQuery(async () => (await db.sessions.get(id)) ?? null, [id])
  const [pendingRemove, setPendingRemove] = useState<{ se: SessionExercise; set: LoggedSet; n: number } | null>(null)
  const [finishing, setFinishing] = useState(false)

  useEffect(() => {
    if (session && session.status === 'finished') navigate(`/history/${session.id}`, { replace: true })
  }, [session])

  if (session === undefined) return <Screen title="Session" backTo="/">{null}</Screen>
  if (session === null)
    return (
      <Screen title="Session" backTo="/">
        <p>This session doesn't exist (it may have been deleted).</p>
        <a href="#/history">Go to history</a>
      </Screen>
    )
  if (session.status === 'finished') return <Screen title="Session" backTo="/">{null}</Screen>

  const s: Session = session
  return (
    <Screen title={`${s.workoutName} · ${formatDate(s.startedAt)}`} backTo="/">
      <p className="muted" style={{ margin: 0 }}>
        Saved automatically as you type.
      </p>
      {s.exercises.length === 0 && <p className="muted">This workout has no exercises.</p>}
      {s.exercises.map((se) => (
        <section key={se.id} aria-label={se.name}>
          <h2 style={{ fontSize: 18, margin: '8px 0 0' }}>{se.name}</h2>
          <ul className="list">
            {se.sets.map((set, i) => (
              <SetRow
                key={set.id}
                sessionId={s.id}
                se={se}
                set={set}
                index={i}
                onRemove={() => setPendingRemove({ se, set, n: i + 1 })}
              />
            ))}
          </ul>
          <button type="button" aria-label={`Add set ${se.name}`} onClick={() => void addSet(s.id, se.id)}>
            Add set
          </button>
        </section>
      ))}
      <button
        type="button"
        disabled={finishing}
        onClick={async () => {
          setFinishing(true)
          try {
            await finishSession(s.id)
            navigate(`/history/${s.id}`, { replace: true })
          } finally {
            setFinishing(false)
          }
        }}
      >
        Finish session
      </button>
      {pendingRemove && (
        <ConfirmSheet
          title="Remove set?"
          message={`Remove set ${pendingRemove.n} of ${pendingRemove.se.name}? Its numbers will be deleted.`}
          confirmLabel="Remove set"
          onCancel={() => setPendingRemove(null)}
          onConfirm={async () => {
            await removeSet(s.id, pendingRemove.se.id, pendingRemove.set.id)
            setPendingRemove(null)
          }}
        />
      )}
    </Screen>
  )
}
