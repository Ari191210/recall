import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Library, LayoutDashboard, Sigma, PenLine, ListChecks, Box, RotateCcw, Upload, Check, X, ArrowRight } from 'lucide-react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { chapters, items as all, catalogue } from './data/index.js'
import { checkFormula, checkNumber, checkText, checkOutput } from './lib/expr.js'
import { checkLines } from './lib/lines.js'
import { runPython, warmPython } from './lib/python.js'
import { useProgress, record, isDue, isKnown } from './lib/store.js'
const Explainer = lazy(() => import('./explainers.jsx').then(m => ({ default: m.Explainer })))

const NAV = [['overview', 'Overview', LayoutDashboard], ['formulas', 'Formulas', Sigma], ['derivations', 'Derivations', PenLine], ['questions', 'Questions', ListChecks], ['explainers', '3D explainers', Box]]
const Tex = ({ children }) => <span dangerouslySetInnerHTML={{ __html: katex.renderToString(children, { throwOnError: false }) }} />
const go = (...p) => { location.hash = p.join('/') }
const useHash = () => { const [h, s] = useState(location.hash.slice(1)); useEffect(() => { const f = () => s(location.hash.slice(1)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, []); return h.split('/').map(decodeURIComponent) }

const right = (xs, P) => xs.filter(x => isKnown(P[x.id])).length
const has = (c, p) => p === 'overview' || p === 'explainers' || c[p].length > 0

export default function App() {
  const [cid, page = 'overview', arg] = useHash(), P = useProgress(), c = chapters[cid]
  const cur = c && NAV.some(n => n[0] === page) && has(c, page) ? page : 'overview'
  const due = all.filter(x => isDue(P[x.id])), home = !c && cid !== 'mistakes', sub = c && catalogue.find(s => s.id === c.subject)
  useEffect(() => { scrollTo(0, 0) }, [cid, cur])
  return <div className="app">
    <aside><div className="brand"><b>Recall</b></div><nav>
      <a href="#" className={home ? 'on' : ''}><Library size={18} /><span>Chapters</span></a>
      {c && <><div className="sec">{c.name}</div>{NAV.filter(n => has(c, n[0])).map(([id, n, I]) => <a key={id} href={`#${c.id}/${id}`} className={(cur === id ? 'on' : '') + (id === 'overview' ? ' wideonly' : '')} aria-current={cur === id ? 'page' : undefined}><I size={18} /><span>{n}</span></a>)}</>}
      <a href="#mistakes" className={cid === 'mistakes' ? 'on' : ''}><RotateCcw size={18} /><span>Mistakes</span>{due.length > 0 && <em>{due.length}</em>}</a></nav></aside>
    <main><header><span>{c ? `${sub.name} · Chapter ${c.n}` : 'Class 11 · CBSE 2026-27'}</span><h1>{home ? 'Chapters' : !c ? 'Mistakes' : cur === 'overview' ? c.name : NAV.find(n => n[0] === cur)[1]}</h1></header>
      {home && <Home P={P} due={due} />}{cid === 'mistakes' && <Mistakes due={due} P={P} />}
      {c && cur === 'overview' && <Overview c={c} P={P} due={due.filter(x => x.ch === c.id)} />}
      {c && cur === 'formulas' && <Drill key={cid + 'f' + arg} c={c} items={c.formulas} P={P} start={arg} Card={FormulaCard} />}
      {c && cur === 'questions' && <Drill key={cid + 'q' + arg} c={c} items={c.questions} P={P} start={arg} Card={QuestionCard} />}
      {c && cur === 'derivations' && <Derivations c={c} P={P} id={arg} />}
      {c && cur === 'explainers' && <Explainers c={c} id={arg} />}
    </main></div>
}

// Questions and formulas are counted apart: knowing a formula is not the same as solving with it.
const PARTS = [['questions', 'Questions'], ['formulas', 'Formulas'], ['derivations', 'Derivations']]
const tally = (xs, P) => PARTS.map(([k, n]) => { const ys = xs.filter(x => x.type === k); return { k, n, all: ys.length, ok: right(ys, P) } }).filter(x => x.all)
function Home({ P }) {
  const [sid, setSid] = useState(() => { try { return localStorage.getItem('recall:subject') || 'physics' } catch { return 'physics' } }), s = catalogue.find(x => x.id === sid) || catalogue[0]
  const pick = id => { setSid(id); try { localStorage.setItem('recall:subject', id) } catch {} }
  return <><div className="subs">{catalogue.map(x => { const xs = all.filter(i => chapters[i.ch].subject === x.id); return <button key={x.id} className={'card stat' + (x.id === s.id ? ' on' : '')} aria-pressed={x.id === s.id} onClick={() => pick(x.id)}><b>{x.name}</b><small>{x.chapters.length} chapters</small><span className="tally">{tally(xs, P).map(y => <span key={y.k}>{y.n}<b>{y.ok} / {y.all}</b></span>)}</span></button> })}</div>
    <section className="card table">{s.chapters.map(k => { const c = chapters[k.id], xs = c ? all.filter(i => i.ch === k.id) : [], d = xs.filter(i => isDue(P[i.id])).length
      return c ? <a className="row chap" key={k.id} href={'#' + k.id}><span className="num">{k.n}</span><span><b>{k.name}</b><small>{tally(xs, P).filter(y => y.k !== 'questions').map(y => `${y.n} ${y.ok} / ${y.all}`).join(', ') || 'Questions only'}</small></span><span>{d > 0 && <em>{d} to fix</em>}</span><span className="pc"><div className="bar"><i style={{ width: 100 * right(c.questions, P) / c.questions.length + '%' }} /></div>{right(c.questions, P)} / {c.questions.length} questions</span></a>
        : <div className="row chap off" key={k.id}><span className="num">{k.n}</span><span><b>{k.name}</b><small>Not built yet</small></span></div> })}</section></>
}
function Overview({ c, P, due }) {
  const xs = all.filter(x => x.ch === c.id)
  return <><div className="stats">{[['Formulas', 'formulas'], ['Derivations', 'derivations'], ['Questions', 'questions']].filter(([, k]) => c[k].length).map(([n, k]) => <button className="card stat" key={n} onClick={() => go(c.id, k)}><span>{n}</span><strong>{right(c[k], P)}<small> / {c[k].length}</small></strong><div className="bar"><i style={{ width: 100 * right(c[k], P) / c[k].length + '%' }} /></div></button>)}
    <button className="card stat" onClick={() => go('mistakes')}><span>Mistakes to fix</span><strong>{due.length}</strong><small>Clears after two right in a row</small></button></div>
    <section className="card table"><div className="row head"><span>Topic</span><span>Right</span><span /></div>{c.topics.map(t => { const ys = xs.filter(x => x.topic === t.id); return <div className="row" key={t.id}><span><b>{t.name}</b><small>NCERT {t.sec}</small></span><span>{right(ys, P)} / {ys.length}</span><button className="btn ghost" onClick={() => go(c.id, 'explainers', t.id)}><Box size={16} />Explain in 3D</button></div> })}</section></>
}

function Drill({ c, items, P, start, Card }) {
  const [topic, setTopic] = useState('all')
  // Order is fixed when the drill opens: due mistakes first, then new, then known.
  const order = useMemo(() => { const w = x => isDue(P[x.id]) ? 0 : isKnown(P[x.id]) ? 2 : 1; const xs = items.filter(x => topic === 'all' || x.topic === topic).sort((a, b) => w(a) - w(b)); const i = xs.findIndex(x => x.id === start); if (i > 0) xs.unshift(xs.splice(i, 1)[0]); return xs }, [topic])
  const [i, setI] = useState(0), item = order[i]
  return <div className="drill"><div className="bar-top"><select aria-label="Topic" id="topic" value={topic} onChange={e => { setTopic(e.target.value); setI(0) }}><option value="all">All topics</option>{c.topics.filter(t => items.some(x => x.topic === t.id)).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select><span>{Math.min(i + 1, order.length)} of {order.length}</span></div>
    {item ? <Card key={item.id + i} item={item} next={() => setI(i + 1)} /> : <div className="card done"><h2>Set finished</h2><p>Mistakes are saved and come first next time.</p><button className="btn" onClick={() => { setI(0) }}>Go again</button></div>}</div>
}
const Verdict = ({ r }) => r && <div className={'verdict ' + r.status} role="status">{r.status === 'right' ? <Check size={18} /> : <X size={18} />}<span>{r.msg}</span></div>

function FormulaCard({ item, next }) {
  const [t, setT] = useState(''), [r, setR] = useState(null), [show, setShow] = useState(false), [used, setUsed] = useState(false), box = useRef()
  const right = r?.status === 'right'
  const submit = e => { e.preventDefault(); if (right) return next(); const x = checkFormula(item, t); setR(x); if (x.status !== 'unreadable' && !show && !(used && x.status === 'right')) record(item.id, x.status === 'right', x.msg); if (x.status === 'wrong') setUsed(true) }
  const add = s => { const b = box.current, a = b.selectionStart; setT(t.slice(0, a) + s + t.slice(b.selectionEnd)); requestAnimationFrame(() => { b.focus(); b.setSelectionRange(a + s.length, a + s.length) }) }
  return <form className="card q" onSubmit={submit}><small>{item.tn}</small><h2>{item.ask}</h2>
    <div className="answer"><label htmlFor="ans"><Tex>{item.lhs + '='}</Tex></label><input id="ans" ref={box} autoFocus autoComplete="off" autoCapitalize="off" spellCheck="false" value={t} onChange={e => { setT(e.target.value); if (!right) setR(null) }} placeholder="Type it from memory" /></div>
    <div className="keys">{[...item.vars, '^', '/', '(', ')', 'sqrt(', 'log(', 'ln('].map(k => <button type="button" key={k} onClick={() => add(k)}>{{ dn: 'Δn', dG0: 'ΔG°', alpha: 'α', 'sqrt(': '√' }[k] || k.replace(/(.)\($/, '$1')}</button>)}</div>
    <Verdict r={r} />{(show || right) && <div className="reveal"><Tex>{item.lhs + '=' + item.tex}</Tex></div>}
    <div className="acts"><button className="btn">{right ? 'Next' : 'Check'}<ArrowRight size={16} /></button>{used && !right && !show && <button type="button" className="btn ghost" onClick={() => setShow(true)}>Show formula</button>}{!right && <button type="button" className="btn ghost" onClick={next}>Skip</button>}</div></form>
}
const Code = ({ children }) => <pre className="code">{children}</pre>
function QuestionCard({ item, next }) {
  if (item.kind === 'code') return <CodeCard item={item} next={next} />
  return <AskCard item={item} next={next} />
}
function AskCard({ item, next }) {
  const [t, setT] = useState(''), [r, setR] = useState(null), [used, setUsed] = useState(false), [show, setShow] = useState(false), right = r?.status === 'right', typed = item.kind !== 'choice', out = item.kind === 'output'
  const check = { number: checkNumber, text: checkText, output: checkOutput }[item.kind]
  const mark = x => { setR(x); if (x.status !== 'unreadable' && !show && !(used && x.status === 'right')) record(item.id, x.status === 'right', x.msg); if (x.status === 'wrong') setUsed(true) }
  const on = e => { setT(e.target.value); if (!right) setR(null) }
  const ans = item.kind === 'number' ? `${+item.answer.toPrecision(3)} ${item.unit}` : item.kind === 'text' ? item.accept[0] : item.answer
  return <form className="card q" onSubmit={e => { e.preventDefault(); right || (!typed && r) ? next() : typed && mark(check(item, t)) }}><small>{item.tn}</small><h2>{item.q}</h2>{item.code && <Code>{item.code}</Code>}
    {out ? <textarea id="ans" aria-label="Output" autoFocus spellCheck="false" rows={4} value={t} onChange={on} placeholder="Type exactly what it prints" onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form.requestSubmit() }} />
      : typed ? <div className="answer"><input id="ans" aria-label="Your answer" autoFocus autoComplete="off" autoCapitalize="off" spellCheck="false" value={t} onChange={on} placeholder={item.kind === 'number' ? 'e.g. 1.2e-3' : 'Your answer'} />{item.unit && <label htmlFor="ans">{item.unit}</label>}</div>
      : <div className="opts">{item.opts.map((o, i) => <button type="button" key={o} disabled={!!r} className={r ? (i === item.answer ? 'yes' : i === t ? 'no' : '') : ''} onClick={() => { setT(i); mark({ status: i === item.answer ? 'right' : 'wrong', msg: item.why }) }}>{o}</button>)}</div>}
    <Verdict r={r} />{show && typed && (out ? <Code>{ans}</Code> : <div className="reveal">{ans}</div>)}
    <div className="acts">{(typed || r) && <button className="btn">{right || !typed ? 'Next' : 'Check'}<ArrowRight size={16} /></button>}{typed && used && !right && !show && <button type="button" className="btn ghost" onClick={() => setShow(true)}>Show answer</button>}{!r && <button type="button" className="btn ghost" onClick={next}>Skip</button>}{typed && r?.status === 'wrong' && <button type="button" className="btn ghost" onClick={next}>Move on</button>}</div></form>
}
// Runs his program on real inputs and reports the first case that fails.
function CodeCard({ item, next }) {
  const [t, setT] = useState(item.starter || ''), [r, setR] = useState(null), [busy, setBusy] = useState(false), [used, setUsed] = useState(false), [show, setShow] = useState(false), right = r?.status === 'right'
  useEffect(warmPython, [])
  async function run() {
    setBusy(true); let v = { status: 'right', msg: `Passed all ${item.tests.length} tests.` }
    try { for (const [inp, want] of item.tests) { const o = await runPython(t, inp); const shown = inp ? `Input ${inp.split('\n').join(', ')}: ` : ''
      if (o.error) { v = { status: 'wrong', msg: shown + o.error }; break }
      const c = checkOutput({ answer: want, why: '' }, o.out || ' '); if (c.status !== 'right') { v = { status: 'wrong', msg: `${shown}expected “${want.trim()}” but got “${o.out.trim() || 'nothing'}”.` }; break } } }
    catch (e) { setBusy(false); return setR({ status: 'unreadable', msg: 'Python could not start: ' + e.message }) }
    setBusy(false); setR(v); if (!show && !(used && v.status === 'right')) record(item.id, v.status === 'right', v.msg); if (v.status === 'wrong') setUsed(true)
  }
  const key = e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const b = e.currentTarget, a = b.selectionStart; setT(t.slice(0, a) + '    ' + t.slice(b.selectionEnd)); requestAnimationFrame(() => b.setSelectionRange(a + 4, a + 4)) } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run() } }
  return <div className="card q"><small>{item.tn}</small><h2>{item.q}</h2><p className="mute">Use input() with no message, and print only the answer.</p><textarea id="ans" aria-label="Your program" className="editor" spellCheck="false" autoCapitalize="off" rows={12} value={t} onChange={e => { setT(e.target.value); setR(null) }} onKeyDown={key} />
    <Verdict r={r} />{show && <Code>{item.solution}</Code>}<div className="acts">{right ? <button className="btn" onClick={next}>Next<ArrowRight size={16} /></button> : <button className="btn" disabled={busy || !t.trim()} onClick={run}>{busy ? 'Running' : 'Run and check'}</button>}{used && !show && !right && <button className="btn ghost" onClick={() => setShow(true)}>Show one solution</button>}{!right && <button className="btn ghost" onClick={next}>Skip</button>}</div></div>
}

