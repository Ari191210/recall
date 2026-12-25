import { useMemo, useRef, useState, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, RoundedBox, Edges, Line } from '@react-three/drei'
import * as THREE from 'three'
import { Drawn } from './scene.jsx'
import { topics } from './topics/index.js'

const C = { blue: '#4f6bff', coral: '#ff7a59', teal: '#14b8a6', slate: '#94a3b8', gold: '#f5b83d', ink: '#0f172a' }
const R = 8.314, log10 = Math.log10
const sci = x => { if (!Number.isFinite(x)) return '–'; if (x !== 0 && (Math.abs(x) < 0.01 || Math.abs(x) >= 1e4)) { const e = Math.floor(log10(Math.abs(x))); return `${(x / 10 ** e).toFixed(2)} × 10${[...String(e)].map(c => ({ '-': '⁻' }[c] || '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join('')}` } return String(+x.toPrecision(3)) }
const root = (f, a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; f(m) > 0 ? (b = m) : (a = m) } return (a + b) / 2 }

// Plain DOM labels that follow a 3D point. React never owns the node, so leaving a scene cannot fail.
export function Label({ at, children, big }) {
  const ref = useRef(), el = useRef(), gl = useThree(s => s.gl), q = useMemo(() => new THREE.Vector3(), [])
  const text = [children].flat().join('')
  useEffect(() => { const d = document.createElement('div'); d.className = big ? 'tag big' : 'tag'; gl.domElement.parentNode.appendChild(d); el.current = d; return () => { d.remove(); el.current = null } }, [gl, big])
  useEffect(() => { if (el.current) el.current.textContent = text }, [text, gl, big])
  useFrame(({ camera, size }) => { if (!el.current) return; ref.current.getWorldPosition(q).project(camera); el.current.style.transform = `translate(-50%,-50%) translate(${((q.x + 1) / 2) * size.width}px,${((1 - q.y) / 2) * size.height}px)` })
  return <group ref={ref} position={at} />
}
export function Vessel({ size: [w, h, d], y = 0, open }) {
  return <group position={[0, y, 0]}><mesh><boxGeometry args={[w, h, d]} /><meshPhysicalMaterial transparent opacity={0.1} color="#8ea2ff" roughness={0.1} depthWrite={false} side={THREE.BackSide} /><Edges color={open ? '#cbd5e1' : '#8ea2ff'} /></mesh></group>
}
const MAX = 260
// groups: [{ n, color, r }]. Particles bounce inside size, centred at y.
export function Particles({ groups, size, y = 0, speed = 1, onStep }) {
  const ref = useRef(), o = useMemo(() => new THREE.Object3D(), []), col = useMemo(() => new THREE.Color(), [])
  const ps = useMemo(() => Array.from({ length: MAX }, () => ({ p: [0, 1, 2].map(() => Math.random() - 0.5), v: [0, 1, 2].map(() => (Math.random() - 0.5) * 0.7), s: 0 })), [])
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05); onStep?.(dt)
    let i = 0
    const gs = typeof groups === 'function' ? groups() : groups
    for (const g of gs) for (let k = 0; k < g.n && i < MAX; k++, i++) {
      const q = ps[i]
      for (let a = 0; a < 3; a++) { q.p[a] += q.v[a] * dt * speed; if (Math.abs(q.p[a]) > 0.47) { q.p[a] = Math.sign(q.p[a]) * 0.47; q.v[a] *= -1 } }
      q.s += ((g.r || 0.1) - q.s) * 0.12
      o.position.set(q.p[0] * size[0], y + q.p[1] * size[1], q.p[2] * size[2]); o.scale.setScalar(q.s); o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix); ref.current.setColorAt(i, col.set(g.color))
    }
    for (let j = i; j < MAX; j++) ps[j].s = 0
    ref.current.count = i; ref.current.instanceMatrix.needsUpdate = true; if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[null, null, MAX]} frustumCulled={false}><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial roughness={0.35} /></instancedMesh>
}
function Column({ x, h, color, label, value }) {
  const g = useRef()
  useFrame(() => { const s = g.current.scale; s.y += (Math.max(h, 0.03) - s.y) * 0.15 })
  return <group position={[x, -1.5, 0]}><group ref={g} scale={[1, 0.03, 1]}><mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[0.9, 1, 0.9]} /><meshStandardMaterial color={color} roughness={0.4} /></mesh></group><Label at={[0, -0.35, 0]}>{label}</Label><Label at={[0, Math.max(h, 0) + 0.35, 0]} big>{value}</Label></group>
}
const Ball = ({ at, r = 0.4, color, label }) => <group position={at}><mesh castShadow><sphereGeometry args={[r, 32, 24]} /><meshStandardMaterial color={color} roughness={0.35} /></mesh>{label && <Label at={[0, 0, r]}>{label}</Label>}</group>
const lh = (v, a, b, h = 3) => Math.max(0.05, Math.min(1, (v - a) / (b - a))) * h

