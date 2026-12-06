# Sample CSV imports

Hand-written test files for the CSV importer (`src/csv/`). None of them is a
real export: they were written to match the general shape of each app's export
so the importer can be checked against different layouts. All data is made up.
`src/csv/csv.test.ts` imports each one and checks the session and set counts.

| File | Shape | Sessions | Sets | Skipped |
|---|---|---|---|---|
| `strong-style.csv` | Strong-like: comma-delimited, `Date` holds date + time, one row per set | 2 | 11 | 1 cardio row |
| `hevy-style.csv` | Hevy-like: every cell quoted, `start_time` like `1 Dec 2026, 06:45`, `weight_lbs` (so lb), 0-based `set_index` with sets out of order | 2 | 9 | 1 cardio row |
| `caliber-guess.csv` | **A guess at Caliber's export.** Separate `Date` (MM/DD/YYYY) and `Time` (`6:40 PM`) columns, a `Weight Unit` column | 2 | 11 | 1 cardio row, 1 row with no exercise name |
| `european-kg.csv` | Semicolon-delimited, UTF-8 BOM, DD/MM/YYYY dates with no time, decimal commas (`62,5`), `Unit` column = kg, two workouts on the same day | 3 | 9 | none |

What each file exercises:

- **Quotes and commas in notes:** `"felt heavy, slowed down"`, doubled quotes
  (`""pinch""`), a semicolon inside a quoted note in the semicolon file.
- **Blank cells:** missing reps, missing RPE, blank weight on holds, an empty line.
- **Isometric holds (seconds only):** Plank, Wall Sit, Dead Hang, Side Plank.
- **Cardio rows** (distance only, no weight/reps/seconds): skipped and counted.

## About `caliber-guess.csv`

Sammy's real Caliber export hasn't been seen, so this file is only a guess at
its columns. That's why the importer always lets the user map columns by hand
before importing. When a real Caliber file is available, add it here (with
personal data removed) and update the test.
