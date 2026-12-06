import { useState } from 'react'
import { BENCHMARK_SUITES } from '../data/arcaContent'

export function BenchmarkBench() {
  const [activeSuiteId, setActiveSuiteId] = useState<'http' | 'footprint' | 'sqlite' | 'compute'>('http')
  const [runMode, setRunMode] = useState<'peak' | 'latest'>('peak')

  const suite = BENCHMARK_SUITES.find((s) => s.id === activeSuiteId) ?? BENCHMARK_SUITES[0]
  const activeRows =
    runMode === 'latest' && suite.rowsLatest ? suite.rowsLatest : suite.rowsPeak

  const maxVal = Math.max(...activeRows.map((r) => r.value), 1)
  const minVal = Math.min(...activeRows.map((r) => r.value), 1)

  return (
    <section className="bench-section" id="benchmarks">
      <div className="section-head">
        <div>
          <h2>Audited Head-to-Head Benchmarks</h2>
          <p className="section-lead">
            Measured with identical endpoints, <code>-O3</code> release flags, keep-alive persistent
            sockets, interleaved rounds, and C fork/exec timers via{' '}
            <code>./showcases/benchmarks/run_benchmarks.sh</code>.
          </p>
        </div>

        <div className="run-mode-switch" role="group" aria-label="Benchmark snapshot">
          <button
            type="button"
            className={`mode-btn ${runMode === 'peak' ? 'is-active' : ''}`}
            onClick={() => setRunMode('peak')}
          >
            Unloaded M1 Peak (119k RPS)
          </button>
          <button
            type="button"
            className={`mode-btn ${runMode === 'latest' ? 'is-active' : ''}`}
            onClick={() => setRunMode('latest')}
          >
            Post-Track-3 Audit (52ms Warm)
          </button>
        </div>
      </div>

      <div className="bench-tabs" role="tablist" aria-label="Benchmark workloads">
        {BENCHMARK_SUITES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === activeSuiteId}
            className={`bench-tab ${item.id === activeSuiteId ? 'is-active' : ''}`}
            onClick={() => setActiveSuiteId(item.id)}
          >
            {item.title}
          </button>
        ))}
      </div>

      <div className="bench-panel">
        <div className="bench-panel-meta">
          <strong>{suite.subtitle}</strong>
          <span>{suite.methodology}</span>
        </div>

        <div className="bench-rows">
          {activeRows.map((row) => {
            const pct = row.higherIsBetter
              ? Math.max(8, Math.round((row.value / maxVal) * 100))
              : Math.max(8, Math.round((minVal / row.value) * 100))
            return (
              <div
                key={row.runtime}
                className={`bench-row ${row.isArca ? 'is-arca' : ''}`}
              >
                <div className="bench-runtime">
                  <span className="runtime-name">{row.runtime}</span>
                  <span className="runtime-detail">{row.detail}</span>
                </div>
                <div className="bench-bar-track" aria-hidden="true">
                  <div
                    className={`bench-bar-fill ${row.isArca ? 'is-arca' : ''}`}
                    style={{ transform: `scaleX(${pct / 100})` }}
                  />
                </div>
                <div className="bench-metric">
                  <strong>
                    {row.display} <small>{row.unit}</small>
                  </strong>
                  {row.secondary && <span>{row.secondary}</span>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="bench-summary-strip">
          <div>
            <span>Peak HTTP c=50</span>
            <strong>119,073 RPS</strong>
          </div>
          <div>
            <span>Tail p99 @ c=50</span>
            <strong>0.806 ms</strong>
          </div>
          <div>
            <span>Peak HTTP RSS</span>
            <strong>4.73 MB</strong>
          </div>
          <div>
            <span>Warm Rebuild</span>
            <strong>52 ms</strong>
          </div>
          <div>
            <span>Release Binary</span>
            <strong>79 KB</strong>
          </div>
          <div>
            <span>Cold Start (min/med)</span>
            <strong>3.72 / 3.81 ms</strong>
          </div>
        </div>
      </div>
    </section>
  )
}
