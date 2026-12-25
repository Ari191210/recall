import { useSyncExternalStore } from 'react'
const KEY = 'recall:v1'
let state = {}
try { state = JSON.parse(localStorage.getItem(KEY)) || {} } catch {}
// Progress saved before other chapters existed belongs to Equilibrium.
state = Object.fromEntries(Object.entries(state).map(([k, v]) => [k.includes(':') ? k : 'chem6:' + k, v]))
const subs = new Set()
export const useProgress = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => state)
export function record(id, right, msg) {
  const p = state[id] || { tries: 0, wrong: 0, streak: 0 }
  state = { ...state, [id]: { tries: p.tries + 1, wrong: p.wrong + (right ? 0 : 1), streak: right ? p.streak + 1 : 0, msg: right ? p.msg : msg, at: Date.now() } }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {}
  subs.forEach(f => f())
}
// A mistake stays due until it is answered right twice in a row.
export const isDue = p => !!p && p.wrong > 0 && p.streak < 2
export const isKnown = p => !!p && p.streak > 0 && !isDue(p)
