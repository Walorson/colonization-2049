import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Mesh,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  Points,
  RepeatWrapping,
  RingGeometry,
  Scene,
  ShaderMaterial,
  TextureLoader,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { groundVertex, groundFragment, skyFragment, airVertex, airFragment, siteVertex, siteFragment } from './shaders'
import { createColony } from './buildings'

export function createMars(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, onError: () => void) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  const colony = createColony()
  scene.add(colony.root)
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  camera.position.set(0, 3.5, 1.94)
  const controls = new OrbitControls(camera, canvas)
  controls.cursorStyle = 'grab'
  controls.maxPolarAngle = Math.PI * 0.38
  controls.minZoom = 0.85
  controls.maxZoom = 12
  controls.zoomToCursor = true
  controls.screenSpacePanning = false
  controls.enableDamping = true
  controls.dampingFactor = 0.12
  controls.rotateSpeed = 0.55
  controls.zoomSpeed = 1.5
  const reset = () => controls.reset()
  canvas.addEventListener('dblclick', reset)

  const loader = new TextureLoader()
  let pending = 3
  const ready = () => { pending-- }
  const heightMap = loader.load('/mars/height.png', ready, undefined, onError)
  const surface = loader.load('/mars/surface.webp', ready, undefined, onError)
  const wind = loader.load('/mars/wind.png', ready, undefined, onError)
  heightMap.flipY = surface.flipY = false
  surface.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4)
  wind.wrapS = wind.wrapT = RepeatWrapping
  const time = { value: 0 }
  const textures = { heightMap: { value: heightMap }, surface: { value: surface }, wind: { value: wind } }

  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: skyFragment,
    depthWrite: false,
  }))
  sky.frustumCulled = false
  sky.renderOrder = -1
  scene.add(sky)

  // Both meshes share the same samples along the equator.
  const segments = matchMedia('(pointer: coarse)').matches ? 768 : 1024
  const disk = new RingGeometry(0, 1, segments, segments / 4).rotateX(-Math.PI / 2)
  const edge = new CylinderGeometry(1, 1, 1, segments, 1, true)
  const terrain = [disk, edge].map((geometry, index) => {
    const material = new ShaderMaterial({
      vertexShader: groundVertex, fragmentShader: groundFragment,
      defines: { RIM: index },
      uniforms: textures,
    })
    const mesh = new Mesh(geometry, material)
    scene.add(mesh)
    return mesh
  })

  const atmosphere = new PlaneGeometry(3, 3).rotateX(-Math.PI / 2)
  const layers = [-0.06, 0.022, 0.055].map((height, index) => {
    const material = new ShaderMaterial({
      vertexShader: airVertex, fragmentShader: airFragment,
      uniforms: { ...textures, time, layer: { value: index } },
      transparent: true, depthWrite: false,
    })
    const plane = new Mesh(atmosphere, material)
    plane.position.y = height
    plane.renderOrder = index
    scene.add(plane)
    return plane
  })

  // One vertex per site, in the same order as the future building slots.
  const positions = colony.vacant.flatMap(({ x, y, z }) => [x, y, z])
  const sites = new BufferGeometry()
  sites.setAttribute('position', new Float32BufferAttribute(positions, 3))
  const markerSize = { value: 0 }
  const markers = new Points(sites, new ShaderMaterial({
    vertexShader: siteVertex, fragmentShader: siteFragment,
    uniforms: { markerSize },
    // The full marker faces the camera, including the half below the ground plane.
    transparent: true, depthWrite: false, depthTest: false,
  }))
  markers.renderOrder = 3
  scene.add(markers)

  // Keep the entire equator in frame even when looking straight down.
  function fit() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const vertical = Math.max(.91, Math.cos(controls.getPolarAngle()))
    const scale = 1.076 / Math.min(width, height / vertical)
    if (camera.right === width * scale && camera.top === height * scale) return
    camera.right = width * scale
    camera.left = -camera.right
    camera.top = height * scale
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
  }
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    fit()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  renderer.setAnimationLoop(ms => {
    // When zooming out, return the orbit center to the pole.
    controls.maxTargetRadius = Math.min(.98, Math.max(0, 1.2 * (1 - 1 / camera.zoom)))
    controls.update()
    fit()
    const radiusPx = canvas.clientWidth * camera.zoom / (2 * camera.right)
    markerSize.value = Math.min(54, Math.max(13, radiusPx * .061)) * renderer.getPixelRatio()
    time.value = ms * 0.001
    colony.update(time.value, radiusPx * renderer.getPixelRatio())
    if (!pending) renderer.render(scene, camera)
  })

  return () => {
    renderer.setAnimationLoop(null)
    observer.disconnect()
    canvas.removeEventListener('dblclick', reset)
    controls.dispose()
    colony.dispose()
    atmosphere.dispose()
    for (const layer of layers) layer.material.dispose()
    for (const mesh of [sky, markers, ...terrain]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    for (const texture of [heightMap, surface, wind]) texture.dispose()
    renderer.dispose()
  }
}
