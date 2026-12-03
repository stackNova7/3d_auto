// The words for one place. Used by the panel in the city and by the plain page.
import { useState } from 'react'
import { ME, type Place } from '../content'

export function PlaceBody({ p }: { p: Place }) {
  return (
    <>
      <div className="prose">{p.body.map((t) => <p key={t}>{t}</p>)}</div>
      {p.table && (
        <table>
          <caption>{p.table.caption}</caption>
          <thead><tr>{p.table.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {p.table.rows.map((r, i) => (
              <tr key={r[0]} className={i === p.table!.best ? 'best' : undefined}>
                <th scope="row">{r[0]}</th>
                {r.slice(1).map((c, j) => <td key={j}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {p.points && <ul className="points">{p.points.map((t) => <li key={t}>{t}</li>)}</ul>}
      {p.groups && (
        <ul className="skills two">
          {p.groups.map((g) => (
            <li key={g.name}><strong>{g.name}</strong>{g.items}<span>Used in: {g.where}</span></li>
          ))}
        </ul>
      )}
      {(p.stack || p.credit) && (
        <dl className="meta">
          {p.stack && <div><dt>Built with</dt><dd>{p.stack.join(', ')}</dd></div>}
          {p.credit && <div><dt>Credit</dt><dd>{p.credit}</dd></div>}
        </dl>
      )}
      {p.links && (
        <div className="links">
          {p.links.map((l, i) => (
            <a key={l.href} className={i === 0 && p.links!.length > 1 ? 'btn primary' : 'btn'} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
          ))}
        </div>
      )}
      {p.kind === 'contact' && <Contact />}
    </>
  )
}

function Contact() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(ME.email); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch { /* the address is on screen to select */ }
  }
  return (
    <>
      <a className="mail" href={`mailto:${ME.email}`}>{ME.email}</a>
      <div className="links">
        <a className="btn primary" href={`mailto:${ME.email}`}>Write an email</a>
        <button type="button" className="btn noprint" onClick={copy}>{copied ? 'Address copied' : 'Copy address'}</button>
        <a className="btn" href={ME.github} target="_blank" rel="noreferrer">GitHub</a>
        <a className="btn" href={ME.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        {ME.resume && <a className="btn" href={ME.resume} download>Download resume</a>}
      </div>
      <span className="sr" role="status">{copied ? 'Email address copied' : ''}</span>
    </>
  )
}
