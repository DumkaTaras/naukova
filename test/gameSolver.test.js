import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeMatrix } from '../src/gameSolver.js'
import { selectCriteriaBrands } from '../src/decisionCriteria.js'

test('rock-paper-scissors has 1/3 strategy', () => {
  const matrix = [[0, -1, 1], [1, 0, -1], [-1, 1, 0]]
  const analysis = analyzeMatrix(matrix)
  assert.ok(Math.abs(analysis.playerA.value) < 1e-7)
  assert.deepEqual(
    analysis.playerA.probabilities.map((value) => Math.round(value * 1000) / 1000),
    [0.333, 0.333, 0.333],
  )
  assert.equal(analysis.dualityValid, true)
})

test('saddle point is detected', () => {
  const analysis = analyzeMatrix([[3, 1, 2], [4, 5, 6], [2, 0, 1]])
  assert.equal(analysis.saddlePoint, true)
  assert.equal(analysis.dualityValid, true)
  assert.ok(Math.abs(analysis.playerA.value - 4) < 1e-7)
})

test('2x2 mixed game is solved by duality', () => {
  const analysis = analyzeMatrix([[3, -1], [-2, 1]])
  assert.ok(Math.abs(analysis.playerA.value - 1 / 7) < 1e-7)
  assert.ok(Math.abs(analysis.playerA.probabilities[0] - 3 / 7) < 1e-7)
  assert.ok(Math.abs(analysis.playerA.probabilities[1] - 4 / 7) < 1e-7)
  assert.equal(analysis.dualityValid, true)
})

test('decision criteria calculate the expected brands and scores', () => {
  const brands = ['A', 'B']
  const criteria = selectCriteriaBrands([[5, 1], [4, 4]], brands, 0.5)
  assert.equal(criteria.length, 4)
  assert.deepEqual(criteria[0], { name: 'Вальд', brands: ['B'], score: 4 })
  assert.deepEqual(criteria[1], { name: 'Лаплас', brands: ['B'], score: 4 })
  assert.deepEqual(criteria[2], { name: 'Севідж', brands: ['B'], score: 1 })
  assert.deepEqual(criteria[3], { name: 'Гурвіц', brands: ['B'], score: 4 })
})
