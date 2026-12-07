import { useMemo, useState } from 'react'
import { ALL_LIBRARY_ARTICLES } from '../data/librariesData'
import type { WikiGroupId } from '../data/wikiTypes'

const SCOPE_TABS: { id: 'all' | WikiGroupId; label: string }[] = [
  { id: 'all', label: 'All Libraries (34)' },
  { id: 'std', label: 'Internal std/* (19)' },
  { id: 'backend', label: 'Backend & Web (7)' },
  { id: 'desktop', label: 'Desktop & Native (2)' },
  { id: 'iot', label: 'IoT & Bare-Metal (6)' },
]

interface EcosystemSectionProps {
  onOpenWiki: (slug: string) => void
}

export function EcosystemSection({ onOpenWiki }: EcosystemSectionProps) {
  const [scope, setScope] = useState<'all' | WikiGroupId>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ALL_LIBRARY_ARTICLES.filter((lib) => {
      if (scope !== 'all' && lib.group !== scope) return false
      if (!q) return true
      return (
        lib.title.toLowerCase().includes(q) ||
        lib.summary.toLowerCase().includes(q) ||
        lib.badge.toLowerCase().includes(q)
      )
    })
  }, [scope, query])

  return (
    <section className="ecosystem-section" id="ecosystem">
      <div className="section-head">
        <div>
          <h2>Standard Library &amp; Ecosystem Wiki Index</h2>
          <p className="section-lead">
            19 built-in <code>std/*</code> modules and 15 external <code>libs/*</code> packages — open
            any entry in the full Wiki Reader for <code>arca.toml</code> install instructions, OS
            prerequisites, complete API tables, and runnable examples.
          </p>
        </div>
        <div className="ecosystem-doc-links">
          <button
            type="button"
            className="btn-solid"
            onClick={() => onOpenWiki('getting-started/overview')}
          >
            Open Docs &amp; Library Wiki
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => onOpenWiki('install/cli')}
          >
            Installation Guide
          </button>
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
            placeholder="Filter libraries by name, protocol, or feature (e.g. mqtt, sqlite, regex, hal)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      <div className="ecosystem-table-wrap">
        <table className="ecosystem-table">
          <thead>
            <tr>
              <th scope="col">Library</th>
              <th scope="col">Type</th>
              <th scope="col">Capabilities</th>
              <th scope="col">Documentation</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((lib) => (
              <tr key={lib.slug} onClick={() => onOpenWiki(lib.slug)}>
                <td className="pkg-col" data-label="Library">
                  <code>{lib.title}</code>
                </td>
                <td className="kind-col" data-label="Type">{lib.badge}</td>
                <td className="role-col" data-label="Capabilities">{lib.summary}</td>
                <td className="metric-col" data-label="Documentation">
                  <button
                    type="button"
                    className="wiki-open-row-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      onOpenWiki(lib.slug)
                    }}
                  >
                    Open in Wiki &rarr;
                  </button>
                </td>
              </tr>
            ))}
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
