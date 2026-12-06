// RFC 4180 CSV parser: quoted fields, "" escapes, delimiters and line breaks
// inside quotes, CRLF/LF/CR line endings, and a leading UTF-8 BOM.
// The delimiter is auto-detected among comma, semicolon and tab.

export type Delimiter = ',' | ';' | '\t'

export interface ParsedCsv {
  headers: string[]
  rows: string[][]
  delimiter: Delimiter
}

const CANDIDATES: Delimiter[] = [',', ';', '\t']

/** Picks the delimiter that appears most often (outside quotes) in the first line. Ties go to comma. */
export function detectDelimiter(text: string): Delimiter {
  const counts = new Map<Delimiter, number>(CANDIDATES.map((d) => [d, 0]))
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') inQuotes = !inQuotes
    else if (!inQuotes && (c === '\n' || c === '\r')) break
    else if (!inQuotes && counts.has(c as Delimiter)) counts.set(c as Delimiter, counts.get(c as Delimiter)! + 1)
  }
  let best: Delimiter = ','
  for (const d of CANDIDATES) if (counts.get(d)! > counts.get(best)!) best = d
  return best
}

/** Splits CSV text into records of fields. Lines that are entirely empty are dropped. */
export function parseRecords(text: string, delimiter: Delimiter): string[][] {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const records: string[][] = []
  let record: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0
  const endRecord = () => {
    record.push(field)
    field = ''
    if (!(record.length === 1 && record[0] === '')) records.push(record)
    record = []
  }
  while (i < text.length) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
      } else {
        field += c
      }
      i++
      continue
    }
    if (c === '"') {
      inQuotes = true
    } else if (c === delimiter) {
      record.push(field)
      field = ''
    } else if (c === '\r') {
      endRecord()
      if (text[i + 1] === '\n') i++
    } else if (c === '\n') {
      endRecord()
    } else {
      field += c
    }
    i++
  }
  if (field !== '' || record.length > 0) endRecord()
  return records
}

/**
 * Parses a whole CSV file. The first record is the header row. Data rows are
 * padded/truncated to the header length; rows whose cells are all blank are dropped.
 */
export function parseCsv(text: string, delimiter: Delimiter = detectDelimiter(text.replace(/^﻿/, ''))): ParsedCsv {
  const records = parseRecords(text, delimiter)
  const headers = (records[0] ?? []).map((h) => h.trim())
  const rows = records
    .slice(1)
    .map((r) => headers.map((_, i) => r[i] ?? ''))
    .filter((r) => r.some((cell) => cell.trim() !== ''))
  return { headers, rows, delimiter }
}
