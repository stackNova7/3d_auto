import { useEffect } from 'react'
import { ME, PLACES, type Place } from '../content'
import { PlaceBody } from './Place'

const of = (k: Place['kind']) => PLACES.filter((p) => p.kind === k)

export function PlainPage({ canDrive }: { canDrive: boolean }) {
  useEffect(() => {
    document.body.classList.add('reading')
    return () => document.body.classList.remove('reading')
  }, [])
  const tint = (p: Place) => ({ '--c': p.color, '--band': p.color }) as React.CSSProperties
  return (
    <div className="page">
      <header>
        <h1>{ME.name}</h1>
        <p className="lede">{ME.line}</p>
        <div className="row">
          {canDrive && <a className="btn primary noprint" href="#city">Drive through the city</a>}
          <a className="btn" href={`mailto:${ME.email}`}>Write an email</a>
          <a className="btn" href={ME.github} target="_blank" rel="noreferrer">GitHub</a>
          <a className="btn" href={ME.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          {ME.resume
            ? <a className="btn" href={ME.resume} download>Download resume</a>
            : <button type="button" className="btn noprint" onClick={() => window.print()}>Print or save as PDF</button>}
        </div>
        {!canDrive && <p className="keys noprint">This browser cannot draw the 3D city, so here is everything in it.</p>}
      </header>
      <main>
        <section>
          <h2>Projects</h2>
          <ul className="work">
            {of('project').map((p) => (
              <li key={p.id} style={tint(p)}>
                <div><h3>{p.name}</h3><p className="short">{p.short}</p></div>
                <div className="measure"><PlaceBody p={p} /></div>
              </li>
            ))}
          </ul>
        </section>
        {[...of('about'), ...of('skills'), ...of('contact')].map((p) => (
          <section key={p.id} style={tint(p)}>
            <h2>{p.name}</h2>
            <div className={p.kind === 'skills' ? undefined : 'measure'}><PlaceBody p={p} /></div>
          </section>
        ))}
      </main>
    </div>
  )
}
