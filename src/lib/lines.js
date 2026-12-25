// Checks the algebra in written lines exactly, so the AI model never has the last word on it.
import { normalise, parse, same, diagnose } from './expr.js'
const FNS = new Set(['cosec', 'sqrt', 'log', 'sin', 'cos', 'tan', 'cot', 'sec', 'abs', 'ln', 'pi'])
const GREEK = /^(alpha|beta|gamma|delta|epsilon|eta|theta|lambda|mu|nu|rho|sigma|tau|phi|omega)$/
const clean = s => normalise(s).replace(/\s+[xX]\s+/g, ' * ').replace(/\s+/g, ' ').trim()
const words = s => s.match(/\[[^\]]+\]|[A-Za-z][A-Za-z0-9_]*/g) || []
const clauses = line => clean(line).split(/,|;|:|\bso\b|\band\b|\bor\b|\bwith\b|\bif\b|\bthen\b|\bas\b|\busing\b|=>/i).map(s => s.trim()).filter(s => s.includes('=') && !/[≈~<>∫∑→⇌±∝•]|constant|\.\.\./.test(s)).map(s => s.split('=').map(x => x.trim()))
const name = l => /^(\[[^\]]+\]|[A-Za-z][A-Za-z0-9_]*)$/.test(l)

function symbols(all) {
  const known = new Set()
  for (const c of all) c.forEach((p, i) => { if (name(p) && p[0] !== '[' && p.length <= 6 && (!i || /^[A-Z][a-z0-9_]+$/.test(p))) known.add(p) })
  return known
}
function read(expr, known, alias) {
  if (alias.a) expr = expr.replace(/\[[^\]]+\]|[A-Za-z][A-Za-z0-9_]*/g, w => w[0] === '[' || known.has(w) || GREEK.test(w) || FNS.has(w.toLowerCase()) || w.length > 3 ? w : w.replace(/a/g, 'alpha'))
  const vars = new Set()
  for (const w of words(expr)) {
    if (w[0] === '[' || known.has(w) || GREEK.test(w)) { vars.add(alias[w] || w); continue }
    if (FNS.has(w.toLowerCase())) continue
    if (/^[a-z]{4,}$/i.test(w.replace(/alpha|beta|gamma|delta|theta|lambda|omega|rho|sigma|tau|phi|eta|mu|nu|sin|cos|tan|log|ln/g, ''))) return null // an English word
    for (const s of w.match(/alpha|beta|gamma|theta|lambda|omega|rho|sigma|eta|sin|cos|tan|ln|log|d?[A-Za-z]\d*/g) || []) if (!FNS.has(s) && s !== 'e') vars.add(alias[s] || s)
  }
  if (!vars.size) return null
  const v = [...vars].sort(), fs = []
  for (const x of new Set([expr, under(expr)])) try { fs.push(parse(x, v, alias)) } catch {}
  return fs.length ? { fs, v, k: v.join() } : null
}
// On paper "x / c(1-a)" is a fraction bar over everything that follows. Keep both readings; a line is wrong only if every reading is.
function under(s) {
  const i = s.lastIndexOf('/'); if (i < 0 || /^\s*2\b/.test(s.slice(i + 1))) return s
  let j = i + 1, depth = 0
  for (; j < s.length; j++) { const c = s[j]; if (c === '(' || c === '[') depth++; else if (c === ')' || c === ']') { if (!depth) break; depth-- } else if (!depth && (c === '+' || (c === '-' && !/\^\s*$/.test(s.slice(0, j))))) break }
  return s.slice(0, i + 1) + '(' + s.slice(i + 1, j) + ')' + s.slice(j)
}
const equal = (a, b) => a.fs.some(f => b.fs.some(g => same(f, g, a.v)))

// Returns, per line, true (matches the reference), a message (certainly wrong) or null (cannot tell).
export function checkLines(key, lines) {
  const K = key.map(clauses), L = lines.map(clauses), known = symbols([...K.flat(), ...L.flat()])
  const alias = key.some(k => /α/.test(k)) && !key.some(k => /(^|[^A-Za-z\[])a([^A-Za-z]|$)/.test(k)) ? { a: 'alpha' } : {}
  const table = cs => cs.flatMap(c => name(c[0]) ? c.slice(1).map(x => ({ l: c[0], e: read(x, known, alias) })).filter(x => x.e) : [])
  const ref = K.flatMap(table), seen = []
  return L.map((cs, i) => {
    let verdict = null
    for (const { l, e } of table(cs)) {
      const r = ref.filter(x => x.l === l && x.e.k === e.k)
      if (r.some(x => equal(x.e, e))) { verdict ??= true; seen.push({ l, e, i }); continue }
      const before = seen.find(x => x.l === l && x.e.k === e.k && !equal(x.e, e))
      if (before) verdict = before.i === i ? `The two expressions on this line are not equal.` : `This does not follow from line ${before.i + 1}. The two sides use the same quantities but are not equal. ${diagnose(e.fs[0], { vars: e.v }, before.e.fs[0])}`
      else if (r.length) verdict = diagnose(e.fs[0], { vars: e.v }, r.at(-1).e.fs[0])
      seen.push({ l, e, i })
    }
    return verdict
  })
}
