// Plain front/back body map, drawn in-house (see DECISIONS.md "Muscle map").
// Each figure is drawn in a 200 x 400 box centred on x = 100. Shapes listed in
// `side` are drawn for the figure's one side and mirrored for the other, so
// left and right always match. `center` shapes sit on the midline.
// Colours come only from the CSS vars in src/index.css.

import { muscleLabel } from '../data/muscles'

type Region = { id: string; side?: string[]; center?: string[] }
type State = 'primary' | 'secondary' | 'none'

const MIRROR = 'translate(200 0) scale(-1 1)'

// Silhouette, shared by both views (arms and legs drawn first so the torso covers the joins).
const BODY_SIDE = [
  // arm
  'M64,68 Q46,70 42,90 L36,148 L30,212 Q31,222 38,222 Q44,221 45,212 L54,152 L62,108 Z',
  // hand
  'M30,218 Q28,236 36,240 Q44,238 45,218 Z',
  // leg
  'M66,196 L100,200 L100,214 L96,300 L91,376 Q91,384 86,386 L78,386 Q73,380 74,370 L70,300 Q62,250 64,210 Z',
  // foot
  'M74,382 Q68,394 76,396 L92,396 Q94,388 90,382 Z',
]
const BODY_CENTER = [
  // neck
  'M91,42 L109,42 L111,62 L89,62 Z',
  // torso
  'M88,60 Q100,64 112,60 L136,68 Q146,72 146,84 L140,130 Q132,160 130,178 Q134,192 136,206 L64,206 Q66,192 70,178 Q68,160 60,130 L54,84 Q54,72 64,68 Z',
]

const FRONT: Region[] = [
  { id: 'neck', center: ['M92,44 L108,44 L110,58 L100,62 L90,58 Z'] },
  { id: 'traps', side: ['M92,56 L90,62 L70,67 Q82,60 92,56 Z'] },
  { id: 'chest', side: ['M99,72 L72,72 Q64,88 70,102 Q86,110 99,104 Z'] },
  { id: 'side-delts', side: ['M62,69 Q47,71 43,88 L44,100 Q48,96 51,97 Q50,82 60,72 Z'] },
  { id: 'front-delts', side: ['M68,69 Q57,70 53,80 Q51,90 54,100 Q60,88 68,78 Z'] },
  { id: 'biceps', side: ['M51,104 Q45,118 43,140 Q47,148 53,146 Q59,124 59,106 Z'] },
  { id: 'forearms', side: ['M39,156 L33,206 L44,206 L52,156 Q46,152 39,156 Z'] },
  { id: 'abdominals', side: ['M99,110 L89,110 Q85,140 88,180 L99,182 Z'] },
  { id: 'obliques', side: ['M86,112 L70,110 Q64,130 69,160 Q75,176 85,178 Q82,140 86,112 Z'] },
  { id: 'abductors', side: ['M68,198 Q63,214 64,236 L69,226 Q69,212 74,201 Z'] },
  { id: 'quadriceps', side: ['M75,212 Q66,250 73,290 Q81,298 90,292 Q91,268 86,240 L88,214 Z'] },
  { id: 'adductors', side: ['M98,216 L90,218 Q88,248 92,270 L96,268 Z'] },
  { id: 'calves', side: ['M73,312 Q69,336 76,362 L80,362 Q82,336 79,312 Z'] },
]