/* ---------- models: every number shown comes from these ---------- */
const pVap = T => 1.013 * Math.exp((-40700 / R) * (1 / T - 1 / 373))
const Kn = T => Math.exp(92400 / (R * T) - 198.7 / R)
function ammonia({ T, V, add }) { // start 1 mol N2 + 3 mol H2, partial pressures in bar
  const rt = (0.0831 * T) / V, n0 = 1 + add
  const x = root(x => (2 * x * rt) ** 2 - Kn(T) * (n0 - x) * rt * ((3 - 3 * x) * rt) ** 3, 0, Math.min(n0, 1) - 1e-9)
  return { N2: n0 - x, H2: 3 - 3 * x, NH3: 2 * x }
}
const weak = (Ka, c) => (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * c)) / 2
const strongPH = c => { const h = (c + Math.sqrt(c * c + 4e-14)) / 2; return -log10(h) }
const SALTS = { 'NaCl': [null, null], 'CH₃COONa': [4.76, null], 'NH₄Cl': [null, 4.75], 'CH₃COONH₄': [4.76, 4.75], 'NH₄CN': [9.31, 4.75] }
const saltPH = (s, c) => { const [a, b] = SALTS[s]; if (a && b) return 7 + (a - b) / 2; if (a) return 14 + log10(weak(10 ** (a - 14), c)); if (b) return -log10(weak(10 ** (b - 14), c)); return 7 }
const bufPH = x => { const s = 0.1 - x, a = 0.1 + x; return 4.76 + log10(s / a) }

