import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const white = 0xf3f3eb
export const steel = 0x879aab
export const dark = 0x273342
export const black = 0x101a28
export const orange = 0xff6424
export const cyan = 0x56e5ff
export const tau = 2 * Math.PI
export type XYZ = [number, number, number]

// Each rigid assembly is a single mesh, including its small painted details.
export class Parts {
  private pieces: BufferGeometry[] = []

  add(geometry: BufferGeometry, paint: number) {
    const color = new Color(paint)
    const colors = new Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, color.r, color.g, color.b)
    geometry.setAttribute('color', colors)
    this.pieces.push(geometry)
    return geometry
  }

  box(size: XYZ, center: XYZ, paint: number) {
    return this.add(new BoxGeometry(...size).translate(...center), paint)
  }

  drum(radius: number, height: number, center: XYZ, paint: number, top = radius, sides = 32) {
    return this.add(new CylinderGeometry(top, radius, height, sides).translate(...center), paint)
  }

  oval(size: XYZ, center: XYZ, paint: number, segments = 12) {
    return this.add(new SphereGeometry(1, segments, segments / 2)
      .scale(...size).translate(...center), paint)
  }

  hoop(radius: number, tube: number, center: XYZ, paint: number) {
    return this.add(new TorusGeometry(radius, tube, 6, 48)
      .rotateX(Math.PI / 2).translate(...center), paint)
  }

  bar(from: XYZ, to: XYZ, radius: number, paint: number) {
    const axis = new Vector3(...to).sub(new Vector3(...from))
    const mid = new Vector3(...from).addScaledVector(axis, .5)
    const tube = new CylinderGeometry(radius, radius, axis.length(), 10)
    tube.rotateX(Math.PI / 2).lookAt(axis).translate(mid.x, mid.y, mid.z)
    return this.add(tube, paint)
  }

  finish() {
    const geometry = mergeGeometries(this.pieces.map(g => g.index ? g.toNonIndexed() : g))
    this.pieces = []
    const mesh = new Mesh(geometry, new MeshStandardMaterial({
      vertexColors: true, roughness: .52, metalness: .16,
    }))
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

// Narrow footing anchors the landing deck where the site meets the equator.
export function platform() {
  const p = new Parts()
  p.drum(.76, .25, [0,-.085,0], dark, .97, 24)
  p.drum(1, .075, [0,.03,0], black, 1, 24)
  p.drum(.99, .05, [0,.09,0], steel, .96, 24)
  p.drum(.91, .017, [0,.116,0], dark, .91, 48)
  for (let i = 0; i < 12; i++) {
    p.box([.16,.038,.045], [0,.064,.985], i % 3 ? white : orange).rotateY(tau * i / 12)
  }
  return p
}

