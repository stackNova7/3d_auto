// Rides by button: scroll the page for the visitor. Any touch, wheel or key hands control back.
let raf = 0
const stop = () => cancelAnimationFrame(raf)

export function scrollRide(to: number, seconds: number) {
  stop()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo({ top: to, behavior: 'instant' }); return }
  const from = window.scrollY, t0 = performance.now()
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.addEventListener(type, stop, { once: true, passive: true })
  const step = (now: number) => {
    const u = Math.min(1, Math.max(0, (now - t0) / (seconds * 1000)))
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2
    window.scrollTo({ top: from + (to - from) * e, behavior: 'instant' })
    if (u < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}
