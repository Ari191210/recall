import katex from 'katex'
import { chapters } from '../src/data/index.js'
const cs = Object.values(chapters), formulas = cs.flatMap(c => c.formulas), questions = cs.flatMap(c => c.questions)
import { checkFormula, checkNumber, checkOutput, checkText, same, parse } from '../src/lib/expr.js'
let bad = 0, n = 0
const t = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL', msg) } }
for (const c of formulas) {
  t(checkFormula(c, c.answer).status === 'right', c.id + ' own answer')
  for (const [x, why] of c.traps || []) { const r = checkFormula(c, x); t(r.status === 'wrong' && r.msg === why, `${c.id} trap ${x} -> ${r.status} ${r.msg}`) }
}
const F = id => formulas.find(f => f.id === 'chem6:' + id)
const typed = [['f-kpkc','Kp = Kc(RT)^Δn'],['f-kpkc','Kc × (R T)^dn'],['f-khalf','K^(1/2)'],['f-khalf','√K'],['f-dgk','-2.302585093 RT log K'],['f-hh','pKa + log [A-]/[HA]'],['f-hh','pKa - log([acid]/[salt])'],['f-ka','cα²/(1-α)'],['f-kw','[H₃O⁺][OH⁻]'],['f-ph','-log[H+]'],['f-salt','7 + ½(pKa - pKb)'],['f-ksp12','(2S)^2 S'],['f-ksp12','4S³'],['f-dg','ΔG° + RT ln Q'],['f-kc','[C]^c[D]^d/([A]^a[B]^b)'],['f-kdg','e^(-ΔG°/RT)'],['f-kpcaco3','pCO2'],['f-ksum','K1K2']]
for (const [id, s] of typed) { const r = checkFormula(F(id), s); t(r.status === 'right', `${id} "${s}" -> ${r.status} ${r.msg}`) }
for (const s of ['', '(K', 'zz', 'K+']) t(checkFormula(F('f-kn'), s).status === 'unreadable', 'garbage ' + s)
for (const q of questions) {
  if (['text', 'output', 'code'].includes(q.kind)) { t(q.kind === 'text' ? checkText(q, q.accept[0]).status === 'right' : q.kind === 'output' ? checkOutput(q, q.answer).status === 'right' : q.tests.length > 1 && q.solution, q.id); continue }
  if (q.kind === 'choice') { t(q.opts[q.answer] && q.why, q.id); continue }
  t(Number.isFinite(q.answer) && checkNumber(q, q.answer.toPrecision(q.tol < 0.01 ? 12 : 3)).status === 'right', q.id + ' ' + q.answer)
  for (const [x, why] of q.traps || []) { const r = checkNumber(q, x.toPrecision(12)); t(r.msg === why, `${q.id} trap ${x} -> ${r.msg}`) }
  if (process.argv[2] === q.ch) console.log(q.id.padEnd(16), q.answer.toPrecision(4), q.unit)
}
t(checkNumber(questions.find(q => q.id === 'chem6:q-vin'), '2.0×10⁻⁴').status === 'right', 'sci notation')
const ids = [...formulas, ...questions, ...cs.flatMap(c => c.derivations)]
t(new Set(ids.map(x => x.id)).size === ids.length, 'duplicate ids ' + ids.map(x => x.id).filter((x, i, a) => a.indexOf(x) !== i))
for (const x of ids) t(x.tn, 'unknown topic ' + x.id + ' ' + x.topic)
for (const f of formulas) { try { katex.renderToString(f.lhs + '=' + f.tex, { throwOnError: true, strict: false }) } catch (e) { t(false, f.id + ' tex ' + e.message) } }
const eq = [['sin2theta','2 sinθ cosθ',['theta']],['sin^2 x + cos²x','1',['x']],['u²sin²θ/2g','u^2*(sin(theta))^2/(2*g)',['u','theta','g']],['2π√(l/g)','2*pi*sqrt(l/g)',['l','g']],['sin x cos y + cos x sin y','sin(x+y)',['x','y']],['u sinθ t - ½gt²','u*sin(theta)*t-0.5*g*t^2',['u','theta','t','g']],['tan(x)','sinx/cosx',['x']],['1/2 m v^2','m*v^2/2',['m','v']],['4πr²','4*pi*r^2',['r']],['μmgcosθ','mu*m*g*cos(theta)',['mu','m','g','theta']]]
for (const [a, b, v] of eq) t(same(parse(a, v), parse(b, v), v), `${a} == ${b}`)
t(!same(parse('sin2theta', ['theta']), parse('2 sin theta', ['theta']), ['theta']), 'sin2θ is not 2sinθ')
t(checkOutput({ answer: "['a', 'b']\n3" }, "['a', 'b']\n3\n").status === 'right' && checkOutput({ answer: "['a']" }, '[a]').msg.includes('quotes'), 'output check')
const t0 = performance.now(); for (let i = 0; i < 1000; i++) checkFormula(F('f-hh'), 'pKa + log([acid]/[salt])')
console.log(`${n - bad}/${n} passed; ${((performance.now() - t0) / 1000).toFixed(3)} ms per check`); process.exit(bad ? 1 : 0)
