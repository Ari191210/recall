// Every reference derivation must pass its own check; planted algebra errors must be caught.
import { items } from '../src/data/index.js'
import { checkLines } from '../src/lib/lines.js'
let bad = 0, sure = 0, tot = 0
for (const d of items.filter(x => x.type === 'derivations')) {
  const r = checkLines(d.key, d.key); tot += r.length; sure += r.filter(x => x === true).length
  r.forEach((x, i) => { if (typeof x === 'string') { bad++; console.log('FALSE ALARM', d.id, d.key[i], x) } })
}
const by = id => items.find(x => x.id === id).key
for (const [id, lines, n] of [
  ['chem6:d-ostwald', ['Hx + H2O ⇌ H3O+ + X-', 'at eqm: c(1-a)  ca  ca', 'Ka = ca x ca / c(1-a)', 'Ka = c²α² / (1-a)'], 4],
  ['chem6:d-ostwald', ['Ka = (cα)(cα)/(c(1-α))', 'Ka = cα²/(1-α)', 'α = √(c/Ka)'], 3],
  ['chem6:d-dgk', ['ΔG = ΔG° + RT ln Q', '0 = ΔG° + RT ln K', 'ΔG° = RT ln K'], 3],
  ['chem6:d-ostwald', ['Ka = ca x ca / c(1-a)', 'Ka = ca² / (1-a)', 'a = sqrt(Ka/c)'], 0],
  ['phy13:d-pend', ['ω = sqrt(g/L)', 'T = 2π sqrt(g/L)'], 2],
  ['phy12:d-T', ['v_rms = sqrt(3RT/M)'], 0],
]) { const r = checkLines(by(id), lines), f = r.findIndex(x => typeof x === 'string') + 1; if (f !== n) { bad++; console.log('MISSED', id, r) } }
console.log(`${tot} reference lines, ${sure} verified by algebra, ${bad} problems`); process.exit(bad ? 1 : 0)
