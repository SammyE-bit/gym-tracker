// Canonical muscle ids used by the library, filters and the muscle map.
// Labels are display-only and can change freely; ids must stay stable.

export const MUSCLES = [
  { id: 'chest', label: 'Chest', view: 'front' },
  { id: 'front-delts', label: 'Front delts', view: 'front' },
  { id: 'side-delts', label: 'Side delts', view: 'both' },
  { id: 'rear-delts', label: 'Rear delts', view: 'back' },
  { id: 'biceps', label: 'Biceps', view: 'front' },
  { id: 'triceps', label: 'Triceps', view: 'back' },
  { id: 'forearms', label: 'Forearms', view: 'both' },
  { id: 'abdominals', label: 'Abs', view: 'front' },
  { id: 'obliques', label: 'Obliques', view: 'front' },
  { id: 'lats', label: 'Lats', view: 'back' },
  { id: 'middle-back', label: 'Mid back', view: 'back' },
  { id: 'traps', label: 'Traps', view: 'both' },
  { id: 'lower-back', label: 'Lower back', view: 'back' },
  { id: 'glutes', label: 'Glutes', view: 'back' },
  { id: 'abductors', label: 'Abductors', view: 'both' },
  { id: 'adductors', label: 'Adductors', view: 'front' },
  { id: 'quadriceps', label: 'Quads', view: 'front' },
  { id: 'hamstrings', label: 'Hamstrings', view: 'back' },
  { id: 'calves', label: 'Calves', view: 'both' },
  { id: 'neck', label: 'Neck', view: 'both' },
] as const

export type MuscleId = (typeof MUSCLES)[number]['id']

export const MUSCLE_IDS: string[] = MUSCLES.map((m) => m.id)

export function muscleLabel(id: string): string {
  return MUSCLES.find((m) => m.id === id)?.label ?? id
}

export const EQUIPMENT = [
  'cable',
  'machine',
  'dumbbell',
  'barbell',
  'kettlebell',
  'bands',
  'body only',
  'e-z curl bar',
  'smith machine',
  'other',
] as const

export const MOVEMENTS = ['push', 'pull', 'squat', 'hinge', 'lunge', 'isolation', 'core', 'carry', 'other'] as const
