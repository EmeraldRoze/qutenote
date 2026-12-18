// The content check that replaced her swipe deck (Emerald, Dec 18: "show
// what you can find as long as it doesn't violate content policy").
//
// OpenAI's moderation endpoint is free. It reads the picture (sexual,
// violence, self-harm) and the archive's own title (all categories,
// including hate, which it can only judge in words). Anything flagged is
// rejected. If the check cannot run at all, the print is NOT published:
// it waits and is tried again on the next pass.

export type Verdict = { ok: true } | { ok: false; why: string } | { ok: null; why: string }

export async function checkPrint(title: string, imageUrl: string): Promise<Verdict> {
  const key = process.env.OPENAI_API_KEY
  if (!key) return { ok: null, why: 'OPENAI_API_KEY is not set' }
  try {
    const r = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'omni-moderation-latest',
        input: [
          { type: 'text', text: title.slice(0, 2000) },
          { type: 'image_url', image_url: { url: imageUrl } },
        ],
      }),
      signal: AbortSignal.timeout(60_000),
    })
    if (!r.ok) return { ok: null, why: `moderation HTTP ${r.status}` }
    const j: any = await r.json()
    const res = j?.results?.[0]
    if (!res) return { ok: null, why: 'no moderation result' }
    if (res.flagged) {
      const cats = Object.entries(res.categories ?? {}).filter(([, v]) => v).map(([k]) => k)
      return { ok: false, why: cats.join(', ') || 'flagged' }
    }
    return { ok: true }
  } catch (e: any) {
    return { ok: null, why: e?.message ?? 'moderation failed' }
  }
}
