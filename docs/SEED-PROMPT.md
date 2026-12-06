Seed prompt for Gym Tracker, written 2026-12-06. Later work builds on this.

Build prompt: Gym Tracker, phase 1
You are building a phone gym tracker for Sammy (they/them). You are running unattended overnight. Sammy is asleep and will not answer questions. Do not stop to ask anything. When a choice comes up, pick the option that keeps the most control in the user's hands, write it in `DECISIONS.md` with the reason and the alternatives, and keep going. Stop only for something irreversible outside this project folder. Two actions outside the folder are already approved, so don't stop for them: installing Node and Git with winget (section 1), and pushing to Sammy's own private GitHub repo (section 7). Nothing else outside the folder is approved. Section 0b sets the limits.
Build order. Work in this order, so that if the session gets cut short (for example by a usage limit), whatever exists is already usable:

1. Setup (section 1).
2. Data layer, workout builder and session logging, with a small starter library.
3. History, Copy as text, and JSON export/import.
4. Push to Sammy's private GitHub repo and prepare deployment (section 7). Don't publish anything.
5. The full exercise library and the muscle map.
6. CSV import.
7. Polish and the full test pass (section 5).

Test each milestone before moving to the next. Update `MORNING.md` at the end of every milestone, not just at the very end, so it's accurate even if the run stops partway.
0. Hard rules

* This is not a static app. Do not hardcode any workouts, programs or lift lists into the user's plan. The user builds every workout. You are not designing Sammy's training and you are not making training decisions.
* No chat box, and nothing that depends on an AI assistant. The app runs on its own on the phone, including in focus mode, where AI assistants are blocked. It is not an AI-based app. AI features will come later as add-ons, but the core must never depend on them, and none get built in phase 1.
* No distractions: no ads, analytics, telemetry or runtime network calls beyond loading the app itself.
* Data stays on the phone (IndexedDB). Nothing leaves the device without a user action (export, copy).
* Never lose user data. Nothing that wipes logs without a confirm step that also exports automatically first. Schema migrations must keep existing data. Part of the reason this app exists is that Sammy's records were wiped before.
* Mobile first: an Android phone, used one-handed between sets.
* Everything you seed (library entries, defaults, labels) can be edited by the user.
* Don't report anything as done unless you have run it and checked it.

0b. Safety net. Permission prompts are turned off, so these limits replace them.
Nobody is watching and nothing will ask before you act, so treat these as hard limits. If anything else in this prompt conflicts with this section, this section wins.

