import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSites, sectors } from '../src/buildSites.js'
import { availableSites, buildings, exchange, exchangeCost, initialGame, laboratory, pole, purchase, won } from '../src/construction.ts'

const site = (ring, sector) => buildSites[ring * sectors + sector]
const [base, air, farm, mine, road, water, lab] = buildings

test('Initial neighbours exclude the three occupied plots', () => {
  for (const { icon } of buildings.slice(0, 4)) {
    assert.deepEqual(availableSites(initialGame, icon), [site(3, 11), site(3, 13)])
  }
})

test('Only a base extends the building area, and a new base must be inward', () => {
  const next = purchase(initialGame, base, site(3, 11))
  assert.deepEqual(availableSites(next, 'base'), [site(2, 10), site(2, 11), site(2, 12)])
  assert.equal(purchase(next, base, site(3, 13)), null)
  assert.ok(purchase(next, farm, site(3, 13)))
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
  assert.deepEqual(availableSites(game, 'base'), [])
  assert.equal(purchase(game, base, site(3, 13)), null)
  assert.deepEqual(availableSites(game, 'road'), [pole])
  assert.equal(purchase(game, road, site(0, 12)), null)
  assert.equal(purchase(game, water, pole), null)
  assert.equal(purchase({ ...game, stock: [25,25,25,2] }, road, pole), null)
  const next = purchase({ ...game, stock: [0,0,0,3] }, road, pole)
  assert.deepEqual(next.stock, [0,0,0,0])
  assert.equal(purchase(next, water, pole), null)
  assert.equal(won(next), false)
})

test('A single lab can only be upgraded once, in place, at the same price', () => {
  const plot = site(3, 13)
  assert.deepEqual(availableSites(initialGame, 'lab'), [site(3, 11), plot])
  assert.equal(purchase(initialGame, lab, site(2, 13)), null)
  const first = purchase(initialGame, lab, plot)
  assert.deepEqual(first.stock, [22, 21, 25, 10])
  assert.deepEqual(availableSites(first, 'lab'), [plot])
  assert.equal(purchase(first, lab, site(3, 11)), null)
  assert.equal(purchase(first, base, plot), null)
  for (const stock of [[2,4,0,0], [3,3,0,0]]) {
    assert.equal(purchase({ ...first, stock }, lab, plot), null)
  }
  const second = purchase(first, lab, plot)
  assert.deepEqual(second.stock, [19, 17, 25, 10])
  assert.deepEqual(laboratory(first), { kind: 'lab', site: plot, level: 1 })
  assert.deepEqual(laboratory(second), { kind: 'lab', site: plot, level: 2 })
  assert.equal(second.structures.length, initialGame.structures.length + 1)
  assert.deepEqual(availableSites(second, 'lab'), [])
  assert.equal(purchase(second, lab, plot), null)
})

test('Each lab level lowers the actual trade cost and the minimum balance', () => {
  const plot = site(3, 11)
  const first = purchase(initialGame, lab, plot)
  const second = purchase(first, lab, plot)
  for (const [game, rate] of [[initialGame, 4], [first, 3], [second, 2]]) {
    assert.equal(exchangeCost(game), rate)
    assert.equal(exchange({ ...game, stock: [0,0,rate-1,0] }, 2, 3), null)
    const traded = exchange({ ...game, stock: [0,0,rate,0] }, 2, 3)
    assert.deepEqual(traded.stock, [0,0,0,1])
    assert.equal(exchangeCost(traded), rate)
  }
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
  assert.equal(exchange(end, 0, 3), null)
})

test('Trade four for one across all allowed pairs, without mutating the previous balance', () => {
  for (let from = 0; from < 3; from++) {
    for (let to = 0; to < 4; to++) {
      const next = exchange(initialGame, from, to)
      if (from === to) {
        assert.equal(next, null)
        continue
      }
      const expected = [25, 25, 25, 10]
      expected[from] -= 4
      expected[to] += 1
      assert.deepEqual(next.stock, expected)
      assert.equal(next.structures, initialGame.structures)
    }
  }
  assert.deepEqual(initialGame.stock, [25, 25, 25, 10])
})

test('Road resources cannot be spent in the exchange and the full cost is required', () => {
  assert.equal(exchange(initialGame, 3, 0), null)
  assert.equal(exchange(initialGame, -1, 0), null)
  assert.equal(exchange(initialGame, 1, 4), null)
  const game = { ...initialGame, stock: [3, 4, 2, 0] }
  assert.equal(exchange(game, 0, 2), null)
  const next = exchange(game, 1, 2)
  assert.deepEqual(next.stock, [3, 0, 3, 0])
  assert.equal(exchange(next, 1, 2), null)
})

test('A road bought with an exchanged resource uses the updated balance', () => {
  const game = { ...fiveBases(), stock: [4, 3, 3, 2] }
  assert.equal(purchase(game, road, pole), null)
  const next = purchase(exchange(game, 0, 3), road, pole)
  assert.deepEqual(next.stock, [0, 3, 3, 0])
  assert.equal(exchange(next, 0, 1), null)
})
