import {
  DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, Points,
  RingGeometry, ShadowMaterial,
} from 'three'
import { initialGame, pole, type Game, type Kind, type Site } from '../construction'
import { airPlant } from './airPlant'
import { greenhouse, habitat } from './domes'
import { laboratoryModel } from './laboratory'
import { landingDust } from './landing'
import { pumpjack } from './pumpjack'
import { padRadius, polarRoad, terminal, waterStation } from './polar'

type Model = { object: Group | Mesh, update?: (time: number, pixelsPerUnit: number) => void }

function createModel(kind: Kind, upgraded: boolean): Model {
  switch (kind) {
    case 'lab': return { object: laboratoryModel(upgraded) }
    case 'base': return { object: habitat() }
    case 'farm': return { object: greenhouse() }
    case 'road': return { object: terminal() }
    case 'water': return waterStation()
    case 'air': {
      const { plant, update } = airPlant()
      return { object: plant, update }
    }
    case 'mine': {
      const { rig, update } = pumpjack()
      update(0)
      return { object: rig, update }
    }
  }
}

function disposeMeshes(object: Group | Mesh) {
  object.traverse(part => {
    if (part instanceof Mesh || part instanceof Points) {
      part.geometry.dispose()
      part.material.dispose()
    }
  })
}

export function footprint(site?: Site) {
  if (site === pole) return padRadius
  return site?.ring === 0 ? .036 : .046
}

export function createColony() {
  const root = new Group()
  const models = new Set<Model>()
  let lab: Model | undefined
  const previews = new Map<Kind, Model>()
  const impacts = new Set<{ model: Model, dust: ReturnType<typeof landingDust>, start: number }>()

  function preview(kind: Kind) {
    const cached = previews.get(kind)
    if (cached) return cached.object
    const model = createModel(kind, Boolean(lab))
    model.object.traverse(child => {
      if (child instanceof Points) child.visible = false
      if (child instanceof Mesh && child.material instanceof MeshStandardMaterial) {
        child.castShadow = false
        child.material.transparent = true
        child.material.opacity = .68
      }
    })
    model.object.visible = false
    previews.set(kind, model)
    root.add(model.object)
    return model.object
  }

  function place(kind: Kind, site: Site, previous?: Game) {
    const model = previews.get(kind) ?? createModel(kind, Boolean(lab))
    previews.delete(kind)
    const { object } = model
    object.visible = true
    object.scale.setScalar(footprint(site))
    object.position.set(site.x, site.y, site.z)
    if (kind === 'lab') {
      if (lab) {
        models.delete(lab)
        lab.object.removeFromParent()
        disposeMeshes(lab.object)
      }
      lab = model
    }
    models.add(model)
    root.add(object)

    if (previous) {
      if (kind === 'road') root.add(polarRoad(previous))
      object.traverse(child => {
        if (child instanceof Points) child.visible = true
        if (child instanceof Mesh && child.material instanceof MeshStandardMaterial) {
          child.castShadow = true
          child.material.transparent = false
          child.material.opacity = 1
        }
      })
      const dust = landingDust()
      dust.position.copy(object.position)
      dust.scale.copy(object.scale)
      root.add(dust)
      impacts.add({ model, dust, start: performance.now() / 1000 })
    }
  }

  for (const { kind, site } of initialGame.structures) place(kind, site)

  // Match the direction of the sunlight baked into the terrain.
  const sun = new DirectionalLight(0xffeed9, 2.45)
  sun.position.set(-1.6,2,-1.1)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera, {left:-1.1,right:1.1,top:1.1,bottom:-1.1,near:1,far:4})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .00045
  sun.shadow.bias = -.00012
  const fill = new HemisphereLight(0xe4f3ff,0xffb083,1.64)
  const rim = new DirectionalLight(0xd1ebff,.85)
  rim.position.set(1,.35,1)
  root.add(sun,sun.target,fill,rim)

  const ground = new Mesh(
    new RingGeometry(.2,1,256).rotateX(-Math.PI/2),
    new ShadowMaterial({color:0x30131a, opacity:.48, depthWrite:false}),
  )
  ground.receiveShadow = true
  ground.position.y = .00045
  ground.renderOrder = -1
  root.add(ground)

  return {
    root, preview, place,
    highlightLab(active: boolean) {
      if (lab?.object instanceof Mesh && lab.object.material instanceof MeshStandardMaterial) {
        lab.object.material.emissive.setHex(active ? 0x168563 : 0)
      }
    },
    update(seconds: number, radiusPx: number) {
      for (const { object, update } of models) update?.(seconds, radiusPx * object.scale.x)
      for (const impact of impacts) {
        const { model, dust, start } = impact
        const elapsed = Math.max(0, seconds - start)
        model.object.position.y = dust.position.y + .028 * (1 - Math.min(1, elapsed / .12) ** 2)
        dust.material.uniforms.age.value = (elapsed - .11) / 1.15
        dust.material.uniforms.size.value = radiusPx * dust.scale.x
        if (elapsed > 1.4) {
          impacts.delete(impact)
          dust.removeFromParent()
          dust.geometry.dispose()
          dust.material.dispose()
        }
      }
    },
    dispose() {
      sun.shadow.dispose()
      disposeMeshes(root)
    },
  }
}
