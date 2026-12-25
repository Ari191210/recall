// Checks a typed formula by evaluating it at random points, so any equivalent form passes. No AI, no network.
const FN = { cosec: x => 1 / Math.sin(x), sqrt: Math.sqrt, log: Math.log10, sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: x => 1 / Math.tan(x), sec: x => 1 / Math.cos(x), abs: Math.abs, ln: Math.log }
const TRIG = ['cosec', 'sin', 'cos', 'tan', 'cot', 'sec']
const GREEK = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', η: 'eta', θ: 'theta', λ: 'lambda', μ: 'mu', µ: 'mu', ν: 'nu', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ω: 'omega' }
const SUP = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-' }
const SUB = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4' }

export function normalise(s) {
  s = s.replace(/[₀-₄]/g, c => SUB[c])
  s = s.replace(/\[[^\]]*\]/g, m => m.replace(/[⁰¹²³⁴-⁹⁺⁻]/g, c => SUP[c]).replace(/[−–]/g, '-').replace(/[\s^]/g, ''))
  s = s.replace(/[⁰¹²³⁴-⁹⁺⁻]+/g, m => '^(' + [...m].map(c => SUP[c]).join('') + ')')
  return s.replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/[Δ∆]/g, 'd')
    .replace(/[αβγδεηθλμµνπρστφω]/g, c => GREEK[c]).replace(/√/g, 'sqrt').replace(/½/g, '(1/2)').replace(/[°⊖]/g, '0')
}

function splitWord(w, vars) {
  if (FN[w.toLowerCase()]) return [{ t: 'fn', v: w.toLowerCase() }]
  const names = [...vars].filter(v => v[0] !== '[').sort((a, b) => b.length - a.length)
  const out = []
  while (w) {
    let hit = names.find(n => w.startsWith(n))
    // "sintheta" is sin(theta) even when s is a symbol in the formula.
    const fn = Object.keys(FN).find(n => w.toLowerCase().startsWith(n))
    if (fn && (!hit || hit.length < fn.length)) { out.push({ t: 'fn', v: fn }); w = w.slice(fn.length); continue }
    if (w.startsWith('pi') && (!hit || hit.length < 2)) { out.push({ t: 'num', v: Math.PI }); w = w.slice(2); continue }
    if (!hit) {
      const ci = names.filter(n => w.toLowerCase().startsWith(n.toLowerCase()))
      if (ci.length && ci.filter(n => n.length === ci[0].length).length === 1) hit = ci[0]
    }
    if (hit) { out.push({ t: 'var', v: hit }); w = w.slice(hit.length); continue }
    if (w[0] === 'e') { out.push({ t: 'num', v: Math.E }); w = w.slice(1); continue }
    const n = w.match(/^\d+/)
    if (n) { out.push({ t: 'num', v: +n[0] }); w = w.slice(n[0].length); continue }
    throw new Error(`I don't know the symbol “${w}”. Use: ${vars.join(', ')}`)
  }
  return out
}

function lex(src, vars, alias) {
  const out = []
  let s = src, gap = false
  while (s) {
    let m
    if ((m = s.match(/^\s+/))) { s = s.slice(m[0].length); gap = true; continue }
    const from = out.length
    if ((m = s.match(/^\[[^\]]+\]/))) {
      const v = alias[m[0]] || m[0]
      const hit = vars.find(x => x === v) || vars.find(x => x.toLowerCase() === v.toLowerCase())
      if (!hit) throw new Error(`${m[0]} isn't in this formula. Use: ${vars.join(', ')}`)
      out.push({ t: 'var', v: hit })
    } else if ((m = s.match(/^(\d+\.?\d*|\.\d+)/))) out.push({ t: 'num', v: +m[0] })
    else if ((m = s.match(/^[A-Za-z][A-Za-z0-9_]*/))) out.push(...splitWord(alias[m[0]] || m[0], vars))
    else if ((m = s.match(/^[-+*/^()]/))) out.push({ t: m[0] })
    else throw new Error(`I can't read “${s[0]}”`)
    if (out[from]) out[from].gap = gap
    gap = false; s = s.slice(m[0].length)
  }
  return out
}

