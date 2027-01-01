import { useEffect, useRef, useState } from 'react'
import ControlPanel from './ControlPanel'

function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const element = canvas.current
    if (!element) return

    let active = true
    let dispose: (() => void) | undefined
    const onError = () => {
      if (active) setFailed(true)
    }
    import('./mars').then(({ createMars }) => {
      if (!active) return
      const context = element.getContext('webgl2', { antialias: true, alpha: true })
      if (!context) return onError()
      dispose = createMars(element, context, onError)
    }).catch(onError)

    return () => {
      active = false
      dispose?.()
    }
  }, [])

  return (
    <main>
      <canvas
        ref={canvas}
        aria-label="Mapa 3D Marsa. Przeciągnij, aby obracać. Kółko myszy zmienia powiększenie, prawy przycisk przesuwa widok. Dwuklik przywraca widok początkowy."
      />
      {failed && <p>Nie udało się wczytać mapy. Sprawdź obsługę WebGL 2 i odśwież stronę.</p>}
      <ControlPanel />
    </main>
  )
}

export default App
