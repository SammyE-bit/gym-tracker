import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useState } from 'react'
import NumberField from '../components/NumberField'
import { _resetDbForTests, db } from '../data/db'
import { finishSession, getSession, startSession, updateSet } from '../data/sessions'
import { addItem, createWorkout } from '../data/workouts'
import CsvImport from './CsvImport'
import HistoryList from './HistoryList'
import SessionDetail from './SessionDetail'
import SessionLogger from './SessionLogger'
import { formatSet } from './sessionFormat'

afterEach(cleanup)
beforeEach(() => {
  _resetDbForTests()
  window.location.hash = ''
})

const q = new URLSearchParams()

async function makeSession() {
  const w = await createWorkout({ name: 'Pull' })
  await addItem(w.id, { name: 'Lat Pulldown' })
  await addItem(w.id, { name: 'Face Pull' })
  return startSession(w.id)
}

function Harness(props: { initial: number | null; step: number; mode?: 'decimal' | 'numeric' }) {
  const [v, setV] = useState<number | null>(props.initial)
  return (
    <>
      <NumberField label="Weight" value={v} onChange={setV} step={props.step} mode={props.mode} unit="lb" />
      <output aria-label="value">{v === null ? 'null' : String(v)}</output>
    </>
  )
}

describe('NumberField', () => {
  it('steps up and down, never below zero, and empty is null', () => {
    render(<Harness initial={null} step={5} />)
    const out = screen.getByLabelText('value')
    fireEvent.click(screen.getByRole('button', { name: 'Decrease Weight' }))
    expect(out.textContent).toBe('null')
    fireEvent.click(screen.getByRole('button', { name: 'Increase Weight' }))
    expect(out.textContent).toBe('5')
    fireEvent.click(screen.getByRole('button', { name: 'Decrease Weight' }))
    fireEvent.click(screen.getByRole('button', { name: 'Decrease Weight' }))
    expect(out.textContent).toBe('0')
    const input = screen.getByRole('textbox', { name: 'Weight' })
    expect(input).toHaveAttribute('inputmode', 'decimal')
    fireEvent.change(input, { target: { value: '-12,5' } })
    expect(out.textContent).toBe('12.5')
    fireEvent.change(input, { target: { value: '' } })
    expect(out.textContent).toBe('null')
  })

  it('numeric mode keeps whole numbers', () => {
    render(<Harness initial={8} step={1} mode="numeric" />)
    const input = screen.getByRole('textbox', { name: 'Weight' })
    expect(input).toHaveAttribute('inputmode', 'numeric')
    fireEvent.change(input, { target: { value: '1.2' } })
    expect(screen.getByLabelText('value').textContent).toBe('12')
  })
})

describe('formatSet', () => {
  const base = { id: 'x', weight: null, reps: null, seconds: null, note: '', unit: 'lb' as const }
  it('formats every combination', () => {
    expect(formatSet(base)).toBe('-')
    expect(formatSet({ ...base, weight: 135, reps: 8 })).toBe('135 lb x 8')
    expect(formatSet({ ...base, weight: 60, reps: 5, unit: 'kg', seconds: 45, note: 'L weaker' })).toBe(
      '60 kg x 5 · 45s — L weaker',
    )
    expect(formatSet({ ...base, seconds: 30 })).toBe('30s')
    expect(formatSet({ ...base, reps: 10 })).toBe('10 reps')
  })
})

