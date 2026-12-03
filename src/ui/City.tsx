import { useCallback, useEffect, useRef, useState } from 'react'
import { ME, nextPlace, placeById, PLACES, type Place, type PlaceId } from '../content'
import { drive, fare, meter, useApp } from '../state'
import { scrollRide } from '../world/tour-scroll'
import { PlaceBody } from './Place'

const coarse = () => window.matchMedia('(pointer: coarse)').matches
const tint = (p: Place) => ({ '--band': p.color, '--c': p.color }) as React.CSSProperties

/** Scroll position at which a stop's card is in full view. */
function scrollFor(id: PlaceId | 'top') {
  if (id === 'top') return 0
  const el = document.getElementById(id)!
  const r = el.getBoundingClientRect(), vh = window.innerHeight
  return r.top + window.scrollY - Math.max(84, (vh - r.height) / 2)
}
function goTo(id: PlaceId | 'top') {
  const to = scrollFor(id)
  const i = PLACES.findIndex((p) => p.id === id), here = PLACES.findIndex((p) => p.id === useApp.getState().place)
  if (id !== 'top' && (i === here + 1 || (here < 0 && i === 0 && window.scrollY < innerHeight))) scrollRide(to, 5)
  else { window.scrollTo({ top: to, behavior: 'instant' }); drive.cut() }
  if (id !== 'top') document.getElementById(`${id}-name`)?.focus({ preventScroll: true })
}

export function City({ onFail }: { onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { ready, mode, listOpen } = useApp()

  useEffect(() => {
    history.scrollRestoration = 'manual'
    let stop: (() => void) | undefined, gone = false
    import('../world/World')
      .then((m) => m.startWorld(canvas.current!))
      .then((s) => {
        if (gone) { s(); return }
        stop = s
        const id = location.hash.slice(1)
        if (PLACES.some((p) => p.id === id)) requestAnimationFrame(() => goTo(id as PlaceId))
      })
      .catch((e) => { console.error(e); if (!gone) onFail() })
    return () => {
      gone = true
      stop?.()
      document.body.classList.remove('driving')
      useApp.getState().set({ ready: false, mode: 'tour', top: true, place: null, near: null, hover: null, listOpen: false })
    }
  }, [onFail])

  // Free driving holds the page still; the tour picks up where it was left.
  useEffect(() => { document.body.classList.toggle('driving', mode !== 'tour') }, [mode])

  return (
    <>
      <div className="stage" data-live={mode !== 'tour'}>
        <canvas ref={canvas} role="img" aria-label="A toy Bengaluru seen from behind an auto-rickshaw that drives from place to place as the page scrolls." />
      </div>
      <a className="skip" href="#post" onClick={(e) => { e.preventDefault(); goTo('post') }}>Skip to contact</a>
      <Bar />
      <Flow />
      {ready && mode !== 'tour' && (
        <div className="hud">
          {mode !== 'parked' && <><div className="hud-meter"><Meter /></div><Prompt /></>}
          {mode === 'drive' && coarse() && <Touch />}
          {mode === 'parked' && <Panel />}
        </div>
      )}
      {listOpen && <Where />}
      <div className="loading" data-done={ready} aria-hidden={ready}>
        <strong>{ME.name}</strong>
        <span role="status">{ready ? '' : 'Setting out the toys'}</span>
      </div>
    </>
  )
}

/* ---------- top bar ---------- */

const JUMPS: [string, PlaceId][] = [['Work', 'foodwise'], ['About', 'bmsit'], ['Skills', 'garage'], ['Contact', 'post']]

function Bar() {
  const { mode, place, night, sound, set } = useApp()
  const touring = mode === 'tour'
  const now = place && (placeById(place).kind === 'project' ? 'foodwise' : place)
  return (
    <header className="bar">
      <a className="name" href="#top" onClick={(e) => { e.preventDefault(); if (!touring) drive.tour(); goTo('top') }}>{ME.name}</a>
      {touring && <Meter />}
      {touring
        ? (
          <nav className="jumps" aria-label="Places">
            {JUMPS.map(([t, id]) => <a key={id} href={`#${id}`} aria-current={now === id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); goTo(id) }}>{t}</a>)}
          </nav>
        )
        : <span className="jumps" />}
      <button type="button" className="btn where-btn" onClick={() => set({ listOpen: true })}>Where to?</button>
      {!touring && (
        <button type="button" className="icon-btn wide-only" data-tip={night ? 'Switch to day' : 'Switch to night'} aria-label={night ? 'Switch to day' : 'Switch to night'} onClick={() => set({ night: !night })}>
          {night
            ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.700 1.700M17.300 17.300 19 19M5 19l1.700-1.700M17.300 6.700 19 5" /></svg>
            : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z" /></svg>}
        </button>
      )}
      <button type="button" className="icon-btn wide-only" data-tip={sound ? 'Turn engine sound off' : 'Turn engine sound on'} aria-label={sound ? 'Turn engine sound off' : 'Turn engine sound on'} onClick={() => set({ sound: !sound })}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500Z" />{sound ? <path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /> : <path d="m16 10 4.500 4.500m0-4.500L16 14.500" />}</svg>
      </button>
      {touring
        ? <button type="button" className="btn primary" onClick={() => drive.start()}>Take the wheel</button>
        : <button type="button" className="btn primary" onClick={() => drive.tour()}>Back to the tour</button>}
      {touring && <Progress />}
    </header>
  )
}