* Where you work. You work in the project folder, `C:\Users\Sammy\Documents\VS Code Projects\Gym Tracker`. Its parent folder, `VS Code Projects`, is the outer fence: nothing outside it gets created, edited, moved or deleted. The only exception is tools doing their normal installs (winget installing Node or Git, npm's own cache, Playwright downloading its browser). Inside the fence, leave every other existing folder alone, because those are Sammy's other projects. Temporary and scratch files go in `.scratch/` inside the project folder (add it to `.gitignore`), not anywhere else.
* Never, with no exceptions: reading or changing anything outside the fence (other folders, system or app settings, the registry, permanent environment variables, startup items, scheduled tasks, SSH keys, browser data, stored passwords or tokens). Refreshing PATH for your current shell session is fine. Also never create accounts, never make anything public, and never spend money.
* Deleting. Inside the project folder, delete only files you created during this run. Never delete `.git` or `docs/`. Before any recursive delete, confirm the full path resolves to somewhere inside the project folder. A path built from an empty or wrong variable can point at a much bigger folder.
* Installing and downloading, by default. Use project dependencies and `npx`. Don't install anything globally, and don't install software beyond Node and Git, unless it clears the exception bar below.
* Network. Use the network for what the build needs: the npm registry, Sammy's own GitHub repo (section 7), the exercise dataset and its license, and documentation. Don't upload project files anywhere else.
* Exceptions. You may hit something that truly needs a step outside these defaults, such as another tool, a download, or a file written inside the fence but outside the project folder. You may take that step only if all of these are true:
   * It's needed for a phase-1 feature to work, not just nice to have.
   * Nothing within the defaults can do the job.
   * It comes from an official source.
   * It's free.
   * It can be undone.
Before taking the step, add an entry under "Exceptions" in `DECISIONS.md`: what it is, why it's needed, what you tried first, where it lives, and how to undo it. If any condition isn't met, don't do it. Write it in `MORNING.md` as a question for Sammy and carry on with other work. The bar is high on purpose: the plan's usage should go into the app, not side quests. The "never" list above has no exceptions.
* Commands that never finish. A dev server, Vite on its own, or any test runner in watch mode runs until someone stops it, so never run one in the foreground; it would hang the whole run. Start servers in the background on a known port and stop them when you're done. Run tests in single-run mode (`vitest run`, Playwright with timeouts). Only stop processes you started yourself.
* Installs that hang. If an install hasn't finished after about 10 minutes, it's probably waiting on a Windows admin prompt nobody can click. Stop waiting, write what happened in `MORNING.md`, and move on to whatever doesn't need it.
* Loops. If the same step fails 3 times with the same approach, stop trying it. Write what you tried and what happened in `MORNING.md`, mark that feature as not done, and move on to the next milestone. Don't spend more than about 45 minutes on any single problem. Don't rewrite large working parts of the app to fix a small bug. If you notice you're undoing and redoing the same change, stop and move on.
* Git. Commit only inside this project's repo. Never force-push, never rewrite history, and never point the remote at any repo other than the one in section 7.
* Secrets. Never write tokens, keys or personal information into files, commits or logs.

1. Setup (Windows). Do all of it first.

1. Create the project folder first, at `C:\Users\Sammy\Documents\VS Code Projects\Gym Tracker`, and do all the work inside it. The path has a space in it, so quote it in every command. If that folder already exists and isn't empty, use `Gym Tracker 2` instead and note that in `MORNING.md`.
2. Check the tools: `node -v` (needs 20 or newer), `npm -v`, `git --version`.
   * If Node is missing: `winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements`
   * If Git is missing: `winget install -e --id Git.Git --accept-source-agreements --accept-package-agreements`
   * The shell you're in may not see newly installed tools until its PATH is refreshed. Refresh it in whatever way works for that shell, or call the tools by their full install path (Node usually installs to `C:\Program Files\nodejs\`).
   * If winget isn't available or an install fails, write the exact manual steps into `MORNING.md` in the project folder and stop there.
   * Then scaffold Vite + React + TypeScript into the project folder. Run the scaffold non-interactively (pass the `react-ts` template on the command line), because an interactive prompt would hang with nobody there to answer it. npm package names can't contain spaces or capitals, so set the package name to `gym-tracker` even though the folder is named `Gym Tracker`.
3. Run `git init`. Before the first commit, create a `.gitignore` that leaves out installed packages and generated output: at least `node_modules/`, `dist/`, `dev-dist/`, `test-results/`, `playwright-report/` and `coverage/`. That keeps commits small, and it keeps the long file lists those folders produce from flooding your context. When you commit, use quiet commands (`git add -A`, then `git commit -q -m "..."`). Don't print full diffs or long logs unless you need them to fix a specific problem. The point is to save tokens, not to skip any checking. Save this entire prompt, unchanged, as `docs/SEED-PROMPT.md`, with one line above it: "Seed prompt for Gym Tracker, written 2026-12-06. Later work builds on this." Make the first commit. Commit after every milestone with a clear message.
4. Install: `dexie` and `dexie-react-hooks`, `vite-plugin-pwa`, a styling approach of your choice (record it), `vitest` with Testing Library, and `@playwright/test` (then `npx playwright install chromium`).
5. Add scripts: `dev`, `build`, `preview`, `test`, `e2e`.

2. Stack

* Vite + React + TypeScript, as an installable PWA: manifest, icons, service worker, works offline.
* Data in IndexedDB through Dexie, with a versioned schema.
* Why a PWA and not an APK: it installs from the home screen, runs full screen and offline, needs no sideloading and no Android SDK. Keep the code clean enough to wrap as an APK later (for example with Capacitor) without a rewrite.
* Record any change to this stack in `DECISIONS.md`.

3. What to build in phase 1
3.1 Build a workout

* Create saved workouts: a name (required) and an optional description. Sammy uses names like Push, Pull, Push-A/B/C, Legs, Isometrics. These are examples only; don't create them.
* Add exercises in one of two ways:
   * a. Type it. A text field that suggests library exercises as you type, the way search suggestions work: match on names and aliases, partial words, small typos. Also offer a dropdown. If the typed name isn't in the library, confirming it asks "Add '[name]' to your library?" and opens a quick-add form (name required; muscles, equipment and notes optional). Manually added exercises live in their own section at the bottom of the library, labeled "My lifts" (the label can be edited).
   * b. Browse the library. Search, plus filters by muscle, equipment and movement. Each exercise has a detail page with: a description, primary and secondary muscles, how to do it (steps), form and technique notes, and a muscle map that highlights the targeted muscles on a front and back body view. Leave an empty media slot (image, GIF, video) for later.
* For each exercise inside a workout: planned number of sets (editable), order (drag to reorder), optional superset grouping, and an optional personal "my cues" note for form or adaptation reminders. The cue note shows when tapped during a session. It never appears inside the logged sets.
* Workouts can be duplicated, renamed, edited and archived. They are templates: editing one never changes past sessions.

3.2 Logging a session

* Start a session from a saved workout, or start empty and add exercises as you go. Date and time are filled in automatically.
* Keep the view as clean as Sammy writes it: the lift name, then the set lines, written as weight x reps. Blank set lines show a dash.
* Not just text boxes:
   * Weight and reps have large +/- steppers and open the number keypad.
   * One tap marks a set done.
   * The last session's numbers for that exercise show in grey beside each set. The fields prefill from last time and stay editable.
* Measurement type per exercise (set in the library, can be changed per workout):
   * weight x reps
   * reps only
   * assisted: the number is the assistance weight, so a lower number means harder. Label it so progress reads the right way.
   * time: isometric holds, in seconds, with a built-in hold timer
   * weight x time
* Per-side logging for one-arm and one-leg lifts: separate L and R entries per set. Sammy logs things like "L 15x8, R 10x10". This can be switched on per exercise.
* Set types: warm-up, working, drop set (chained, like "130x8 + 115x8") and cluster. Each set can have a short note.
* Sets and exercises can be added, removed, reordered or skipped mid-session. The rest timer is optional and stays out of the way.
* Saving with blank sets is normal, never an error.
* Every change autosaves; there is no Save button to forget. A session left open picks up where it was after the app closes.

3.3 History

* A list of past sessions. Each session's detail view uses the same clean format.
* Per-exercise history: a table plus a simple chart of top set and volume over time.
* Copy as text for any session, in Sammy's format: a title line with the workout name and date, then each lift name followed by its set lines (`weight x reps`). This is for pasting into a chat.

3.4 Keeping data safe

* Export all data to a JSON file, and import JSON (merge or replace, with a preview first).
* An in-app reminder to export, about once a week, that can be dismissed. No phone notifications.
* Every destructive action asks for confirmation and exports automatically first.

3.5 Import from CSV (required in phase 1)
Sammy will import history exported from other apps. The first one is Caliber, whose export is a CSV of all workout and cardio data. You can't see that file, and other apps use different columns, so build a general importer:

* Pick a CSV file, then see a preview of the first rows.
* Column mapping: the user matches the CSV's columns to the app's fields (date/time, workout name, exercise, set number, weight, unit, reps, duration, side, notes). Guess the matches from the header names, show the guess, and let the user change it. Mappings can be saved as a named preset (for example "Caliber") so the next import is one tap.
* Handle lb/kg, a range of date formats, blank cells, and rows that aren't strength sets (cardio): skip them or keep them as notes. The user chooses.
* Exercise matching: match imported exercise names to library entries, including near matches. Show the user a review list where each match can be confirmed, changed, or added to "My lifts".
* Imported sessions are marked with their source and import date. Importing never overwrites existing data. Exact duplicates (same date, exercise, set and numbers) are skipped. Each import can be undone as a whole.
* Test it with a few sample CSVs you write yourself in different shapes, and save those samples in `docs/sample-imports/`.

3.6 The exercise library (seed data)

* Source an open, permissively licensed exercise dataset. Check `yuhonas/free-exercise-db` on GitHub first. Confirm its license in the repo itself before using it, and record the license. Bundle the data inside the app; don't fetch it at runtime.
* Make sure cable machine variants are well covered. Sammy trains mostly on cables at Planet Fitness. Include, if missing:
   * cable rows (seated, standing, single-arm)
   * lat pulldown variants (v-bar, wide, single-arm)
   * face pulls
   * cable chest press (high, middle and low; single and double)
   * cable flys (high and low; single and double)
   * rope and bar pushdowns
   * cable curls (rope and bar)
   * cable lateral raises, front raises and rear delt flys
   * cable squat, cable RDL, pull-throughs, cable shrugs, woodchoppers, side bends
   * assisted pull-ups, seated calf raise, leg curl, leg extension, dumbbell shrugs
* Any entry you write yourself needs accurate muscles and instructions. List every entry you authored in `DECISIONS.md`.
* Muscle map: use a permissively licensed SVG body map if one exists (check the license and record it). Otherwise draw a clean front and back SVG with named regions. Primary muscles get a strong highlight, secondary muscles a lighter one.

3.7 Look and feel

* The goal is an app attractive enough that using it isn't a chore, one that smooths out friction instead of adding it.
* Calm and clean: high contrast, large text and tap targets, dark theme by default with a light option. No clutter, no gamification noise, no popups during a session.
* Home screen: a big "Start workout" with the saved workouts, then Build, Library and History. It should take two taps from opening the app to logging the first set.

4. Not in phase 1, but design for it

* Progressive overload guidance. Name to be decided; Sammy is workshopping it. The idea: Sammy plans here (at home) so they don't have to think there (at the gym), and the app guides each session toward their goals. Don't build any guidance logic now. Do these things:
   * Store everything it will need: weight, reps, time, side, set type and timestamp for every set, plus an optional effort/RIR field hidden behind a setting.
   * Keep a module boundary at `src/progression/`, with an interface and a README describing the idea.
   * Any future rule must be editable by the user and shown as a suggestion, never applied automatically.
   * Leave room for a user-chosen goal (for example hypertrophy or strength). Rep ranges, rest times and how load progresses will differ by goal.
* Media (images, GIFs, video) for each exercise.
* Weekly sets-per-muscle view. This is a suggestion from the research in section 6, not a requirement.
* Optional, only if everything else is done and tested: an importer for Sammy's old text logs. Their format is the lift name on one line, then set lines like `85x8`. They also contain notes such as `(+1R @ 10x8)`, drop sets like `130x8 +115x8`, side notes like `L 15x8`, and blank lines like `-` or `x`.

4b. Survey stakes: ground reserved for later
These mark where future parts of the app will go. Do not build any of them. They're here so nothing you build now blocks them, and so any later session knows this ground is already claimed. If a choice in phase 1 would make one of these harder later, choose the other option and write it in `DECISIONS.md`.

1. Health data hub. Read sleep, heart rate, steps and other metrics through Android's Health Connect, which Samsung Health and MyFitnessPal already sync to. Health Connect is Android-only and needs a native app, so a PWA can't reach it. Keep the code ready to wrap with Capacitor.
2. Nutrition / macros. Light macro tracking, not an overhaul. The point is knowing daily averages, so a day that leaned one way (for example heavy on fat) can be balanced later. Food data likely arrives from MyFitnessPal through Health Connect.
3. Pattern analysis across everything. Training, sleep, heart rate, nutrition and timestamped notes about stressors, lined up to show patterns Sammy can't see while in the middle of them. The rules for this:
   * The analysis is systematic and rule-driven: specific trigger metrics point to where to look next. It doesn't rely on free judgment.
   * It's grounded in exercise science and physiology and fitted to the chosen goal (hypertrophy and strength get different recommendations).
   * It gets more personal over time.
   * AI-assisted analysis is an add-on, either inside the app or working from exported data. The app is the source of truth for the data and works fully without it.

What this means for phase 1:

* Every record gets a full ISO timestamp with timezone, a stable ID and a `source` field.
* The schema is versioned.
* All data can be exported in full, in an open format.
* Create empty `src/integrations/` and `src/analysis/` folders, each with a README that points back to this section.
* Nothing in phase 1 depends on a cloud service.

5. Testing and checking. Do this before calling anything done.

* Unit tests for the data layer: create a workout, log a session, edit it, an export/import round trip, a migration that keeps data, and CSV parsing (units, date formats, blank cells, duplicates).
* Playwright end-to-end tests at a phone viewport (412 x 915). Cover:
   * building a workout with one typed exercise and one browsed exercise
   * adding a custom exercise to the library
   * a session with weight x reps, an assisted lift, an L/R lift, an isometric hold and a drop set
   * closing the app mid-session and resuming
   * checking History and Copy as text
   * importing one of the sample CSVs, mapping its columns, reviewing exercise matches, then undoing the import
* Save screenshots to `docs/screenshots/`, look at them, and fix any layout problems you see.
* `npm run build` must pass with no TypeScript errors. Run a PWA installability check if one is available.

6. Research notes: these inform the app's philosophy and should not be hardcoded
Sammy asked for evidence to guide future progression design. Anything based on it shows in the app as a suggestion only.

* Weekly volume: more weekly sets per muscle tends to mean more growth, with about 10+ hard sets a week as a common target (Schoenfeld, Ogborn & Krieger, dose-response meta-analysis, J Sports Sci 2017).
* Frequency: training each muscle at least twice a week beat once a week (Schoenfeld, Ogborn & Krieger, Sports Med 2016).
* Effort: stopping 1–2 reps short of failure produced similar growth to going to failure over 8 weeks (Refalo et al., 2024).
* Progression: adding load and adding reps both worked as ways to progress (Plotkin et al., PeerJ 2022).
* One common way to apply this: double progression. Pick a rep range, and add load once every set reaches the top of it. Suggestion only.

Sammy's context that matters for the design:

* Their right side is weaker, so per-side logging matters.
* Their right shoulder needs care, which is why each exercise has a personal cue note.
* Sammy writes templates clean: the lift name, then the sets, with no instruction lines inside.

7. GitHub and deployment
GitHub. Use only Sammy's own account, `SammyE-bit`.

* Check whether the GitHub CLI (`gh`) is installed and signed in, and which account it's signed in as. If `gh` is missing, isn't signed in, or is signed in as any account other than `SammyE-bit`, don't touch GitHub at all. Keep everything as local commits, and write the steps for Sammy in `DEPLOY.md`.
* If it's signed in as `SammyE-bit`: create a private repo named `gym-tracker`, set it as the remote, and push. Never create a public repo, and never change any repo's visibility.

Hosting. Prepare it, but don't publish. The phone keeps its data per web address, so the app needs one permanent address. Choosing and publishing it is Sammy's decision, so don't publish anything to the internet tonight.

* Set the app up so publishing takes a single command once Sammy chooses where.
* In `DEPLOY.md`, lay out the options plainly:
   * GitHub Pages: publishing from a private repo needs a paid GitHub plan (Pro or higher). Check the account's plan with `gh api user` and say which plan it's on. The site's web address can be opened by anyone who has the link, even though the code stays private. The site holds no personal data, because all data lives on the phone.
   * At least one free alternative that can publish from a private repo, with its trade-offs.
* `MORNING.md` explains how to install the app on Android once it's published: open the address in Chrome, open the menu, then choose Install app or Add to Home screen.

8. When you finish, or if you have to stop
Write `MORNING.md` in the project root. Keep it short and readable on a phone:

* What works now, as a checklist.
* The URL, or the one step left to get one, and how to install the app on the phone.
* What isn't done, and exactly where you stopped.
* Every decision you made on Sammy's behalf, with a link to `DECISIONS.md`. Sammy decides; these are defaults that can be reversed.
* At most 5 questions for Sammy, in plain words.

Finally, make one last commit, so every project file that isn't excluded by `.gitignore` is saved in git history.
