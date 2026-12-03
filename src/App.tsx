import { useCallback, useEffect, useState } from 'react'
import { City } from './ui/City'
import { PlainPage } from './ui/PlainPage'

// If the city cannot start after all, City calls fail and the plain page takes over.
const supported = 'WebGL2RenderingContext' in window

export function App() {
  const [reading, setReading] = useState(location.hash === '#page')
  const [failed, setFailed] = useState(!supported)
  useEffect(() => {
    const on = () => { setReading(location.hash === '#page'); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const fail = useCallback(() => setFailed(true), [])
  return reading || failed ? <PlainPage canDrive={!failed} /> : <City onFail={fail} />
}