/** A little road along the bar. The auto on it is how far the ride has come. */
function Progress() {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0, last = -1
    const step = () => {
      raf = requestAnimationFrame(step)
      if (Math.abs(meter.trip - last) < 0.0005 || !el.current) return
      last = meter.trip
      el.current.style.transform = `translateX(${last * (el.current.parentElement!.clientWidth - 40)}px)`
    }
    step()
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="progress" aria-hidden="true">
      <div ref={el}>
        <svg viewBox="0 0 40 26"><path d="M4 17V11C4 5 7 3 12 3h10c7 0 10 4 12 11l2 3z" fill="#f5b82e" stroke="#1b2a57" strokeWidth="1.500" /><path d="M3 14h32l2 7H3z" fill="#1f8a5b" stroke="#1b2a57" strokeWidth="1.500" /><path d="M22 6h3c3 0 5 3 6 7h-9z" fill="#d6ebf1" /><circle cx="10" cy="21" r="4.200" fill="#1b2a57" stroke="#fff" strokeWidth="1.500" /><circle cx="29" cy="21" r="4.200" fill="#1b2a57" stroke="#fff" strokeWidth="1.500" /></svg>
      </div>
    </div>
  )
}

/* ---------- the tour ---------- */

function Flow() {
  const mode = useApp((s) => s.mode)
  const ready = useApp((s) => s.ready)
  return (
    <main className="flow" inert={mode !== 'tour' || !ready} aria-hidden={mode !== 'tour'}>
      <section className="hero" id="top">
        <div className="card hero-card">
          <div className="bands" />
          <h1 className="sr">{ME.name}</h1>
          <p>{ME.line}</p>
          <div className="row">
            <button type="button" className="btn primary" onClick={() => goTo(PLACES[0].id)}>Start the ride</button>
            <a className="btn" href="#page">Read as a page</a>
          </div>
          <p className="keys">Scroll to ride through the city. One day, eight stops.</p>
        </div>
      </section>
      {PLACES.map((p, i) => <Stop key={p.id} p={p} left={i % 2 === 1} last={i === PLACES.length - 1} />)}
    </main>
  )
}

function Stop({ p, left, last }: { p: Place; left: boolean; last: boolean }) {
  return (
    <section className={left ? 'stop left' : 'stop'} aria-labelledby={`${p.id}-name`}>
      <article className="card" id={p.id} data-stop={p.id} style={tint(p)}>
        <div className="bands" />
        <h2 id={`${p.id}-name`} tabIndex={-1}>{p.name}</h2>
        <p className="spot">{p.spot}</p>
        <PlaceBody p={p} />
        {last ? <Fare /> : <button type="button" className="btn onward" onClick={() => goTo(nextPlace(p.id).id)}>Ride on to {nextPlace(p.id).name}</button>}
      </article>
    </section>
  )
}

function Fare() {
  const here = useApp((s) => s.place === 'post'), km = useKm()
  return (
    <div className="end">
      <p>{here ? `Your fare came to ₹${fare(km).toFixed(2)}. The ride is on me.` : 'The ride is on me.'}</p>
      <div className="links">
        <button type="button" className="btn" onClick={() => drive.start()}>Take the wheel</button>
        <button type="button" className="btn" onClick={() => goTo('top')}>Ride again from the start</button>
      </div>
    </div>
  )
}

/* ---------- fare meter: seven-segment digits, like the one in every auto ---------- */

const SEG: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' }
const BARS: Record<string, string> = {
  a: 'M3 1h8L9.500 3h-5z', g: 'M3.500 11 5 10h4l1.500 1L9 12H5z', d: 'M3 21h8l-1.500-2h-5z',
  f: 'M2 2v8l2-1.300V4z', b: 'M12 2v8l-2-1.300V4z', e: 'M2 20v-8l2 1.300V18z', c: 'M12 20v-8l-2 1.300V18z',
}
function Digits({ text }: { text: string }) {
  let x = 0
  return (
    <svg className="seg" viewBox={`0 0 ${[...text].reduce((w, c) => w + (c === '.' ? 5 : 15), 0)} 22`} aria-hidden="true">
      {[...text].map((c, i) => {
        const at = x
        x += c === '.' ? 5 : 15
        if (c === '.') return <circle key={i} className="on" cx={at + 1.5} cy={20} r={1.6} />
        return <g key={i} transform={`translate(${at} 0)`}>{Object.entries(BARS).map(([k, d]) => <path key={k} d={d} className={SEG[c]?.includes(k) ? 'on' : 'off'} />)}</g>
      })}
    </svg>
  )
}

