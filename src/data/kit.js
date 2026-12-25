export const f = (id, topic, ask, lhs, vars, answer, tex, traps = []) => ({ id: 'f-' + id, topic, ask, lhs, vars: vars.split(' '), answer, tex, traps })
export const d = (id, topic, title, ask, ...key) => ({ id: 'd-' + id, topic, title, ask, key })
export const n = (id, topic, q, unit, answer, o = {}) => ({ id: 'q-' + id, topic, kind: 'number', q, unit, answer, ...o })
export const m = (id, topic, q, opts, answer, why) => ({ id: 'q-' + id, topic, kind: 'choice', q, opts, answer, why })
export const t = (id, topic, q, accept, why, o = {}) => ({ id: 'q-' + id, topic, kind: 'text', q, accept: [accept].flat(), why, ...o })
export const chapter = (id, subject, num, name, topics, formulas, derivations, questions) => ({ id, subject, n: num, name, topics: topics.map(([id, sec, name]) => ({ id, sec, name })), formulas, derivations, questions })
export const G = 6.67e-11, g = 9.8, PI = Math.PI, rad = x => x * PI / 180

// Program questions. Outputs and expected results come from running real Python (test/python.mjs --write), never typed by hand.
import ran from './python-output.json' with { type: 'json' }
export const o = (id, topic, code, why, q = 'What does this print?') => ({ id: 'q-' + id, topic, kind: 'output', q, code, why, answer: ran[code] ?? '' })
export const p = (id, topic, q, solution, inputs, starter = '') => ({ id: 'q-' + id, topic, kind: 'code', q, solution, starter, tests: inputs.map(i => [i, ran[solution + '\0' + i] ?? '']) })
