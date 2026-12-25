// Runs every program in real Python. --write records the outputs; without it, fails if any recorded output is out of date.
import { execFile } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import cs from '../src/data/cs.js'
import ran from '../src/data/python-output.json' with { type: 'json' }
const write = process.argv.includes('--write'), jobs = []
for (const q of cs.flatMap(c => c.questions)) { if (q.kind === 'output') jobs.push([q.code, '', q.code]); if (q.kind === 'code') for (const [i] of q.tests) jobs.push([q.solution, i, q.solution + '\0' + i]) }
const run = (code, input) => new Promise(ok => { const c = execFile('python3', ['-I', '-c', code], { timeout: 5000 }, (e, out, err) => ok(e ? { err: err.trim().split('\n').pop() } : { out })); c.stdin.end(input) })
const out = {}; let bad = 0
for (let i = 0; i < jobs.length; i += 8) await Promise.all(jobs.slice(i, i + 8).map(async ([code, inp, key]) => { const r = await run(code, inp); if (r.err !== undefined) { bad++; console.log('ERROR', r.err, '\n' + code) } else { out[key] = r.out; if (!write && ran[key] !== r.out) { bad++; console.log('STALE', code) } } }))
if (write && !bad) writeFileSync(new URL('../src/data/python-output.json', import.meta.url), JSON.stringify(Object.fromEntries(jobs.map(j => [j[2], out[j[2]]])), null, 1))
console.log(`${jobs.length} program runs, ${bad} problems`); process.exit(bad ? 1 : 0)
