import { useEffect, useMemo, useState } from 'react'
import { Boxes, Lightbulb, Hammer, Plus, Minus, Trash2, RotateCw, ChevronLeft, ChevronRight, Camera, Download, CheckCircle2, AlertTriangle } from 'lucide-react'
import IsoView from './IsoView.jsx'
import { COLORS, PART_TYPES, typeLabel, splitKey } from './parts.js'
import { BUILDS, stepsOf } from './builds.js'
import { inventoryMap, partsOf, rankBuilds } from './engine.js'
import { fetchSet } from './rebrickable.js'
import { detectorAvailable } from './detector.js'

const LS = { inv: 'brick.inventory', key: 'brick.rbkey', ignore: 'brick.ignoreColor' }
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* stockage indisponible */ } }

// --- Boîtes de démonstration (calculées à partir des modèles, donc toujours cohérentes) ---
const sum = (ids, extra = []) => {
  const m = new Map()
  for (const b of BUILDS.filter((b) => ids.includes(b.id))) for (const [k, q] of partsOf(b.bricks)) m.set(k, (m.get(k) || 0) + q)
  for (const [k, q] of extra) m.set(k, (m.get(k) || 0) + q)
  return [...m].map(([k, qty]) => { const [type, color] = splitKey(k); return { type, color, qty } })
}
const PRESETS = [
  { name: 'Boîte village', hint: 'maison + pommier + quelques extras', inv: sum(['maison', 'arbre'], [['1x2|blue', 6], ['2x2|yellow', 4]]) },
  { name: 'Grande boîte', hint: 'de quoi tout construire', inv: sum(BUILDS.map((b) => b.id), [['1x4|blue', 8], ['2x4|green', 4]]) },
  { name: 'Poignée de briques', hint: 'un peu de tout, rien de complet', inv: [
    { type: '2x4', color: 'red', qty: 3 }, { type: '2x4', color: 'white', qty: 2 }, { type: '1x2', color: 'white', qty: 5 },
    { type: '2x2', color: 'blue', qty: 3 }, { type: '1x1', color: 'gray', qty: 4 }, { type: '2x6p', color: 'black', qty: 1 },
    { type: '4x4p', color: 'green', qty: 1 }, { type: '2x2', color: 'brown', qty: 2 } ] },
]

const one = (type, color) => [{ x: 0, y: 0, z: 0, ...(({ w, d, h }) => ({ w, d, h }))(PART_TYPES[type]), c: color }]
const Thumb = ({ type, color, size = 44 }) => (
  <div style={{ width: size, height: size }} className="shrink-0"><IsoView full={one(type, color)} /></div>
)
const Dot = ({ color }) => <span className="inline-block w-3 h-3 rounded-full ring-1 ring-white/30" style={{ background: COLORS[color].hex }} />

