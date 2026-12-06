# Decisions

Defaults chosen on Sammy's behalf during the overnight build (2026-12-06).
Every one can be reversed. Format: **decision** — why — alternatives.

## Scope (from Sammy, mid-run — overrides the seed prompt)

1. **First correction:** aim for functional, not finished; skip polish.
2. **Second correction (`docs/SCOPE-CORRECTION.md`) replaces the first.** Build
   only Sammy's spec plus the plumbing it needs. Everything the seed prompt
   added beyond that is listed in `docs/PROPOSALS.md` and not built.
   - When it arrived, a parallel build of extras (L/R sets, drop sets,
     prefill, copy-as-text, JSON backup) had just started. It was stopped
     before it wrote any of them, so nothing needed removing from that work.
   - The committed foundation already had *type definitions and styling* for
     several extras (measurement types, set types, sides, supersets, cues,
     archiving, a settings store with dark/light theme and rest timer, a
     second schema version for import presets). These were removed in their
     own commit ("Remove out-of-scope foundation…") so they can be restored
     from git.

## Setup

- **Project folder is `Lifting Tracker - v1`, not `Gym Tracker`.** — The session
  was opened in this folder, which already held this project's `CLAUDE.md`
  (pointing at `docs/SEED-PROMPT.md` and this file), so it's clearly the
  intended home. — Alt: move everything to `Gym Tracker` (nothing depends on
  the folder name).
- **Git identity set for this repo only** (`Sammy`,
  `SammyE-bit@users.noreply.github.com`). — Git had no identity, so commits
  failed. Repo-local config touches nothing outside the project; the GitHub
  no-reply address keeps your real email out of history. — Alt: your own
  name/email (`git config user.email ...` in the folder).
- **Line endings normalised to LF** (`.gitattributes`). — Avoids Windows CRLF
  churn. — Alt: delete `.gitattributes`.
- **Kept the scaffold's current versions** (Vite 8, React 19, TypeScript 7,
  Vitest 5, Playwright 1.65, Dexie 4, vite-plugin-pwa 2).
- **Styling: one small plain CSS file using the system's own colours**
  (`src/index.css`). — The correction says make no styling choices beyond
  readable/usable, so the phone's light/dark setting decides, with large tap
  targets and nothing else. — Alts: any design system Sammy picks later.
- **Hash routing** (`#/session/…`) with a 60-line router, no router library. —
  Works on any static host without rewrite rules, and inside Capacitor later.
  — Alt: React Router with normal URLs (needs host rewrite rules).
- **Build uses a relative base (`./`).** — Same build works at a domain root or
  a GitHub Pages sub-path. — Alt: absolute base per host.
- **`fake-indexeddb` for unit tests** — runs the real Dexie data layer in Vitest.
- **Ask the browser for persistent storage** (`navigator.storage.persist()`). —
  Reduces the chance Android clears the app's data under storage pressure
  ("never lose logged data"). Local only. — Alt: don't ask.

## Data

- **Schema is versioned** (`src/data/db.ts`, version 1). Rule written in the
  file: never edit or delete a version block; add a new version with an
  upgrade that keeps every row.
- **Every record has a stable id, ISO timestamps with timezone, and `source`**
  (seed prompt 4b survey stakes).
- **Sessions copy names from the workout and library at start.** — Editing or
  renaming a workout/exercise later never changes past sessions. — Alt: look
  names up live (history would change under you).
- **A set is weight, reps, optional seconds, optional note, plus a unit (lb/kg).**
  Unit is stored per set so CSV imports in kg aren't silently mislabeled; it
  defaults to lb. — Alt: one global unit.
- **A typed exercise that isn't in the library can stay "name only"** (no
  library entry) if Sammy says no to adding it. — The spec says it "can still
  be entered". — Alt: force adding to the library.
- **Seed library never overwrites your edits.** A seed entry is inserted only
  once by id; it is never re-inserted or overwritten.
