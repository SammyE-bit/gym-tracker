# Proposals for Sammy to review

Ideas from the original seed prompt that are **not** in Sammy's spec
(`docs/SCOPE-CORRECTION.md`). None are built. These are proposals, not plans.

- Per-side (L/R) set entry as its own feature (today: write it in the set's note).
- Set types (warm-up, working, drop, cluster) and chained drop sets like `130x8 + 115x8`.
- A measurement-type system per exercise (assisted, timed, weight x time) and a hold timer.
- A rest timer.
- Superset grouping inside a workout.
- Per-exercise "my cues" notes shown on tap during a session.
- Drag-to-reorder exercises, duplicating workouts, archiving workouts.
- Showing the previous session's numbers next to each set, or prefilling from them.
- Per-exercise history charts (top set and volume over time).
- Copy a session as text for pasting into a chat.
- JSON export/import of all data, and a weekly export reminder.
- Dark/light theme choices, a designed home screen layout, and a "two taps to first set" rule.
- A weekly sets-per-muscle view.
- An importer for old text logs (`85x8`, `L 15x8`, `130x8 +115x8`, `-`).

From the CSV importer section of the seed prompt (also not built):

- Saved column-mapping presets (e.g. "Caliber") for one-tap re-imports.
- A review list for confirming/changing each imported exercise match.
- Undoing a whole import in one step.
- Keeping cardio rows as notes instead of skipping them.

From the library section of the seed prompt (not built):

- Library filters by muscle, equipment and movement.
- An editable label for the "My lifts" section.
- An optional effort/RIR field per set.

Added by Sammy on 2026-12-09 (a "later", not built; details still to be pinned down):

- Make the layout friendlier on a Galaxy Z Fold 6 and in landscape. Not new
  features, just a UI that adapts: the cover screen is narrow (about 22:9), and
  the unfolded inner screen is nearly square (about 7.6", close to a tablet).
  Likely work: use the extra width when unfolded, sensible landscape layouts,
  and keep the app from reloading or losing the set being entered when the
  phone is folded or unfolded mid-workout. The install manifest currently
  locks the app to portrait (`orientation: 'portrait'` in `vite.config.ts`),
  so that would change too. Sammy's call on specifics once there's a real
  device to look at; not planned yet.
