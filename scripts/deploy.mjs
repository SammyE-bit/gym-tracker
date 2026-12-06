// One-command publish, once Sammy has picked a host. Never runs without an
// explicit target, so nothing is published by accident.
//   npm run deploy -- cloudflare   -> builds, then: npx wrangler pages deploy dist --project-name gym-tracker
//   npm run deploy -- netlify      -> builds, then: npx netlify-cli deploy --prod --dir dist
//   npm run deploy -- github       -> runs the manual GitHub Pages workflow: gh workflow run deploy-pages.yml
// Each host asks you to sign in the first time. See DEPLOY.md.
import { execSync } from 'node:child_process'

const target = process.argv[2]
const commands = {
  cloudflare: 'npx --yes wrangler pages deploy dist --project-name gym-tracker',
  netlify: 'npx --yes netlify-cli deploy --prod --dir dist',
  github: 'gh workflow run deploy-pages.yml',
}
if (!target || !commands[target]) {
  console.log('Usage: npm run deploy -- <cloudflare|netlify|github>\nNothing was published.')
  process.exit(1)
}
const run = (c) => execSync(c, { stdio: 'inherit' })
if (target !== 'github') run('npm run build')
run(commands[target])
