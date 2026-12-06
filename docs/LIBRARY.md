# Exercise library

The app ships with a bundled exercise library in `src/data/library/exercises.json`
(no runtime fetch). `src/data/seed.ts` inserts each entry once by id and never
overwrites your edits.

## Source and license

- Dataset: [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db),
  file `dist/exercises.json`, branch `main`, commit
  `1932bd844ae839ec2d9bcdc95be43f49636ee0d4` (checked 2026-12-06).
- License: **The Unlicense** (SPDX `Unlicense`), a public-domain dedication.
  Confirmed in the repo's own `LICENSE.md` and by GitHub's license detection.
  Full text: `LICENSES/free-exercise-db.txt`. No attribution is required; we
  credit the source anyway.
- Entries written for this app (ids `gt:...`) and the aliases/form notes added
  to dataset entries are part of this project.

## Rebuilding

```
mkdir -p .scratch/fedb
curl -L -o .scratch/fedb/exercises.json https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json
node scripts/build-library.mjs            # or: node scripts/build-library.mjs <path to exercises.json>
npx vitest run src/data/library
```

Inputs: the dataset file (read as data only), `src/data/library/overrides.json`
(extra aliases, form notes and a few corrections keyed by dataset id) and
`src/data/library/authored.json` (entries written for this app). The script
fails if an override points at a missing id, or if names/ids collide.

## Conversion rules

Each output entry is exactly a `SeedExercise` (`src/data/seed.ts`):
`id, name, aliases, description, primaryMuscles, secondaryMuscles, equipment,
instructions, formNotes, externalId?`. Nothing else is kept (no images, level,
force, mechanic or category).

- **Ids:** `fedb:<dataset id>` for dataset entries (with `externalId` = dataset id);
  `gt:<slug>` for authored entries.
- **Categories kept:** strength, powerlifting, olympic weightlifting, strongman.
- **Dropped:** stretching (123), plyometrics (61), cardio (18) — 202 of 880 entries.
  They aren't lifts you log as weight x reps; they can be added by hand.
- **Muscles** map to the ids in `src/data/muscles.ts`: `abdominals` -> `abdominals`,
  `middle back` -> `middle-back`, `lower back` -> `lower-back`, all others
  unchanged. The dataset's single `shoulders` is split into delt heads by the
  exercise name (and aliases), first match wins:
  1. rear delt, face pull, reverse fly, back fly, external/internal rotation,
     pull-apart, bent-over raise/lateral/fly -> `rear-delts`
  2. lateral, side raise, upright row, iron cross -> `side-delts` (plus
     `front-delts` if it also says "front raise")
  3. rows, pulldowns, pull-ups, chin-ups, bench pull -> `rear-delts`
  4. everything else (presses, front raises, flyes, push-ups, cleans, throws) -> `front-delts`
- **Obliques:** names/aliases containing woodchop, side bend, oblique or twist
  get `obliques` as the primary muscle and `abdominals` as secondary; crunches
  and sit-ups with those words keep `abdominals` and add `obliques`.
- A muscle listed as primary is removed from secondary.
- **Equipment:** the dataset's single equipment string as a one-element array
  (`[]` when it has none).
- **Description:** the dataset has none, so one plain sentence is generated
  from equipment and primary muscles, e.g. "A cable exercise for the triceps."
- **Instructions:** the dataset's steps, trimmed. Not rewritten (typos included)
  except where overrides.json replaces them (Face Pull, Pull Through).
- **Form notes:** empty unless written in overrides.json or authored.json.

## Sammy's cable list: where each one lives

| You log | Library entry |
|---|---|
| Seated cable row | Seated Cable Rows (`fedb:Seated_Cable_Rows`) |
| Standing cable row | Standing Cable Row (authored) |
| Single-arm cable row | Seated One-arm Cable Pulley Rows |
| Lat pulldown, V-bar / close-grip | V-Bar Pulldown; Close-Grip Front Lat Pulldown |
| Lat pulldown, wide-grip | Wide-Grip Lat Pulldown (alias "lat pulldown") |
| Lat pulldown, single-arm | One Arm Lat Pulldown |
| Face pull | Face Pull |
| Cable chest press, high / middle / low (both arms) | High Cable Chest Press (authored) / Standing Cable Chest Press / Low Cable Chest Press (authored) |
| Cable chest press, single-arm high / middle / low | all three authored |
| Cable fly high-to-low / low-to-high (both arms) | Cable Crossover / Low Cable Crossover |
| Cable fly, single-arm high-to-low / low-to-high | both authored |
| Rope pushdown / bar pushdown | Triceps Pushdown - Rope Attachment / Triceps Pushdown |
| Cable rope (hammer) curl / bar curl | Cable Hammer Curls - Rope Attachment / Standing Biceps Cable Curl |
| Cable lateral raise / front raise / rear delt fly | Cable Lateral Raise (authored) / Front Cable Raise / Cable Rear Delt Fly |
| Cable squat / cable RDL | both authored |
| Cable pull-through / cable shrug | Pull Through / Cable Shrugs |
| Woodchopper high-to-low / low-to-high | Standing Cable Wood Chop / Standing Cable Lift |
| Cable side bend | Cable Side Bend (authored, low pulley) |
| Assisted pull-up | Assisted Pull-Up (authored, machine) |
| Seated calf raise / leg curl / leg extension / dumbbell shrug | Seated Calf Raise / Seated Leg Curl / Leg Extensions / Dumbbell Shrug |

Each reused entry got the aliases people type (e.g. "tricep pushdown",
"rope pressdown", "cable fly", "v-bar lat pulldown", "cable rdl") and short form
notes, in `overrides.json`.

## Authored entries

| id | name |
|---|---|
| `gt:standing-cable-row` | Standing Cable Row |
| `gt:cable-chest-press-high` | High Cable Chest Press |
| `gt:cable-chest-press-low` | Low Cable Chest Press |
| `gt:single-arm-cable-chest-press-high` | Single-Arm High Cable Chest Press |
| `gt:single-arm-cable-chest-press` | Single-Arm Cable Chest Press |
| `gt:single-arm-cable-chest-press-low` | Single-Arm Low Cable Chest Press |
| `gt:single-arm-cable-fly-high-to-low` | Single-Arm Cable Fly (High to Low) |
| `gt:single-arm-cable-fly-low-to-high` | Single-Arm Cable Fly (Low to High) |
| `gt:cable-lateral-raise` | Cable Lateral Raise |
| `gt:cable-squat` | Cable Squat |
| `gt:cable-romanian-deadlift` | Cable Romanian Deadlift |
| `gt:cable-side-bend` | Cable Side Bend |
| `gt:assisted-pull-up` | Assisted Pull-Up |

## Counts

880 dataset entries read; 202 dropped; 678 kept; 13 authored; **691 total**;
27 dataset entries carry overrides. `exercises.json` is about 0.73 MB.
