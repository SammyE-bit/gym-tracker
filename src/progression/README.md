# Progression (module boundary only)

How progression works in this app is Sammy's to design. This folder only
marks where that logic will live. It contains interfaces (`types.ts`) and no
logic, and nothing in the app calls it.

Rules for whatever goes here later:

- A rule only returns suggestions. It never changes workouts, sessions or the
  library, and suggestions are never applied automatically. Sammy decides.
- Every number a rule uses is a parameter Sammy can see and edit.
- Background reading: [docs/RESEARCH-NOTES.md](../../docs/RESEARCH-NOTES.md).
  Those are notes, not app logic, and must not be hardcoded.