export default function BrickApp() {
  const [tab, setTab] = useState('parts')
  const [inv, setInv] = useState(() => load(LS.inv, []))
  const [ignoreColor, setIgnoreColor] = useState(() => load(LS.ignore, false))
  const [buildId, setBuildId] = useState(BUILDS[0].id)
  const [step, setStep] = useState(0)
  const [rot, setRot] = useState(2)

  useEffect(() => save(LS.inv, inv), [inv])
  useEffect(() => save(LS.ignore, ignoreColor), [ignoreColor])

  const invMap = useMemo(() => inventoryMap(inv), [inv])
  const ranked = useMemo(() => rankBuilds(invMap, BUILDS, { ignoreColor }), [invMap, ignoreColor])
  const total = inv.reduce((n, p) => n + p.qty, 0)

  const open = (id) => { setBuildId(id); setStep(0); setTab('build') }
  const bump = (type, color, d) => setInv((cur) => {
    const i = cur.findIndex((p) => p.type === type && p.color === color)
    if (i < 0) return d > 0 ? [...cur, { type, color, qty: d }] : cur
    const qty = cur[i].qty + d
    return qty <= 0 ? cur.filter((_, j) => j !== i) : cur.map((p, j) => (j === i ? { ...p, qty } : p))
  })

  const tabs = [['parts', 'Mes pièces', Boxes], ['ideas', 'Idées', Lightbulb], ['build', 'Construire', Hammer]]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-4">
          <div className="font-extrabold tracking-tight text-lg">🧱 BrickBuddy</div>
          <nav className="flex gap-1 ml-auto">
            {tabs.map(([id, label, ico]) => {
              const Icon = ico
              return (
              <button key={id} onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${tab === id ? 'bg-amber-400 text-slate-900' : 'text-slate-300 hover:bg-white/10'}`}>
                <Icon size={16} /> <span className="hidden sm:inline">{label}</span>
              </button>
            )})}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {tab === 'parts' && <Parts inv={inv} setInv={setInv} bump={bump} total={total} goIdeas={() => setTab('ideas')} />}
        {tab === 'ideas' && <Ideas ranked={ranked} total={total} ignoreColor={ignoreColor} setIgnoreColor={setIgnoreColor} open={open} goParts={() => setTab('parts')} />}
        {tab === 'build' && <Build key={buildId} buildId={buildId} setBuildId={(id) => { setBuildId(id); setStep(0) }} step={step} setStep={setStep} rot={rot} setRot={setRot} ranked={ranked} />}
      </main>
    </div>
  )
}

/* ------------------------------ Mes pièces ------------------------------ */
function Parts({ inv, setInv, bump, total, goIdeas }) {
  const [type, setType] = useState('2x4')
  const [color, setColor] = useState('red')
  const [qty, setQty] = useState(1)
  const [setNum, setSetNum] = useState('')
  const [apiKey, setApiKey] = useState(() => load(LS.key, ''))
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)

  const importSet = async () => {
    setBusy(true); setStatus(null)
    try {
      save(LS.key, apiKey)
      const { parts, ignored } = await fetchSet(setNum.trim(), apiKey.trim())
      setInv((cur) => { const next = [...cur]; for (const p of parts) { const i = next.findIndex((q) => q.type === p.type && q.color === p.color); if (i < 0) next.push(p); else next[i] = { ...next[i], qty: next[i].qty + p.qty } } return next })
      setStatus({ ok: true, msg: `${parts.reduce((n, p) => n + p.qty, 0)} pièces importées. ${ignored} pièces ignorées (formes pas encore gérées).` })
    } catch (e) { setStatus({ ok: false, msg: e.message || 'Import impossible.' }) } finally { setBusy(false) }
  }

  const sorted = [...inv].sort((a, b) => a.type.localeCompare(b.type, undefined, { numeric: true }) || a.color.localeCompare(b.color))

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section>
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-xl font-bold">Mon stock <span className="text-slate-400 text-base font-normal">· {total} pièces</span></h2>
          {inv.length > 0 && <div className="flex gap-3">
            <button onClick={goIdeas} className="text-sm font-semibold text-amber-300 hover:underline">Voir les idées →</button>
            <button onClick={() => setInv([])} className="text-sm text-slate-400 hover:text-red-400 flex items-center gap-1"><Trash2 size={14} /> Vider</button>
          </div>}
        </div>

        {inv.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-slate-400">
            <p className="mb-4">Aucune pièce pour l'instant. Charge une boîte de démo, importe un set, ou ajoute tes pièces à la main.</p>
            <div className="flex flex-wrap justify-center gap-2">
              {PRESETS.map((p) => <button key={p.name} onClick={() => setInv(p.inv)} className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-2 text-sm text-slate-100"><b>{p.name}</b><br /><span className="text-xs text-slate-400">{p.hint}</span></button>)}
            </div>
          </div>
        ) : (
          <ul className="grid sm:grid-cols-2 gap-2">
            {sorted.map((p) => (
              <li key={p.type + p.color} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                <Thumb type={p.type} color={p.color} />
                <div className="min-w-0 flex-1"><div className="text-sm font-medium truncate">{typeLabel(p.type)}</div><div className="text-xs text-slate-400 flex items-center gap-1.5"><Dot color={p.color} />{COLORS[p.color].name}</div></div>
                <div className="flex items-center gap-1">
                  <button aria-label="Retirer" onClick={() => bump(p.type, p.color, -1)} className="p-1.5 rounded-md hover:bg-white/10"><Minus size={14} /></button>
                  <span className="w-7 text-center tabular-nums font-semibold">{p.qty}</span>
                  <button aria-label="Ajouter" onClick={() => bump(p.type, p.color, 1)} className="p-1.5 rounded-md hover:bg-white/10"><Plus size={14} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <aside className="space-y-4">
        <div className="rounded-2xl bg-white/5 p-4">
          <h3 className="font-bold mb-3">Ajouter des pièces</h3>
          <label className="block text-xs text-slate-400 mb-1">Forme</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm mb-3">
            {Object.keys(PART_TYPES).map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
          </select>
          <label className="block text-xs text-slate-400 mb-1">Couleur</label>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {Object.entries(COLORS).map(([id, c]) => (
              <button key={id} title={c.name} aria-label={c.name} onClick={() => setColor(id)}
                className={`w-7 h-7 rounded-full ring-2 transition ${color === id ? 'ring-amber-400 scale-110' : 'ring-white/20'}`} style={{ background: c.hex }} />
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Thumb type={type} color={color} size={56} />
            <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, +e.target.value || 1))} className="w-16 rounded-lg bg-slate-800 px-2 py-2 text-sm" />
            <button onClick={() => bump(type, color, qty)} className="flex-1 rounded-lg bg-amber-400 text-slate-900 font-semibold py-2 text-sm hover:bg-amber-300">Ajouter</button>
          </div>
        </div>

        <div className="rounded-2xl bg-white/5 p-4">
          <h3 className="font-bold mb-1 flex items-center gap-2"><Download size={16} /> Importer un set</h3>
          <p className="text-xs text-slate-400 mb-3">Numéro de set LEGO (ex. 10696) via Rebrickable. Clé API gratuite sur rebrickable.com/api.</p>
          <input value={setNum} onChange={(e) => setSetNum(e.target.value)} placeholder="N° de set" className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm mb-2" />
          <input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Clé API Rebrickable" type="password" className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm mb-2" />
          <button disabled={busy || !setNum || !apiKey} onClick={importSet} className="w-full rounded-lg bg-white/10 py-2 text-sm font-semibold hover:bg-white/20 disabled:opacity-40">{busy ? 'Import…' : 'Importer'}</button>
          {status && <p className={`text-xs mt-2 ${status.ok ? 'text-emerald-400' : 'text-red-400'}`}>{status.msg}</p>}
        </div>

        <div className="rounded-2xl bg-white/5 p-4">
          <h3 className="font-bold mb-1 flex items-center gap-2"><Camera size={16} /> Scanner un tas</h3>
          <p className="text-xs text-slate-400">{detectorAvailable ? '' : 'Pas encore branché : il faut un modèle de détection de briques (voir src/brick/detector.js). Tout le reste fonctionne déjà avec la saisie manuelle ou l\'import.'}</p>
        </div>

        {inv.length > 0 && (
          <div className="rounded-2xl bg-white/5 p-4">
            <h3 className="font-bold mb-2">Boîtes de démo</h3>
            <div className="flex flex-col gap-1.5">{PRESETS.map((p) => <button key={p.name} onClick={() => setInv(p.inv)} className="text-left rounded-lg bg-white/5 hover:bg-white/10 px-3 py-2 text-sm">{p.name} <span className="text-xs text-slate-400">· {p.hint}</span></button>)}</div>
          </div>
        )}
      </aside>
    </div>
  )
}

/* -------------------------------- Idées -------------------------------- */
function Ideas({ ranked, total, ignoreColor, setIgnoreColor, open, goParts }) {
  const ready = ranked.filter((r) => r.match.ok).length
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="text-xl font-bold">Que construire ?</h2>
        <span className="text-sm text-slate-400">{total === 0 ? 'Ajoute des pièces pour voir ce qui est possible.' : `${ready} modèle${ready > 1 ? 's' : ''} constructible${ready > 1 ? 's' : ''} sur ${ranked.length}`}</span>
        <label className="ml-auto flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
          <input type="checkbox" checked={ignoreColor} onChange={(e) => setIgnoreColor(e.target.checked)} className="accent-amber-400" />
          Ignorer les couleurs
        </label>
      </div>
      {total === 0 && <button onClick={goParts} className="mb-4 text-sm font-semibold text-amber-300 hover:underline">← Ajouter des pièces</button>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ranked.map(({ build, match }) => (
          <button key={build.id} onClick={() => open(build.id)} className="text-left rounded-2xl bg-white/5 hover:bg-white/10 transition overflow-hidden group">
            <div className="h-44 bg-gradient-to-b from-slate-800 to-slate-900"><IsoView full={build.bricks} /></div>
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">{build.name}</h3>
                {match.ok ? <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400"><CheckCircle2 size={14} /> Constructible</span>
                  : <span className="text-xs font-semibold text-amber-300">Il manque {match.lacking}</span>}
              </div>
              <p className="text-xs text-slate-400 mt-1">{build.desc}</p>
              <div className="mt-3 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className={`h-full ${match.ok ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ width: `${Math.round(match.ratio * 100)}%` }} /></div>
              <div className="mt-2 flex justify-between text-xs text-slate-400"><span>{build.level} · {build.bricks.length} pièces</span><span>{Math.round(match.ratio * 100)} % dispo</span></div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------ Construire ------------------------------ */
function Build({ buildId, setBuildId, step, setStep, rot, setRot, ranked }) {
  const entry = ranked.find((r) => r.build.id === buildId) || ranked[0]
  const { build, match } = entry
  const steps = useMemo(() => stepsOf(build), [build])
  const cur = steps[Math.min(step, steps.length - 1)]
  const need = useMemo(() => [...partsOf(build.bricks.slice(cur.from, cur.to))].map(([k, n]) => { const [type, color] = splitKey(k); return { type, color, n } }), [build, cur])

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return
      if (e.key === 'ArrowRight') setStep((s) => Math.min(s + 1, steps.length - 1))
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(s - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [steps.length, setStep])

  const last = step >= steps.length - 1
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <section>
        <div className="flex flex-wrap gap-2 mb-3">
          {ranked.map(({ build: b, match: m }) => (
            <button key={b.id} onClick={() => setBuildId(b.id)} className={`rounded-full px-3 py-1 text-sm ${b.id === buildId ? 'bg-amber-400 text-slate-900 font-semibold' : 'bg-white/10 hover:bg-white/20'}`}>
              {b.name}{m.ok && <span className="ml-1">✓</span>}
            </button>
          ))}
        </div>

        <div className="relative h-[420px] rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 overflow-hidden">
          <IsoView full={build.bricks} count={cur.to} hlFrom={cur.from} hlTo={cur.to} rot={rot} />
          <button onClick={() => setRot((r) => (r + 1) & 3)} className="absolute top-3 right-3 flex items-center gap-1.5 rounded-lg bg-slate-950/70 hover:bg-slate-950 px-3 py-1.5 text-sm"><RotateCw size={14} /> Tourner</button>
          <div className="absolute top-3 left-3 rounded-lg bg-slate-950/70 px-3 py-1.5 text-sm font-semibold">Étape {Math.min(step, steps.length - 1) + 1} / {steps.length}</div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button disabled={step === 0} onClick={() => setStep(step - 1)} className="rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 p-2.5" aria-label="Étape précédente"><ChevronLeft /></button>
          <input type="range" min={0} max={steps.length - 1} value={step} onChange={(e) => setStep(+e.target.value)} className="flex-1 accent-amber-400" aria-label="Étape" />
          <button disabled={last} onClick={() => setStep(step + 1)} className="rounded-lg bg-amber-400 text-slate-900 hover:bg-amber-300 disabled:opacity-30 p-2.5" aria-label="Étape suivante"><ChevronRight /></button>
        </div>
        {last && <p className="mt-3 text-center font-semibold text-emerald-400">🎉 {build.name} terminé !</p>}
      </section>

      <aside className="space-y-4">
        <div className="rounded-2xl bg-white/5 p-4">
          <h3 className="font-bold mb-3">Pièces de cette étape</h3>
          <ul className="space-y-2">
            {need.map((p) => (
              <li key={p.type + p.color} className="flex items-center gap-3">
                <Thumb type={p.type} color={p.color} />
                <div className="flex-1 min-w-0 text-sm"><div className="truncate">{typeLabel(p.type)}</div><div className="text-xs text-slate-400 flex items-center gap-1.5"><Dot color={p.color} />{COLORS[p.color].name}</div></div>
                <span className="text-lg font-bold tabular-nums">×{p.n}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`rounded-2xl p-4 ${match.ok ? 'bg-emerald-500/10' : 'bg-amber-400/10'}`}>
          {match.ok ? <p className="text-sm text-emerald-300 flex items-center gap-2"><CheckCircle2 size={16} /> Tu as toutes les pièces.</p> : (
            <>
              <p className="text-sm text-amber-300 flex items-center gap-2 mb-2"><AlertTriangle size={16} /> Il manque {match.lacking} pièce{match.lacking > 1 ? 's' : ''}</p>
              <ul className="space-y-1 text-xs text-slate-300">
                {match.missing.map((m) => { const [type, color] = splitKey(m.key); return <li key={m.key} className="flex items-center gap-2">{color && COLORS[color] ? <Dot color={color} /> : null}{typeLabel(type)}{color && COLORS[color] ? ` ${COLORS[color].name.toLowerCase()}` : ''} <b className="ml-auto">−{m.lack}</b></li> })}
              </ul>
            </>
          )}
        </div>
        <p className="text-xs text-slate-500">Astuce : utilise les flèches ← → du clavier.</p>
      </aside>
    </div>
  )
}