const BACK: Region[] = [
  { id: 'neck', center: ['M92,44 L108,44 L108,52 L100,54 L92,52 Z'] },
  { id: 'middle-back', side: ['M99,74 L76,76 Q74,96 84,112 L99,114 Z'] },
  { id: 'traps', side: ['M100,52 L93,54 Q86,64 68,68 Q86,74 93,92 L100,118 Z'] },
  { id: 'side-delts', side: ['M62,69 Q47,71 43,88 L44,100 Q48,96 51,97 Q50,82 60,72 Z'] },
  { id: 'rear-delts', side: ['M68,69 Q57,70 53,80 Q51,90 54,100 Q60,88 68,78 Z'] },
  { id: 'triceps', side: ['M51,104 Q45,118 43,140 Q47,148 53,146 Q59,124 59,106 Z'] },
  { id: 'forearms', side: ['M39,156 L33,206 L44,206 L52,156 Q46,152 39,156 Z'] },
  { id: 'lats', side: ['M74,100 Q64,104 62,124 Q66,150 82,170 L88,160 Q84,130 84,114 Z'] },
  { id: 'lower-back', side: ['M99,140 L91,142 Q87,160 88,180 L99,184 Z'] },
  { id: 'abductors', side: ['M72,178 Q65,188 65,200 L80,195 Q78,184 72,178 Z'] },
  { id: 'glutes', side: ['M99,196 L76,196 Q65,210 68,232 Q84,244 99,236 Z'] },
  { id: 'hamstrings', side: ['M72,242 Q69,270 76,296 L88,296 Q94,270 95,242 Q84,248 72,242 Z'] },
  { id: 'calves', side: ['M74,310 Q70,332 76,358 L87,358 Q94,330 91,308 Q81,304 74,310 Z'] },
]

const FILL: Record<State, string> = {
  primary: 'var(--primary-muscle)',
  secondary: 'var(--secondary-muscle)',
  none: 'var(--body-fill)',
}

const STROKE = { stroke: 'var(--body-stroke)', strokeWidth: 1, strokeLinejoin: 'round' as const }

function Figure({ regions, stateOf }: { regions: Region[]; stateOf: (id: string) => State }) {
  return (
    <>
      <g style={{ fill: 'var(--body-fill)', ...STROKE }}>
        {BODY_SIDE.map((d) => (
          <g key={d}>
            <path d={d} />
            <path d={d} transform={MIRROR} />
          </g>
        ))}
        {BODY_CENTER.map((d) => (
          <path key={d} d={d} />
        ))}
        <ellipse cx={100} cy={26} rx={17} ry={21} />
      </g>
      {regions.map((r) => {
        const state = stateOf(r.id)
        const label = muscleLabel(r.id) + (state === 'none' ? '' : ` (${state})`)
        return (
          <g key={r.id} data-muscle={r.id} data-state={state} style={{ fill: FILL[state], ...STROKE }}>
            <title>{label}</title>
            {r.side?.map((d) => (
              <g key={d}>
                <path d={d} />
                <path d={d} transform={MIRROR} />
              </g>
            ))}
            {r.center?.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        )
      })}
    </>
  )
}

function labelList(ids: string[]): string {
  return ids.length ? ids.map(muscleLabel).join(', ') : 'none'
}

export default function MuscleMap({ primary, secondary }: { primary: string[]; secondary: string[] }) {
  const stateOf = (id: string): State =>
    primary.includes(id) ? 'primary' : secondary.includes(id) ? 'secondary' : 'none'

  const aria = `Muscles worked. Primary: ${labelList(primary)}. Secondary: ${labelList(
    secondary.filter((id) => !primary.includes(id)),
  )}.`

  return (
    <svg
      role="img"
      aria-label={aria}
      viewBox="0 0 410 450"
      style={{ width: '100%', maxWidth: 412, height: 'auto', display: 'block', fontSize: 14 }}
    >
      <text x={100} y={16} textAnchor="middle" fill="currentColor">
        Front
      </text>
      <text x={310} y={16} textAnchor="middle" fill="currentColor">
        Back
      </text>
      <g transform="translate(0 24)">
        <Figure regions={FRONT} stateOf={stateOf} />
      </g>
      <g transform="translate(210 24)">
        <Figure regions={BACK} stateOf={stateOf} />
      </g>
      <g transform="translate(110 436)">
        <rect x={0} y={-11} width={14} height={14} style={{ fill: FILL.primary, ...STROKE }} />
        <text x={20} y={1} fill="currentColor">
          Primary
        </text>
        <rect x={100} y={-11} width={14} height={14} style={{ fill: FILL.secondary, ...STROKE }} />
        <text x={120} y={1} fill="currentColor">
          Secondary
        </text>
      </g>
    </svg>
  )
}

