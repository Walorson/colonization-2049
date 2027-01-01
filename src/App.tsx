import { useEffect, useRef, useState } from 'react'
import ControlPanel from './ControlPanel'
import { initialGame, won } from './construction'
import { Icon } from './Icons'
import type { createMars } from './mars'

function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const map = useRef<ReturnType<typeof createMars> | null>(null)
  const [game, setGame] = useState(initialGame)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const element = canvas.current
    if (!element) return

    let active = true
    const onError = () => {
      if (active) setFailed(true)
    }
    import('./mars').then(({ createMars }) => {
      if (!active) return
      const context = element.getContext('webgl2', { antialias: true, alpha: true })
      if (!context) return onError()
      map.current = createMars(element, context, onError, setGame)
    }).catch(onError)

    return () => {
      active = false
      map.current?.dispose()
      map.current = null
    }
  }, [])

  return (
    <main>
      <canvas
        ref={canvas}
        aria-label="Mapa 3D Marsa. Przeciągnij, aby obracać. Kółko myszy zmienia powiększenie, prawy przycisk przesuwa widok. Dwuklik przywraca widok początkowy."
      />
      {failed && <p>Nie udało się wczytać mapy. Sprawdź obsługę WebGL 2 i odśwież stronę.</p>}
      {won(game) && (
        <section className="victory" role="status">
          <Icon name="water" />
          <div>
            <strong>Zwycięstwo!</strong>
            Stacja H₂O działa na biegunie.
          </div>
          <button type="button" onClick={() => window.location.reload()}>Nowa gra</button>
        </section>
      )}
      <ControlPanel game={game} onDrag={(building, event) => {
        map.current?.start(building, event.nativeEvent, event.currentTarget)
      }} />
    </main>
  )
}

export default App
