import type { LoggedSet, Session } from '../data/types'

// Small display helpers shared by the history screens.

/** "Imported (csv)" for sessions that came from a CSV import, otherwise ''. */
export function sourceLabel(s: Session): string {
  return s.source.startsWith('csv') ? 'Imported (csv)' : ''
}

/** "135 lb x 8", plus " · 45s" and " — note" when present. A blank set is "-". */
export function formatSet(set: LoggedSet): string {
  let base = ''
  if (set.weight !== null && set.reps !== null) base = `${set.weight} ${set.unit} x ${set.reps}`
  else if (set.weight !== null) base = `${set.weight} ${set.unit}`
  else if (set.reps !== null) base = `${set.reps} reps`
  if (set.seconds !== null) base = base ? `${base} · ${set.seconds}s` : `${set.seconds}s`
  const note = set.note.trim()
  if (note) base = base ? `${base} — ${note}` : note
  return base || '-'
}
