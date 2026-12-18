import sharp from 'sharp'

// Stereograph cards cut down to ONE photo (Emerald, Dec 18: "no more double
// images"). A stereo card is two near-identical photos side by side on a
// mount. We keep the left photo with the whole mount around it, drop the
// right photo, and set any caption that ran across the middle back in,
// centred under the one photo.
//
// This is the server copy of scripts/archives/stereo-cut-prototype.py (the
// version proven on Santa Fe's six cards). The measuring happens on a small
// copy of the picture; the cuts are then made on the full-size file.

const ANALYSE_W = 1400

type Box = { left: number; top: number; width: number; height: number }
export type StereoPlan = {
  w: number; h: number           // analysis size
  s: number; r0: number           // keep [0,s) and [r0,w)
  bands: { fill: Box; fillRgb: [number, number, number]; grain: number; piece: Box; to: Box }[]
  match: number
}

function runs(mask: ArrayLike<boolean>, minLen = 1): [number, number][] {
  const out: [number, number][] = []
  let start = -1
  for (let i = 0; i <= mask.length; i++) {
    const v = i < mask.length && mask[i]
    if (v && start < 0) start = i
    else if (!v && start >= 0) { if (i - start >= minLen) out.push([start, i]); start = -1 }
  }
  return out
}

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0 }

// Compared in 14px blocks, so the small left/right shift between the two
// lenses (a stereo pair is two photos taken inches apart) does not count
// against them.
function pairCorrelation(lum: Float32Array, w: number, a1: number, b2: number, d: number, y0: number, y1: number): number {
  const B = 14
  let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0
  for (let by = y0; by + B <= y1; by += B) for (let bx = a1; bx + B <= b2 - d; bx += B) {
    let p = 0, q = 0
    for (let y = by; y < by + B; y += 2) for (let x = bx; x < bx + B; x += 2) { p += lum[y * w + x]; q += lum[y * w + x + d] }
    n++; sx += p; sy += q; sxx += p * p; syy += q * q; sxy += p * q
  }
  const cov = sxy / n - (sx / n) * (sy / n)
  const vx = sxx / n - (sx / n) ** 2, vy = syy / n - (sy / n) ** 2
  return vx > 0 && vy > 0 ? cov / Math.sqrt(vx * vy) : 0
}

