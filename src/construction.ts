import { buildSites, sectors } from './buildSites.js'

export type Resources = readonly [minerals: number, food: number, oxygen: number]
export const buildings = [
  { icon: 'base', name: 'Baza', cost: [3, 3, 3] },
  { icon: 'air', name: 'Stacja wytwarzania powietrza', cost: [2, 2, 0] },
  { icon: 'farm', name: 'Farma – stacja wytwarzania żywności', cost: [2, 0, 2] },
  { icon: 'mine', name: 'Kopalnia', cost: [0, 2, 2] },
] as const

export type Building = typeof buildings[number]
export type Kind = Building['icon']
export type Site = typeof buildSites[number]
export type Game = {
  stock: Resources
  structures: { kind: Kind, site: Site }[]
}

export const initialGame: Game = {
  stock: [10, 10, 10],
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

export function availableSites(game: Game, kind: Kind) {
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
  const [minerals, food, oxygen] = game.stock
  return {
    stock: [minerals - cost[0], food - cost[1], oxygen - cost[2]],
    structures: [...game.structures, { kind: icon, site }],
  }
}
