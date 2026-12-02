// Renders the Sunday email to the terminal without sending anything —
// the same builder the scheduler and the dashboard use.
// Run from apps/api:  set -a && source ../../.env && set +a && ../../node_modules/.bin/tsx scripts/render-weekly.ts
import { buildWeeklySummary } from '../src/lib/weeklySummary'

async function main() {
  const report = await buildWeeklySummary(7)
  console.log('SUBJECT:', report.subject)
  console.log('')
  console.log(report.text)
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
