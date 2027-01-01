import { buildSites, sectors } from './buildSites.js'

export type Resources = readonly [minerals: number, food: number, oxygen: number, roads: number]
export const buildings = [
  { icon: 'base', name: 'Baza', cost: [3, 3, 3, 0] },
  { icon: 'air', name: 'Stacja wytwarzania powietrza', cost: [2, 2, 0, 0] },
  { icon: 'farm', name: 'Farma – stacja wytwarzania żywności', cost: [2, 0, 2, 0] },
  { icon: 'mine', name: 'Kopalnia', cost: [0, 2, 2, 0] },
  { icon: 'road', name: 'Droga na biegun', cost: [0, 0, 0, 3] },
  { icon: 'water', name: 'Stacja H₂O', cost: [7, 7, 7, 0] },
] as const

export type Building = typeof buildings[number]
export type Kind = Building['icon']
export type Site = typeof buildSites[number]
export type Game = {
  stock: Resources
  structures: { kind: Kind, site: Site }[]
}

// The two polar structures share one location. The station sits on the road terminal.
export const pole: Site = { id: buildSites.length, ring: -1, sector: 0, x: 0, y: .035, z: 0 }
export const initialGame: Game = {
  stock: [25, 25, 25, 10],
  structures: [
    { kind: 'base', site: buildSites[4 * sectors + 12] },
    { kind: 'mine', site: buildSites[3 * sectors + 12] },
    { kind: 'farm', site: buildSites[4 * sectors + 13] },
    { kind: 'air', site: buildSites[4 * sectors + 11] },
  ],
}

export function canAfford(stock: Resources, cost: Resources) {
  return cost.every((amount, i) => stock[i] >= amount)
}

export function won(game: Game) {
  return game.structures.some(s => s.kind === 'water')
}

export function lockReason(game: Game, kind: Kind) {
  if (won(game)) return 'Gra zakończona'
  const hasRoad = game.structures.some(s => s.kind === 'road')
  if (kind === 'road') {
    if (hasRoad) return 'Droga już istnieje'
    const count = game.structures.filter(s => s.kind === 'base').length
    if (count < 5) return `Wymaga 5 baz (${count}/5)`
  }
  if (kind === 'water' && !hasRoad) return 'Najpierw zbuduj drogę na biegun'
}

export function availableSites(game: Game, kind: Kind) {
  if (lockReason(game, kind)) return []
  if (kind === 'road' || kind === 'water') return [pole]
  const bases = game.structures.filter(s => s.kind === 'base')
  const occupied = new Set(game.structures.map(s => s.site.id))
  return buildSites.filter(site => !occupied.has(site.id) && bases.some(({ site: base }) => {
    const delta = Math.abs(site.sector - base.sector)
    const adjacent = Math.min(delta, sectors - delta) <= 1
    const inward = base.ring - site.ring
    return adjacent && (kind === 'base' ? inward === 1 : Math.abs(inward) <= 1)
  }))
}

export function purchase(game: Game, building: Building, site: Site): Game | null {
  const { cost, icon } = building
  if (!canAfford(game.stock, cost) || !availableSites(game, icon).includes(site)) return null
  const [minerals, food, oxygen, roads] = game.stock
  return {
    stock: [minerals - cost[0], food - cost[1], oxygen - cost[2], roads - cost[3]],
    structures: [...game.structures, { kind: icon, site }],
  }
}
