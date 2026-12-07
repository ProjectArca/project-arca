import { useMemo, useState } from 'react'
import { ARCA_LIBRARIES, type LibScope } from '../data/librariesData'
import { ArcaHighlightedPre } from './ArcaHighlightedPre'

const SCOPE_TABS: { id: 'all' | LibScope; label: string }[] = [
  { id: 'all', label: 'All Libraries (34)' },
  { id: 'std', label: 'Internal std/* (19)' },
  { id: 'backend', label: 'Backend & Web (7)' },
  { id: 'desktop', label: 'Desktop & Native (2)' },
  { id: 'iot', label: 'IoT & Bare-Metal (6)' },
]

export function EcosystemSection() {
  const [scope, setScope] = useState<'all' | LibScope>('all')
  const [query, setQuery] = useState('')
  const [selectedName, setSelectedName] = useState('arca-web')
  const [copiedInstall, setCopiedInstall] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ARCA_LIBRARIES.filter((lib) => {
      if (scope !== 'all' && lib.scope !== scope) return false
      if (!q) return true
      return (
        lib.name.toLowerCase().includes(q) ||
        lib.summary.toLowerCase().includes(q) ||
        lib.keyApis.toLowerCase().includes(q)
      )
    })
  }, [scope, query])

  const selected =
    ARCA_LIBRARIES.find((l) => l.name === selectedName) ?? filtered[0] ?? ARCA_LIBRARIES[0]

  const copyInstall = async () => {
    try {
      await navigator.clipboard.writeText(selected.installToml)
      setCopiedInstall(true)
      window.setTimeout(() => setCopiedInstall(false), 1600)
    } catch {
      setCopiedInstall(false)
    }
  }

  return (
    <section className="ecosystem-section" id="ecosystem">
      <div className="section-head">
        <div>
          <h2>Standard Library &amp; Ecosystem Packages</h2>
          <p className="section-lead">
            19 built-in <code>std/*</code> modules and 15 zero-cost C FFI / <code>--no-std</code>{' '}
            packages managed via <code>arca.toml</code> — select any library to inspect install
            coordinates, prerequisites, and API usage.
          </p>
        </div>
        <div className="ecosystem-doc-links">
          <a
            href="https://github.com/ProjectArca/project-arca/blob/main/docs/guides/libraries.md"
            target="_blank"
            rel="noreferrer"
          >
            Internal std/* Docs
          </a>
          <a
            href="https://github.com/ProjectArca/project-arca/blob/main/docs/guides/external-libs.md"
            target="_blank"
            rel="noreferrer"
          >
            External Install Docs
          </a>
        </div>
      </div>

      <div className="ecosystem-controls">
        <div className="bench-tabs ecosystem-tabs" role="tablist" aria-label="Library categories">
          {SCOPE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={scope === tab.id}
              className={`bench-tab ${scope === tab.id ? 'is-active' : ''}`}
              onClick={() => setScope(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <label className="lib-search-wrap">
          <span className="sr-only">Filter libraries</span>
          <input
            type="search"
            className="lib-search-input"
            placeholder="Filter by module, protocol, or symbol (e.g. mqtt, sqlite, regex, hal)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      <div className="lib-inspector-panel" aria-live="polite">
        <div className="lib-inspector-head">
          <div>
            <strong>{selected.name}</strong>
            <span>{selected.kind} · Prereqs: {selected.prereqs}</span>
          </div>
          <div className="lib-inspector-actions">
            <button type="button" className="mode-btn" onClick={copyInstall}>
              {copiedInstall ? 'Copied Snippet' : 'Copy Install'}
            </button>
            <a
              href={selected.docsAnchor}
              target="_blank"
              rel="noreferrer"
              className="mode-btn lib-doc-btn"
            >
              Read Docs
            </a>
          </div>
        </div>
        <div className="lib-inspector-grid">
          <div className="lib-install-col">
            <span className="lib-col-label">Installation (`arca.toml`)</span>
            <pre className="lib-install-pre"><code>{selected.installToml}</code></pre>
            <span className="lib-col-label">Verified Exports &amp; Metric</span>
            <p className="lib-exports-line">
              <code>{selected.keyApis}</code>
            </p>
            <p className="lib-metric-note">{selected.metric}</p>
          </div>
          <div className="lib-usage-col">
            <span className="lib-col-label">Arca Usage (0 extern fn)</span>
            <ArcaHighlightedPre code={selected.usageCode} className="lib-usage-pre" />
          </div>
        </div>
      </div>

      <div className="ecosystem-table-wrap">
        <table className="ecosystem-table">
          <thead>
            <tr>
              <th scope="col">Library</th>
              <th scope="col">Type</th>
              <th scope="col">Capabilities</th>
              <th scope="col">Verified / Prereqs</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((lib) => {
              const isSelected = selected.name === lib.name
              return (
                <tr
                  key={lib.name}
                  className={isSelected ? 'is-selected' : ''}
                  onClick={() => setSelectedName(lib.name)}
                >
                  <td className="pkg-col" data-label="Library">
                    <button
                      type="button"
                      className="pkg-select-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedName(lib.name)
                      }}
                    >
                      <code>{lib.name}</code>
                    </button>
                  </td>
                  <td className="kind-col" data-label="Type">{lib.kind}</td>
                  <td className="role-col" data-label="Capabilities">{lib.summary}</td>
                  <td className="metric-col" data-label="Verified">{lib.metric}</td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="lib-empty-row">
                  No libraries match &ldquo;{query}&rdquo;. Clear search or switch category tabs.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
