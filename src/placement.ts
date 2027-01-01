import {
  BufferGeometry, Float32BufferAttribute, OrthographicCamera, Points, ShaderMaterial,
  Spherical, Vector3, type WebGLRenderer,
} from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { footprint, type createColony } from './buildings'
import {
  availableSites, canAfford, laboratory, purchase, type Building, type Game, type Site,
} from './construction'
import { siteFragment, siteVertex } from './shaders'

type Colony = ReturnType<typeof createColony>
type Drag = {
  building: Building
  sites: Site[]
  ghost: ReturnType<Colony['preview']>
  pointer: PointerEvent
  button: HTMLButtonElement
  listeners: AbortController
}

export function createPlacement(
  renderer: WebGLRenderer, camera: OrthographicCamera, controls: OrbitControls,
  colony: Colony, getGame: () => Game, onChange: (game: Game) => void,
) {
  const canvas = renderer.domElement
  let drag: Drag | null = null
  const screen = new Vector3()
  const direction = new Vector3()
  const uniforms = {
    radiusPx: { value: 0 }, pixelRatio: { value: 1 }, selected: { value: -1 },
    upgrading: { value: false },
  }
  const markers = new Points(new BufferGeometry(), new ShaderMaterial({
    uniforms, vertexShader: siteVertex, fragmentShader: siteFragment,
    transparent: true, depthWrite: false, depthTest: false,
  }))
  markers.visible = false
  markers.frustumCulled = false
  markers.renderOrder = 5

  // Keep the azimuth, zoom and pan so a cancelled drag returns to exactly the same view.
  const home = { target: new Vector3(), orbit: new Spherical(), zoom: 1 }
  const orbit = new Spherical()
  let progress = 0
  let lastTime = 0
  function moveCamera(ms: number) {
    if (!drag && controls.enabled) return
    const dt = Math.max(0, ms - lastTime)
    lastTime = ms
    progress = Math.max(0, Math.min(1, progress + (drag ? dt / 300 : -dt / 350)))
    const t = progress * progress * (3 - 2 * progress)
    controls.target.copy(home.target).multiplyScalar(1 - t)
    orbit.copy(home.orbit)
    orbit.phi += (.00001 - orbit.phi) * t
    camera.position.setFromSpherical(orbit).add(controls.target)
    camera.zoom = home.zoom + (1 - home.zoom) * t
    camera.updateProjectionMatrix()
    if (!drag && progress === 0) controls.enabled = true
  }

  // Check in screen pixels so moving targets, touch input and high-DPI screens agree.
  function pointAt(active: Drag) {
    const { pointer, sites, ghost } = active
    const rect = canvas.getBoundingClientRect()
    const x = pointer.clientX - rect.left
    const y = pointer.clientY - rect.top
    const radius = rect.width * camera.zoom / (2 * camera.right)
    uniforms.radiusPx.value = radius
    uniforms.pixelRatio.value = renderer.getPixelRatio()
    // Pointer capture keeps reporting the button even over the open exchange drawer.
    ghost.visible = document.elementFromPoint(pointer.clientX, pointer.clientY) === canvas
    uniforms.selected.value = -1
    if (!ghost.visible) return

    let nearest = Infinity
    for (const [i, site] of sites.entries()) {
      screen.set(site.x, site.y, site.z).project(camera)
      const dx = (screen.x + 1) * rect.width / 2 - x
      const dy = (1 - screen.y) * rect.height / 2 - y
      const distance = Math.hypot(dx, dy)
      const hit = Math.max(pointer.pointerType === 'touch' ? 18 : 12, radius * footprint(site) * 1.15)
      if (distance < nearest && distance <= hit) {
        nearest = distance
        uniforms.selected.value = i
      }
    }
    const site = sites[uniforms.selected.value]
    ghost.scale.setScalar(footprint(site))
    if (site) {
      if (uniforms.upgrading.value) ghost.visible = false
      ghost.position.set(site.x, site.y + .013, site.z)
    } else {
      screen.set(2*x/rect.width-1, 1-2*y/rect.height, 0).unproject(camera)
      camera.getWorldDirection(direction)
      screen.addScaledVector(direction, (.045 - screen.y) / direction.y)
      ghost.position.copy(screen)
    }
    return site
  }

  function finish(drop?: PointerEvent) {
    if (!drag) return
    const active = drag
    drag = null
    active.listeners.abort()
    const { button, building, ghost } = active
    if (button.hasPointerCapture(active.pointer.pointerId)) button.releasePointerCapture(active.pointer.pointerId)
    button.classList.remove('dragging')
    markers.visible = false
    lastTime = performance.now()
    const site = drop && pointAt({ ...active, pointer: drop })
    ghost.visible = false
    colony.highlightLab(false)
    if (!site) return
    const game = getGame()
    const next = purchase(game, building, site)
    if (!next) return
    colony.place(building.icon, site, game)
    if (building.icon === 'water') {
      home.target.copy(ghost.position)
      home.orbit.phi = Math.PI / 3.2
      home.zoom = 3.2
    }
    onChange(next)
  }

  function start(building: Building, pointer: PointerEvent, button: HTMLButtonElement) {
    const game = getGame()
    if (drag || pointer.button !== 0 || !pointer.isPrimary || !canAfford(game.stock, building.cost)) return
    const sites = availableSites(game, building.icon)
    if (!sites.length) return
    pointer.preventDefault()
    button.setPointerCapture(pointer.pointerId)
    button.classList.add('dragging')
    if (controls.enabled) {
      home.target.copy(controls.target)
      home.orbit.setFromVector3(camera.position.clone().sub(controls.target))
      home.zoom = camera.zoom
      controls.enabled = false
    }
    lastTime = performance.now()
    const listeners = new AbortController()
    drag = { building, button, sites, pointer, listeners, ghost: colony.preview(building.icon) }
    uniforms.upgrading.value = building.icon === 'lab' && !!laboratory(game)
    colony.highlightLab(uniforms.upgrading.value)
    const positions = sites.flatMap(({ x, y, z }) => [x, y, z])
    markers.geometry.dispose()
    markers.geometry = new BufferGeometry()
    markers.geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    markers.geometry.setAttribute('footprint', new Float32BufferAttribute(sites.map(footprint), 1))
    markers.visible = true
    const { signal } = listeners
    button.addEventListener('pointermove', e => {
      if (drag && e.pointerId === pointer.pointerId) drag.pointer = e
    }, { signal })
    button.addEventListener('pointerup', e => {
      if (e.pointerId === pointer.pointerId) finish(e)
    }, { signal })
    const cancel = () => finish()
    button.addEventListener('pointercancel', cancel, { signal })
    button.addEventListener('lostpointercapture', cancel, { signal })
    window.addEventListener('blur', cancel, { signal })
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') cancel()
    }, { signal })
  }

  return {
    markers, start, moveCamera,
    update() {
      if (!drag) return
      camera.updateMatrixWorld()
      pointAt(drag)
    },
    dispose() {
      finish()
      markers.geometry.dispose()
      markers.material.dispose()
    },
  }
}
