import { useState, type ReactNode } from 'react'
import { back } from '../app/router'

/** Screen with a sticky top bar: optional back button, title, optional actions. */
export function Screen(props: { title: ReactNode; backTo?: string | false; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="screen">
      <header className="topbar">
        {props.backTo !== false && (
          <button aria-label="Back" onClick={() => back(props.backTo || '/')}>
            ‹ Back
          </button>
        )}
        <h1>{props.title}</h1>
        {props.actions}
      </header>
      <main className="content">{props.children}</main>
    </div>
  )
}

/** Bottom sheet dialog. Closes on backdrop tap. */
export function Sheet(props: { title?: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="overlay" onClick={props.onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={props.title} onClick={(e) => e.stopPropagation()}>
        {props.title && <h2>{props.title}</h2>}
        {props.children}
      </div>
    </div>
  )
}

/** Confirmation before anything is deleted (spec item 7). */
export function ConfirmSheet(props: {
  title: string
  message: ReactNode
  confirmLabel: string
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Sheet title={props.title} onClose={props.onCancel}>
      <div>{props.message}</div>
      <div className="row">
        <button className="grow" onClick={props.onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          className="grow"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await props.onConfirm()
            } finally {
              setBusy(false)
            }
          }}
        >
          {props.confirmLabel}
        </button>
      </div>
    </Sheet>
  )
}
