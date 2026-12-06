import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MUSCLES } from '../data/muscles'
import MuscleMap from './MuscleMap'

function regions(container: HTMLElement, id: string) {
  return Array.from(container.querySelectorAll(`[data-muscle="${id}"]`))
}

afterEach(cleanup)

describe('MuscleMap', () => {
  it('renders an accessible image with Front/Back labels and a legend', () => {
    const { getByRole, getByText } = render(<MuscleMap primary={['chest']} secondary={['triceps']} />)
    const img = getByRole('img')
    expect(img.getAttribute('aria-label')).toBe('Muscles worked. Primary: Chest. Secondary: Triceps.')
    for (const t of ['Front', 'Back', 'Primary', 'Secondary']) expect(getByText(t)).toBeInTheDocument()
  })

  it('has a labelled region for every muscle id', () => {
    const { container } = render(<MuscleMap primary={[]} secondary={[]} />)
    for (const m of MUSCLES) {
      const rs = regions(container, m.id)
      expect(rs.length, m.id).toBeGreaterThan(0)
      for (const r of rs) {
        expect(r.querySelector('title')?.textContent).toBe(m.label)
        expect(r.querySelectorAll('path').length).toBeGreaterThan(0)
      }
    }
  })

  it('marks primary, secondary and none correctly', () => {
    const { container } = render(
      <MuscleMap primary={['chest', 'forearms']} secondary={['lats', 'forearms']} />,
    )
    const stateOf = (id: string) => regions(container, id).map((r) => r.getAttribute('data-state'))
    expect(stateOf('chest')).toEqual(['primary'])
    expect(stateOf('lats')).toEqual(['secondary'])
    // primary wins when listed in both; shown in both views
    expect(stateOf('forearms')).toEqual(['primary', 'primary'])
    expect(stateOf('quadriceps')).toEqual(['none'])
    const lats = regions(container, 'lats')[0] as SVGGElement
    expect(lats.style.fill).toBe('var(--secondary-muscle)')
    expect(regions(container, 'chest')[0].querySelector('title')?.textContent).toBe('Chest (primary)')
  })

  it('says none when nothing is listed', () => {
    const { getByRole } = render(<MuscleMap primary={[]} secondary={[]} />)
    expect(getByRole('img').getAttribute('aria-label')).toBe('Muscles worked. Primary: none. Secondary: none.')
  })
})
