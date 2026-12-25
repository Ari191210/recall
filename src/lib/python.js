let w
const start = () => { w = new Worker(new URL('./python.worker.js', import.meta.url), { type: 'module' }); w.up = new Promise((ok, no) => { const f = e => { if (e.data.ready) ok(); if (e.data.fail) no(new Error(e.data.fail)); w?.removeEventListener('message', f) }; w.addEventListener('message', f) }); w.up.catch(() => {}); return w }
export const warmPython = () => { w || start() }
export async function runPython(code, input = '', limit = 4000) {
  const me = w || start(); await me.up
  return new Promise(ok => {
    const t = setTimeout(() => { me.terminate(); w = null; start(); ok({ out: '', error: 'Stopped after 4 seconds. Look for a loop that never ends.' }) }, limit)
    me.onmessage = e => { if ('out' in e.data) { clearTimeout(t); ok(e.data) } }
    me.postMessage({ code, input })
  })
}
