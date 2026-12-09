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

## Muscle map

- **Drawn in-house** (`src/components/MuscleMap.tsx`): a plain front/back
  figure as inline SVG, one region per id in `src/data/muscles.ts`, left/right
  shapes mirrored so they always match. No third-party artwork, so no licence
  to track. Colours only from the `--body-fill`, `--body-stroke`,
  `--primary-muscle`, `--secondary-muscle` vars. A muscle in both lists shows
  as primary. — Alts: an openly licensed SVG body map from another project
  (not used: licence not checked in its own repo this run, and their muscle
  ids differ from ours); an image per muscle; a text list only.
- **App icons are a placeholder** (dark-grey dumbbell on light grey, also used
  for `favicon.svg`), rendered from SVG with Playwright. Sammy designs the real
  icon. — Alt: keep the Vite default icon.

## Exercise library

Details and the full mapping: `docs/LIBRARY.md`.

- **Source: yuhonas/free-exercise-db, The Unlicense (public domain).** License
  checked in the repo's own `LICENSE.md` (commit `1932bd8`), copy in
  `LICENSES/free-exercise-db.txt`. Bundled, not fetched at runtime. — Alts:
  wger (CC-BY-SA data, needs attribution and share-alike), ExerciseDB API
  (not open), writing the whole library by hand.
- **Kept strength, powerlifting, olympic weightlifting and strongman; dropped
  stretching, plyometrics and cardio (202 of 880).** They aren't logged as
  weight x reps. — Alt: keep everything (Sammy can still add any by hand).
- **Dataset "shoulders" split into front/side/rear delts by name** (rear delt /
  face pull / reverse fly / rotation / rows / pulldowns -> rear; lateral /
  upright row -> side; everything else, e.g. presses and front raises -> front).
  Woodchops, side bends, twists and oblique moves get `obliques`. — Alts: one
  "shoulders" muscle (loses the detail the muscle map shows); hand-tag all ~300
  shoulder entries.
- **Generated one-line descriptions** ("A cable exercise for the triceps.")
  because the dataset has none; dataset instructions kept as written. Form
  notes left empty unless real ones were written. — Alt: leave descriptions
  empty.
- **Reused dataset entries where a genuine match exists and added aliases**
  (e.g. Triceps Pushdown also answers to "tricep pushdown", "bar pushdown",
  "rope pressdown" goes to the rope version; Cable Crossover = high-to-low fly;
  Standing Cable Lift = low-to-high woodchopper; Seated Leg Curl = "leg curl").
  Short form notes were added to those entries. — Alt: author new entries
  with Sammy's exact names (would duplicate dataset entries).
- **Authored 13 entries** with muscles, 6 steps and form notes each: Standing
  Cable Row; High Cable Chest Press; Low Cable Chest Press; Single-Arm High
  Cable Chest Press; Single-Arm Cable Chest Press; Single-Arm Low Cable Chest
  Press; Single-Arm Cable Fly (High to Low); Single-Arm Cable Fly (Low to
  High); Cable Lateral Raise; Cable Squat; Cable Romanian Deadlift; Cable Side
  Bend; Assisted Pull-Up (machine). Sammy should glance over these.

## Workout, library and exercise screens (agent E)

- **New workout is created on the first non-blank character of its name**, then
  the URL swaps to `#/workout/:id` and focus moves to the name field so typing
  carries on. — Alts: create on blur; an explicit "Create" button.
- **Clearing a workout's name keeps the last saved name** and shows "A workout
  needs a name" until one is typed. — Alt: allow blank names.
- **"Start session" is disabled while a workout has no exercises.** — Alt:
  allow empty sessions.
- **Typed name: Enter/Add adds it directly only on an exact name/alias match**
  (`findByName`); otherwise it asks "Add '<name>' to your library?". Fuzzy
  suggestions are tapped, never auto-picked. — Alt: Enter takes the top
  suggestion.
- **The quick "add to library" form's "Notes" field is saved as the
  exercise's form notes** (shown under "Form and technique"). Same for the
  Add exercise screen. — Alt: a separate notes field (needs a schema change).
- **Library search shows up to 50 results in one list** (library and My lifts
  mixed, ranked); with an empty search the full list shows, My lifts at the
  bottom. — Alt: keep the two sections while searching.
- **Library pick mode returns with browser Back** after adding, so the
  workout screen isn't duplicated in history.

## Data layer, sessions and CSV import (recorded by the coordinator)

- **Exercise search** matches names and aliases, any word order, prefixes, and
  small typos (1 letter for 4–6-letter words, 2 for longer). — Alt: exact
  prefix only (stricter, fewer surprises, but "lat pulldwn" finds nothing).
- **A new set starts blank and in lb.** No numbers carry over from earlier
  sets or sessions (prefill is a proposal, not spec). — Alt: copy the unit of
  the set above (would help if you log in kg).
- **Garbage numbers are stored as blank** (not-a-number becomes empty). — Never
  an error; blank sets are normal.
- **Seconds and note are tucked behind "+ seconds / note"** on each set, and
  shown automatically when a set has them. — Keeps weight × reps quick. — Alt:
  always show all four fields.
- **Finished sessions are read-only**; you can delete one (with confirmation).
  — The spec asks for saving and viewing; editing old sessions wasn't asked
  for. — Alt: allow reopening a finished session to edit.
- **CSV rows are grouped into sessions** by workout name + start time (or by
  calendar day when the file has no time).
- **CSV rows with no weight, reps or seconds are skipped** (e.g. cardio) and
  counted in the preview. — Alt: keep them as notes (in PROPOSALS.md).
- **Imported exercise names link to the library only on an exact name/alias
  match;** otherwise they stay name-only. Imports never create library entries.
  — Alt: a review list to confirm matches (in PROPOSALS.md).
- **Re-importing the same file doesn't double your history:** a session that
  exactly matches one already stored (same start, workout, exercises and set
  counts) is skipped. Nothing existing is ever changed. — This goes slightly
  beyond the spec's "never overwrites"; it's there so an accidental second
  import can't clutter history. — Alt: always add everything.
- **Ambiguous dates like 03/04/2026 default to month/day/year** (US), with a
  switch on the import screen. Dates with a day above 12 are read either way.
- **The exercise library is bundled into the app (≈0.7 MB of JSON),** making
  the main file ~1.1 MB. It's cached for offline use. — Alt: load it lazily.

## Hosting (2026-12-09)

- **Sammy chose a public repo + GitHub Pages:** free, set up entirely from the
  PC while Sammy was away. Permanent address:
  https://sammye-bit.github.io/gym-tracker/ (phone data is tied to it).
  The repo holds no personal data (no-reply commit email, made-up sample CSVs).
  — Alt: private repo + Cloudflare Pages (free, but needs a browser sign-in on
  the PC); private repo + GitHub Pages (needs a paid plan).
- **Publishing stays manual** (`gh workflow run deploy-pages.yml` or Actions →
  Run workflow); pushing never publishes. — Alt: publish on every push.
