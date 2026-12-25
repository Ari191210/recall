// Serves the app and marks handwritten derivations with a model running on this Mac. Nothing leaves the laptop.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { items } from './src/data/index.js'
import { checkLines } from './src/lib/lines.js'
const derivations = items.filter(x => x.type === 'derivations')
const PORT = +(process.env.PORT || 5199), HOST = process.env.HOST || '127.0.0.1'
const MODEL = process.env.MODEL || 'qwen3-vl:8b-instruct', OLLAMA = 'http://127.0.0.1:11434'
const DIST = path.join(import.meta.dirname, 'dist')
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf', '.png':'image/png', '.wasm':'application/wasm', '.mjs':'text/javascript', '.json':'application/json', '.zip':'application/zip' }

async function chat(messages, { format, signal, onText } = {}) {
  const r = await fetch(OLLAMA + '/api/chat', { method: 'POST', signal, body: JSON.stringify({ model: MODEL, messages, format, stream: true, keep_alive: '30m', options: { temperature: 0, num_ctx: 8192, num_predict: 1200 } }) })
  if (!r.ok) throw new Error((await r.text()).slice(0, 200))
  let buf = '', out = ''
  const dec = new TextDecoder()
  for await (const c of r.body) {
    buf += dec.decode(c, { stream: true })
    const ls = buf.split('\n'); buf = ls.pop()
    for (const l of ls) if (l) { const j = JSON.parse(l); if (j.error) throw new Error(j.error); const t = j.message?.content || ''; if (t) { out += t; onText?.(t) } }
  }
  return out
}
const READ = 'Transcribe the handwritten derivation in this photo. Write exactly what is on the page, one written line per output line, in plain text like Kc = [C]^c[D]^d / ([A]^a[B]^b). Copy mistakes exactly as written; never correct, complete or explain anything. Output only the lines.'
const SCHEMA = { type: 'object', required: ['lines', 'missing'], properties: {
  lines: { type: 'array', items: { type: 'object', required: ['n', 'reason', 'ok'], properties: { n: { type: 'integer' }, reason: { type: 'string' }, ok: { type: 'boolean' } } } },
  missing: { type: 'array', items: { type: 'string' } } } }
