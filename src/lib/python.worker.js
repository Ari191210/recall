import { loadPyodide } from 'pyodide'
const ready = loadPyodide({ indexURL: new URL('/pyodide/', self.location.origin).href })
ready.then(() => postMessage({ ready: true }), e => postMessage({ fail: e.message }))
onmessage = async ({ data: { code, input } }) => {
  const py = await ready
  let out = ''
  const lines = (input || '').split('\n')
  py.setStdout({ batched: s => { out += s + '\n' } }); py.setStderr({ batched: s => { out += s + '\n' } })
  const ns = py.toPy({ __name__: '__main__' })
  ns.set('_lines', py.toPy(lines))
  try { await py.runPythonAsync('_it = iter(_lines)\ndef input(prompt=""):\n    try: return next(_it)\n    except StopIteration: raise EOFError("the program asked for more input than was given")\n', { globals: ns }); await py.runPythonAsync(code, { globals: ns, filename: 'your_program.py' }); postMessage({ out }) }
  catch (e) { const m = String(e.message).trim().split('\n'), ln = [...String(e.message).matchAll(/your_program\.py", line (\d+)/g)].pop(); postMessage({ out, error: (ln ? `Line ${ln[1]}: ` : '') + m[m.length - 1] }) }
}