/** Measure a card. null = not a stereo pair (or not sure), leave it alone. */
export async function planStereoCut(input: Buffer): Promise<StereoPlan | null> {
  const { data: px, info } = await sharp(input, { failOn: 'none', limitInputPixels: 500_000_000 })
    .removeAlpha().resize({ width: ANALYSE_W, withoutEnlargement: true }).toColourspace('srgb').raw()
    .toBuffer({ resolveWithObject: true })
  const w = info.width, h = info.height, ch = info.channels
  // a pair of photos is wide; anything squarer is a single picture
  if (w / h < 1.55) return null
  const P = (x: number, y: number, c: number) => px[(y * w + x) * ch + c]

  // the mount's colour: the median of a thin ring round the edge
  const e = Math.max(2, Math.floor(w / 100))
  const ring: number[][] = [[], [], []]
  const take = (x: number, y: number) => { for (let c = 0; c < 3; c++) ring[c].push(P(x, y, c)) }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (y < e || y >= h - e || x < e || x >= w - e) take(x, y)
  }
  const mount = ring.map(median) as [number, number, number]
  const sd = ring.map((v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) })
  const near = new Uint8Array(w * h)
  const lum = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    const r = P(x, y, 0), g = P(x, y, 1), b = P(x, y, 2)
    near[i] = Math.abs(r - mount[0]) + Math.abs(g - mount[1]) + Math.abs(b - mount[2]) < 50 ? 1 : 0
    lum[i] = (r + g + b) / 3
  }

  // outer edges of the pair: walk in until a sustained run of picture
  const y30 = Math.floor(h * 0.3), y70 = Math.floor(h * 0.7)
  const colm = new Float32Array(w)
  for (let x = 0; x < w; x++) { let s = 0; for (let y = y30; y < y70; y++) s += near[y * w + x]; colm[x] = s / (y70 - y30) }
  const run = Math.max(3, Math.floor(w * 0.03))
  const pic = (x: number) => colm[x] < 0.5
  const allPic = (x0: number, x1: number) => { for (let x = x0; x < x1; x++) if (!pic(x)) return false; return true }
  let a1 = -1, b2 = -1
  for (let x = Math.floor(w * 0.01); x < w / 2; x++) if (allPic(x, x + run)) { a1 = x; break }
  for (let x = w - Math.floor(w * 0.01); x > w / 2; x--) if (allPic(x - run, x)) { b2 = x; break }
  if (a1 < 0 || b2 < 0) return null

  // the two photos are near copies: find the shift that lines them up
  const yb0 = Math.floor(h * 0.25), yb1 = Math.floor(h * 0.75)
  let best = 1e9, d = -1
  for (let dd = Math.floor(w * 0.38); dd < Math.floor(w * 0.56); dd++) {
    const x0 = a1, x1 = b2 - dd
    if (x1 - x0 < w * 0.2) continue
    let s = 0, n = 0
    for (let y = yb0; y < yb1; y += 2) for (let x = x0; x < x1; x += 2) { s += Math.abs(lum[y * w + x] - lum[y * w + x + dd]); n++ }
    const sc = s / n
    if (sc < best) { best = sc; d = dd }
  }
  if (d < 0 || best > 40) return null
  // A real pair is the same picture twice, so the two halves move together
  // (correlation well above 0.7 on Santa Fe's six). A plain wide photo
  // shifted half its width does not, so it is left alone.
  if (pairCorrelation(lum, w, a1, b2, d, yb0, yb1) < 0.7) return null
  const b1 = b2 - d, a2 = a1 + d

  // rows of the photo
  const rowm = new Float32Array(h)
  const cx0 = a1 + Math.floor((b1 - a1) / 6), cx1 = b1 - Math.floor((b1 - a1) / 6)
  for (let y = 0; y < h; y++) { let s = 0; for (let x = cx0; x < cx1; x++) s += near[y * w + x]; rowm[y] = s / (cx1 - cx0) }
  const rr = runs(Array.from(rowm, (v) => v < 0.5), Math.floor(h * 0.3))
  if (!rr.length) return null
  let top = rr[0][0], bot = rr[rr.length - 1][1]
  // a grey road can look like a grey mount: also walk in from the card edges
  const rm = new Float32Array(h)
  const wx0 = Math.floor(w * 0.1), wx1 = Math.floor(w * 0.9)
  for (let y = 0; y < h; y++) { let s = 0; for (let x = wx0; x < wx1; x++) s += near[y * w + x]; rm[y] = s / (wx1 - wx0) }
  let yb = h - 1; while (yb > h * 0.6 && rm[yb] > 0.75) yb--
  let yt = 0; while (yt < h * 0.4 && rm[yt] > 0.75) yt++
  bot = Math.max(bot, yb + 1); top = Math.min(top, yt)

  const gap = Math.max(0, a2 - b1)
  const k = Math.min(Math.floor(w * 0.008), Math.floor(gap / 2))
  const s = Math.min(b1 + k, a2)
  const r0 = b2 + k
  if (r0 >= w - 2) return null

  const bands: StereoPlan['bands'] = []
  const rebuild = (Y0: number, Y1: number) => {
    // stay off the card's own worn edge: walk in from the edge past any row
    // that is mostly dark (the edge itself), never more than 3% of the card
    const rowInk = (y: number) => { let t = 0; for (let x = a1; x < b2; x++) t += 1 - near[y * w + x]; return t / (b2 - a1) }
    let eb = h - 1; while (eb > h * 0.97 && rowInk(eb) > 0.25) eb--
    let et = 0; while (et < h * 0.03 && rowInk(et) > 0.25) et++
    let y0 = Math.max(Y0, et + 1), y1 = Math.min(Y1, eb)
    if (y1 - y0 < 6) return
    const bw = b2 - a1, bh = y1 - y0
    const ink = (y: number, x: number) => 1 - near[(y0 + y) * w + a1 + x]
    // lettering rows (inked but not solid), then the columns inked within them
    const trow: number[] = []
    for (let y = 0; y < bh; y++) { let s2 = 0; for (let x = 0; x < bw; x++) s2 += ink(y, x); const f = s2 / bw; if (f > 0.03 && f < 0.6) trow.push(y) }
    if (!trow.length) return
    const colSum = new Float32Array(bw)
    for (const y of trow) for (let x = 0; x < bw; x++) colSum[x] += ink(y, x)
    // a column is lettering if any caption line inks it (a second, shorter
    // line counts too: San Miguel's did not reach 8% of all the rows)
    const cols = Array.from(colSum, (v) => v >= Math.max(2, trow.length * 0.04))
    const cl: [number, number][] = []
    for (const c of runs(cols)) {
      if (cl.length && c[0] - cl[cl.length - 1][1] < w * 0.03) cl[cl.length - 1] = [cl[cl.length - 1][0], c[1]]
      else cl.push(c)
    }
    if (!cl.length) return
    const sumOf = (c: [number, number]) => { let t = 0; for (let x = c[0]; x < c[1]; x++) t += colSum[x]; return t }
    // every real chunk of lettering (a two-line caption can sit in two
    // chunks, San Miguel's did), minus slivers that are just a photo edge
    // a chunk that starts right at the photo's left edge is the photo's own
    // bottom line or shadow, not lettering (Oldest Church, Dec 18)
    const wide = cl.filter((c) => c[1] - c[0] > w * 0.01 && c[0] > w * 0.005)
    if (!wide.length) return
    // and not specks: a chunk must carry at least a tenth of the biggest one's ink
    const most = Math.max(...wide.map(sumOf))
    const real = wide.filter((c) => sumOf(c) >= most * 0.1)
    const big: [number, number] = [real[0][0], real[real.length - 1][1]]
    // a caption already sitting mostly on the kept left half stays as printed
    const cut = s - a1
    let leftInk = 0; for (let x = big[0]; x < Math.min(big[1], Math.max(big[0], cut)); x++) leftInk += colSum[x]
    if (leftInk > 0.5 * sumOf(big)) return
    // rows that carry that lettering
    const rowsOn: boolean[] = []
    for (let y = 0; y < bh; y++) { let t = 0; for (let x = big[0]; x < big[1]; x++) t += ink(y, x); rowsOn.push(t / (big[1] - big[0]) > 0.02) }
    const rr2 = runs(rowsOn)
    if (!rr2.length) return
    const ty0 = y0 + Math.max(0, rr2[0][0] - 3), ty1 = y0 + Math.min(bh, rr2[rr2.length - 1][1] + 3)
    const xs0 = a1 + Math.max(0, big[0] - 3), xs1 = Math.min(w, a1 + big[1] + 3)
    if (xs1 <= s) return
    // the band's own bare-card colour, sampled right there
    const bare: number[][] = [[], [], []]
    for (let y = ty0; y < ty1; y++) for (let x = a1; x < b2; x++) if (near[y * w + x]) for (let c = 0; c < 3; c++) bare[c].push(P(x, y, c))
    const enough = bare[0].length > 50
    const col = (enough ? bare.map(median) : mount) as [number, number, number]
    const grain = Math.min(6, enough ? Math.sqrt(bare[0].reduce((a, v) => a + (v - col[0]) ** 2, 0) / bare[0].length) : sd[0])
    const fx0 = Math.max(0, a1 - 4), fx1 = s
    const room = Math.floor((b1 - a1) * 0.96)
    let pw = xs1 - xs0, ph = ty1 - ty0
    if (pw > room) { ph = Math.max(1, Math.round(ph * room / pw)); pw = room }
    const cx = Math.floor((a1 + b1) / 2)
    bands.push({
      fill: { left: fx0, top: ty0, width: fx1 - fx0, height: ty1 - ty0 }, fillRgb: col, grain,
      piece: { left: xs0, top: ty0, width: xs1 - xs0, height: ty1 - ty0 },
      to: { left: cx - Math.floor(pw / 2), top: ty0 + Math.floor((ty1 - ty0 - ph) / 2), width: pw, height: ph },
    })
  }
  rebuild(2, top - 2)
  rebuild(bot + 2, h - 2)
  return { w, h, s, r0, bands, match: best }
}

