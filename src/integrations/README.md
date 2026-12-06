# src/integrations/ — reserved (survey stake)

Nothing lives here yet. This folder is claimed for **seed prompt section 4b**
(`docs/SEED-PROMPT.md`):

1. **Health data hub** — sleep, heart rate, steps and more through Android
   Health Connect (which Samsung Health and MyFitnessPal sync to). Health
   Connect needs a native app, so this arrives when the PWA is wrapped with
   Capacitor. Keep code here behind an interface so the PWA still runs without it.
2. **Nutrition / macros** — light daily averages, likely fed from MyFitnessPal
   through Health Connect.

Rules carried from phase 1: every record gets a stable `id`, full ISO timestamps
with timezone, and a `source` field; the app works fully offline without any of
these integrations; nothing depends on a cloud service.

Do not build here unless Sammy asks.
