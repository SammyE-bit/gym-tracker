# Deploying Gym Tracker

Nothing has been published. Choosing where the app lives is your call.

**Why one permanent address matters:** your phone stores the app's data per web
address. If the address changes, the new address starts empty (you'd restore
from a backup file). Pick a host once and keep it.

The site itself holds **no personal data** — all workouts and logs live on your
phone. The host only serves the app's code.

## 1. GitHub (not done tonight)

The GitHub CLI (`gh`) isn't installed on this PC, so the overnight run didn't
touch GitHub at all (as the plan required). Everything is in local git commits.

To push to a private repo on your account `SammyE-bit`:

1. Install the CLI: `winget install -e --id GitHub.cli`
2. Sign in: `gh auth login` (choose GitHub.com, HTTPS, log in with browser)
3. Check the account: `gh auth status` — it should say `SammyE-bit`.
4. In the project folder:
   ```
   gh repo create gym-tracker --private --source . --remote origin --push
   ```

## 2. Hosting options

| | GitHub Pages | Cloudflare Pages (free) | Netlify (free) |
|---|---|---|---|
| Private repo | Needs a paid plan (Pro or higher) | Free | Free |
| Cost | $4/mo for Pro | Free, generous limits | Free tier (bandwidth/build-minute caps) |
| Address | `sammye-bit.github.io/gym-tracker` | `gym-tracker.pages.dev` (or similar) | `something.netlify.app` |
| One command | `npm run deploy -- github` | `npm run deploy -- cloudflare` | `npm run deploy -- netlify` |
| Account needed | GitHub (you have it) | Cloudflare account | Netlify account |

**Your GitHub plan:** couldn't check — `gh` isn't installed. After step 1 above,
run `gh api user --jq .plan.name` (`free` means Pages won't publish from a
private repo).

Notes:
- With any of these, the address can be opened by anyone who has the link, even
  though your code stays private. There's nothing personal on the site.
- **GitHub Pages:** in the repo, Settings → Pages → Source = "GitHub Actions".
  The included workflow (`.github/workflows/deploy-pages.yml`) only runs when you
  trigger it; it never publishes on push.
- **Cloudflare Pages:** first run of `npm run deploy -- cloudflare` asks you to
  log in to Cloudflare in the browser and creates the `gym-tracker` project. It
  uploads the built `dist/` folder directly; it can also connect to the private
  GitHub repo for automatic builds later.
- **Netlify:** first run asks you to log in and pick/create a site.

The deploy script refuses to run without a named target, so nothing gets
published by accident.

## 3. Installing on your Android phone

Once it's published:

1. Open the address in **Chrome** on the phone.
2. Tap the **⋮** menu (top right).
3. Choose **Install app** (or **Add to Home screen**).
4. Open it from the home screen icon. It runs full screen and works offline.
