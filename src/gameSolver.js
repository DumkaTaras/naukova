function solveLinearSystem(matrix, vector) {
  const size = vector.length
  const augmented = matrix.map((row, index) => [...row, vector[index]])

  for (let column = 0; column < size; column += 1) {
    let pivot = column
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivot][column])) {
        pivot = row
      }
    }

    if (Math.abs(augmented[pivot][column]) < 1e-9) return null

    if (pivot !== column) {
      ;[augmented[column], augmented[pivot]] = [augmented[pivot], augmented[column]]
    }

    const divisor = augmented[column][column]
    for (let item = column; item <= size; item += 1) {
      augmented[column][item] /= divisor
    }

    for (let row = 0; row < size; row += 1) {
      if (row === column) continue
      const factor = augmented[row][column]
      for (let item = column; item <= size; item += 1) {
        augmented[row][item] -= factor * augmented[column][item]
      }
    }
  }

  return augmented.map((row) => row[size])
}

function combinations(total, count, start = 0, prefix = [], result = []) {
  if (prefix.length === count) {
    result.push([...prefix])
    return result
  }

  for (let index = start; index <= total - (count - prefix.length); index += 1) {
    prefix.push(index)
    combinations(total, count, index + 1, prefix, result)
    prefix.pop()
  }

  return result
}

export function solvePlayerA(matrix) {
  const rows = matrix.length
  const columns = matrix[0]?.length ?? 0
  if (!rows || !columns) return { probabilities: [], value: 0 }

  const variableCount = rows + 1
  const equality = [[...Array(rows).fill(1), 0]]
  const equalityVector = [1]
  const activeRows = []

  for (let column = 0; column < columns; column += 1) {
    activeRows.push({
      row: [...matrix.map((brandRow) => brandRow[column]), -1],
      rhs: 0,
    })
  }
  for (let row = 0; row < rows; row += 1) {
    const constraint = Array(variableCount).fill(0)
    constraint[row] = 1
    activeRows.push({ row: constraint, rhs: 0 })
  }

  let best = null
  for (const selected of combinations(activeRows.length, variableCount - 1)) {
    const equations = [...equality, ...selected.map((index) => activeRows[index].row)]
    const rightSide = [...equalityVector, ...selected.map((index) => activeRows[index].rhs)]
    const solution = solveLinearSystem(equations, rightSide)
    if (!solution) continue

    const probabilities = solution.slice(0, rows)
    const value = solution[rows]
    if (probabilities.some((probability) => probability < -1e-7)) continue

    const guaranteed = Math.min(
      ...matrix[0].map((_, stateIndex) =>
        matrix.reduce(
          (sum, brandRow, brandIndex) => sum + probabilities[brandIndex] * brandRow[stateIndex],
          0,
        ),
      ),
    )
    if (guaranteed < value - 1e-7) continue

    const cleaned = probabilities.map((probability) =>
      Math.abs(probability) < 1e-7 ? 0 : probability,
    )
    const total = cleaned.reduce((sum, probability) => sum + probability, 0)
    if (total > 0) {
      cleaned.forEach((probability, index) => {
        cleaned[index] = probability / total
      })
    }

    if (!best || value > best.value) {
      best = { probabilities: cleaned, value }
    }
  }

  return best ?? { probabilities: Array(rows).fill(1 / rows), value: Math.min(...matrix.map((row) => Math.min(...row))) }
}

export function solvePlayerB(matrix) {
  const rows = matrix.length
  const columns = matrix[0]?.length ?? 0
  if (!rows || !columns) return { probabilities: [], value: 0 }

  const variableCount = columns + 1
  const equality = [[...Array(columns).fill(1), 0]]
  const equalityVector = [1]
  const activeRows = []

  for (let row = 0; row < rows; row += 1) {
    activeRows.push({
      row: [...matrix[row], -1],
      rhs: 0,
    })
  }
  for (let column = 0; column < columns; column += 1) {
    const constraint = Array(variableCount).fill(0)
    constraint[column] = 1
    activeRows.push({ row: constraint, rhs: 0 })
  }

  let best = null
  for (const selected of combinations(activeRows.length, variableCount - 1)) {
    const equations = [...equality, ...selected.map((index) => activeRows[index].row)]
    const rightSide = [...equalityVector, ...selected.map((index) => activeRows[index].rhs)]
    const solution = solveLinearSystem(equations, rightSide)
    if (!solution) continue

    const probabilities = solution.slice(0, columns)
    const value = solution[columns]
    if (probabilities.some((probability) => probability < -1e-7)) continue

    const maximum = Math.max(
      ...matrix.map((brandRow) =>
        brandRow.reduce(
          (sum, payout, stateIndex) => sum + probabilities[stateIndex] * payout,
          0,
        ),
      ),
    )
    if (maximum > value + 1e-7) continue

    const cleaned = probabilities.map((probability) =>
      Math.abs(probability) < 1e-7 ? 0 : probability,
    )
    const total = cleaned.reduce((sum, probability) => sum + probability, 0)
    if (total > 0) {
      cleaned.forEach((probability, index) => {
        cleaned[index] = probability / total
      })
    }

    if (!best || value < best.value) {
      best = { probabilities: cleaned, value }
    }
  }

  return best ?? { probabilities: Array(columns).fill(1 / columns), value: Math.max(...matrix.map((row) => Math.max(...row))) }
}

export function analyzeMatrix(matrix) {
  const playerA = solvePlayerA(matrix)
  const playerB = solvePlayerB(matrix)
  const rowMinimums = matrix.map((row) => Math.min(...row))
  const columnMaximums = matrix[0].map((_, column) =>
    Math.max(...matrix.map((row) => row[column])),
  )
  const waldaValue = Math.max(...rowMinimums)
  const stateGuarantees = matrix[0].map((_, column) =>
    matrix.reduce(
      (sum, row, rowIndex) => sum + playerA.probabilities[rowIndex] * row[column],
      0,
    ),
  )

  const sumProbabilities = playerA.probabilities.reduce((sum, value) => sum + value, 0)
  const probabilityValid =
    Math.abs(sumProbabilities - 1) < 1e-6 &&
    playerA.probabilities.every((probability) => probability >= -1e-6)
  const guaranteeValid = stateGuarantees.every((guarantee) => guarantee >= playerA.value - 1e-6)

  return {
    playerA,
    playerB,
    waldaValue,
    stateGuarantees,
    probabilityValid,
    guaranteeValid,
    dualityValid: Math.abs(playerA.value - playerB.value) < 1e-5,
    mixedBeatsWalda: playerA.value >= waldaValue - 1e-6,
    saddlePoint:
      Math.abs(Math.max(...rowMinimums) - Math.min(...columnMaximums)) < 1e-7,
  }
}