/* ---------- scenes ---------- */
function Physical({ v }) {
  const n = Math.round(Math.min(150, pVap(v.T) * 130)), open = v.lid === 'Open'
  return <><Vessel size={[3.4, 3.6, 2.4]} open={open} /><mesh position={[0, -1.25, 0]}><boxGeometry args={[3.36, 1.05, 2.36]} /><meshPhysicalMaterial color="#6d8bff" transparent opacity={0.55} roughness={0.05} /></mesh>
    {!open && <RoundedBox args={[3.6, 0.14, 2.6]} position={[0, 1.88, 0]} radius={0.05}><meshStandardMaterial color="#cbd5e1" /></RoundedBox>}
    <Particles groups={[{ n: open ? Math.round(n * 0.35) : n, color: C.blue, r: 0.075 }]} size={open ? [3.6, 4.2, 2.6] : [3.3, 2.4, 2.3]} y={open ? 1.4 : 0.55} speed={1 + (v.T - 300) / 80} />
    <Label at={[0, -1.25, 1.3]}>liquid water</Label><Label at={[0, open ? 3.4 : 1.4, 0]}>{open ? 'vapour escapes' : 'water vapour'}</Label></>
}
function Dynamic({ v, live }) {
  const s = useRef({ b: 0, t: 0, f: 0, r: 0 }), N = 140
  useEffect(() => { s.current.b = 0 }, [v.start])
  const step = dt => {
    const q = s.current; let f = 0, r = 0
    for (let i = 0; i < N - q.b; i++) if (Math.random() < v.kf * dt) f++
    for (let i = 0; i < q.b; i++) if (Math.random() < v.kr * dt) r++
    q.b += f - r; q.t += dt; q.f += f; q.r += r
    if (q.t > 0.5) { live({ 'A particles': N - q.b, 'B particles': q.b, 'A → B per second': Math.round(q.f / q.t), 'B → A per second': Math.round(q.r / q.t), 'B/A now': sci(q.b / Math.max(1, N - q.b)) }); q.t = q.f = q.r = 0 }
  }
  return <><Vessel size={[4, 3.2, 2.8]} /><Particles onStep={step} groups={() => [{ n: N - s.current.b, color: C.blue, r: 0.12 }, { n: s.current.b, color: C.coral, r: 0.12 }]} size={[4, 3.2, 2.8]} /></>
}
function KScale({ v }) {
  const K = 10 ** v.k, k2 = K ** v.n
  const h = x => lh(log10(x), -6, 6, 3.4)
  return <><Line points={[[-2.4, -1.5 + 1.7, 0], [2.4, -1.5 + 1.7, 0]]} color="#94a3b8" dashed dashSize={0.1} gapSize={0.08} /><Label at={[2.9, 0.2, 0]}>K = 1</Label><Column x={-1.2} h={h(K)} color={C.blue} label="original" value={sci(K)} /><Column x={1.2} h={h(k2)} color={C.coral} label={`× ${v.n}`} value={sci(k2)} /></>
}
function KpKc({ v }) {
  const dn = +v.dn, kp = v.kc * (0.0831 * v.T) ** dn, h = x => lh(log10(x), -5, 5, 3.2)
  return <><Column x={-2.4} h={h(v.kc)} color={C.blue} label="Kc" value={sci(v.kc)} /><Column x={2.4} h={h(kp)} color={C.coral} label="Kp" value={sci(kp)} /><Vessel size={[2.4, 2.8, 2]} /><Particles groups={[{ n: 60, color: C.teal, r: 0.08 }]} size={[2.4, 2.8, 2]} speed={v.T / 350} /></>
}
const pCO2 = T => Math.exp(-178000 / (R * T) + 160.5 / R)
function Hetero({ v }) {
  const s = 0.5 + v.solid * 0.16
  return <><Vessel size={[4, 3.4, 2.8]} /><RoundedBox args={[s * 1.5, s, s * 1.2]} position={[-0.9, -1.7 + s / 2, 0]} radius={0.06}><meshStandardMaterial color="#e2e8f0" /></RoundedBox><RoundedBox args={[0.9, 0.6, 0.8]} position={[1.2, -1.4, 0]} radius={0.06}><meshStandardMaterial color={C.gold} /></RoundedBox><Label at={[-0.9, -1.2, 1.2]}>CaCO₃(s)</Label><Label at={[1.2, -1.2, 1.2]}>CaO(s)</Label>
    <Particles groups={[{ n: Math.round(Math.min(200, pCO2(v.T) * 55)), color: C.teal, r: 0.09 }]} size={[3.9, 2.2, 2.7]} y={0.5} speed={v.T / 700} /></>
}
const gib = (K, x) => -x * Math.log(K) + x * Math.log(x) + (1 - x) * Math.log(1 - x)
function Valley({ v }) {
  const K = 10 ** v.k, xe = K / (1 + K), g0 = gib(K, xe), ball = useRef()
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(6, 2.4, 80, 8); g.rotateX(-Math.PI / 2)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = Math.min(0.995, Math.max(0.005, p.getX(i) / 6 + 0.5)); p.setY(i, Math.min(3.2, (gib(K, x) - g0) * 1.1)) }
    g.computeVertexNormals(); return g
  }, [K])
  useFrame(() => { const y = Math.min(3.2, (gib(K, v.x) - g0) * 1.1) + 0.24, p = ball.current.position; p.x += ((v.x - 0.5) * 6 - p.x) * 0.2; p.y += (y - p.y) * 0.2 })
  return <group position={[0, -1.2, 0]}><mesh geometry={geo}><meshStandardMaterial color="#a5b4fc" side={THREE.DoubleSide} roughness={0.5} /></mesh><mesh ref={ball} castShadow><sphereGeometry args={[0.24, 32, 24]} /><meshStandardMaterial color={C.coral} /></mesh><Label at={[(xe - 0.5) * 6, -0.4, 1.2]}>equilibrium, Q = K</Label><Label at={[-3.2, -0.4, 1.2]}>all A</Label><Label at={[3.2, -0.4, 1.2]}>all B</Label></group>
}
function LeChat({ v }) {
  const a = ammonia(v), w = 1.6 + 2.6 * ((v.V - 5) / 45), u = 28
  const size = [w, 3, 2.4]
  return <><Vessel size={size} /><RoundedBox args={[0.12, 3.1, 2.5]} position={[w / 2 + 0.06, 0, 0]} radius={0.04}><meshStandardMaterial color="#cbd5e1" /></RoundedBox>
    <Particles size={size} speed={v.T / 450} groups={[{ n: Math.round(a.N2 * u), color: C.blue, r: 0.12 }, { n: Math.round(a.H2 * u), color: C.slate, r: 0.075 }, { n: Math.round(a.NH3 * u), color: C.coral, r: 0.13 }, { n: Math.round(v.ar * u), color: C.gold, r: 0.1 }]} /></>
}
const PAIRS = { 'HCl + H₂O': ['Cl', 'H₂O', 'Cl⁻', 'H₃O⁺', 'H⁺'], 'H₂O + NH₃': ['OH', 'NH₃', 'OH⁻', 'NH₄⁺', 'H⁺'], 'CH₃COOH + H₂O': ['CH₃COO', 'H₂O', 'CH₃COO⁻', 'H₃O⁺', 'H⁺'], 'BF₃ + NH₃ (Lewis)': ['BF₃', 'NH₃', 'BF₃', 'NH₃', 'e⁻ pair'] }
function Acids({ v }) {
  const [a, b, a2, b2, pt] = PAIRS[v.pair], lewis = pt !== 'H⁺', t = v.t / 100
  const from = lewis ? 0.95 : -0.85, to = lewis ? 0 : 0.85, gap = lewis ? 1.7 - 0.7 * t : 1.7
  return <group><Ball at={[-gap, 0, 0]} r={0.75} color={C.blue} label={t > 0.5 ? a2 : a} /><Ball at={[gap, 0, 0]} r={0.75} color={C.teal} label={t > 0.5 ? b2 : b} /><Ball at={[from + (to - from) * t, Math.sin(t * Math.PI) * (lewis ? 0.2 : 0.8), 0]} r={lewis ? 0.18 : 0.3} color={C.coral} label={pt} />
    <Label at={[-gap, -1.3, 0]}>{lewis ? 'Lewis acid' : t > 0.5 ? 'conjugate base' : 'acid'}</Label><Label at={[gap, -1.3, 0]}>{lewis ? 'Lewis base' : t > 0.5 ? 'conjugate acid' : 'base'}</Label></group>
}
function Beaker({ x = 0, color = '#c7d2fe', children, label }) {
  return <group position={[x, 0, 0]}><mesh><cylinderGeometry args={[1.35, 1.35, 3, 48, 1, true]} /><meshPhysicalMaterial color="#c7d2fe" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} /></mesh><mesh position={[0, -0.25, 0]}><cylinderGeometry args={[1.3, 1.3, 2.4, 48]} /><meshPhysicalMaterial color={color} transparent opacity={0.4} depthWrite={false} /></mesh>{children}{label && <Label at={[0, 1.9, 0]} big>{label}</Label>}</group>
}
const phColor = p => new THREE.Color().setHSL(Math.max(0, Math.min(14, p)) / 14 * 0.75, 0.75, 0.62)
function Ionize({ v }) {
  const c = 10 ** v.c, a = weak(10 ** -v.pka, c) / c, n = Math.round(80 * a)
  return <Beaker color={phColor(-log10(a * c))}><Particles y={-0.25} size={[1.8, 2.2, 1.8]} speed={0.8} groups={[{ n: 80 - n, color: C.slate, r: 0.13 }, { n, color: C.coral, r: 0.07 }, { n, color: C.blue, r: 0.11 }]} /></Beaker>
}
function Hydro({ v }) {
  const p = saltPH(v.salt, 10 ** v.c), k = Math.round(Math.abs(p - 7) * 6)
  return <><Beaker color={phColor(p)} label={`pH ${p.toFixed(2)}`}><Particles y={-0.25} size={[1.8, 2.2, 1.8]} speed={0.8} groups={[{ n: 26, color: C.slate, r: 0.1 }, { n: 26, color: C.gold, r: 0.1 }, { n: k, color: p < 7 ? C.coral : C.blue, r: 0.09 }]} /></Beaker></>
}
function Buffer({ v }) {
  const x = v.x / 1000, w = x >= 0 ? strongPH(x) : 14 - strongPH(-x), b = bufPH(x)
  return <><Beaker x={-1.8} color={phColor(w)} label={`pH ${w.toFixed(2)}`} /><Beaker x={1.8} color={phColor(b)} label={`pH ${b.toFixed(2)}`}><Particles y={-0.25} size={[1.8, 2.2, 1.8]} speed={0.7} groups={[{ n: Math.round((0.1 + x) * 300), color: C.slate, r: 0.12 }, { n: Math.round((0.1 - x) * 300), color: C.blue, r: 0.1 }]} /></Beaker><Label at={[-1.8, -1.9, 0]}>pure water</Label><Label at={[1.8, -1.9, 0]}>acetate buffer</Label></>
}
const KSP = 1.8e-10, solub = c => (-c + Math.sqrt(c * c + 4 * KSP)) / 2
function Lattice({ v }) {
  const c = v.on === 'Yes' ? 10 ** v.c : 0, S = solub(c), free = Math.max(2, Math.round(lh(log10(S), -9.3, -4.8, 1) * 28))
  const ions = useMemo(() => { const a = []; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) a.push([x, y, z]); return a.sort((p, q) => (q[1] + (q[0] % 3 ? 0 : .6) + (q[2] % 3 ? 0 : .6)) - (p[1] + (p[0] % 3 ? 0 : .6) + (p[2] % 3 ? 0 : .6))) }, [])
  return <><Vessel size={[4.4, 3.6, 3]} />{ions.slice(free).map(([x, y, z]) => <mesh key={`${x}${y}${z}`} position={[(x - 1.5) * 0.4, -1.55 + y * 0.4, (z - 1.5) * 0.4]}><sphereGeometry args={[(x + y + z) % 2 ? 0.21 : 0.17, 20, 14]} /><meshStandardMaterial color={(x + y + z) % 2 ? C.teal : C.slate} /></mesh>)}
    <Particles size={[4.2, 3.4, 2.8]} speed={0.7} groups={[{ n: free, color: C.slate, r: 0.12 }, { n: free + (c ? Math.round(lh(v.c, -5, -1, 60)) : 0), color: C.teal, r: 0.14 }]} /></>
}

