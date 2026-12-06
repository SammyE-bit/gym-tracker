import { useEffect, useState, type ReactNode } from 'react'
import { back } from '../app/router'

/** Standard screen: sticky top bar with optional back button, title and actions. */
export function Screen(props: {
  title: ReactNode
  backTo?: string | false
  actions?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="screen">
      <header className="topbar">
        {props.backTo !== false && (
          <button className="btn ghost icon" aria-label="Back" onClick={() => back(props.backTo || '/')}>
            ‹
          </button>
        )}
        <h1>{props.title}</h1>
        {props.actions}
      </header>
      <main className="content">{props.children}</main>
      {props.footer && <footer className="bottom-bar">{props.footer}</footer>}
    </div>
  )
}

/** Bottom sheet. Closes on backdrop tap. */
export function Sheet(props: { title?: ReactNode; onClose: () => void; children: ReactNode; label?: string }) {
  return (
    <div className="overlay" onClick={props.onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={props.label ?? (typeof props.title === 'string' ? props.title : undefined)}
        onClick={(e) => e.stopPropagation()}
      >
        {props.title && <h2>{props.title}</h2>}
        {props.children}
      </div>
    </div>
  )
}

/**
 * Confirmation sheet for destructive actions. Callers that destroy data must
 * pass `exportFirst` so a backup is downloaded before the action runs.
 */
export function ConfirmSheet(props: {
  title: string
  message: ReactNode
  confirmLabel: string
  danger?: boolean
  exportFirst?: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Sheet title={props.title} onClose={props.onCancel}>
      <div>{props.message}</div>
      {props.exportFirst && (
        <p className="muted small">A backup file of all your data will download first.</p>
      )}
      <div className="row">
        <button className="btn grow" onClick={props.onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          className={'btn grow ' + (props.danger ? 'danger' : 'primary')}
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

/** Short-lived message. Usage: const [toast, showToast] = useToast(); ... {toast} */
export function useToast(): [ReactNode, (msg: string) => void] {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 2200)
    return () => clearTimeout(t)
  }, [msg])
  return [msg ? <div className="toast" role="status">{msg}</div> : null, setMsg]
}
