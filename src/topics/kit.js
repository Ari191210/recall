// Pieces for describing a 3D scene as data. src/scene.jsx draws them. Visible space is about x ±4, y ±2.6.
export const C = { blue: '#4f6bff', coral: '#ff7a59', teal: '#14b8a6', slate: '#94a3b8', gold: '#f5b83d', ink: '#0f172a', pale: '#dbe2ff' }
export const { sin, cos, tan, sqrt, abs, exp, PI, min, max, round, floor, log10, log, hypot, atan2 } = Math
export const S = (key, label, lo, hi, step, def, fmt = x => x) => ({ key, label, min: lo, max: hi, step, def, fmt: typeof fmt === 'string' ? x => `${x} ${fmt}` : fmt })
export const O = (key, label, opts, def = opts[0]) => ({ key, label, opts, def })
export const x = (idea, ctl, Draw, out = () => ({}), key) => ({ idea, ctl, draw: Draw, anim: Draw.length > 1, out, key })
export const B = (at, r = 0.25, c = C.blue, l) => ({ k: 'ball', at, r, c, l })
export const X = (at, size, c = C.blue, l, o = {}) => ({ k: 'box', at, size, c, l, ...o })
export const A = (a, b, c = C.coral, l) => ({ k: 'arrow', a, b, c, l })
export const Y = (a, b, r = 0.1, c = C.slate, l, o) => ({ k: 'rod', a, b, r, c, l, o })
export const P = (pts, c = C.blue, r = 0.035) => ({ k: 'path', pts, c, r })
export const T = (at, l, big) => ({ k: 'label', at, l, big })
export const V = (size = [4, 3.2, 2.6], at = [0, 0, 0]) => ({ k: 'vessel', size, at })
export const N = (groups, size = [4, 3.2, 2.6], speed = 1, y = 0) => ({ k: 'gas', groups, size, speed, y })
export const D = (at, r, h, c = C.pale, l, o = {}) => ({ k: 'disc', at, r, h, c, l, ...o }) // upright cylinder; o.r2 makes a cone
export const U = (fn, w = 6, d = 4, c = '#a5b4fc', id = '') => ({ k: 'surface', fn, w, d, c, id })
// Repeatable scatter in 0..1, so clouds look random but never jump.
export const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 11.3) * 43758.5453; return s - Math.floor(s) }
export const R = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
export const clamp = (v, a, b) => max(a, min(b, v))
export const num = (v, d = 3) => { if (typeof v !== 'number') return v; if (!Number.isFinite(v)) return '–'; if (v === 0) return '0'; const a = abs(v); if (a >= 1e5 || a < 1e-3) { const e = floor(log10(a)); return `${(v / 10 ** e).toFixed(2)} × 10${[...String(e)].map(q => q === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[q]).join('')}` } return String(+v.toPrecision(max(d, floor(log10(a)) + 1))) }
const U_ = (v, u) => `${num(v)}${u ? ' ' + u : ''}`
export { U_ as q }
// A graph standing in space. g.at(x, y) gives the 3D point.
export function chart(x0, x1, y0, y1, xl = 'x', yl = 'y', w = 6, h = 3.6) {
  const at = (a, b, z = 0) => [((a - x0) / (x1 - x0) - 0.5) * w, (clamp((b - y0) / (y1 - y0), -0.05, 1.05) - 0.5) * h, z]
  const ox = clamp(0, x0, x1), oy = clamp(0, y0, y1)
  return { at, axes: [A(at(x0, oy), at(x1 + (x1 - x0) * 0.04, oy), C.slate, xl), A(at(ox, y0), at(ox, y1 + (y1 - y0) * 0.02), C.slate, yl)],
    curve: (fn, c = C.blue, a = x0, b = x1, n = 90) => { const pts = R(n + 1, i => a + (b - a) * i / n).map(t => [t, fn(t)]).filter(p => Number.isFinite(p[1]) && p[1] <= y1 * 1.0001 + (y1 - y0) * 0.04 && p[1] >= y0 - (y1 - y0) * 0.04).map(p => at(p[0], p[1])); return P(pts.length > 1 ? pts : [at(a, y0), at(a, y0)], c) },
    area: (fn, a, b, c = C.pale, n = 40) => R(n, i => { const t = a + (b - a) * (i + 0.5) / n, p = at(t, clamp(fn(t), y0, y1)), z = at(t, oy); return X([p[0], (p[1] + z[1]) / 2, 0], [abs(b - a) / n / (x1 - x0) * w, max(abs(p[1] - z[1]), 0.01), 0.3], c, null, { soft: 1 }) }) }
}
export const bars = (rows, top, w = 1) => { const n = rows.length, s = min(1.7, 6.6 / n); return rows.map(([l, v, c = C.blue, t], i) => { const h = clamp(v / top, 0.01, 1) * 3; return X([(i - (n - 1) / 2) * s, -1.5 + h / 2, 0], [s * 0.6 * w, h, s * 0.6], c, null, { cap: `${t ?? num(v)}`, foot: l }) }) }
export const cells = (a, o = {}) => { const n = a.length, s = o.s ?? min(1, 6.8 / max(n, 1)), y = o.y ?? 0, z = o.z ?? 0; return a.map((v, i) => X([(i - (n - 1) / 2) * s + (o.x ?? 0), y, z], [s * 0.88, o.h ?? 0.7, 0.6], (o.hi ?? []).includes(i) ? C.coral : o.c ?? C.pale, String(v), { foot: o.idx === false ? null : o.idx ? String(o.idx[i]) : String(i) })) }
export const steps = (a, on = -1, o = {}) => { const n = a.length, s = 7 / n, y = o.y ?? 0; return a.flatMap((l, i) => [X([(i - (n - 1) / 2) * s, y, 0], [s * 0.72, 0.8, 0.6], i === on ? C.coral : i < on ? C.teal : C.pale, l), ...(i < n - 1 ? [A([(i - (n - 1) / 2) * s + s * 0.38, y, 0], [(i - (n - 1) / 2 + 1) * s - s * 0.38, y, 0], C.slate)] : [])]) }
// Pick a card from a set: cards stand in rows, the chosen one steps forward.
export const pick = (names, on) => { const per = names.length > 6 ? 3 : 2, rows = Math.ceil(names.length / per), w = per === 3 ? 2.3 : 3.1; return names.map((l, i) => { const r = floor(i / per), n = r === rows - 1 ? names.length - r * per : per, k = l === on; return X([(i % per - (n - 1) / 2) * w, ((rows - 1) / 2 - r) * 1.35, k ? 0.8 : 0], [w * 0.86, 1, k ? 0.7 : 0.35], k ? C.blue : C.pale, l) }) }
export const mol = (centre, atoms, lone = 0) => [B([0, 0, 0], 0.5, centre[1], centre[0]), ...atoms.flatMap(([l, c, p, o = 1]) => [...R(o, i => { const s = (i - (o - 1) / 2) * 0.16; return Y([s, s, 0], [p[0] + s, p[1] + s, p[2]], 0.06, C.slate) }), B(p, 0.34, c, l)]), ...R(lone, i => B([(i - (lone - 1) / 2) * 1.1, 0.85, 0], 0.2, C.gold, 'lone pair'))]
export const floorAt = (y = -1.6, w = 7.5) => X([0, y - 0.06, 0], [w, 0.12, 3], '#e2e8f0')
export const spring = (a, b, n = 9, r = 0.18) => P(R(n * 12 + 1, i => { const t = i / (n * 12), k = t * n * 2 * PI, d = [b[0] - a[0], b[1] - a[1]], L = hypot(...d) || 1; return [a[0] + d[0] * t - d[1] / L * r * cos(k), a[1] + d[1] * t + d[0] / L * r * cos(k), r * sin(k)] }), C.slate, 0.025)