export function parse(input, vars, alias = {}) {
  let src = normalise(input)
  if (src.includes('=')) src = src.slice(src.lastIndexOf('=') + 1)
  if (!src.trim()) throw new Error('Type the right-hand side first')
  const k = lex(src, vars, alias)
  let i = 0
  const at = t => k[i]?.t === t
  const starts = () => ['num', 'var', 'fn', '('].includes(k[i]?.t)
  function sum() {
    let a = term()
    while (at('+') || at('-')) { const o = k[i++].t, l = a, r = term(); a = o === '+' ? e => l(e) + r(e) : e => l(e) - r(e) }
    return a
  }
  function term() {
    const from = i
    let a = unary()
    for (;;) {
      if (at('*') || at('/')) { const plain = k.slice(from, i).every(x => !['var', 'fn'].includes(x.t)), o = k[i++].t, l = a, r = o === '/' ? divisor(plain) : unary(); a = o === '*' ? e => l(e) * r(e) : e => l(e) / r(e) }
      else if (starts()) { const l = a, r = unary(); a = e => l(e) * r(e) }
      else return a
    }
  }
  // "x/RT" is x/(RT) and "x/2g" is x/(2g), but "1/2 m v" is a half times mv.
  function divisor(plain) {
    const v = at('var') || (at('num') && !plain)
    let a = unary()
    while (v && at('var') && !k[i].gap) { const l = a, r = power(); a = e => l(e) * r(e) }
    return a
  }
  function unary() {
    if (at('-')) { i++; const a = unary(); return e => -a(e) }
    if (at('+')) { i++; return unary() }
    return power()
  }
  // Unbracketed argument: "sin 2x cos y" stops at cos; "log [A]/[B]" keeps the fraction.
  function argument(tight) {
    let a = power()
    for (;;) {
      if (tight && k[i]?.gap && k[i - 1].t !== 'num') return a
      if (['num', 'var', '('].includes(k[i]?.t)) { const l = a, r = power(); a = e => l(e) * r(e) }
      else if (!tight && (at('*') || at('/'))) { const o = k[i++].t, l = a, r = o === '/' ? divisor() : power(); a = o === '*' ? e => l(e) * r(e) : e => l(e) / r(e) }
      else return a
    }
  }
  function power() {
    const a = atom()
    if (at('^')) { i++; const b = unary(); return e => Math.pow(a(e), b(e)) }
    return a
  }
  function atom() {
    const c = k[i++]
    if (!c) throw new Error('The formula stops halfway')
    if (c.t === 'num') return () => c.v
    if (c.t === 'var') return e => e[c.v]
    if (c.t === '(') { const a = sum(); if (!at(')')) throw new Error('A bracket is not closed'); i++; return a }
    if (c.t === 'fn') {
      let pw = null
      if (at('^')) { i++; pw = at('-') ? unary() : atom() } // sin^2 x
      const a = at('(') ? atom() : argument(TRIG.includes(c.v) || c.v === 'sqrt')
      return e => { const y = FN[c.v](a(e)); return pw ? Math.pow(y, pw(e)) : y }
    }
    throw new Error(`Unexpected “${c.t}”`)
  }
  const f = sum()
  if (i < k.length) throw new Error(`Unexpected “${k[i].t}”`)
  return f
}

const POINTS = [0.137, 0.731, 0.419, 0.883, 0.291, 0.607, 0.053, 0.967, 0.349, 0.521, 0.193, 0.811]
export function same(f, g, vars) {
  let good = 0
  for (let p = 0; p < POINTS.length; p++) {
    const env = {}
    vars.forEach((v, j) => { env[v] = 0.6 + 2 * ((POINTS[p] * (j + 1) * 7.13 + p * 0.317) % 1) })
    const a = f(env), b = g(env)
    if (!Number.isFinite(a) && !Number.isFinite(b)) continue
    if (!(Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b)))) return false
    good++
  }
  return good >= 2
}

export function checkFormula(card, typed) {
  let f
  try { f = parse(typed, card.vars, card.alias) } catch (e) { return { status: 'unreadable', msg: e.message } }
  if (same(f, parse(card.answer, card.vars, card.alias), card.vars)) return { status: 'right', msg: 'Correct.' }
  for (const [bad, why] of card.traps || [])
    if (same(f, parse(bad, card.vars, card.alias), card.vars)) return { status: 'wrong', msg: why }
  return { status: 'wrong', msg: diagnose(f, card) }
}

