import {
  DirectionalLight, Group, HemisphereLight, Mesh, Points, RingGeometry, ShadowMaterial,
} from 'three'
import { buildSites } from '../buildSites.js'
import { airPlant } from './airPlant'
import { greenhouse, habitat } from './domes'
import { pumpjack } from './pumpjack'

const scale = .046

export function createColony() {
  const root = new Group()
  const mine = pumpjack()
  const oxygen = airPlant()
  const occupied = new Set<number>()

  // Ring and sector are zero-based, with sector 12 at the bottom of the map.
  function place(model: Mesh | Group, ring: number, sector: number) {
    const site = buildSites.find(s => s.ring === ring && s.sector === sector)!
    occupied.add(site.id)
    model.scale.setScalar(scale)
    model.position.set(site.x, site.y, site.z)
    root.add(model)
  }
  place(habitat(), 4, 12)
  place(mine.rig, 3, 12)
  place(greenhouse(), 4, 13)
  place(oxygen.plant, 4, 11)

  // Match the direction of the sunlight baked into the terrain.
  const sun = new DirectionalLight(0xffeed9, 2.45)
  sun.target.position.set(0,0,.9)
  sun.position.set(-.8,1,.35)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera, {left:-.4,right:.4,top:.4,bottom:-.4,near:.5,far:2.4})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .00032
  sun.shadow.bias = -.00012
  const fill = new HemisphereLight(0xe4f3ff,0xffb083,1.64)
  const rim = new DirectionalLight(0xd1ebff,.85)
  rim.position.set(1,.35,1)
  root.add(sun,sun.target,fill,rim)

  // Only the occupied sector needs a receiver for the moving shadows.
  const ground = new Mesh(
    new RingGeometry(.72,1,128,1,Math.PI*1.5-.42,.84).rotateX(-Math.PI/2),
    new ShadowMaterial({color:0x30131a, opacity:.48, depthWrite:false}),
  )
  ground.receiveShadow = true
  ground.position.y = .00045
  ground.renderOrder = -1
  root.add(ground)

  return {
    root,
    vacant: buildSites.filter(site => !occupied.has(site.id)),
    update(seconds: number, radiusPx: number) {
      mine.update(seconds)
      oxygen.update(seconds, radiusPx * scale)
    },
    dispose() {
      sun.shadow.dispose()
      root.traverse(part => {
        if (part instanceof Mesh || part instanceof Points) {
          part.geometry.dispose()
          part.material.dispose()
        }
      })
    },
  }
}

