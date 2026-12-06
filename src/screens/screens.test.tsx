import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { _resetDbForTests, db } from '../data/db'
import { startSession } from '../data/sessions'
import type { Exercise } from '../data/types'
import { createWorkout, getWorkout } from '../data/workouts'
import ExerciseDetail from './ExerciseDetail'
import ExerciseForm from './ExerciseForm'
import Home from './Home'
import Library from './Library'
import WorkoutEditor from './WorkoutEditor'

const q = new URLSearchParams()

function ex(id: string, name: string, extra: Partial<Exercise> = {}): Exercise {
  return {
    id,
    name,
    aliases: [],
    description: name + ' description',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps'],
    equipment: [],
    instructions: ['Step one', 'Step two'],
    formNotes: 'Keep the chest up.',
    custom: false,
    createdAt: '',
    updatedAt: '',
    source: 'seed',
    ...extra,
  }
}

beforeEach(async () => {
  _resetDbForTests()
  window.location.hash = '#/'
  await db.exercises.bulkAdd([
    ex('a', 'Wide-Grip Lat Pulldown', { aliases: ['lat pulldown'] }),
    ex('b', 'Seated Cable Rows'),
    ex('c', 'Face Pull'),
    ex('m', 'Aardvark Row', { custom: true, source: 'user' }),
  ])
})
afterEach(cleanup)

async function editorFor(name = 'Pull') {
  const w = await createWorkout({ name })
  render(<WorkoutEditor params={[w.id]} query={q} />)
  await screen.findByLabelText('Workout name')
  await waitFor(() => expect(screen.getByLabelText('Or choose from library').querySelectorAll('option').length).toBe(5))
  return w
}

describe('WorkoutEditor + ExercisePicker', () => {
  it('adds from typed suggestions (with a typo)', async () => {
    const w = await editorFor()
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Add exercise'), 'lat pulldwn')
    const sugg = await screen.findByRole('list', { name: 'Suggestions' })
    await user.click(within(sugg).getByRole('button', { name: 'Wide-Grip Lat Pulldown' }))
    await waitFor(async () => expect((await getWorkout(w.id))!.items).toEqual([expect.objectContaining({ exerciseId: 'a', name: 'Wide-Grip Lat Pulldown' })]))
    expect(screen.getByLabelText('Add exercise')).toHaveValue('')
    expect(await screen.findByRole('link', { name: 'Wide-Grip Lat Pulldown' })).toHaveAttribute('href', '#/exercise/a')
  })

  it('adds from the dropdown, with custom lifts in their own group at the end', async () => {
    const w = await editorFor()
    const user = userEvent.setup()
    const select = screen.getByLabelText('Or choose from library')
    await waitFor(() => expect(select.querySelectorAll('option').length).toBe(5))
    const groups = Array.from(select.querySelectorAll('optgroup')).map((g) => g.label)
    expect(groups).toEqual(['Library', 'My lifts'])
    await user.selectOptions(select, 'b')
    await waitFor(async () => expect((await getWorkout(w.id))!.items.map((i) => i.exerciseId)).toEqual(['b']))
  })

  it('exact typed match is added directly', async () => {
    const w = await editorFor()
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Add exercise'), 'face pull{Enter}')
    await waitFor(async () => expect((await getWorkout(w.id))!.items).toEqual([expect.objectContaining({ exerciseId: 'c', name: 'Face Pull' })]))
  })

  it('unknown name: "No, just use the name" adds a name-only item', async () => {
    const w = await editorFor()
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Add exercise'), 'Zercher Carry{Enter}')
    const dlg = await screen.findByRole('dialog', { name: "Add 'Zercher Carry' to your library?" })
    await user.click(within(dlg).getByRole('button', { name: 'No, just use the name' }))
    await waitFor(async () => expect((await getWorkout(w.id))!.items).toEqual([expect.objectContaining({ name: 'Zercher Carry' })]))
    expect((await getWorkout(w.id))!.items[0].exerciseId).toBeUndefined()
    expect(await db.exercises.count()).toBe(4)
  })

  it('unknown name: "Yes, add to library" creates a custom exercise and adds it', async () => {
    const w = await editorFor()
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Add exercise'), 'Zercher Carry')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await user.click(await screen.findByRole('button', { name: 'Yes, add to library' }))
    const dlg = await screen.findByRole('dialog', { name: 'New exercise' })
    expect(within(dlg).getByLabelText('Name')).toHaveValue('Zercher Carry')
    await user.type(within(dlg).getByLabelText('Description (optional)'), 'Carry in elbows')
    await user.click(within(dlg).getByRole('button', { name: 'Add to library and workout' }))
    await waitFor(async () => expect((await getWorkout(w.id))!.items.length).toBe(1))
    const item = (await getWorkout(w.id))!.items[0]
    const created = await db.exercises.get(item.exerciseId!)
    expect(created).toMatchObject({ name: 'Zercher Carry', custom: true, description: 'Carry in elbows' })
  })

  it('autosaves name and description; blank name is not saved', async () => {
    const w = await editorFor('Push')
    const user = userEvent.setup()
    const name = screen.getByLabelText('Workout name')
    await user.clear(name)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    await user.type(name, 'Push-A')
    await user.type(screen.getByLabelText('Description (optional)'), 'Heavy day')
    await waitFor(async () => expect(await getWorkout(w.id)).toMatchObject({ name: 'Push-A', description: 'Heavy day' }))
  })

  it('removing an exercise asks first', async () => {
    const w = await editorFor()
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Or choose from library'), 'c')
    await user.click(await screen.findByRole('button', { name: 'Remove Face Pull' }))
    const dlg = await screen.findByRole('dialog', { name: 'Remove exercise?' })
    await user.click(within(dlg).getByRole('button', { name: 'Cancel' }))
    expect((await getWorkout(w.id))!.items.length).toBe(1)
    await user.click(screen.getByRole('button', { name: 'Remove Face Pull' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remove' }))
    await waitFor(async () => expect((await getWorkout(w.id))!.items.length).toBe(0))
  })

  it('start session navigates to the logger; delete keeps sessions', async () => {
    const w = await editorFor()
    const user = userEvent.setup()
    expect(screen.getByRole('button', { name: 'Start session' })).toBeDisabled()
    await user.selectOptions(screen.getByLabelText('Or choose from library'), 'c')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Start session' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'Start session' }))
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/session\/.+/))
    expect(await db.sessions.count()).toBe(1)
    await user.click(screen.getByRole('button', { name: 'Delete workout' }))
    await user.click(within(await screen.findByRole('dialog', { name: 'Delete workout?' })).getByRole('button', { name: 'Delete' }))
    await waitFor(async () => expect(await getWorkout(w.id)).toBeUndefined())
    expect(await db.sessions.count()).toBe(1)
  })

  it('has a Browse library link in pick mode', async () => {
    const w = await editorFor()
    expect(screen.getByRole('link', { name: 'Browse library' })).toHaveAttribute('href', `#/library?pick=${w.id}`)
  })

  it('/new creates the workout on the first non-blank name and switches to its id', async () => {
    render(<WorkoutEditor params={['new']} query={q} />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Workout name'), 'L')
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/workout\/(?!new).+/))
    const all = await db.workouts.toArray()
    expect(all.map((w) => w.name)).toEqual(['L'])
  })
})