/** Distance in tenths of a kilometre, shared by the meter and the final fare so both always agree. */
function useKm() {
  const [km, setKm] = useState(meter.km)
  useEffect(() => {
    const t = setInterval(() => setKm(Math.round(meter.km * 10) / 10), 120)
    return () => clearInterval(t)
  }, [])
  return km
}

function Meter() {
  const km = useKm()
  const f = fare(km).toFixed(2)
  return (
    <div className="meter" aria-label={`Fare ${f} rupees, ${km.toFixed(1)} kilometres`} role="group">
      <div><span>Fare ₹</span><Digits text={f.padStart(6, '0')} /></div>
      <div><span>Km</span><Digits text={km.toFixed(1).padStart(4, '0')} /></div>
    </div>
  )
}

/* ---------- free driving ---------- */

function Prompt() {
  const { mode, place, near, hover, drove } = useApp()
  const touch = coarse()
  let body = null
  if (mode === 'ride' && place) {
    body = <><span className="say" role="status">Riding to {placeById(place).name}</span><button type="button" className="btn primary" onClick={() => drive.skip()}>Skip the ride</button></>
  } else if (near) {
    body = <button type="button" className="btn primary" onClick={() => drive.getOff()}>Get off at {placeById(near).name}{!touch && <kbd>E</kbd>}</button>
  } else if (hover) {
    body = <span className="say">Click to ride to {placeById(hover).name}</span>
  } else if (!drove && mode === 'drive') {
    body = <span className="say">{touch ? 'Drag the stick to drive' : 'Arrow keys or WASD to drive, H to honk'}</span>
  }
  return <div className={touch && mode === 'drive' ? 'prompt touch' : 'prompt'}>{body}</div>
}

function Touch() {
  const knob = useRef<HTMLElement>(null), base = useRef<HTMLDivElement>(null)
  useEffect(() => () => { drive.stick.on = false; drive.stick.x = drive.stick.y = 0 }, [])
  const at = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect(), R = r.width / 2
    let x = (e.clientX - r.left - R) / (R * 0.72), y = (e.clientY - r.top - R) / (R * 0.72)
    const l = Math.hypot(x, y)
    if (l > 1) { x /= l; y /= l }
    Object.assign(drive.stick, { x, y, on: true })
    knob.current!.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`
    if (!useApp.getState().drove) useApp.getState().set({ drove: true })
  }
  const end = () => { Object.assign(drive.stick, { x: 0, y: 0, on: false }); knob.current!.style.transform = '' }
  return (
    <>
      <div ref={base} className="stick" role="img" aria-label="Driving stick" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at(e) }}
        onPointerMove={(e) => { if (drive.stick.on) at(e) }} onPointerUp={end} onPointerCancel={end}><i ref={knob} /></div>
      <button type="button" className="horn" onClick={() => drive.honk()}>Honk</button>
    </>
  )
}

function Panel() {
  const id = useApp((s) => s.place)!
  const p = placeById(id), next = nextPlace(id)
  const head = useRef<HTMLHeadingElement>(null), scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
    head.current?.focus({ preventScroll: true })
  }, [id])
  return (
    <aside className="panel" style={tint(p)} aria-labelledby="panel-name" role="dialog" aria-modal="false">
      <div className="bands" style={{ zIndex: 1 }} />
      <div className="panel-scroll" ref={scroll} tabIndex={-1}>
        <h2 id="panel-name" ref={head} tabIndex={-1}>{p.name}</h2>
        <p className="spot">{p.spot}</p>
        <PlaceBody p={p} />
      </div>
      <div className="panel-foot">
        <button type="button" className="btn primary" onClick={() => drive.rideTo(next.id)}>Ride to {next.name}</button>
        <button type="button" className="btn" onClick={() => { drive.leave(); document.querySelector<HTMLElement>('.where-btn')?.focus() }}>Keep driving</button>
      </div>
    </aside>
  )
}

function Where() {
  const ref = useRef<HTMLDialogElement>(null)
  const { visited, set, mode } = useApp()
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    ref.current?.showModal()
    return () => { if (back?.isConnected && document.activeElement === document.body) back.focus({ preventScroll: true }) }
  }, [])
  const choose = useCallback((id: PlaceId) => {
    ref.current?.close()
    if (mode === 'tour') goTo(id); else drive.rideTo(id)
  }, [mode])
  return (
    <dialog ref={ref} className="where" aria-labelledby="where-title" onClose={() => set({ listOpen: false })}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close() }}>
      <header>
        <div className="bands" />
        <h2 id="where-title">Where to?</h2>
        <button type="button" className="icon-btn" data-tip="Close the list" aria-label="Close the list" onClick={() => ref.current?.close()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <ul>
        {PLACES.map((p) => (
          <li key={p.id}>
            <button type="button" className="ride" style={tint(p)} onClick={() => choose(p.id)}>
              <span className="dot" aria-hidden="true" />
              <span><b>{p.name}</b><small>{p.short}</small></span>
              <em>{visited.includes(p.id) ? 'Seen' : ''}</em>
            </button>
          </li>
        ))}
      </ul>
      <footer><a className="btn" href="#page">Read it all as a page</a></footer>
    </dialog>
  )
}
