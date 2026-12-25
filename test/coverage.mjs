// Fails until every syllabus chapter exists and every topic has practice and a 3D explainer.
import { readFileSync, readdirSync } from 'node:fs'
import { catalogue, chapters } from '../src/data/index.js'
import { topics } from '../src/topics/index.js'
const src = readdirSync('src').filter(f => f.startsWith('explainers')).map(f => readFileSync('src/' + f, 'utf8')).join('\n')
let miss = 0
for (const s of catalogue) { const gone = s.chapters.filter(c => !chapters[c.id]); miss += gone.length; console.log(`${s.name}: ${s.chapters.length - gone.length}/${s.chapters.length}`) }
for (const c of Object.values(chapters)) for (const t of c.topics) { if (![...c.formulas, ...c.derivations, ...c.questions].some(x => x.topic === t.id)) { miss++; console.log('no practice', c.id, t.id) } if (!topics[c.id + ':' + t.id] && !(c.id === 'chem6' && new RegExp(`\\b${t.id}: *\\{`).test(src))) { miss++; console.log('no explainer', c.id, t.id) } }
console.log(miss ? miss + ' gaps left' : 'Everything covered'); process.exit(miss ? 1 : 0)
