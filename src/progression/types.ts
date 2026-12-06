// Progression module boundary. Interfaces only: there is no logic here and no
// rule is registered anywhere. See README.md in this folder.

import type { Exercise, Session, Workout } from '../data/types'

/** Free text so Sammy can define goals later; these are only examples. */
export type ProgressionGoal = 'hypertrophy' | 'strength' | (string & {})

/** A parameter Sammy can see and edit (e.g. a rep range or an increment). */
export interface ProgressionParam {
  key: string
  label: string
  value: number | string | boolean
}

/** Read-only input. A rule must never mutate it or write to the database. */
export interface ProgressionInput {
  goal: ProgressionGoal
  exercise?: Readonly<Exercise>
  workout?: Readonly<Workout>
  history: readonly Readonly<Session>[]
}

/** A suggestion is only ever shown; Sammy decides. It is never auto-applied. */
export interface ProgressionSuggestion {
  exerciseId?: string
  exerciseName: string
  message: string
  /** Why the rule suggested this, in plain words. */
  reason: string
}

export interface ProgressionRule {
  id: string
  name: string
  goal: ProgressionGoal
  /** User-editable parameters. */
  params: ProgressionParam[]
  /** Pure: returns suggestions and changes nothing. */
  suggest(input: ProgressionInput, params: readonly ProgressionParam[]): ProgressionSuggestion[]
}