const S = (key, label, min, max, step, def, fmt = x => x) => ({ key, label, min, max, step, def, fmt })
const O = (key, label, opts, def = opts[0]) => ({ key, label, opts, def })
const p10 = x => sci(10 ** x)
const chem6 = {
  physical: { Scene: Physical, idea: 'In a sealed vessel, evaporation and condensation reach the same rate, so vapour pressure settles. Only temperature changes it. Open the lid and equilibrium is lost.', ctl: [S('T', 'Temperature', 293, 373, 1, 333, x => x + ' K'), O('lid', 'Vessel', ['Closed', 'Open'])], out: v => ({ 'Vapour pressure': v.lid === 'Open' ? 'never settles' : pVap(v.T).toFixed(3) + ' bar', 'Equilibrium': v.lid === 'Open' ? 'No' : 'Yes' }), note: 'Clausius–Clapeyron with ΔHvap = 40.7 kJ/mol.' },
  dynamic: { Scene: Dynamic, live: true, key: [['A', C.blue], ['B', C.coral]], idea: 'Start with only A. Watch the two rates become equal while particles keep converting. Equal rates, not equal amounts.', ctl: [S('kf', 'kf, forward', 0.1, 1.5, 0.05, 0.6), S('kr', 'kr, reverse', 0.1, 1.5, 0.05, 0.3)], restart: true, out: v => ({ 'Kc = kf/kr': (v.kf / v.kr).toFixed(2) }) },
  kc: { Scene: KScale, idea: 'Multiply an equation by n and K becomes Kⁿ. Reversing is n = −1, halving is n = ½. The bars use a log scale.', ctl: [S('k', 'Original K', -3, 3, 0.1, 1.7, p10), O('n', 'Multiply equation by', [-2, -1, -0.5, 0.5, 1, 2], -1)], out: v => ({ 'New K': sci((10 ** v.k) ** v.n), 'ΔH would become': `${v.n} × ΔH`, 'Rule': v.n === -1 ? '1/K' : v.n === 0.5 ? '√K' : v.n === -0.5 ? '1/√K' : `K^${v.n}` }) },
  kp: { Scene: KpKc, idea: 'Kp = Kc(RT)^Δn. When gas moles are equal on both sides, Δn = 0 and the two are the same at any temperature.', ctl: [S('kc', 'Kc', 0.1, 10, 0.1, 1), S('T', 'Temperature', 300, 1200, 10, 500, x => x + ' K'), O('dn', 'Δn', [-2, -1, 0, 1, 2], 1)], out: v => ({ 'RT': (0.0831 * v.T).toFixed(1) + ' L bar/mol', 'Kp': sci(v.kc * (0.0831 * v.T) ** v.dn) }) },
  hetero: { Scene: Hetero, key: [['CO₂', C.teal]], idea: 'Change the amount of solid: CO₂ pressure does not move, because a pure solid has constant concentration. Only temperature changes Kp.', ctl: [S('solid', 'Amount of CaCO₃', 1, 10, 1, 5), S('T', 'Temperature', 900, 1200, 5, 1080, x => x + ' K')], out: v => ({ 'Kp = p(CO₂)': pCO2(v.T).toFixed(2) + ' bar', 'Effect of solid': 'none' }), note: 'Estimated from ΔH° = 178 kJ/mol and ΔS° = 160.5 J/K/mol.' },
  qk: { Scene: Valley, idea: 'Gibbs energy is a valley and equilibrium is the lowest point. Left of it Q < K and the reaction goes forward. Right of it Q > K and it goes back.', ctl: [S('x', 'Fraction converted to B', 0.02, 0.98, 0.01, 0.2, x => Math.round(x * 100) + '%'), S('k', 'K', -2, 2, 0.1, 0.5, p10)], out: v => { const Q = v.x / (1 - v.x), K = 10 ** v.k, g = (R * 298 * Math.log(Q / K)) / 1000; return { 'Q': sci(Q), 'K': sci(K), 'ΔG = RT ln(Q/K)': g.toFixed(2) + ' kJ/mol', 'Direction': Math.abs(g) < 0.12 ? 'at equilibrium' : g < 0 ? 'forward' : 'reverse' } }, note: 'A ⇌ B at 298 K.' },
  lechatelier: { Scene: LeChat, key: [['N₂', C.blue], ['H₂', C.slate], ['NH₃', C.coral], ['Ar', C.gold]], idea: 'N₂ + 3H₂ ⇌ 2NH₃, ΔH = −92.4 kJ/mol. Compress it, heat it, add N₂, then add argon at fixed volume and see that nothing shifts.', ctl: [S('T', 'Temperature', 450, 900, 10, 600, x => x + ' K'), S('V', 'Volume', 5, 50, 1, 25, x => x + ' L'), S('add', 'Extra N₂', 0, 2, 0.1, 0, x => x + ' mol'), S('ar', 'Argon', 0, 1.5, 0.1, 0, x => x + ' mol')], out: v => { const a = ammonia(v); return { 'NH₃ at equilibrium': a.NH3.toFixed(2) + ' mol', 'Kp': sci(Kn(v.T)) + ' bar⁻²', 'H₂ converted': Math.round((1 - a.H2 / 3) * 100) + '%', 'Catalyst effect': 'faster, same amounts' } }, note: 'Ideal gas, ΔH and ΔS taken as constant.' },
  acids: { Scene: Acids, idea: 'A Brönsted acid gives a proton and becomes its conjugate base. A Lewis base gives an electron pair instead; no proton is needed.', ctl: [O('pair', 'Reaction', Object.keys(PAIRS)), S('t', 'Progress', 0, 100, 1, 0, x => x + '%')], out: v => { const p = PAIRS[v.pair]; return p[4] === 'H⁺' ? { 'Pair 1': `${v.pair.split(' + ')[0]} / ${p[2]}`, 'Pair 2': `${p[3]} / ${p[1]}` } : { 'Acceptor': 'BF₃', 'Donor': 'NH₃' } } },
  ionization: { Scene: Ionize, key: [['HX', C.slate], ['H⁺', C.coral], ['X⁻', C.blue]], idea: 'Dilute a weak acid: a larger fraction ionizes, yet pH still rises because there is less acid overall.', ctl: [S('pka', 'pKa', 1, 6, 0.1, 3.2, x => x.toFixed(1)), S('c', 'Concentration', -4, 0, 0.1, -1, x => p10(x) + ' M')], out: v => { const c = 10 ** v.c, h = weak(10 ** -v.pka, c); return { 'Ka': sci(10 ** -v.pka), 'α': (100 * h / c).toFixed(1) + '%', 'pH': (-log10(h)).toFixed(2), 'pOH': (14 + log10(h)).toFixed(2) } }, note: 'Solved exactly from Ka = cα²/(1−α), ignoring water’s own H⁺.' },
  hydrolysis: { Scene: Hydro, key: [['cation', C.gold], ['anion', C.slate], ['excess H⁺', C.coral], ['excess OH⁻', C.blue]], idea: 'Ions from weak parents react with water. A weak-acid anion makes OH⁻, a weak-base cation makes H⁺, and ions of strong parents do nothing.', ctl: [O('salt', 'Salt', Object.keys(SALTS), 'CH₃COONa'), S('c', 'Concentration', -3, 0, 0.1, -1, x => p10(x) + ' M')], out: v => { const p = saltPH(v.salt, 10 ** v.c); return { 'pH': p.toFixed(2), 'Solution': Math.abs(p - 7) < 0.02 ? 'neutral' : p < 7 ? 'acidic' : 'basic' } }, note: 'Ion counts are not to scale. For weak + weak salts pH does not depend on concentration.' },
  buffer: { Scene: Buffer, key: [['CH₃COOH', C.slate], ['CH₃COO⁻', C.blue]], idea: 'Add the same acid or base to both. Water jumps several units. The buffer turns one partner into the other and hardly moves.', ctl: [S('x', 'Add to 1 L', -80, 80, 1, 10, x => x === 0 ? 'nothing' : Math.abs(x) + (x > 0 ? ' mmol HCl' : ' mmol NaOH'))], out: v => { const x = v.x / 1000; return { 'Water pH change': ((x >= 0 ? strongPH(x) : 14 - strongPH(-x)) - 7).toFixed(2), 'Buffer pH change': (bufPH(x) - 4.76).toFixed(2), '[salt]/[acid]': ((0.1 - x) / (0.1 + x)).toFixed(2) } }, note: '0.10 M acid and 0.10 M salt, pKa 4.76.' },
  ksp: { Scene: Lattice, key: [['Ag⁺', C.slate], ['Cl⁻', C.teal]], idea: 'AgCl dissolves until [Ag⁺][Cl⁻] = Ksp. Add chloride from NaCl and Ag⁺ is pushed back into the crystal.', ctl: [O('on', 'Add NaCl', ['No', 'Yes']), { ...S('c', 'NaCl added', -5, -1, 0.1, -2, x => p10(x) + ' M'), when: v => v.on === 'Yes' }], out: v => { const c = v.on === 'Yes' ? 10 ** v.c : 0, s = solub(c); return { 'Solubility S': sci(s) + ' M', '[Ag⁺][Cl⁻]': sci(s * (s + c)), 'Ksp': sci(KSP) } }, note: 'Ion counts use a log scale so the change is visible.' },
}

