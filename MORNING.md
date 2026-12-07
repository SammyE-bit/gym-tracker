# Morning, Sammy

The foundation is built to your spec (`docs/SCOPE-CORRECTION.md`), with the
open spaces left open. Everything below was run and checked: **91/91 unit
tests, 6/6 phone-size (412×915) browser tests, build passes.** Screenshots are in
`docs/screenshots/`.

## What works
- [x] Installable offline web app (PWA): manifest, icons, service worker; loads with no connection after the first visit
- [x] Data stays on the phone (IndexedDB); no network calls, no chat, no AI
- [x] Build a workout: name + optional description, saved and loadable; nothing pre-made
- [x] Add exercises by typing (suggestions as you type, tolerant of typos), from a dropdown, or by browsing the library
- [x] A typed name that isn't in the library asks "Add '…' to your library?" — Yes opens a quick form, No just uses the name
- [x] Your own exercises sit in their own "My lifts" section at the bottom of the library
- [x] Library: 691 exercises (free-exercise-db, public domain, plus 13 written for your cable work); each shows description, muscles, how-to steps, form notes and a front/back muscle map
- [x] Log a session from a saved workout: weight and reps with big − / + buttons and the number keypad; optional seconds and a short note per set; add/remove sets
- [x] Autosave on every change; close the app mid-session and it's all there ("Continue session in progress" on Home)
- [x] Finish a session; view past sessions in History
- [x] CSV import: pick a file, preview rows, match its columns to the app's fields (guessed for you, changeable), lb/kg, date formats, blank cells, cardio rows skipped. Never overwrites anything
- [x] Every delete asks for confirmation

## Getting it on your phone
Nothing is published yet (your call). The one step left: pick a host in
[DEPLOY.md](DEPLOY.md), then run one command, e.g. `npm run deploy -- cloudflare`.
Then on the phone: open the address in **Chrome → ⋮ menu → Install app** (or
Add to Home screen).

GitHub: Sammy wants the source pushed to a private `gym-tracker` repo. Sammy
reports installing GitHub CLI, but `gh` was not available on PATH in the
terminal checked for this handoff. No remote is configured and no push has
occurred. Once `gh` is available, confirm authentication and the private
remote before pushing. Pushing source is separate from deploying or publishing
the app. Deployment options are in [DEPLOY.md](DEPLOY.md).

## What your correction changed
- **Removed** (own commit `9a72a9a`, restorable from git): type definitions and
  styling that had been laid down for measurement types, set types, L/R sides,
  supersets, cues, archiving, a settings store with dark/light theme and rest
  timer, and an import-presets schema. None of these had working features yet.
- **Stopped before built:** a parallel build of L/R sets, drop sets, prefill,
  copy-as-text and JSON backup had just started when your message came in; it
  was stopped before writing any of them.
- **Not built, listed as ideas:** everything on your "don't build" list, plus a
  few importer and library extras → [docs/PROPOSALS.md](docs/PROPOSALS.md).

### Built beyond scope: Sammy decides keep or remove
- **CSV re-import skips exact duplicate sessions**, so importing the same file
  twice doesn't double your history. It's a few lines inside the importer.

### Left for Sammy's review (would have been polish)
- The whole look: it's deliberately plain, using your phone's own light/dark colours
- Home screen layout (currently a plain list of links)
- App icon (a placeholder dumbbell) and muscle-map colours
- How set rows are laid out in the logger (seconds/note sit behind "+ seconds / note")
- The library loads as one ~1.1 MB file; fine offline, could be split later

## Not built: proposals, not commitments
The corrected phase-one scope is reported complete. Other ideas from the
original seed prompt were deliberately excluded: advanced set/workout logging,
history charts and export tools, CSV mapping/review/undo options, and library
filters or effort fields. The complete list is in [docs/PROPOSALS.md](docs/PROPOSALS.md).

## Commit-history note
The main implementation landed in one broad commit (about 60 files and 5,788
insertions). The seed prompt required commits at milestones without defining
their size; the later scope correction requested a final commit. This makes
the implementation harder to review in smaller pieces, but the history alone
doesn't establish a tool failure. For future work, independently testable
features should be easier to review if kept in smaller commits.

## Decisions made for you
All listed with alternatives in [DECISIONS.md](DECISIONS.md). The big ones:
built in this folder (`Lifting Tracker - v1`) rather than a new `Gym Tracker`
folder; plain system-colour styling; new sets start blank in lb; finished
sessions are view-only; CSV dates like 03/04 read as month/day (switchable).

## Questions for you
1. Keep the folder name `Lifting Tracker - v1`, or rename it to `Gym Tracker`?
2. Which host do you want (GitHub Pages needs a paid plan for a private repo; Cloudflare Pages and Netlify are free)?
3. Do you ever log in kg? New sets start in lb right now.
4. Can you share a real Caliber export? The importer was tested on a *guess* at its shape (`docs/sample-imports/caliber-guess.csv`).
5. Should finished sessions be editable, or is view + delete right?
