// Emerald, Dec 11: "The Church of San Miguel, the oldest church in Santa Fe"
// (1873, LoC ppmsca 10056) printed with its whole cardboard mount. Her ruling:
// TRIM TO PHOTO. This swaps the print file (same upload id, so nothing that
// points at it changes) for the photo alone, cut from the old file at
// x 743..2234, y 826..2851, and sets the matching cropBox for the preview.
//
// PRODUCTION WRITE: run only on her FIREFLY. RAN Dec 12 2026 (done, do not rerun).
// Run from the REPO ROOT (prisma client lives in root node_modules):
//   set -a && source .env && set +a && node tools/archives/trim-church-1873.cjs
const fs = require('fs')
const path = require('path')
const { PrismaClient } = require(path.join(process.cwd(), 'node_modules/@prisma/client'))
const p = new PrismaClient()
const PRINT_ID = '47c5d354-f2fd-45a7-9a3b-fcc8b5523d50'
const UPLOAD_ID = '592cd438-7975-42ab-badc-93a3633f784f'
;(async () => {
  const print = await p.archivalPrint.findUnique({ where: { id: PRINT_ID }, select: { uploadId: true, title: true } })
  if (!print || print.uploadId !== UPLOAD_ID) throw new Error('print/upload not as expected: ' + JSON.stringify(print))
  const data = fs.readFileSync(path.join(__dirname, 'church-1873-trimmed.jpg'))
  await p.upload.update({ where: { id: UPLOAD_ID }, data: { data, mime: 'image/jpeg' } })
  await p.archivalPrint.update({
    where: { id: PRINT_ID },
    data: { width: 1491, height: 2025, cropBox: '0.2439,0.2203,0.2666,0.2397' },
  })
  console.log('trimmed:', print.title)
  await p.$disconnect()
})().catch((e) => { console.error(e); process.exit(1) })
