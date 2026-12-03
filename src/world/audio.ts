// Sounds are made on the spot, so there is nothing to download.
let ctx: AudioContext | null = null
let engine: { osc: OscillatorNode; sub: OscillatorNode; gain: GainNode; filter: BiquadFilterNode } | null = null

function ac() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** The rubber-bulb horn: pom pom. */
export function horn() {
  const a = ac()
  for (const [at, f] of [[0, 392], [0.2, 330]]) {
    const t = a.currentTime + at
    const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter()
    o.type = 'sawtooth'; o2.type = 'square'
    o.frequency.setValueAtTime(f * 1.04, t); o.frequency.exponentialRampToValueAtTime(f * 0.94, t + 0.16)
    o2.frequency.setValueAtTime(f * 0.5, t)
    lp.type = 'lowpass'; lp.frequency.value = 1300; lp.Q.value = 4
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(a.destination)
    o.start(t); o2.start(t); o.stop(t + 0.2); o2.stop(t + 0.2)
  }
}

export function knock(force: number) {
  if (!ctx || !engine) return
  const t = ctx.currentTime
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = 'triangle'
  o.frequency.setValueAtTime(420 + Math.random() * 200, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.08)
  g.gain.setValueAtTime(Math.min(0.16, force * 0.014), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.12)
}

export function setEngine(on: boolean) {
  if (on && !engine) {
    const a = ac()
    const osc = a.createOscillator(), sub = a.createOscillator(), gain = a.createGain(), filter = a.createBiquadFilter()
    osc.type = 'sawtooth'; sub.type = 'square'
    filter.type = 'lowpass'; filter.frequency.value = 260
    gain.gain.value = 0
    osc.connect(filter); sub.connect(filter); filter.connect(gain); gain.connect(a.destination)
    osc.start(); sub.start()
    engine = { osc, sub, gain, filter }
  } else if (!on && engine) {
    engine.osc.stop(); engine.sub.stop(); engine.gain.disconnect()
    engine = null
  }
}

export function engineSpeed(v: number) {
  if (!engine || !ctx) return
  const t = ctx.currentTime, u = Math.min(1, Math.abs(v) / 18)
  engine.osc.frequency.setTargetAtTime(34 + u * 62, t, 0.08)
  engine.sub.frequency.setTargetAtTime(17 + u * 31, t, 0.08)
  engine.filter.frequency.setTargetAtTime(220 + u * 520, t, 0.1)
  engine.gain.gain.setTargetAtTime(0.03 + u * 0.035, t, 0.1)
}