// No known trap matched: find which single quantity the answer gets wrong.
export function diagnose(f, card, g = parse(card.answer, card.vars, card.alias)) {
  if (same(e => -f(e), g, card.vars)) return 'Only the sign is wrong.'
  if (same(e => 1 / f(e), g, card.vars)) return 'It is upside down: numerator and denominator are swapped.'
  for (const v of card.vars) for (const [p, w] of [[1, v], [2, v + '²'], [0.5, '√' + v]]) {
    if (same(f, e => g(e) * e[v] ** p, card.vars)) return `You have an extra factor of ${w}.`
    if (same(f, e => g(e) / e[v] ** p, card.vars)) return `A factor of ${w} is missing.`
  }
  const env = Object.fromEntries(card.vars.map((v, j) => [v, 1.3 + 0.17 * j]))
  const ratio = f(env) / g(env)
  const base = { ...env }
  const off = card.vars.filter(v => {
    const e2 = { ...base, [v]: base[v] * 1.37 }
    return Math.abs(f(e2) / g(e2) - ratio) > 1e-6 * Math.abs(ratio)
  })
  if (!off.length) return 'The variables are right but a constant number in front is wrong.'
  if (off.length < card.vars.length) return `Check how ${off.join(' and ')} enter${off.length === 1 ? 's' : ''}. The rest behaves correctly.`
  return 'The structure is off. Start again from the definition.'
}

export function checkNumber(q, typed) {
  const s = normalise(typed).replace(/\s/g, '').replace(/\*10\^\(?([-+]?\d+)\)?/, 'e$1').replace(/^10\^\(?([-+]?\d+)\)?$/, '1e$1')
  const m = s.match(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i)
  if (!m) return { status: 'unreadable', msg: 'Type a number, like 0.34 or 1.2e-3' }
  const v = +m[0], tol = q.tol ?? 0.03
  const near = (x, t) => Math.abs(v - x) <= Math.max(Math.abs(x) * t, q.abs ?? 0)
  if (near(q.answer, tol)) return { status: 'right', msg: 'Correct.' }
  for (const [bad, why] of q.traps || []) if (near(bad, tol)) return { status: 'wrong', msg: why }
  if (near(-q.answer, tol)) return { status: 'wrong', msg: 'Right size, wrong sign.' }
  const p = Math.log10(Math.abs(v / q.answer))
  if (v * q.answer > 0 && Math.abs(p) > 0.5 && Math.abs(p - Math.round(p)) < 0.012) return { status: 'wrong', msg: `Right digits, but off by a factor of 10^${Math.round(p)}. Check units and powers of ten.` }
  return { status: 'wrong', msg: v > q.answer ? 'Too high. Recheck your setup.' : 'Too low. Recheck your setup.' }
}

const tidy = s => s.toLowerCase().replace(/[−–]/g, '-').replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[.\s]+/g, ' ').trim()
export function checkText(q, typed) {
  if (!typed.trim()) return { status: 'unreadable', msg: 'Type an answer first' }
  const t = tidy(typed)
  if (q.accept.some(a => tidy(a) === t || tidy(a).replace(/[ -]/g, '') === t.replace(/[ -]/g, ''))) return { status: 'right', msg: q.why || 'Correct.' }
  for (const [bad, why] of q.traps || []) if (tidy(bad) === t) return { status: 'wrong', msg: why }
  return { status: 'wrong', msg: q.hint || 'Not that. Try again.' }
}
// Program output: names the first line that differs. Case and spaces inside a line matter in Python.
export function checkOutput(q, typed) {
  const f = s => s.replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').replace(/^\n+|\n+$/g, '').split('\n')
  if (!typed.trim()) return { status: 'unreadable', msg: 'Type the output first' }
  const a = f(typed), b = f(q.answer)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === b[i]) continue
    if (a[i] === undefined) return { status: 'wrong', msg: `It prints ${b.length} lines; you gave ${a.length}.` }
    if (b[i] === undefined) return { status: 'wrong', msg: `Nothing is printed after line ${b.length}.` }
    if (a[i].replace(/\s/g, '') === b[i].replace(/\s/g, '')) return { status: 'wrong', msg: `Line ${i + 1}: only the spacing is wrong.` }
    if (a[i].replace(/['"]/g, '') === b[i].replace(/['"]/g, '')) return { status: 'wrong', msg: `Line ${i + 1}: check the quotes. print() of a string shows none, but strings inside a list keep them.` }
    return { status: 'wrong', msg: `Line ${i + 1} is wrong. ${q.why || 'Trace it one step at a time.'}` }
  }
  return { status: 'right', msg: 'Correct.' }
}
