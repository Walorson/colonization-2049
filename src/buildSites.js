// Radius 1 is the equator. Each ring starts at the top and runs clockwise.
const rings = 5
export const sectors = 24
const inner = 0.30
const outer = 0.98

export const buildSites = Array.from({ length: rings * sectors }, (_, id) => {
  const ring = Math.floor(id / sectors)
  const sector = id % sectors
  const radius = inner + (outer - inner) * ring / (rings - 1)
  const angle = 2 * Math.PI * sector / sectors
  return { id, ring, sector, x: radius * Math.sin(angle), y: 0, z: -radius * Math.cos(angle) }
})
