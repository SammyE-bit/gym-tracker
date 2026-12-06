# Decisions

Defaults chosen on Sammy's behalf during the overnight build (2026-12-06).
Every one can be reversed. Format: **decision** — why — alternatives.

## Scope change (from Sammy, mid-run, overrides the seed prompt's build order)

- **This run aims for FUNCTIONAL, not finished.** Build milestones 1–6 so every
  phase-1 feature works and passes its tests, run the section 5 tests, then
  stop. Milestone 7 polish is skipped entirely: no visual refinement, no extra
  features, no tweaks beyond what's needed for things to work and be usable.
  Anything that would have been polished is listed in `MORNING.md` under
  "Left for Sammy's review". Sammy tests before anything else gets built.

## Setup

- **Project folder is `Lifting Tracker - v1`, not `Gym Tracker`.** — The session
  was opened in this folder, which already held this project's `CLAUDE.md`
  (pointing at `docs/SEED-PROMPT.md` and this file), so it is clearly the
  intended home. Creating `Gym Tracker` would have split the project in two. —
  Alt: create `Gym Tracker` as the prompt said; rename the folder later (safe,
  nothing depends on the folder name).
- **Git identity is set for this repo only** (`Sammy`,
  `SammyE-bit@users.noreply.github.com`). — Git had no identity, so commits
  failed. Repo-local config touches nothing outside the project; the GitHub
  no-reply address keeps your real email out of history. — Alt: your own
  name/email (`git config user.email ...` in the folder).
- **Line endings normalised to LF** via `.gitattributes`. — Avoids CRLF churn on
  Windows. — Alt: remove `.gitattributes`.
- **Kept the scaffold's latest versions** (Vite 8, React 19, TypeScript 7,
  Vitest 5, Playwright 1.65). — They're what `npm create vite` produced today.
- **Styling: plain CSS with custom properties** (`src/index.css`). — Zero extra
  dependencies, easy to theme dark/light, easy to read and edit. — Alts:
  Tailwind, CSS modules, a component library.
- **Hash routing** (`#/session/…`) with a 60-line router, no router library. —
  Works on any static host with no rewrite rules, and inside a Capacitor
  wrapper later. — Alt: React Router with history URLs (needs host rewrites).
- **Build uses relative base (`./`).** — The same build works at a domain root or
  a GitHub Pages sub-path, so you can pick the host later without rebuilding
  config. — Alt: absolute base per host.
- **`fake-indexeddb` for unit tests.** — Lets the real Dexie data layer run in
  Vitest. — Alt: mock the data layer (tests less real).
- **Asked the browser for persistent storage** (`navigator.storage.persist()`).
  — Reduces the chance Android evicts your data. Local only. — Alt: don't ask.

## Data

- **Schema is versioned in `src/data/db.ts`.** v1 = initial tables, v2 adds the
  `source` index, import batches and CSV presets, with an upgrade that backfills
  `source` and keeps every row. Rule: never delete a version block or a table
  with data.
- **Sessions snapshot names and cues** (exercise name, workout name, cues) at
  start. — Editing or renaming a workout/exercise later never changes past
  sessions. — Alt: always look names up live (history would change under you).
- **Per-side lifts store L and R as separate set rows sharing a set number.** —
  Lets future progression compare sides directly. — Alt: one row with two
  numbers.
- **Drop sets and clusters are one set with several parts** (`130x8 + 115x8`).
- **Seed library never overwrites your edits.** A seed entry is only inserted if
  its id was never inserted before; edits and deletions stick.
