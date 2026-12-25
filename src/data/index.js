import { subjects, PREFIX } from './syllabus.js'
import chem6 from './equilibrium.js'
import physics1 from './physics1.js'
import physics2 from './physics2.js'
import chemistry from './chemistry.js'
import maths from './maths.js'
import cs from './cs.js'
const list = [...physics1, ...physics2, ...chemistry, chem6, ...maths, ...cs]
export const chapters = Object.fromEntries(list.map(c => {
  const tn = id => c.topics.find(t => t.id === id)?.name
  const tag = type => (c[type] || []).map(x => ({ ...x, id: `${c.id}:${x.id}`, type, ch: c.id, tn: tn(x.topic) }))
  return [c.id, { ...c, formulas: tag('formulas'), derivations: tag('derivations'), questions: tag('questions') }]
}))
export const items = Object.values(chapters).flatMap(c => [...c.formulas, ...c.derivations, ...c.questions])
export const catalogue = subjects.map(s => ({ ...s, chapters: s.chapters.map((name, i) => ({ id: PREFIX[s.id] + (i + 1), n: i + 1, name })) }))
