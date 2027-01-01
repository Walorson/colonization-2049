import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSites, sectors } from '../src/buildSites.js'
import { availableSites, buildings, initialGame, purchase } from '../src/construction.ts'

const site = (ring, sector) => buildSites[ring * sectors + sector]
const [base, air, farm, mine] = buildings

test('Initial neighbours exclude the three occupied plots', () => {
  for (const { icon } of buildings) {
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
  const expected = [[7,7,7], [8,8,10], [8,10,8], [10,8,8]]
  for (const [i, offer] of buildings.entries()) {
    const next = purchase(initialGame, offer, site(3, 13))
    assert.deepEqual(next.stock, expected[i])
    assert.equal(next.structures.length, 5)
    assert.equal(purchase(next, offer, site(3, 13)), null)
  }
  assert.deepEqual(initialGame.stock, [10,10,10])
  assert.equal(initialGame.structures.length, 4)
})

test('An unaffordable purchase fails even with a free plot', () => {
  const game = { ...initialGame, stock: [1, 2, 2] }
  assert.equal(purchase(game, air, site(3, 13)), null)
  assert.deepEqual(game.stock, [1,2,2])
  assert.deepEqual(purchase(game, mine, site(3, 13)).stock, [1,0,0])
})
