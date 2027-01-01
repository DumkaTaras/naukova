import { useMemo, useState } from 'react'
import { analyzeMatrix } from './gameSolver'
import { runMonteCarlo, selectCriteriaBrands } from './decisionCriteria'
import './App.css'

const brands = ['Toyota', 'Skoda', 'Renault', 'BYD', 'Hyundai', 'VW']
const states = ['Стабільний', 'Девальвація', 'Пальне', 'Електро пільги', 'Спад']
const initialMatrix = [
  [8.6, 7.2, 6.8, 7.9, 5.4],
  [7.4, 6.9, 7.1, 7.0, 5.8],
  [6.5, 5.8, 6.2, 6.0, 5.9],
  [7.0, 6.1, 7.8, 9.2, 6.3],
  [7.8, 7.0, 7.4, 7.2, 6.2],
  [8.2, 7.1, 7.8, 7.4, 5.3],
]

const presetRockPaperScissors = [
  [0, -1, 1],
  [1, 0, -1],
  [-1, 1, 0],
]

const formatPercent = (value) => `${(value * 100).toFixed(1)}%`
const formatValue = (value) => `${value.toFixed(2)} млн грн`

function App() {
  const [matrix, setMatrix] = useState(initialMatrix)
  const [matrixDraft, setMatrixDraft] = useState(
    initialMatrix.map((row) => row.map((value) => String(value))),
  )
  const [rowNames, setRowNames] = useState(brands)
  const [columnNames, setColumnNames] = useState(states)
  const [presetName, setPresetName] = useState('Поточна матриця')
  const [alpha, setAlpha] = useState(0.5)
  const [monteCarlo, setMonteCarlo] = useState(null)

  const analysis = useMemo(() => analyzeMatrix(matrix), [matrix])
  const criteria = useMemo(
    () => selectCriteriaBrands(matrix, rowNames, alpha),
    [matrix, rowNames, alpha],
  )
  const flatValues = matrix.flat()
  const minimum = Math.min(...flatValues)
  const maximum = Math.max(...flatValues)

  const updateCell = (row, column, rawValue) => {
    setMatrixDraft((current) =>
      current.map((brandRow, rowIndex) =>
        brandRow.map((cell, columnIndex) =>
          rowIndex === row && columnIndex === column ? rawValue : cell,
        ),
      ),
    )
    if (rawValue === '' || rawValue === '-' || rawValue === '.' || rawValue === '-.') return
    const value = Number(rawValue)
    if (!Number.isFinite(value)) return
    setMatrix((current) =>
      current.map((brandRow, rowIndex) =>
        brandRow.map((cell, columnIndex) =>
          rowIndex === row && columnIndex === column ? value : cell,
        ),
      ),
    )
  }

  const normalizeCell = (row, column) => {
    const rawValue = matrixDraft[row]?.[column] ?? ''
    if (rawValue === '' || rawValue === '-' || rawValue === '.' || rawValue === '-.') {
      setMatrixDraft((current) =>
        current.map((brandRow, rowIndex) =>
          brandRow.map((cell, columnIndex) =>
            rowIndex === row && columnIndex === column ? '0' : cell,
          ),
        ),
      )
      setMatrix((current) =>
        current.map((brandRow, rowIndex) =>
          brandRow.map((cell, columnIndex) =>
            rowIndex === row && columnIndex === column ? 0 : cell,
          ),
        ),
      )
      return
    }

    const value = Number(rawValue)
    if (Number.isFinite(value)) {
      setMatrixDraft((current) =>
        current.map((brandRow, rowIndex) =>
          brandRow.map((cell, columnIndex) =>
            rowIndex === row && columnIndex === column ? String(value) : cell,
          ),
        ),
      )
      return
    }

    setMatrixDraft((current) =>
      current.map((brandRow, rowIndex) =>
        brandRow.map((cell, columnIndex) =>
          rowIndex === row && columnIndex === column
            ? String(matrix[rowIndex][columnIndex])
            : cell,
        ),
      ),
    )
  }

  const reset = () => {
    setMatrix(initialMatrix)
    setMatrixDraft(initialMatrix.map((brandRow) => brandRow.map((value) => String(value))))
    setRowNames(brands)
    setColumnNames(states)
    setPresetName('Поточна матриця')
  }

  const loadRockPaperScissors = () => {
    setMatrix(presetRockPaperScissors)
    setMatrixDraft(presetRockPaperScissors.map((brandRow) => brandRow.map((value) => String(value))))
    setRowNames(['Камінь', 'Ножиці', 'Папір'])
    setColumnNames(['Камінь', 'Ножиці', 'Папір'])
    setPresetName('Камінь — ножиці — папір')
  }

  const loadSaddlePoint = () => {
    const saddlePoint = [
      [3, 1, 2],
      [4, 5, 6],
      [2, 0, 1],
    ]
    setMatrix(saddlePoint)
    setMatrixDraft(saddlePoint.map((brandRow) => brandRow.map((value) => String(value))))
    setRowNames(['A1', 'A2', 'A3'])
    setColumnNames(['B1', 'B2', 'B3'])
    setPresetName('Сідлова точка')
  }

  const distributionStyle = (probabilities) => {
    let cursor = 0
    const palette = ['#ef5da8', '#7c5cff', '#28a6a1', '#ffb648', '#4b82ff', '#ea6a47']
    const stops = probabilities
      .map((probability, index) => {
        if (probability < 0.0001) return null
        const start = cursor
        cursor += probability * 100
        return `${palette[index % palette.length]} ${start}% ${cursor}%`
      })
      .filter(Boolean)
    return {
      background: `conic-gradient(${stops.join(', ') || '#e4e6ea 0 100%'})`,
    }
  }

  const pureAverages = rowNames.map((_, rowIndex) =>
    matrix[rowIndex].reduce((sum, value) => sum + value, 0) / matrix[rowIndex].length,
  )
  const mixedAverage =
    analysis.stateGuarantees.reduce((sum, value) => sum + value, 0) /
    analysis.stateGuarantees.length
  const barMaximum = Math.max(...pureAverages, mixedAverage, 1)

  const runAnalysis = () => {
    setMonteCarlo({
      plus10: runMonteCarlo(matrix, 60, 0.1, 123456, rowNames, alpha),
      plus20: runMonteCarlo(matrix, 60, 0.2, 123456, rowNames, alpha),
    })
  }

  return (
    <main className="lab">
      <header className="topbar">
        <div>
          <p className="eyebrow">Dealer Choice Lab</p>
          <h1>Оптимальний асортимент</h1>
        </div>
        <div className="preset-actions">
          <span className="preset-name">{presetName}</span>
          <button type="button" onClick={loadRockPaperScissors}>КНП</button>
          <button type="button" onClick={loadSaddlePoint}>Сідлова точка</button>
          <button type="button" className="primary" onClick={reset}>Скинути</button>
        </div>
      </header>

      <section className="matrix-card">
        <div className="section-heading">
          <div>
            <p className="step">01 / Платіжна матриця</p>
            <h2>Прибуток бренду в стані ринку</h2>
          </div>
          <span className="unit">млн грн</span>
        </div>
        <div className="data-note">
          <strong>Формування даних:</strong> платіж <i>a<sub>ij</sub></i> = очікуваний обсяг продажу
          <i>q<sub>ij</sub></i> × маржа на одиницю <i>m<sub>ij</sub></i>, наведений у млн грн.
        </div>

        <div className="matrix-scroll">
          <table className="matrix">
            <thead>
              <tr>
                <th>Бренд / ринок</th>
                {columnNames.map((name) => <th key={name}>{name}</th>)}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, rowIndex) => (
                <tr key={rowNames[rowIndex]}>
                  <th>{rowNames[rowIndex]}</th>
                  {row.map((value, columnIndex) => {
                    const ratio = maximum === minimum ? 0.5 : (value - minimum) / (maximum - minimum)
                    const hue = 355 - ratio * 355
                    return (
                      <td
                        key={`${rowIndex}-${columnIndex}`}
                        style={{ '--heat-hue': hue, '--heat-alpha': 0.12 + ratio * 0.58 }}
                      >
                        <input
                          aria-label={`${rowNames[rowIndex]}, ${columnNames[columnIndex]}`}
                          type="text"
                          inputMode="decimal"
                          value={matrixDraft[rowIndex]?.[columnIndex] ?? String(value)}
                          onChange={(event) => updateCell(rowIndex, columnIndex, event.target.value)}
                          onBlur={() => normalizeCell(rowIndex, columnIndex)}
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card criteria-card">
        <div className="section-heading compact">
          <div>
            <p className="step">02 / Критерії у чистих стратегіях</p>
            <h2>Порівняння рішень за критеріями</h2>
          </div>
          <label className="alpha-control">
            <span>α Гурвіца: <strong>{alpha.toFixed(2)}</strong></span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={alpha}
              onChange={(event) => setAlpha(Number(event.target.value))}
            />
          </label>
        </div>
        <div className="criteria-grid">
          {criteria.map((criterion) => (
            <div className="criterion" key={criterion.name}>
              <span>{criterion.name}</span>
              <strong>{criterion.brands.join(', ')}</strong>
              <small>оцінка {formatValue(criterion.score)}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="results-grid">
        <article className="card">
          <div className="section-heading compact">
            <div>
              <p className="step">03 / Оптимум гравця A</p>
              <h2>Змішаний асортимент</h2>
            </div>
            <div className="game-value">
              <span>Ціна гри</span>
              <strong>{formatValue(analysis.playerA.value)}</strong>
            </div>
          </div>

          <div className="strategy-content">
            <div className="pie-wrap">
              <div
                className="pie"
                style={distributionStyle(analysis.playerA.probabilities)}
                aria-label="Кругова діаграма асортименту"
              >
                <div className="pie-hole">
                  <strong>{formatPercent(analysis.playerA.probabilities.reduce((sum, value) => sum + value, 0))}</strong>
                  <span>активна частка</span>
                </div>
              </div>
            </div>

            <div className="distribution">
              {rowNames.map((name, index) => (
                <div className="distribution-row" key={name}>
                  <div className="distribution-label">
                    <span className={`dot dot-${index % 6}`} />
                    <span>{name}</span>
                    <strong>{formatPercent(analysis.playerA.probabilities[index] ?? 0)}</strong>
                  </div>
                  <div className="progress">
                    <span
                      style={{ width: `${(analysis.playerA.probabilities[index] ?? 0) * 100}%` }}
                      className={`fill fill-${index % 6}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="card">
          <div className="section-heading compact">
            <div>
              <p className="step">04 / Оптимум ринку B</p>
              <h2>Мінімаксні стани</h2>
            </div>
            <div className="game-value">
              <span>Ціна гри B</span>
              <strong>{formatValue(analysis.playerB.value)}</strong>
            </div>
          </div>

          <div className="market-list">
            {columnNames.map((name, index) => (
              <div className="market-row" key={name}>
                <div>
                  <span>{name}</span>
                  <strong>{formatPercent(analysis.playerB.probabilities[index] ?? 0)}</strong>
                </div>
                <div className="progress">
                  <span
                    style={{ width: `${(analysis.playerB.probabilities[index] ?? 0) * 100}%` }}
                    className="fill market-fill"
                  />
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="card checks-card">
        <div className="section-heading compact">
          <div>
            <p className="step">05 / Перевірка розв&apos;язку</p>
            <h2>Допустимість і теорема двоїстості</h2>
          </div>
          <div className={`status ${analysis.dualityValid ? 'valid' : 'invalid'}`}>
            <span />
            {analysis.dualityValid ? 'Розв\'язок перевірено' : 'Потрібна перевірка'}
          </div>
        </div>

        <div className="checks-grid">
          <div className="check">
            <span className={analysis.probabilityValid ? 'check-icon yes' : 'check-icon no'} />
            <div><strong>Сума ймовірностей</strong><small>Σ pᵢ = 1 та pᵢ ≥ 0</small></div>
          </div>
          <div className="check">
            <span className={analysis.guaranteeValid ? 'check-icon yes' : 'check-icon no'} />
            <div><strong>Гарантія за станами</strong><small>Мінімум: {formatValue(Math.min(...analysis.stateGuarantees))}</small></div>
          </div>
          <div className="check">
            <span className={analysis.dualityValid ? 'check-icon yes' : 'check-icon no'} />
            <div><strong>Ціни двоїстої задачі</strong><small>Δ = {Math.abs(analysis.playerA.value - analysis.playerB.value).toFixed(6)}</small></div>
          </div>
          <div className="check">
            <span className={analysis.mixedBeatsWalda ? 'check-icon yes' : 'check-icon no'} />
            <div><strong>Проти Вальда</strong><small>{formatValue(analysis.playerA.value)} ≥ {formatValue(analysis.waldaValue)}</small></div>
          </div>
        </div>

        <div className="comparison">
          <div className="comparison-heading">
            <strong>Середній прибуток у стандартних станах</strong>
            <span>Чисті стратегії та асортимент</span>
          </div>
          {rowNames.map((name, index) => (
            <div className="bar-row" key={name}>
              <span>{name}</span>
              <div className="bar-track">
                <span
                  className="bar"
                  style={{ width: `${Math.max(0, pureAverages[index] / barMaximum) * 100}%` }}
                />
              </div>
              <strong>{formatValue(pureAverages[index])}</strong>
            </div>
          ))}
          <div className="bar-row mixed-bar">
            <span>Змішана</span>
            <div className="bar-track">
              <span
                className="bar"
                style={{ width: `${Math.max(0, mixedAverage / barMaximum) * 100}%` }}
              />
            </div>
            <strong>{formatValue(mixedAverage)}</strong>
          </div>
        </div>
      </section>

      <section className="card robustness-card">
        <div className="section-heading compact">
          <div>
            <p className="step">06 / Блок перевірки</p>
            <h2>Монте-Карло та чутливість матриці</h2>
          </div>
          <button type="button" className="analysis-button" onClick={runAnalysis}>
            Запустити аналіз
          </button>
        </div>

        {monteCarlo ? (
          <div className="robustness-grid">
            {[['±10%', monteCarlo.plus10], ['±20%', monteCarlo.plus20]].map(([label, result]) => (
              <div className="robustness-result" key={label}>
                <strong>{label}</strong>
                <small>{result.samples} збурених матриць</small>
                <span>Середня ціна: <b>{formatValue(result.average)}</b></span>
                <span>Діапазон P10–P90: <b>{formatValue(result.p10)} — {formatValue(result.p90)}</b></span>
                <span>Мін/макс: <b>{formatValue(result.minimum)} — {formatValue(result.maximum)}</b></span>
                {rowNames.map((name, index) => (
                  <span key={name}>
                    Середня частка {name}: <b>{formatPercent(result.averageProbabilities[index] ?? 0)}</b>
                    {' '}({formatPercent(result.minimumProbabilities[index] ?? 0)}
                    {' — '}
                    {formatPercent(result.maximumProbabilities[index] ?? 0)})
                  </span>
                ))}
                {Object.entries(result.criterionCounts).map(([criterionName, counts]) => (
                  <span key={criterionName}>
                    Частота «{criterionName}»: <b>
                      {counts.map((count, index) => `${rowNames[index]} ${((count / result.samples) * 100).toFixed(1)}%`).join(', ')}
                    </b>
                  </span>
                ))}
                <span className={result.failures === 0 ? 'robust-valid' : 'robust-invalid'}>
                  Помилки перевірки: {result.failures}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="robustness-placeholder">
            Запустіть 60 випадкових збурень для кожного рівня ±10% і ±20%.
          </p>
        )}
      </section>
    </main>
  )
}

export default App
