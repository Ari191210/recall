// Recalculates every number in the three fully drilled chapters from the data in its question, without using the stored answer.
// Equilibria are solved exactly, so someone who does not approximate must still be marked right.
import { chapters } from '../src/data/index.js'
import { checkNumber } from '../src/lib/expr.js'
const { log10, sqrt, cbrt, PI } = Math
const solve = (f, lo, hi) => { const s = Math.sign(f(lo)); for (let i = 0; i < 300; i++) { const m = (lo + hi) / 2; Math.sign(f(m)) === s ? lo = m : hi = m } return (lo + hi) / 2 }
const weak = (K, c, H = 0) => solve(x => x * (H + x) - K * (c - x), 0, c) // ions from a weak acid or base, H already there
const p = x => -log10(x), base = oh => 14 + log10(oh), ten = x => 10 ** x, Kw = 1e-14, N = 6e23
const M = f => { const A = { H: 1, C: 12, N: 14, O: 16, Na: 23, S: 32, Cu: 64, Ca: 40, Cl: 35.5, Mn: 55, Al: 27, Fe: 56, Ag: 108, Zn: 65 }; return [...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((a, [, e, k]) => a + A[e] * (k || 1), 0) }
const sf = s => { s = s.replace(/,/g, ''); const d = s.includes('.'); s = s.replace('.', '').replace(/^0+/, ''); return (d ? s : s.replace(/0+$/, '')).length }
const run = (a, b, na, nb) => Math.min(a / na, b / nb) // extent of reaction
const ester = 0.6, lead = 11.3
const dim = { force: [1, 1, -2], energy: [1, 2, -2], power: [1, 2, -3], pressure: [1, -1, -2], density: [1, -3, 0] }
const Q = {
  chem1: {
    sf: sf('500.0'), cl: 0.75 * 35 + 0.25 * 37, atoms: 52 / 4 * N, mass: M('C6H12O6'), fe: 100 * 46 / M('Na2SO4'), co2: 16 / M('CH4') * 2 * M('H2O'), lim: run(28 / 28, 3 / 2, 1, 3) * 2 * M('NH3'), naoh: 4 / M('NaOH') / 0.25, mol: 1 / ((1080 - 180) / 1000),
    'ncert-1a': M('H2O'), 'ncert-1b': M('CO2'), 'ncert-1c': M('CH4'), 'ncert-2b': 3200 / M('Na2SO4'), 'ncert-2c': 6400 / M('Na2SO4'), 'ncert-4a': 44, 'ncert-4b': run(1, 16 / 32, 1, 1) * 44, 'ncert-4c': run(2, 16 / 32, 1, 1) * 44, 'ncert-5': 0.5 * 0.4 * M('CH3COONa'), 'ncert-6': 1400 * 0.63 / M('HNO3'), 'ncert-7': 100 * 64 / M('CuSO4'),
    'ncert-10a': 3 * 2, 'ncert-10b': 3 * 6, 'ncert-10c': 3 * N, 'ncert-11': 34.2 / M('C12H22O11') / 2, 'ncert-12': 2.5 * 0.25 * M('CH4O') / 800 * 1000, 'ncert-13': 1 * 10 / 1e-4, 'ncert-17a': 15 / 1e6 * 100, 'ncert-17b': 15 / 120 / (1e6 / 1000),
    'ncert-19a': sf('0.0025'), 'ncert-19b': sf('208'), 'ncert-19c': sf('5005'), 'ncert-19d': sf('126,000'), 'ncert-19f': sf('2.0034'), 'ncert-20a': +(34.216).toPrecision(3), 'ncert-20b': +(10.4107).toPrecision(3), 'ncert-20c': +(0.04597).toPrecision(3), 'ncert-20d': +(2808).toPrecision(3),
    'ncert-21b': 1e3 / 1e-3, 'ncert-21c': 1e3 / 1e-12, 'ncert-21d': 1e-3 / 1e3, 'ncert-21e': 1e-3 / 1e-9, 'ncert-21f': 1 / 1000, 'ncert-22': 3e8 * 2e-9, 'ncert-24a': run(2800 / 28, 1000 / 2, 1, 3) * 2 * 17, 'ncert-24c': 1000 - run(2800 / 28, 1000 / 2, 1, 3) * 3 * 2, 'ncert-26': run(10, 5, 2, 1) * 2, 'ncert-27a': 28.7e-12, 'ncert-27b': 15.15e-12, 'ncert-27c': 25365 / 1e6,
    'ncert-29': 55.5 * 0.04 / 0.96, 'ncert-30': 12 / N, 'ncert-31a': Math.min(sf('0.02856'), sf('298.15'), sf('0.112'), sf('0.5785')), 'ncert-31b': sf('5.364'), 'ncert-31c': sf((0.0125 + 0.7864 + 0.0215).toFixed(4)), 'ncert-32': 0.2 * 10 + 0.8 * 11, 'ncert-33a': 52 * N, 'ncert-33b': 52 / 4, 'ncert-34b': 13 / (11.2 / 22.4), 'ncert-35': 0.04 * 0.5 / 2 * M('CaCO3'), 'ncert-36': 8.7 / M('MnO2') * 4 * 36.5,
    mm1: 9 / 18, mm2: 0.25 * 44, mm3: 4.4 / 44 * N, mm4: 3e23 / N * 32, mm5: 49 / M('H2SO4') * 4, mm6: 5.3 / M('Na2CO3') * 2, mm7: 10 / M('CaCO3') * 48, mm8: 0.1 * 4 * N,
    lr1: run(4 / 2, 16 / 32, 2, 1) * 2 * 18, lr2: 4 - run(4 / 2, 16 / 32, 2, 1) * 2 * 2, lr3: run(6.5 / 65, 0.1, 1, 2), lr5: run(5.4 / 27, 8 / M('Fe2O3'), 2, 1) * 2 * 56, lr6: 5.4 - run(5.4 / 27, 8 / M('Fe2O3'), 2, 1) * 2 * 27, lr7: run(5 / 100, 0.05, 1, 2) * 44, lr8: run(1.7 / M('AgNO3'), 1.17 / M('NaCl'), 1, 1) * M('AgCl'),
  },
  phy1: {
    conv: 36000 / 3600, dens: lead * 1e-3 / 1e-6, sf1: sf('0.007'), sf2: sf('2.64'), sf3: sf('0.2370'), add: +(436.32 + 227.2 + 0.301).toFixed(1), err: 5 + 2, err2: 3 * 1 + 2 * 3 + 4 / 2 + 2,
    'ncert-1a': 0.01 ** 3, 'ncert-1b': 2 * 3.14 * 20 * (20 + 100), 'ncert-1c': 18000 / 3600, 'ncert-2a': 1000 * 100 ** 2, 'ncert-2b': 1 / 9.5e15, 'ncert-2c': 3 / 1000 * 3600 ** 2, 'ncert-2d': 6.67e-11 * 100 ** 3 / 1000, 'ncert-5': 8 * 60 + 20, 'ncert-7': 3.5 / 100, 'ncert-9': sqrt(1.28 / 2e-4), 'ncert-10d': sf('6.320'), 'ncert-10e': sf('6.032'), 'ncert-10f': sf('0.0006032'),
    'ncert-11a': 4 * 2 * 0.025, 'ncert-11b': 2 * (4 * 2 + 4 * 0.025 + 2 * 0.025), 'ncert-11c': Math.min(sf('4.234'), sf('1.005'), sf('2.01')), 'ncert-12a': +(2.3 + 0.02015 + 0.02017).toFixed(1), 'ncert-12b': +(20.17 - 20.15).toFixed(2), 'ncert-14': 4 / 3 * PI * 0.5e-10 ** 3 * N, 'ncert-15': 2.24e-2 / 3.2e-7, 'ncert-17a': 2e30 / (4 / 3 * PI * 7e8 ** 3),
    u1: 72000 / 3600, u2: 15 * 3600 / 1000, u3: 1000 * 100, u4: 1000 * 100 ** 2, u5: 2 * 100 ** 2, u6: 500 * 0.01 ** 3, u7: 800 * 1000 / 100 ** 3, u8: 1000 * 100 / 100 ** 2,
    d7: dim.power[2], d8: dim.pressure[1], d9: dim.density[1], a1: 1 / -2, a2: -(1 / -2), a3: -2 / -1, a4: 1 - 2, a5: 10 * (1 / 0.1) * (1 / 0.1) ** 2 * (1 / 2) ** -2,
  },
  chem6: {
    so3: 2 ** 2 / (0.5 ** 2 * 0.8), khalf: 64 ** -0.5, hi: solve(x => 0.4 ** 2 / x ** 2 - 64, 1e-6, 1), kp: 0.02 * (0.08 * 500) ** -1, kp2: 1.6 * (0.08 * 1000) ** -1, ch: 1.2 - solve(x => x * x - 0.04 * (1.2 - x), 0, 1.2), n2: 0.4 ** 2 / (0.1 * 0.2 ** 3), dg: ten(-11.4 / 5.7), soft: p(4e-3), vin: ten(-3.7), ace: weak(2e-5, 0.05) / 0.05, koh: base(0.561 / 56.1 / 0.2), kbconj: Kw / 5e-4, saltph: 7 + (4.8 - 4.6) / 2, buf: 4.76 + log10(0.5 / 0.2), bufb: 14 - (4.75 + log10(0.2 / 0.1)), ag: solve(s => (2 * s) ** 2 * s - 1.08e-13, 0, 1), common: solve(s => s * (0.1 + s) - 1.8e-10, 0, 1),
    'kk-1': 1 / 4e-3, 'kk-2': 0.25 ** -1, 'kk-3': 0.25 ** 0.5, 'kk-4': 0.2 ** 2, 'kk-5': 16 ** -0.5, 'kk-6': 5 ** -2, 'kk-7': 2 ** 3, 'kk-8': 27 ** (1 / 3), 'kk-9': 4 * 0.5, 'kk-10': 4e-4 ** -0.5, 'kk-11': 6 * 2 ** -1, 'kk-12': 5 ** -2, 'kk-13': 0.3 ** 2, 'kk-14': (9 * 4) ** 0.5,
    'ncert-3': 0.4e5 ** 2 / 0.6e5, 'ncert-6': 5e14 ** -1, 'ncert-8': sqrt(4e-37 * 0.05 ** 2 * 0.1), 'ncert-9a': 0.087 - 0.0518, 'ncert-9b': 0.0437 - 0.0518 / 2, 'ncert-10': 2e10 * 0.08 * 500, 'ncert-11': (0.16 / 2) ** 2 / 0.04 ** 2, 'ncert-14': 0.04 ** 2 / 0.06 ** 2,
    'ncert-16a': solve(x => x * x - 0.25 * (0.8 - 2 * x) ** 2, 0, 0.4), 'ncert-16b': 0.8 - 2 * solve(x => x * x - 0.25 * (0.8 - 2 * x) ** 2, 0, 0.4), 'ncert-18b': ester ** 2 / (1 - ester) ** 2, 'ncert-18c': 0.2 ** 2 / (0.8 * 0.3), 'ncert-19': solve(x => x * x / 0.05 - 8e-3, 0, 1),
    'ncert-20a': 1.4 + solve(x => (0.8 - x) / (1.4 + x) - 0.25, 0, 0.8), 'ncert-20b': 0.8 - solve(x => (0.8 - x) / (1.4 + x) - 0.25, 0, 0.8), 'ncert-21a': 0.5 ** 2 / (3 * 2 ** 3), 'ncert-22': 3.25e-3 - 2 * solve(x => x * x - 36 * (3.25e-3 - 2 * x) ** 2, 0, 1.625e-3), 'ncert-23': (2 / 2.5) ** 2 / (0.5 / 2.5) / (0.08 * 1000),
    'ncert-24a': 52 - 87, 'ncert-24b': ten(34.2 / 5.7), 'ncert-27a': solve(x => (8.04 - 2 * x) ** 2 - 1.6e5 * x * x, 0, 4.02), 'ncert-27b': 8.04 - 2 * solve(x => (8.04 - 2 * x) ** 2 - 1.6e5 * x * x, 0, 4.02), 'ncert-30b': 1 / 8e-3, 'ncert-31': solve(x => x * x - 9 * (4 - x) ** 2, 0, 4), 'ncert-33': sqrt(2e-50 * 0.02 ** 3), 'ncert-34': 3.9 * 0.3 * 0.1 ** 3 / 0.02, 'ncert-43a': Kw / 1.8e-4, 'ncert-43b': Kw / 4.8e-9,
    'ncert-44a': weak(1e-10, 0.04), 'ncert-44b': solve(x => (0.01 + x) * x - 1e-10 * (0.04 - x), 0, 0.04) / 0.04, 'ncert-45a': weak(9e-8, 0.01), 'ncert-45b': weak(9e-8, 0.01, 0.1), 'ncert-45c': 1.2e-13, 'ncert-45d': 1.2e-13 * 9e-9 / 0.1, 'ncert-46a': weak(1.8e-5, 0.02), 'ncert-46b': p(weak(1.8e-5, 0.02)), 'ncert-47a': ten(-4), 'ncert-47b': 1e-8 / (0.01 - 1e-4), 'ncert-47c': p(1e-8 / (0.01 - 1e-4)),
    'ncert-48a': p(0.003), 'ncert-48b': base(0.005), 'ncert-48c': p(0.002), 'ncert-48d': base(0.002), 'ncert-49a': base(2.21 / 221 / 2), 'ncert-49b': base(2 * 0.37 / 74 / 0.5), 'ncert-49c': base(0.4 / 40 / 0.2), 'ncert-49d': p(12 / 1000), 'ncert-50a': p(0.1 * 0.2), 'ncert-50b': p(0.02 ** 2 / 0.08), 'ncert-51a': 1e-8 / (0.005 - 1e-4), 'ncert-51b': p(1e-8 / (0.005 - 1e-4)), 'ncert-52a': base(weak(4e-10, 0.01)), 'ncert-52b': weak(4e-10, 0.01) / 0.01, 'ncert-52c': Kw / 4e-10,
    'ncert-53a': weak(1.8e-5, 0.02) / 0.02, 'ncert-53b': weak(1.8e-5, 0.02, 0.01) / 0.02, 'ncert-53c': weak(1.8e-5, 0.02, 0.1) / 0.02, 'ncert-54a': weak(1e-3, 0.02) / 0.02, 'ncert-54b': 100 * weak(1e-3, 0.02, 0.1) / 0.02, 'ncert-55a': ten(-6.7), 'ncert-55b': ten(-1.3), 'ncert-55c': ten(-7.4), 'ncert-55d': ten(-6.4), 'ncert-56a': ten(-6.8), 'ncert-56b': ten(-5), 'ncert-56c': ten(-4.2), 'ncert-56d': ten(-2.2), 'ncert-56e': ten(-7.8), 'ncert-57': Kw / (0.561 / 56.1 / 0.2),
    'ncert-58a': 2 * 12.16 / 121.6, 'ncert-58b': base(2 * 12.16 / 121.6), 'ncert-59a': weak(1.28e-5, 0.05) / 0.05, 'ncert-59b': p(weak(1.28e-5, 0.05)), 'ncert-59c': weak(1.28e-5, 0.05, 0.01) / 0.05, 'ncert-60a': 1e-4 / 0.09, 'ncert-60b': 0.01 / 0.1, 'ncert-61a': base(weak(Kw / 4e-4, 0.04)), 'ncert-61b': weak(Kw / 4e-4, 0.04) / 0.04, 'ncert-62': Kw / (4e-4 ** 2 / (0.02 - 4e-4)), 'ncert-64a': p(weak(1e-3, 0.11)), 'ncert-64b': base(weak(Kw / 1e-3, 0.1)), 'ncert-65': p(sqrt(2.56e-14)),
    'ncert-66a': base((10 * 0.2 * 2 - 30 * 0.1) / 40), 'ncert-66b': 7, 'ncert-66c': p((10 * 0.1 * 2 - 10 * 0.1) / 20), 'ncert-67a': sqrt(1.21e-10), 'ncert-67b': solve(s => s * (3 * s) ** 3 - 2.7e-39, 0, 1e-3), 'ncert-67c': solve(s => s * (2 * s) ** 2 - 3.2e-5, 0, 1), 'ncert-67d': 2 * solve(s => s * (2 * s) ** 2 - 3.2e-5, 0, 1), 'ncert-67e': solve(s => s * (2 * s) ** 2 - 3.2e-29, 0, 1e-3), 'ncert-68': cbrt(1.08e-13 / 4) / sqrt(2.5e-13), 'ncert-70': sqrt(1 + 5e-4 / 6.25e-5), 'ncert-71': 2 * sqrt(6.25e-18), 'ncert-72': 1.36 / 136 / sqrt(9e-6), 'ncert-73a': (0.04 * 5 / 15) * (1e-19 * 10 / 15),
  },
}
let bad = 0, n = 0
const fail = (...x) => { bad++; console.log('FAIL', ...x) }
for (const [ch, calc] of Object.entries(Q)) {
  const qs = chapters[ch].questions.filter(q => q.kind === 'number'), key = q => q.id.split(':')[1].slice(2)
  for (const q of qs) { n++; const k = key(q), v = calc[k]; if (v === undefined) { fail(ch, k, 'has no calculation'); continue }
    const r = checkNumber(q, String(v)); if (r.status !== 'right') fail(ch, k, 'stored', q.answer, 'recalculated', v, r.msg)
    if (Math.abs(v - q.answer) > Math.max(0.021 * Math.abs(q.answer), q.abs ?? 0)) fail(ch, k, 'off by', v / q.answer) }
  for (const k of Object.keys(calc)) if (!qs.some(q => key(q) === k)) fail(ch, k, 'is not a question')
}
// Multiple choice whose answer can be calculated.
const pick = (id, i) => { n++; const [c, k] = id.split(':'), q = chapters[c].questions.find(q => q.id === `${c}:q-${k}`); if (q.answer !== i) fail(id, 'choice', q.answer, 'recalculated', i) }
for (const [k, a, b] of [['a', 300, 200], ['b', 2, 3], ['c', 100, 100], ['d', 5, 2.5], ['e', 2.5, 5]]) pick('chem1:ncert-23' + k, a < b ? 0 : b < a ? 1 : 2)
pick('chem1:lr4', 5.4 / 27 / 2 - 21.3 / 71 / 3 < -1e-9 ? 0 : 5.4 / 27 / 2 - 21.3 / 71 / 3 > 1e-9 ? 1 : 2)
pick('chem1:ncert-24b', 100 * 3 < 500 ? 1 : 0); { const a = [1 / 197, 1 / 23, 1 / 7, 2 / 71]; pick('chem1:ncert-28', a.indexOf(Math.max(...a))) }
const name = v => '[' + 'MLT'.split('').map((l, i) => v[i] ? l + (v[i] === 1 ? '' : String(v[i]).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³'[d])) : '').join('') + ']'
const op = (a, b, s) => a.map((x, i) => x + s * b[i])
for (const [k, v] of [['d1', dim.force], ['d2', op(dim.force, [0, 2, 0], -1)], ['d3', op(dim.energy, [0, 0, 1], -1)], ['d4', op(op(dim.force, [0, 2, 0], 1), [2, 0, 0], -1)], ['d5', op(dim.energy, [0, 0, -1], -1)], ['d6', op(dim.force, [0, 1, 0], -1)]]) pick('phy1:' + k, chapters.phy1.questions.find(q => q.id === 'phy1:q-' + k).opts.indexOf(name(v)))
console.log(`${n - bad}/${n} answers recalculated and matched`); process.exit(bad ? 1 : 0)