describe('Library', () => {
  it('lists library alphabetically with My lifts at the bottom; search works', async () => {
    render(<Library params={[]} query={q} />)
    const lib = await screen.findByRole('list', { name: 'Library exercises' })
    expect(within(lib).getAllByRole('link').map((a) => a.textContent)).toEqual(['Face Pull', 'Seated Cable Rows', 'Wide-Grip Lat Pulldown'])
    const mine = screen.getByRole('list', { name: 'My lifts' })
    expect(within(mine).getAllByRole('link').map((a) => a.textContent)).toEqual(['Aardvark Row'])
    expect(lib.compareDocumentPosition(mine) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await userEvent.setup().type(screen.getByLabelText('Search'), 'cabel row')
    const res = await screen.findByRole('list', { name: 'Search results' })
    expect(within(res).getAllByRole('link')[0]).toHaveTextContent('Seated Cable Rows')
  })

  it('pick mode adds to the workout', async () => {
    const w = await createWorkout({ name: 'Pull' })
    render(<Library params={[]} query={new URLSearchParams({ pick: w.id })} />)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Add Face Pull to workout' }))
    await waitFor(async () => expect((await getWorkout(w.id))!.items.map((i) => i.exerciseId)).toEqual(['c']))
  })
})

describe('ExerciseDetail / ExerciseForm / Home', () => {
  it('shows description, muscles, steps, form notes and the muscle map', async () => {
    render(<ExerciseDetail params={['a']} query={q} />)
    expect(await screen.findByText('Wide-Grip Lat Pulldown description')).toBeInTheDocument()
    expect(screen.getByText(/Primary: Lats/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Muscles worked/ })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Step one', 'Step two'])
    expect(screen.getByText('Keep the chest up.')).toBeInTheDocument()
  })

  it('ExerciseForm creates a custom exercise', async () => {
    render(<ExerciseForm params={[]} query={new URLSearchParams({ name: 'Landmine Press' })} />)
    const user = userEvent.setup()
    expect(screen.getByLabelText('Name')).toHaveValue('Landmine Press')
    await user.click(screen.getByLabelText('Chest'))
    await user.click(screen.getByRole('button', { name: 'Add to library' }))
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/exercise\/.+/))
    const created = (await db.exercises.toArray()).find((e) => e.name === 'Landmine Press')
    expect(created).toMatchObject({ custom: true, primaryMuscles: ['chest'] })
  })

  it('Home lists workouts and the in-progress session link', async () => {
    const w = await createWorkout({ name: 'Legs' })
    const s = await startSession(w.id)
    render(<Home params={[]} query={q} />)
    expect(await screen.findByRole('link', { name: 'Legs' })).toHaveAttribute('href', `#/workout/${w.id}`)
    expect(await screen.findByRole('link', { name: 'Continue session in progress' })).toHaveAttribute('href', `#/session/${s.id}`)
    for (const n of ['Library', 'History', 'Import CSV']) expect(screen.getByRole('link', { name: n })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New workout' })).toBeInTheDocument()
  })
})