describe('SessionLogger', () => {
  it('autosaves weight, reps, seconds and note; adds and removes sets with confirm; finishes', async () => {
    const s = await makeSession()
    render(<SessionLogger params={[s.id]} query={q} />)
    const weight = await screen.findByRole('textbox', { name: 'Weight set 1 Lat Pulldown' })
    fireEvent.change(weight, { target: { value: '120' } })
    fireEvent.click(screen.getByRole('button', { name: 'Increase Reps set 1 Lat Pulldown' }))
    await waitFor(async () => {
      const set = (await getSession(s.id))!.exercises[0].sets[0]
      expect(set.weight).toBe(120)
      expect(set.reps).toBe(1)
    })

    // seconds / note hidden until toggled
    expect(screen.queryByRole('textbox', { name: 'Note set 1 Lat Pulldown' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Seconds and note set 1 Lat Pulldown' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Seconds set 1 Lat Pulldown' }), { target: { value: '30' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Note set 1 Lat Pulldown' }), { target: { value: 'L weaker' } })
    await waitFor(async () => {
      const set = (await getSession(s.id))!.exercises[0].sets[0]
      expect(set.seconds).toBe(30)
      expect(set.note).toBe('L weaker')
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add set Face Pull' }))
    await screen.findByRole('textbox', { name: 'Weight set 2 Face Pull' })
    fireEvent.click(screen.getByRole('button', { name: 'Remove set 2 Face Pull' }))
    const dialog = await screen.findByRole('dialog', { name: 'Remove set?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove set' }))
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Weight set 2 Face Pull' })).toBeNull())
    expect((await getSession(s.id))!.exercises[1].sets).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Finish session' }))
    await waitFor(() => expect(window.location.hash).toBe('#/history/' + s.id))
    expect((await getSession(s.id))!.status).toBe('finished')
  })

  it('shows seconds/note automatically when values exist, and redirects finished sessions', async () => {
    const s = await makeSession()
    const se = s.exercises[0]
    await updateSet(s.id, se.id, se.sets[0].id, { note: 'grip' })
    render(<SessionLogger params={[s.id]} query={q} />)
    expect(await screen.findByRole('textbox', { name: 'Note set 1 Lat Pulldown' })).toHaveValue('grip')
    cleanup()
    await finishSession(s.id)
    render(<SessionLogger params={[s.id]} query={q} />)
    await waitFor(() => expect(window.location.hash).toBe('#/history/' + s.id))
  })
})

describe('History', () => {
  it('lists newest first, marks in-progress and imported sessions', async () => {
    const a = await makeSession()
    await finishSession(a.id)
    const b = await makeSession()
    await db.sessions.update(b.id, { startedAt: '2099-01-01T00:00:00.000+00:00' })
    await db.sessions.add({ ...a, id: 'imp', source: 'csv:x.csv', startedAt: '2000-01-01T00:00:00.000+00:00' })
    render(<HistoryList params={[]} query={q} />)
    const links = await screen.findAllByRole('link')
    expect(links).toHaveLength(3)
    expect(links[0]).toHaveAttribute('href', '#/session/' + b.id)
    expect(links[0].textContent).toContain('in progress')
    expect(links[1]).toHaveAttribute('href', '#/history/' + a.id)
    expect(links[2].textContent).toContain('Imported (csv)')
  })

  it('detail shows set lines and deletes only after confirm', async () => {
    const s = await makeSession()
    const se = s.exercises[0]
    await updateSet(s.id, se.id, se.sets[0].id, { weight: 100, reps: 8 })
    await finishSession(s.id)
    render(<SessionDetail params={[s.id]} query={q} />)
    expect(await screen.findByText('100 lb x 8')).toBeInTheDocument()
    expect(screen.getByText('-')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete session' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete session?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(await getSession(s.id)).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Delete session' }))
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(async () => expect(await getSession(s.id)).toBeUndefined())
    expect(window.location.hash).toBe('#/history')
  })
})

describe('CsvImport', () => {
  const csv = [
    'When,Workout,Lift,Set,Load,Reps',
    '2026-11-30 07:15,Push,Bench Press,1,135,10',
    '2026-11-30 07:15,Push,Bench Press,2,155,8',
    '2026-12-02 07:15,Pull,Row,1,100,10',
  ].join('\n')

  it('maps columns, previews, imports, and skips duplicates on a second import', async () => {
    const existing = await makeSession()
    render(<CsvImport params={[]} query={q} />)
    const file = new File([csv], 'test.csv', { type: 'text/csv' })
    fireEvent.change(screen.getByLabelText('CSV file'), { target: { files: [file] } })
    const date = await screen.findByRole('combobox', { name: 'Date' })
    expect(screen.getByRole('table', { name: 'File preview' })).toBeInTheDocument()
    // "When" isn't a known header: Date is unmapped, so Import is disabled.
    expect(date).toHaveValue('')
    expect(screen.getByRole('combobox', { name: 'Exercise' })).toHaveValue('Lift')
    expect(screen.getByRole('button', { name: 'Import' })).toBeDisabled()
    fireEvent.change(date, { target: { value: 'When' } })
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Preview import' }))
    const prev = await screen.findByRole('region', { name: 'Import preview' })
    expect(prev.textContent).toContain('Sessions: 2')
    expect(prev.textContent).toContain('Sets: 3')

    fireEvent.click(screen.getByRole('button', { name: 'Import' }))
    expect((await screen.findByRole('status')).textContent).toContain('Added 2 sessions, skipped 0 duplicates')
    expect(await db.sessions.count()).toBe(3)
    expect(await getSession(existing.id)).toEqual(existing)

    // Same file again: nothing added.
    fireEvent.change(screen.getByLabelText('CSV file'), { target: { files: [file] } })
    fireEvent.change(await screen.findByRole('combobox', { name: 'Date' }), { target: { value: 'When' } })
    fireEvent.click(screen.getByRole('button', { name: 'Import' }))
    expect((await screen.findByRole('status')).textContent).toContain('Added 0 sessions, skipped 2 duplicates')
    expect(await db.sessions.count()).toBe(3)
  })
})