export const explainers = { ...Object.fromEntries(Object.entries(chem6).map(([k, v]) => ['chem6:' + k, v])), ...Object.fromEntries(Object.entries(topics).map(([k, e]) => [k, { ...e, Scene: p => <Drawn e={e} v={p.v} /> }])) }

export function Explainer({ id }) {
  return explainers[id] ? <Explain key={id} e={explainers[id]} /> : <div className="card done"><h2>No 3D explainer yet</h2></div>
}
// Stands far enough back that the whole scene fits, whatever the shape of the stage.
function Fit() {
  const { camera, size } = useThree()
  useEffect(() => { const d = Math.max(7.8, 4.7 / (0.384 * size.width / size.height)), k = d / Math.hypot(1.5, 1.7, 8.5); camera.position.set(1.5 * k, 1.7 * k, 8.5 * k); camera.lookAt(0, 0, 0) }, [camera, size.width, size.height])
  return null
}
function Explain({ e }) {
  const init = () => Object.fromEntries(e.ctl.map(c => [c.key, c.def]))
  const [v, setV] = useState(init), [live, setLive] = useState({})
  const set = (k, x) => setV(o => ({ ...o, [k]: x })), out = { ...e.out(v), ...live }
  return <div className="explain">
    <div className="stage"><Canvas dpr={[1, 2]} camera={{ position: [3.2, 2.2, 7.4], fov: 42 }}><ambientLight intensity={1.5} /><directionalLight position={[4, 7, 5]} intensity={2.2} /><directionalLight position={[-5, 2, -3]} intensity={0.7} />{e.draw && <Fit />}<e.Scene v={v} live={setLive} /><OrbitControls enablePan={false} minDistance={4} maxDistance={24} /></Canvas>
      {e.key && <div className="legend">{e.key.map(([n, c]) => <span key={n}><i style={{ background: c }} />{n}</span>)}</div>}</div>
    <div className="controls card"><p>{e.idea}</p>
      {e.ctl.filter(c => !c.when || c.when(v)).map(c => c.opts ? <div className="ctl" key={c.key}><span>{c.label}</span><div className="seg">{c.opts.map(o => <button key={o} className={v[c.key] === o ? 'on' : ''} aria-pressed={v[c.key] === o} onClick={() => set(c.key, o)}>{o}</button>)}</div></div>
        : <label className="ctl" key={c.key}><span>{c.label}<b>{c.fmt(v[c.key])}</b></span><input type="range" min={c.min} max={c.max} step={c.step} value={v[c.key]} onChange={x => set(c.key, +x.target.value)} /></label>)}
      <dl>{Object.entries(out).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
      <button className="btn ghost" onClick={() => setV({ ...init(), start: Date.now() })}>Reset</button>{e.note && <small>{e.note}</small>}</div>
  </div>
}
