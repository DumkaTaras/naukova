import { analyzeMatrix } from './gameSolver.js'

export function analyzeDecisionCriteria(matrix, alpha = 0.5) {
  const rows = matrix.map((row) => {
    const minimum = Math.min(...row)
    const maximum = Math.max(...row)
    return {
      minimum,
      maximum,
      laplace: row.reduce((sum, value) => sum + value, 0) / row.length,
      hurwitz: alpha * maximum + (1 - alpha) * minimum,
    }
  })

  const columnMaximums = matrix[0].map((_, column) =>
    Math.max(...matrix.map((row) => row[column])),
  )
  const regretRows = matrix.map((row) =>
    row.map((value, column) => columnMaximums[column] - value),
  )

  return {
    walda: rows.map((row) => row.minimum),
    laplace: rows.map((row) => row.laplace),
    savage: regretRows.map((row) => Math.max(...row)),
    hurwitz: rows.map((row) => row.hurwitz),
  }
}

export function selectCriteriaBrands(matrix, brandNames, alpha = 0.5) {
  const scores = analyzeDecisionCriteria(matrix, alpha)
  const criteria = [
    ['Вальд', scores.walda, Math.max],
    ['Лаплас', scores.laplace, Math.max],
    ['Севідж', scores.savage, Math.min],
    ['Гурвіц', scores.hurwitz, Math.max],
  ]

  return criteria.map(([name, values, choose]) => {
    const target = choose(...values)
    const indexes = values
      .map((value, index) => ({ value, index }))
      .filter(({ value }) => Math.abs(value - target) < 1e-7)
      .map(({ index }) => brandNames[index])
    return { name, brands: indexes, score: target }
  })
}

function seededRandom(seed) {
  let value = seed >>> 0
  return () => {
    value += 0x6d2b79f5
    let result = value
    result = Math.imul(result ^ (result >>> 15), result | 1)
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61)
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296
  }
}

export function runMonteCarlo(
  matrix,
  sampleCount = 100,
  perturbation = 0.1,
  seed = 123456,
  brandNames = matrix.map((_, index) => `A${index + 1}`),
  alpha = 0.5,
) {
  const random = seededRandom(seed)
  const values = []
  const probabilityTotals = matrix.map(() => 0)
  const probabilityMinimums = matrix.map(() => 1)
  const probabilityMaximums = matrix.map(() => 0)
  const criterionCounts = {
    Вальд: brandNames.map(() => 0),
    Лаплас: brandNames.map(() => 0),
    Севідж: brandNames.map(() => 0),
    Гурвіц: brandNames.map(() => 0),
  }
  let failures = 0

  for (let sample = 0; sample < sampleCount; sample += 1) {
    const perturbed = matrix.map((row) =>
      row.map((value) => value * (1 + (random() * 2 - 1) * perturbation)),
    )
    const analysis = analyzeMatrix(perturbed)
    values.push(analysis.playerA.value)
    analysis.playerA.probabilities.forEach((probability, index) => {
      probabilityTotals[index] = (probabilityTotals[index] ?? 0) + probability
      probabilityMinimums[index] = Math.min(probabilityMinimums[index], probability)
      probabilityMaximums[index] = Math.max(probabilityMaximums[index], probability)
    })
    selectCriteriaBrands(perturbed, brandNames, alpha).forEach((criterion) => {
      criterion.brands.forEach((brand) => {
        const brandIndex = brandNames.indexOf(brand)
        if (brandIndex >= 0) criterionCounts[criterion.name][brandIndex] += 1
      })
    })
    if (!analysis.dualityValid || !analysis.probabilityValid) failures += 1
  }

  values.sort((a, b) => a - b)
  const average = values.reduce((sum, value) => sum + value, 0) / values.length
  const quantile = (fraction) => values[Math.min(values.length - 1, Math.floor(values.length * fraction))]

  return {
    samples: values.length,
    failures,
    average,
    minimum: values[0] ?? 0,
    maximum: values.at(-1) ?? 0,
    p10: quantile(0.1),
    p90: quantile(0.9),
    averageProbabilities: probabilityTotals.map((total) => total / values.length),
    minimumProbabilities: probabilityMinimums,
    maximumProbabilities: probabilityMaximums,
    criterionCounts,
  }
}
