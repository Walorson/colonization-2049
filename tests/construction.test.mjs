import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSites, sectors } from '../src/buildSites.js'
import { availableSites, buildings, initialGame, pole, purchase, won } from '../src/construction.ts'

const site = (ring, sector) => buildSites[ring * sectors + sector]
const [base, air, farm, mine, road, water] = buildings

test('Initial neighbours exclude the three occupied plots', () => {
  for (const { icon } of buildings.slice(0, 4)) {
    assert.deepEqual(availableSites(initialGame, icon), [site(3, 11), site(3, 13)])
  }
})

test('Only a base extends the building area, and a new base must be inward', () => {
  const next = purchase(initialGame, base, site(3, 11))
  assert.equal(purchase(next, base, site(3, 10)), null)
  assert.equal(purchase(next, base, site(4, 10)), null)
  assert.ok(purchase(next, base, site(2, 10)))
  assert.ok(purchase(next, air, site(4, 10)))
  const outpost = purchase(next, farm, site(3, 10))
  assert.equal(purchase(outpost, mine, site(3, 9)), null)
})

test('Neighbours wrap around at sector zero and stop at the polar cap', () => {
  const game = { ...initialGame, structures: [{ kind: 'base', site: site(0, 0) }] }
  assert.deepEqual(availableSites(game, 'base'), [])
  assert.ok(availableSites(game, 'farm').includes(site(1, sectors - 1)))
})

test('Each purchase charges the displayed cost exactly once', () => {
  const expected = [[22,22,22,10], [23,23,25,10], [23,25,23,10], [25,23,23,10]]
  for (const [i, offer] of buildings.slice(0, 4).entries()) {
    const next = purchase(initialGame, offer, site(3, 13))
    assert.deepEqual(next.stock, expected[i])
    assert.equal(next.structures.length, 5)
    assert.equal(purchase(next, offer, site(3, 13)), null)
  }
  assert.deepEqual(initialGame.stock, [25,25,25,10])
  assert.equal(initialGame.structures.length, 4)
})

test('An unaffordable purchase fails even with a free plot', () => {
  const game = { ...initialGame, stock: [1, 2, 2, 10] }
  assert.equal(purchase(game, air, site(3, 13)), null)
  assert.deepEqual(game.stock, [1,2,2,10])
  assert.deepEqual(purchase(game, mine, site(3, 13)).stock, [1,0,0,10])
})

function fiveBases() {
  let game = initialGame
  for (const ring of [3,2,1,0]) {
    assert.equal(purchase(game, road, pole), null)
    game = purchase(game, base, site(ring, 11))
  }
  return game
}

test('The fifth base unlocks exactly one road, funded entirely by road resources', () => {
  const game = fiveBases()
  assert.deepEqual(availableSites(game, 'road'), [pole])
  assert.equal(purchase(game, road, site(0, 12)), null)
  assert.equal(purchase(game, water, pole), null)
  assert.equal(purchase({ ...game, stock: [25,25,25,2] }, road, pole), null)
  const next = purchase({ ...game, stock: [0,0,0,3] }, road, pole)
  assert.deepEqual(next.stock, [0,0,0,0])
  assert.equal(purchase(next, water, pole), null)
  assert.equal(won(next), false)
})

test('Only the polar station can share the road endpoint and win the game', () => {
  const next = purchase(fiveBases(), road, pole)
  assert.equal(purchase(next, road, pole), null)
  assert.equal(purchase(next, mine, pole), null)
  assert.equal(purchase(next, water, site(0, 12)), null)
  assert.deepEqual(availableSites(next, 'water'), [pole])
  for (const stock of [[6,7,7,10],[7,6,7,10],[7,7,6,10]]) {
    assert.equal(purchase({ ...next, stock }, water, pole), null)
  }
  const end = purchase(next, water, pole)
  assert.deepEqual(end.stock, [6,6,6,7])
  assert.ok(won(end))
  for (const building of buildings) {
    assert.deepEqual(availableSites(end, building.icon), [])
    assert.equal(purchase(end, building, site(3,13)), null)
  }
  assert.equal(purchase(end, water, pole), null)
})
