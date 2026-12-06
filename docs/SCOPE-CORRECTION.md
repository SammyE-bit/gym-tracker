Scope correction from Sammy. This overrides the seed prompt.
Save this message as `docs/SCOPE-CORRECTION.md`, then follow it. Where it conflicts with `docs/SEED-PROMPT.md`, this message wins. The safety net (section 0b), GitHub rules (section 7) and survey stakes (section 4b) still apply.
What was wrong with the seed prompt
The seed prompt overreached. Sammy described only part of the vision and said several times that large parts are intentionally left open for Sammy to design later. The prompt filled those open spaces anyway, with design decisions Sammy never made, and presented them as requirements: visual style, home screen layout, extra logging features, data tools, charts and more. That was the prompt writer's mistake, not Sammy's.
The goal of this run is a functional foundation built to Sammy's actual spec, with the open spaces left open. Sammy will test and check it, then decide what comes next.
Build: Sammy's spec, plus only the plumbing it needs to work

1. Runs on Sammy's Android phone as a self-contained web app (PWA). No chat box, no distractions, works offline, data stored on the phone. Not an AI-based app.
2. Build a workout. Create a saved, reusable workout (for example Push, Pull, Push-A, Legs, Isometrics; these are examples, not workouts to create). Each has a name and an optional description, and can be loaded later. Nothing is hardcoded: Sammy builds every workout.
3. Add exercises in two ways:
   * Typing: a field with search-style suggestions from the library as you type, plus a dropdown. An exercise that isn't in the library can still be entered, and the user is asked whether to add it to the library manually. Manually added exercises go in their own section at the bottom of the library.
   * Browsing the library: each exercise shows a description, muscles targeted, how to do it, form and technique notes, and a visual of the muscles worked. Images, GIFs and video come later; don't add them.
4. Exercise library seeded from an open, permissively licensed dataset (check the license and record it). Make sure the cable exercises Sammy actually logs are included.
5. Logging a session from a saved workout. Each set records weight and reps, and optionally seconds and a short note, so isometric holds and things like left/right differences can be written down. Saving a session and viewing past sessions both have to work. Input should be quick to use on a phone, and not just bare text boxes, but don't invent extra features around it.
6. CSV import of workout history from other apps, starting with Caliber's export. The file's columns are unknown, so the user maps them to the app's fields before importing. Importing never overwrites existing data.
7. Data safety: autosave, and a confirmation before anything is deleted. Never lose logged data.

Look and feel: plain, clean, neutral and usable on a phone. Make no design-system or styling choices beyond what's needed to be readable and usable. Sammy will design the look.
Don't build these, and remove them if they're already built
These were the prompt writer's additions, not Sammy's spec:

* Per-side (L/R) set entry as its own feature
* Set types (warm-up, drop, cluster) and chained drop sets
* Measurement-type system (assisted, timed, weight x time) and a hold timer
* Rest timer
* Superset grouping
* Per-exercise "my cues" notes
* Drag-to-reorder, duplicating workouts, archiving workouts
* Showing the previous session's numbers or prefilling from them
* Per-exercise history charts
* Copy as text
* JSON export/import and the weekly export reminder
* Dark/light theme decisions, the specific home screen layout, and the "two taps" rule
* Weekly sets-per-muscle view, and the importer for old text logs

If one of these is already built:

* If removing it won't risk breaking the core, remove it cleanly in its own commit. A separate commit lets Sammy restore it from git later.
* If it's tangled into the core and removing it could break something that works, leave it in. List it in `MORNING.md` under "Built beyond scope: Sammy decides keep or remove".
* Either way, list every item from this section in `docs/PROPOSALS.md` as an idea for Sammy to review, one line each. These are proposals, not plans.

Keep from the seed prompt
The safety net (0b), the build order idea (each milestone usable before the next), Sammy's own private GitHub repo with nothing published (section 7), the survey stakes (4b), the progression module boundary with no logic in it, quiet git habits, and the research notes in `docs/`. Don't put the research notes into the app.
Finish
Run tests covering the spec above (unit tests for data and CSV parsing, plus Playwright tests at a phone viewport). Fix what's broken. Then update `MORNING.md`:

* What works, as a checklist.
* What was removed or left in because of this correction.
* Any decision you made on Sammy's behalf, with a link to `DECISIONS.md`.
* At most 5 questions for Sammy.

Make a final commit, and stop. Do no polish, refinement or extra features beyond this message. The next step is Sammy's review.