/** Apply a plan to the full-size picture. */
export async function applyStereoCut(input: Buffer, plan: StereoPlan): Promise<Buffer> {
  const base = sharp(input, { failOn: 'none', limitInputPixels: 500_000_000 }).removeAlpha().toColourspace('srgb')
  const meta = await base.metadata()
  const W = meta.width!, H = meta.height!
  const f = W / plan.w
  const X = (v: number) => Math.max(0, Math.min(W, Math.round(v * f)))
  const Y = (v: number) => Math.max(0, Math.min(H, Math.round(v * f)))
  const s = X(plan.s), r0 = X(plan.r0)
  const full = await base.png({ compressionLevel: 0 }).toBuffer()
  const left = await sharp(full).extract({ left: 0, top: 0, width: s, height: H }).toBuffer()
  const right = await sharp(full).extract({ left: r0, top: 0, width: W - r0, height: H }).toBuffer()
  const layers: import("sharp").OverlayOptions[] = [{ input: left, left: 0, top: 0 }, { input: right, left: s, top: 0 }]
  for (const b of plan.bands) {
    const fw = X(b.fill.left + b.fill.width) - X(b.fill.left), fh = Y(b.fill.top + b.fill.height) - Y(b.fill.top)
    if (fw > 0 && fh > 0) {
      const raw = Buffer.alloc(fw * fh * 3)
      let seed = 7
      const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
      for (let i = 0; i < fw * fh; i++) {
        // roughly normal grain, like the card's own
        const n = (rnd() + rnd() + rnd() - 1.5) * 2 * b.grain
        for (let c = 0; c < 3; c++) raw[i * 3 + c] = Math.max(0, Math.min(255, Math.round(b.fillRgb[c] + n)))
      }
      layers.push({ input: raw, raw: { width: fw, height: fh, channels: 3 }, left: X(b.fill.left), top: Y(b.fill.top) })
    }
    const pl = X(b.piece.left), pt = Y(b.piece.top)
    const pw = Math.min(W - pl, X(b.piece.left + b.piece.width) - pl), ph = Math.min(H - pt, Y(b.piece.top + b.piece.height) - pt)
    const tw = Math.max(1, X(b.to.left + b.to.width) - X(b.to.left)), th = Math.max(1, Y(b.to.top + b.to.height) - Y(b.to.top))
    if (pw > 0 && ph > 0) {
      const piece = await sharp(full).extract({ left: pl, top: pt, width: pw, height: ph }).resize(tw, th, { fit: 'fill' }).toBuffer()
      layers.push({ input: piece, left: X(b.to.left), top: Y(b.to.top) })
    }
  }
  return sharp({ create: { width: s + (W - r0), height: H, channels: 3, background: '#ffffff' } })
    .composite(layers).png({ compressionLevel: 1 }).toBuffer()
}

/** Cut it if it is a stereo pair; otherwise hand the picture back untouched. */
export async function cutStereoIfPair(input: Buffer): Promise<{ out: Buffer; cut: boolean }> {
  const plan = await planStereoCut(input)
  if (!plan) return { out: input, cut: false }
  return { out: await applyStereoCut(input, plan), cut: true }
}
