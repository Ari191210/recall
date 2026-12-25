// Draws every explainer at its defaults and with every slider at both ends. Any missing or infinite number fails.
import { topics } from '../src/topics/index.js'
let bad = 0, runs = 0
const seek = (o, path = '') => { if (typeof o === 'number') { if (!Number.isFinite(o)) throw new Error('bad number at ' + path) } else if (Array.isArray(o)) o.forEach((z, i) => seek(z, path + '.' + i)); else if (o && typeof o === 'object') for (const k in o) if (typeof o[k] !== 'function') seek(o[k], path + '.' + k) }
for (const [id, e] of Object.entries(topics)) {
  const def = Object.fromEntries(e.ctl.map(c => [c.key, c.def])), sets = [def]
  for (const c of e.ctl) for (const z of c.opts || [c.min, c.max]) sets.push({ ...def, [c.key]: z })
  for (const k of ['min', 'max']) sets.push(Object.fromEntries(e.ctl.map(c => [c.key, c.opts ? c.opts.at(k === 'min' ? 0 : -1) : c[k]])))
  for (const v of sets) try {
    for (const t of e.anim ? [0, 0.37, 1.9, 4.4, 11.3] : [0]) { runs++; const d = e.draw(v, t).flat(3).filter(Boolean); if (!d.length) throw new Error('draws nothing'); seek(d); for (const i of d) { if (!i.k) throw new Error('not a shape'); if (i.k === 'path' && i.pts.length < 2) throw new Error('short path'); const ps = i.k === 'path' ? i.pts : i.a ? [i.a, i.b] : i.at ? [i.at] : []; for (const p of ps) if (Math.abs(p[0]) > 5.2 || Math.abs(p[1]) > 3.4) throw new Error(`${i.k} off screen at ${p.map(n => n.toFixed(1))}`) } }
    for (const [k, s] of Object.entries(e.out(v))) if (/NaN|undefined|Infinity|^–( |$)/.test(s)) throw new Error(`${k}: ${s}`)
    for (const c of e.ctl) if (/NaN|undefined/.test(c.opts ? '' : c.fmt(v[c.key]))) throw new Error('label ' + c.key)
  } catch (x) { bad++; console.log(id, JSON.stringify(v), x.message); break }
}
console.log(`${Object.keys(topics).length} explainers, ${runs} drawings, ${bad} broken`); process.exit(bad ? 1 : 0)
