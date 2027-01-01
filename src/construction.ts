import { buildSites, sectors } from './buildSites.js'

export type Resources = readonly [minerals: number, food: number, oxygen: number, roads: number]
const baseLimit = 5
export const buildings = [
  { icon: 'base', name: 'Baza', cost: [3, 3, 3, 0] },
  { icon: 'air', name: 'Stacja wytwarzania powietrza', cost: [2, 2, 0, 0] },
  { icon: 'farm', name: 'Farma – stacja wytwarzania żywności', cost: [2, 0, 2, 0] },
  { icon: 'mine', name: 'Kopalnia', cost: [0, 2, 2, 0] },
  { icon: 'road', name: 'Droga na biegun', cost: [0, 0, 0, 3] },
  { icon: 'water', name: 'Stacja H₂O', cost: [7, 7, 7, 0] },
  { icon: 'lab', name: 'Laboratorium', cost: [3, 4, 0, 0] },
] as const

export type Building = typeof buildings[number]
export type Kind = Building['icon']
export type Site = typeof buildSites[number]
type Structure =
  | { kind: Exclude<Kind, 'lab'>, site: Site }
  | { kind: 'lab', site: Site, level: 1 | 2 }
export type Game = {
  stock: Resources
  structures: Structure[]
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

export function laboratory(game: Game) {
  return game.structures.find(s => s.kind === 'lab')
}

export function exchangeCost(game: Game) {
  return 4 - (laboratory(game)?.level ?? 0)
}

export function exchange(game: Game, from: number, to: number): Game | null {
  if (won(game) || from === to || !Number.isInteger(from) || !Number.isInteger(to)) return null
  const cost = exchangeCost(game)
  if (from < 0 || from > 2 || to < 0 || to > 3 || game.stock[from] < cost) return null
  const stock: [...Resources] = [...game.stock]
  stock[from] -= cost
  stock[to] += 1
  return { ...game, stock }
}

export function lockReason(game: Game, kind: Kind) {
  if (won(game)) return 'Gra zakończona'
  if (kind === 'lab' && laboratory(game)?.level === 2) return 'Maksymalny poziom'
  if (kind === 'base' || kind === 'road') {
    const count = game.structures.filter(s => s.kind === 'base').length
    if (kind === 'base' && count >= baseLimit) return `Osiągnięto limit ${baseLimit} baz`
    if (kind === 'road' && count < baseLimit) return `Wymaga ${baseLimit} baz (${count}/${baseLimit})`
  }
  const hasRoad = game.structures.some(s => s.kind === 'road')
  if (kind === 'road' && hasRoad) return 'Droga już istnieje'
  if (kind === 'water' && !hasRoad) return 'Najpierw zbuduj drogę na biegun'
}

export function availableSites(game: Game, kind: Kind) {
  if (lockReason(game, kind)) return []
  if (kind === 'road' || kind === 'water') return [pole]
  const lab = laboratory(game)
  if (kind === 'lab' && lab) return [lab.site]
  const bases = game.structures.filter(s => s.kind === 'base')
  const nextRing = Math.min(...bases.map(b => b.site.ring)) - 1
  const occupied = new Set(game.structures.map(s => s.site.id))
  return buildSites.filter(site => {
    if (kind === 'base' && site.ring !== nextRing) return false
    if (occupied.has(site.id)) return false
    return bases.some(({ site: base }) => {
      const delta = Math.abs(site.sector - base.sector)
      return Math.min(delta, sectors - delta) <= 1 && Math.abs(base.ring - site.ring) <= 1
    })
  })
}

export function purchase(game: Game, building: Building, site: Site): Game | null {
  const { cost, icon } = building
  if (!canAfford(game.stock, cost) || !availableSites(game, icon).includes(site)) return null
  const [minerals, food, oxygen, roads] = game.stock
  const existing = icon === 'lab' && laboratory(game)
  const structure: Structure = icon === 'lab'
    ? { kind: icon, site, level: existing ? 2 : 1 }
    : { kind: icon, site }
  return {
    stock: [minerals - cost[0], food - cost[1], oxygen - cost[2], roads - cost[3]],
    structures: existing
      ? game.structures.map(s => s === existing ? structure : s)
      : [...game.structures, structure],
  }
}
