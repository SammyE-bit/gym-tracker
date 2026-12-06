# Gym Tracker

Sammy's personal gym tracker, a PWA that runs on their Android phone.
Read docs/SEED-PROMPT.md (original spec) and DECISIONS.md before changing anything.

## Core rules
- Not an AI-based app, but
- No hardcoded workouts. Sammy builds every workout. Claude suggests;
  Sammy decides.
- Section 4b of the seed prompt ("survey stakes") is reserved ground.
  Don't build it unless Sammy asks. Don't block it.


## How to work
- Record every decision made on Sammy's behalf in DECISIONS.md, with
  alternatives.
- Commit after each milestone.
- Don't call anything done until it's run and checked (tests, and
  screenshots at a phone viewport).
- Sammy often dictates. Read for intent, and if something is unclear,
  specifically ask for clarification until intent is understood in WORKING terms, not isolated concepts. 
