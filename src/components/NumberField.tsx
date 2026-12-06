import { useEffect, useRef, useState } from 'react'

// Number input with large − / + buttons beside it, for quick entry on a phone.
// Empty means null. Never negative. Each change is reported right away
// (callers save immediately). While the input has focus, outside value
// updates don't overwrite what's being typed.

function format(v: number | null): string {
  return v === null ? '' : String(v)
}

/** Reads typed text. Accepts a decimal comma. Returns null for blank or unreadable text. */
function parseNumberText(text: string, integer: boolean): number | null {
  const t = text.trim().replace(',', '.')
  if (t === '' || t === '.') return null
  const n = integer ? parseInt(t, 10) : parseFloat(t)
  if (!Number.isFinite(n)) return null
  return Math.max(0, n)
}

function clean(text: string, integer: boolean): string {
  // Digits only (plus one decimal separator when decimals are allowed); no minus sign.
  if (integer) return text.replace(/[^0-9]/g, '')
  let out = ''
  let sep = false
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') out += ch
    else if ((ch === '.' || ch === ',') && !sep) {
      out += ch
      sep = true
    }
  }
  return out
}

export default function NumberField(props: {
  value: number | null
  onChange: (v: number | null) => void
  /** Accessible name, e.g. "Weight set 1 Lat Pulldown". Buttons get "Decrease …" / "Increase …". */
  label: string
  step: number
  /** 'numeric' = whole numbers (reps); 'decimal' allows decimals (weight). */
  mode?: 'decimal' | 'numeric'
  /** Short text shown after the input, e.g. "lb". */
  unit?: string
}) {
  const integer = props.mode === 'numeric'
  const [text, setText] = useState(format(props.value))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (document.activeElement !== inputRef.current) setText(format(props.value))
  }, [props.value])

  function commit(v: number | null) {
    setText(format(v))
    props.onChange(v)
  }

  function bump(dir: 1 | -1) {
    const cur = parseNumberText(text, integer)
    let next: number | null
    if (cur === null) next = dir === 1 ? props.step : null
    else next = Math.max(0, Math.round((cur + dir * props.step) * 1000) / 1000)
    commit(next)
  }

  return (
    <div className="row" style={{ gap: 4 }}>
      <button type="button" aria-label={`Decrease ${props.label}`} onClick={() => bump(-1)}>
        −
      </button>
      <input
        ref={inputRef}
        className="grow"
        type="text"
        inputMode={integer ? 'numeric' : 'decimal'}
        autoComplete="off"
        aria-label={props.label}
        value={text}
        onChange={(e) => {
          const t = clean(e.target.value, integer)
          setText(t)
          props.onChange(parseNumberText(t, integer))
        }}
        onBlur={() => setText(format(parseNumberText(text, integer)))}
      />
      {props.unit && <span className="muted">{props.unit}</span>}
      <button type="button" aria-label={`Increase ${props.label}`} onClick={() => bump(1)}>
        +
      </button>
    </div>
  )
}