const checkPrompt = (d, lines, sure) => `You mark a Class 11 CBSE derivation or proof.
QUESTION: ${d.ask}
REFERENCE STEPS (correct):
${d.key.map((k, i) => `R${i + 1}. ${k}`).join('\n')}
STUDENT LINES:
${lines.map((l, i) => `${i + 1}. ${l}${sure[i] === true ? '   [verified]' : ''}`).join('\n')}
lines: one entry for each of lines ${lines.map((_, i) => i + 1).filter(n => sure[n - 1] === null).join(', ') || 'none'}. Give n, a reason of at most 10 words comparing it with the reference, then ok. ok is false only if the line states something false. Swapped words (node and antinode, primary and secondary, sin and cos), wrong signs, factors or fractions are false. A missing subscript, label, average bar or "max" is always ok. Skipped steps, short wording, other notation, a different order or a valid alternative route are ok.
missing: whole reference steps with no trace in the student's work, a few words each. Usually empty.`
// The model sometimes fails a line for notation or for an earlier line's error. Neither is a mistake on this line.
const PEDANTIC = /subscript|notation|\bmean\(|average (sign|bar)|(miss\w*|omit\w*|without|lacks) (the )?['"“]?(max|mean|average|label)|^correct|prior step|previous (line|step)/i
const bare = s => s.replace(/[()\s.]/g, '')
const restated = r => { const m = r.match(/should be (.+?),? not (.+)/i); return m && bare(m[1]) === bare(m[2]) }
const CONFIRM = { type: 'object', required: ['lines'], properties: { lines: { type: 'array', items: { type: 'object', required: ['n', 'why', 'verdict'], properties: { n: { type: 'integer' }, why: { type: 'string' }, verdict: { type: 'string', enum: ['true', 'false'] } } } } } }
const confirmPrompt = (d, lines, xs) => `Reference for "${d.ask}":
${d.key.map(k => '- ' + k).join('\n')}

Judge each statement below by itself. Is it a true statement in this topic?
${xs.map(x => `${x.n}. ${lines[x.n - 1]}`).join('\n')}
For each: n, why (at most 12 words, naming the matching reference step or the exact clash), then verdict. "true" if it agrees with the reference, even in short wording or other notation. "false" if it clashes: a wrong word, sign, factor, power or fraction.`
// The algebra check overrules the model wherever it can decide.
export async function mark(d, lines, signal, onSure) {
  const sure = checkLines(d.key, lines)
  // The algebra answer is ready at once, so it is shown while the model is still reading.
  onSure?.(sure.map((x, i) => x === null ? null : { n: i + 1, ok: x === true, reason: x === true ? '' : x }).filter(Boolean))
  const j = sure.every(x => x !== null) ? { lines: [], missing: [] } : JSON.parse(await chat([{ role: 'user', content: checkPrompt(d, lines, sure) }], { format: SCHEMA, signal }))
  // Second look: each line the model failed is re-asked on its own, away from the other lines' errors.
  const doubt = j.lines.filter(x => !x.ok && sure[x.n - 1] === null && lines[x.n - 1] && !PEDANTIC.test(x.reason) && !restated(x.reason))
  if (doubt.length) {
    const k = JSON.parse(await chat([{ role: 'user', content: confirmPrompt(d, lines, doubt) }], { format: CONFIRM, signal }))
    for (const x of doubt) if (k.lines.find(y => y.n === x.n)?.verdict === 'true') x.ok = true
  }
  const out = lines.map((l, i) => {
    const m = j.lines.find(x => x.n === i + 1 && !x.ok && !PEDANTIC.test(x.reason) && !restated(x.reason))
    if (sure[i] === true) return { n: i + 1, ok: true, reason: '' }
    if (sure[i]) return { n: i + 1, ok: false, reason: sure[i] }
    return { n: i + 1, ok: !m, reason: m?.reason || '' }
  })
  // Algebra errors are certain. Beside one, a line only the model doubts is a "maybe", so the real mistake stays in front.
  const proven = out.some(x => !x.ok && sure[x.n - 1])
  if (proven) for (const x of out) if (!x.ok && !sure[x.n - 1]) { x.ok = true; x.maybe = true }
  const first = out.find(x => !x.ok)
  return { lines: out, missing: j.missing, proven, summary: !first ? 'No mistakes found.' : proven ? `First mistake is on line ${first.n}. ${first.reason}` : `Line ${first.n} looks wrong. ${first.reason}` }
}

const body = req => new Promise((ok, no) => { let n = 0; const b = []; req.on('data', c => { if ((n += c.length) > 12e6) { no(new Error('Photo is too large')); req.destroy() } else b.push(c) }); req.on('end', () => ok(Buffer.concat(b).toString())); req.on('error', no) })
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  try {
    if (url.pathname === '/api/status') {
      let ready = false
      try { const j = await (await fetch(OLLAMA + '/api/tags', { signal: AbortSignal.timeout(1500) })).json(); ready = j.models.some(m => m.name === MODEL) } catch {}
      if (ready && url.searchParams.has('warm')) fetch(OLLAMA + '/api/generate', { method: 'POST', body: JSON.stringify({ model: MODEL, keep_alive: '30m', options: { num_ctx: 8192 } }) }).catch(() => {})
      res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ ready, model: MODEL }))
    }
    if (url.pathname === '/api/mark' && req.method === 'POST') {
      if (!req.headers['content-type']?.startsWith('application/json')) { res.statusCode = 415; return res.end() }
      const { id, image, lines: given } = JSON.parse(await body(req))
      const d = derivations.find(x => x.id === id)
      if (!d) { res.statusCode = 404; return res.end() }
      const ac = new AbortController(); res.on('close', () => ac.abort())
      res.setHeader('content-type', 'application/x-ndjson')
      const send = o => res.write(JSON.stringify(o) + '\n')
      try {
        let lines = given
        if (!lines) {
          const text = await chat([{ role: 'user', content: READ, images: [image] }], { signal: ac.signal, onText: t => send({ t: 'read', v: t }) })
          lines = text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 40)
        }
        send({ t: 'lines', v: lines })
        if (!lines.length) throw new Error('I could not read any writing in that photo.')
        send({ t: 'result', v: await mark(d, lines, ac.signal, v => send({ t: 'sure', v })) })
      } catch (e) { if (!ac.signal.aborted) send({ t: 'error', v: e.message }) }
      return res.end()
    }
    let f = path.join(DIST, path.normalize(decodeURIComponent(url.pathname)))
    if (!f.startsWith(DIST)) { res.statusCode = 403; return res.end() }
    if (url.pathname === '/') f = path.join(DIST, 'index.html')
    const data = await readFile(f)
    res.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(data)
  } catch (e) { if (!res.headersSent) res.statusCode = e.code === 'ENOENT' ? 404 : 500; res.end() }
}).listen(PORT, HOST, () => console.log(`Recall on http://localhost:${PORT}`))
