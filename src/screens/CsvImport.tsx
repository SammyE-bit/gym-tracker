import { useState } from 'react'
import { Screen } from '../components/ui'
import { buildImport, commitImport, type CommitResult, type ImportPreview } from '../csv/importer'
import { APP_FIELDS, guessDateOrder, guessMapping, type AppField, type ColumnMapping, type DateOrder } from '../csv/mapping'
import { parseCsv, type ParsedCsv } from '../csv/parse'
import type { WeightUnit } from '../data/types'

// #/import  CSV import: pick a file, map its columns to the app's fields,
// preview, then import. Importing only adds sessions; it never overwrites.

const PREVIEW_ROWS = 5

export default function CsvImport(_props: { params: string[]; query: URLSearchParams }) {
  const [fileName, setFileName] = useState('')
  const [parsed, setParsed] = useState<ParsedCsv | null>(null)
  const [error, setError] = useState('')
  const [mapping, setMapping] = useState<ColumnMapping | null>(null)
  const [defaultUnit, setDefaultUnit] = useState<WeightUnit>('lb')
  const [dateOrder, setDateOrder] = useState<DateOrder>('MDY')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [result, setResult] = useState<CommitResult | null>(null)
  const [busy, setBusy] = useState(false)

  async function onFile(file: File | undefined) {
    setError('')
    setParsed(null)
    setMapping(null)
    setPreview(null)
    setResult(null)
    if (!file) return
    setFileName(file.name)
    try {
      const p = parseCsv(await file.text())
      if (p.headers.length === 0 || p.headers.every((h) => h.trim() === '')) {
        setError('This file has no header row.')
        return
      }
      const m = guessMapping(p.headers)
      setParsed(p)
      setMapping(m)
      if (m.date) {
        const col = p.headers.indexOf(m.date)
        setDateOrder(guessDateOrder(p.rows.map((r) => r[col] ?? '')) ?? 'MDY')
      }
    } catch (e) {
      setError('Could not read this file: ' + (e instanceof Error ? e.message : String(e)))
    }
  }

  // Any change to the settings makes an earlier preview/result stale.
  function changed() {
    setPreview(null)
    setResult(null)
  }

  const ready = !!parsed && !!mapping && APP_FIELDS.every((f) => !f.required || !!mapping[f.field])
  const opts = () => ({ defaultUnit, dateOrder, sourceLabel: fileName || 'file' })

  async function runPreview() {
    if (!parsed || !mapping) return
    setBusy(true)
    try {
      setPreview(await buildImport(parsed, mapping, opts()))
    } finally {
      setBusy(false)
    }
  }

  async function runImport() {
    if (!parsed || !mapping) return
    setBusy(true)
    try {
      const p = await buildImport(parsed, mapping, opts())
      setPreview(p)
      setResult(await commitImport(p.sessions))
    } catch (e) {
      setError('Import failed: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen title="Import CSV" backTo="/">
      <p className="muted" style={{ margin: 0 }}>
        Import workout history from another app. Imported sessions are added; nothing existing is changed.
      </p>
      <label>
        CSV file
        <input type="file" aria-label="CSV file" accept=".csv,text/csv" onChange={(e) => void onFile(e.target.files?.[0])} />
      </label>
      {error && <p role="alert">{error}</p>}

      {parsed && mapping && (
        <>
          <h2 style={{ fontSize: 18, margin: '8px 0 0' }}>
            First rows of {fileName} ({parsed.rows.length} rows)
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <table aria-label="File preview" style={{ borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
              <thead>
                <tr>
                  {parsed.headers.map((h, i) => (
                    <th key={i} style={{ textAlign: 'left', padding: '2px 8px', borderBottom: '1px solid var(--border)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parsed.rows.slice(0, PREVIEW_ROWS).map((r, ri) => (
                  <tr key={ri}>
                    {r.map((c, ci) => (
                      <td key={ci} style={{ padding: '2px 8px' }}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 style={{ fontSize: 18, margin: '8px 0 0' }}>Match columns</h2>
          <p className="muted" style={{ margin: 0 }}>
            Pick which column of the file holds each field. Date and Exercise are required.
          </p>
          {APP_FIELDS.map((f) => (
            <label key={f.field}>
              {f.label}
              {f.required ? ' (required)' : ''}
              {f.help && <span className="muted"> — {f.help}</span>}
              <select
                aria-label={f.label}
                value={mapping[f.field] ?? ''}
                onChange={(e) => {
                  setMapping({ ...mapping, [f.field as AppField]: e.target.value || null })
                  changed()
                }}
              >
                <option value="">(none)</option>
                {parsed.headers.map((h, i) => (
                  <option key={i} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Default weight unit
            <select
              aria-label="Default weight unit"
              value={defaultUnit}
              onChange={(e) => {
                setDefaultUnit(e.target.value as WeightUnit)
                changed()
              }}
            >
              <option value="lb">lb</option>
              <option value="kg">kg</option>
            </select>
          </label>
          <label>
            Date order
            <select
              aria-label="Date order"
              value={dateOrder}
              onChange={(e) => {
                setDateOrder(e.target.value as DateOrder)
                changed()
              }}
            >
              <option value="MDY">Month/Day/Year (MDY)</option>
              <option value="DMY">Day/Month/Year (DMY)</option>
            </select>
          </label>
          {!ready && <p className="muted">Map Date and Exercise to continue.</p>}

          <div className="row">
            <button type="button" className="grow" disabled={!ready || busy} onClick={() => void runPreview()}>
              Preview import
            </button>
            <button type="button" className="grow" disabled={!ready || busy || !!result} onClick={() => void runImport()}>
              Import
            </button>
          </div>

          {preview && (
            <section aria-label="Import preview">
              <h2 style={{ fontSize: 18, margin: '8px 0 0' }}>Preview</h2>
              <ul>
                <li>Sessions: {preview.sessions.length}</li>
                <li>Sets: {preview.stats.used}</li>
                <li>Rows in file: {preview.stats.rows}</li>
                <li>Skipped, no exercise: {preview.stats.skippedNoExercise}</li>
                <li>Skipped, unreadable date: {preview.stats.skippedBadDate}</li>
                <li>Skipped, no weight/reps/seconds (e.g. cardio): {preview.stats.skippedNotStrength}</li>
                {preview.stats.duplicateSets > 0 && <li>Repeated set numbers (still imported): {preview.stats.duplicateSets}</li>}
              </ul>
              {preview.warnings.length > 0 && (
                <>
                  <h3 style={{ fontSize: 16, margin: 0 }}>Warnings</h3>
                  <ul>
                    {preview.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}

          {result && (
            <p role="status">
              Added {result.added} {result.added === 1 ? 'session' : 'sessions'}, skipped {result.skippedDuplicateSessions}{' '}
              {result.skippedDuplicateSessions === 1 ? 'duplicate' : 'duplicates'}. <a href="#/history">Go to History</a>
            </p>
          )}
        </>
      )}
    </Screen>
  )
}