async function shrink(file) {
  const b = await createImageBitmap(file), k = Math.min(1, 1100 / Math.max(b.width, b.height)), c = document.createElement('canvas')
  c.width = b.width * k; c.height = b.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.88)
}
function Derivations({ c, P, id }) {
  const d = c.derivations.find(x => x.id === id) || c.derivations[0]
  return <div className="split"><div className="card list">{c.derivations.map(x => <a key={x.id} href={`#${c.id}/derivations/${x.id}`} className={x.id === d.id ? 'on' : ''}><span><b>{x.title}</b><small>{x.tn}</small></span>{isDue(P[x.id]) ? <X size={16} className="bad" /> : isKnown(P[x.id]) ? <Check size={16} className="good" /> : null}</a>)}</div><Derive key={d.id} d={d} /></div>
}
function Derive({ d }) {
  const [img, setImg] = useState(null), [busy, setBusy] = useState(''), [text, setText] = useState(''), [lines, setLines] = useState(null), [res, setRes] = useState(null), [sure, setSure] = useState([]), [err, setErr] = useState(''), [show, setShow] = useState(false), [model, setModel] = useState(null), ac = useRef()
  useEffect(() => { fetch('/api/status?warm').then(r => r.json()).then(setModel).catch(() => setModel({ ready: false, web: true })); return () => ac.current?.abort() }, [])
  async function run(payload) {
    ac.current?.abort(); const ctl = ac.current = new AbortController(); setRes(null); setSure([]); setErr(''); setBusy(payload.image ? 'Reading your page' : 'Checking each line'); if (payload.image) { setText(''); setLines(null) }
    try {
      const r = await fetch('/api/mark', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: d.id, ...payload }), signal: ctl.signal })
      if (!r.ok) throw new Error('Marking failed (' + r.status + ')')
      const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = ''
      for (;;) { const { value, done } = await rd.read(); if (done) break; buf += value; const ls = buf.split('\n'); buf = ls.pop()
        for (const l of ls) { const { t, v } = JSON.parse(l); if (t === 'read') setText(s => s + v); if (t === 'lines') { setLines(v); setBusy('Checking each line') } if (t === 'sure') setSure(v); if (t === 'error') throw new Error(v)
          if (t === 'result') { setRes(v); const ok = v.lines.every(x => x.ok); record(d.id, ok, v.summary) } } }
    } catch (e) { if (e.name !== 'AbortError') setErr(e.message) } finally { if (ac.current === ctl) setBusy('') }
  }
  const pick = async f => { if (!f) return; try { const u = await shrink(f); setImg(u); run({ image: u.split(',')[1] }) } catch { setErr('That file is not a photo I can open. Use JPG, PNG or HEIC from Safari.') } }
  const first = res?.lines.find(x => !x.ok)
  if (model?.web) return <TypedDerive d={d} />
  return <div className="card q"><small>{d.tn}</small><h2>{d.ask}</h2><p className="mute">Write it on paper, then add a photo.</p>
    <label className="drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}><input id="photo" type="file" accept="image/*" disabled={!!busy} onChange={e => { pick(e.target.files[0]); e.target.value = '' }} />{img ? <img src={img} alt="Your page" /> : <><Upload size={22} /><b>Drop a photo or choose one</b></>}</label>
    {model && !model.ready && <div className="verdict unreadable">The marking model isn't running yet. Start Ollama, then reload.</div>}
    {busy && <div className="busy" role="status"><i />{busy}</div>}{busy && !lines && text && <pre>{text}</pre>}{err && <div className="verdict wrong" role="alert"><X size={18} />{err}</div>}
    {res && <div className={'verdict ' + (first ? 'wrong' : 'right')}>{first ? <X size={18} /> : <Check size={18} />}<span>{res.summary}{first && !res.proven && <small className="soft">The model judged this line by reading it, and it can be wrong. Compare with the model steps.</small>}</span></div>}
    {lines && <div className="lines"><p className="mute">This is what I read. Fix any misread line and check again.</p>{lines.map((l, i) => { const m = (res?.lines || sure).find(x => x.n === i + 1); return <div key={i} className={m ? (m.maybe ? 'maybe' : m.ok ? 'ok' : 'bad') : ''}><span>{i + 1}</span><div><input aria-label={'Line ' + (i + 1)} value={l} onChange={e => { setSure([]); setLines(lines.map((x, j) => j === i ? e.target.value : x)) }} />{m && (!m.ok || m.maybe) && <small>{m.maybe ? 'Not sure about this one: ' : ''}{m.reason}</small>}</div></div> })}</div>}
    {res?.missing.length > 0 && <div><b>Steps to double-check you showed</b><ul>{res.missing.map(x => <li key={x}>{x}</li>)}</ul></div>}
    <div className="acts">{lines && !busy && <button className="btn" onClick={() => run({ lines })}>Check again</button>}{res && <button className="btn ghost" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} model steps</button>}</div>
    {show && <ol className="steps">{d.key.map(k => <li key={k}>{k}</li>)}</ol>}</div>
}
// The public link has no marking model behind it, so lines are typed and only the exact algebra check runs, in the browser.
function TypedDerive({ d }) {
  const [t, setT] = useState(''), [res, setRes] = useState(null), [show, setShow] = useState(false)
  const check = e => { e.preventDefault(); const lines = t.split('\n').map(x => x.trim()).filter(Boolean); if (!lines.length) return
    const v = checkLines(d.key, lines), bad = v.findIndex(x => typeof x === 'string'); setRes({ lines, v, bad, open: v.filter(x => x === null).length })
    if (!show && (bad >= 0 || v.every(x => x === true))) record(d.id, bad < 0, bad < 0 ? 'Every line checked.' : `First mistake is on line ${bad + 1}. ${v[bad]}`) }
  return <form className="card q" onSubmit={check}><small>{d.tn}</small><h2>{d.ask}</h2><p className="mute">Write it on paper first, then type your lines here, one step per line. Photo marking works only in the version on your Mac.</p>
    <textarea id="lines" aria-label="Your derivation" className="editor" spellCheck="false" autoCapitalize="off" rows={8} value={t} onChange={e => { setT(e.target.value); setRes(null) }} />
    {res && <div className={'verdict ' + (res.bad >= 0 ? 'wrong' : res.open ? 'unreadable' : 'right')} role="status"><span>{res.bad >= 0 ? `First mistake is on line ${res.bad + 1}. ${res.v[res.bad]}` : res.open ? `No algebra mistakes found. ${res.open} of ${res.lines.length} lines could not be checked. Compare those with the model steps.` : 'Every line checked. No mistakes found.'}</span></div>}
    {res && <div className="lines">{res.lines.map((l, i) => <div key={i} className={res.v[i] === true ? 'ok' : res.v[i] ? 'bad' : 'maybe'}><span>{i + 1}</span><div><p>{l}</p>{res.v[i] !== true && <small>{res.v[i] || 'Not checked'}</small>}</div></div>)}</div>}
    <div className="acts"><button className="btn" disabled={!t.trim()}>Check</button>{res && <button type="button" className="btn ghost" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} model steps</button>}</div>
    {show && <ol className="steps">{d.key.map(k => <li key={k}>{k}</li>)}</ol>}</form>
}
function Explainers({ c, id }) {
  const t = c.topics.find(x => x.id === id) || c.topics[0], tabs = useRef()
  useEffect(() => { const b = tabs.current, a = b.querySelector('.on'); b.scrollLeft = a.offsetLeft - b.offsetLeft - 40 }, [t.id])
  return <><div className="tabs" ref={tabs}>{c.topics.map(x => <a key={x.id} href={`#${c.id}/explainers/${x.id}`} className={x.id === t.id ? 'on' : ''}>{x.name}</a>)}</div><Suspense fallback={<div className="stage" />}><Explainer key={c.id + t.id} id={`${c.id}:${t.id}`} /></Suspense></>
}
const Mistakes = ({ due, P }) => due.length ? <div className="card list wide">{due.map(x => <a key={x.id} href={`#${x.ch}/${x.type}/${x.id}`}><span><b>{x.ask || x.q}</b><small>{chapters[x.ch].name}. {P[x.id].msg}</small></span><ArrowRight size={16} /></a>)}</div> : <div className="card done"><h2>Nothing to fix</h2><p>Anything you get wrong lands here until you get it right twice in a row.</p><button className="btn" onClick={() => go('')}>Pick a chapter</button></div>
