import { useMemo, useState } from 'react'
import { ALL_WIKI_ARTICLES, findWikiArticle, WIKI_NAV_GROUPS } from '../data/librariesData'
import type { WikiGroupId } from '../data/wikiTypes'
import { ArcaHighlightedPre } from './ArcaHighlightedPre'

interface WikiViewProps {
  activeSlug: string
  onSelectSlug: (slug: string) => void
  onBackHome: () => void
}

export function WikiView({ activeSlug, onSelectSlug, onBackHome }: WikiViewProps) {
  const [sidebarQuery, setSidebarQuery] = useState('')
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const article = useMemo(() => findWikiArticle(activeSlug), [activeSlug])
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const articleIdx = ALL_WIKI_ARTICLES.findIndex((a) => a.slug === article.slug)
  const prevArticle = articleIdx > 0 ? ALL_WIKI_ARTICLES[articleIdx - 1] : null
  const nextArticle =
    articleIdx >= 0 && articleIdx < ALL_WIKI_ARTICLES.length - 1
      ? ALL_WIKI_ARTICLES[articleIdx + 1]
      : null

  const filteredGroups = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase()
    if (!q) return WIKI_NAV_GROUPS
    return WIKI_NAV_GROUPS.map((grp) => ({
      ...grp,
      items: grp.items.filter((item) => {
        const full = ALL_WIKI_ARTICLES.find((a) => a.slug === item.slug)
        return (
          item.label.toLowerCase().includes(q) ||
          (full?.summary.toLowerCase().includes(q) ?? false)
        )
      }),
    })).filter((grp) => grp.items.length > 0)
  }, [sidebarQuery])

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600)
    } catch {
      setCopiedId(null)
    }
  }

  const chooseSlug = (slug: string) => {
    onSelectSlug(slug)
    setMobileDrawerOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleGroup = (id: WikiGroupId) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="container wiki-shell">
      <div className="wiki-mobile-bar">
        <button
          type="button"
          className="btn-outline wiki-drawer-toggle"
          aria-expanded={mobileDrawerOpen}
          onClick={() => setMobileDrawerOpen((v) => !v)}
        >
          {mobileDrawerOpen ? 'Close Wiki Index' : `Index: ${article.groupLabel} / ${article.title}`}
        </button>
        <button type="button" className="btn-outline" onClick={onBackHome}>
          Landing Overview
        </button>
      </div>

      <aside className={`wiki-sidebar ${mobileDrawerOpen ? 'is-open' : ''}`} aria-label="Arca Wiki navigation">
        <div className="wiki-sidebar-search">
          <label className="sr-only" htmlFor="wiki-filter-input">
            Filter wiki pages and libraries
          </label>
          <input
            id="wiki-filter-input"
            type="search"
            className="lib-search-input"
            placeholder="Filter guides & 34 libs..."
            value={sidebarQuery}
            onChange={(e) => setSidebarQuery(e.target.value)}
          />
        </div>

        <nav className="wiki-nav-groups">
          {filteredGroups.map((grp) => {
            const isCollapsed = !sidebarQuery && Boolean(collapsed[grp.id])
            return (
              <div key={grp.id} className="wiki-nav-group">
                <button
                  type="button"
                  className="wiki-group-btn"
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleGroup(grp.id)}
                >
                  <span>{grp.title}</span>
                  <small>{grp.items.length}</small>
                </button>
                {!isCollapsed && (
                  <ul className="wiki-nav-list">
                    {grp.items.map((item) => {
                      const active = item.slug === article.slug
                      return (
                        <li key={item.slug}>
                          <button
                            type="button"
                            className={`wiki-nav-link ${active ? 'is-active' : ''}`}
                            aria-current={active ? 'page' : undefined}
                            onClick={() => chooseSlug(item.slug)}
                          >
                            <span>{item.label}</span>
                            {item.badge && <em>{item.badge}</em>}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
          {filteredGroups.length === 0 && (
            <p className="wiki-no-matches">No docs or libraries match &ldquo;{sidebarQuery}&rdquo;.</p>
          )}
        </nav>
      </aside>

      <article className="wiki-article">
        <div className="wiki-breadcrumb-row">
          <div className="wiki-breadcrumb">
            <button type="button" className="wiki-crumb-btn" onClick={() => chooseSlug('getting-started/overview')}>
              Arca Wiki
            </button>
            <span aria-hidden="true">/</span>
            <span>{article.groupLabel}</span>
            <span aria-hidden="true">/</span>
            <strong>{article.title}</strong>
          </div>
          <div className="wiki-meta-right">
            <span className="wiki-badge">{article.badge}</span>
            <a href={article.docsUrl} target="_blank" rel="noreferrer" className="wiki-source-link">
              View Markdown Source
            </a>
          </div>
        </div>

        <header className="wiki-article-header">
          <h1>{article.title}</h1>
          <p className="wiki-summary">{article.summary}</p>
        </header>

        <section className="wiki-section">
          {article.paragraphs.map((p, idx) => (
            <p key={idx} className="wiki-prose">
              {p}
            </p>
          ))}
        </section>

        {article.install && (
          <section className="wiki-section">
            <div className="wiki-section-head">
              <h2>Installation &amp; Prerequisites</h2>
              <button
                type="button"
                className="mode-btn"
                onClick={() => copyText('install', article.install?.snippet ?? '')}
              >
                {copiedId === 'install' ? 'Copied' : 'Copy Install'}
              </button>
            </div>
            <div className="wiki-install-card">
              <div className="wiki-install-meta">
                <span>{article.install.label}</span>
                <code>Prereqs: {article.install.prereqs}</code>
              </div>
              <pre className="wiki-slab-pre">
                <code>{article.install.snippet}</code>
              </pre>
              {article.install.note && <p className="wiki-install-note">{article.install.note}</p>}
            </div>
          </section>
        )}

        {article.apiGroups.map((group) => (
          <section key={group.title} className="wiki-section">
            <h2>{group.title}</h2>
            <div className="wiki-api-table-wrap">
              <table className="wiki-api-table">
                <thead>
                  <tr>
                    <th scope="col">Symbol</th>
                    <th scope="col">Signature / Form</th>
                    <th scope="col">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {group.rows.map((row) => (
                    <tr key={row.symbol}>
                      <td className="wiki-sym-col" data-label="Symbol">
                        <code>{row.symbol}</code>
                      </td>
                      <td className="wiki-sig-col" data-label="Signature">
                        <code>{row.signature}</code>
                      </td>
                      <td className="wiki-desc-col" data-label="Description">{row.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <section className="wiki-section">
          <div className="wiki-section-head">
            <h2>{article.exampleTitle}</h2>
            <button
              type="button"
              className="mode-btn"
              onClick={() => copyText('example', article.exampleCode)}
            >
              {copiedId === 'example' ? 'Copied Code' : 'Copy Code'}
            </button>
          </div>
          <ArcaHighlightedPre code={article.exampleCode} className="wiki-example-pre" />
          {article.verifyCmd && (
            <div className="wiki-verify-strip">
              <span>Verify:</span>
              <code>{article.verifyCmd}</code>
            </div>
          )}
        </section>

        <nav className="wiki-pager" aria-label="Wiki pagination">
          {prevArticle ? (
            <button
              type="button"
              className="wiki-pager-btn"
              onClick={() => chooseSlug(prevArticle.slug)}
            >
              <small>Previous</small>
              <strong>{prevArticle.title}</strong>
            </button>
          ) : (
            <div />
          )}
          {nextArticle && (
            <button
              type="button"
              className="wiki-pager-btn is-next"
              onClick={() => chooseSlug(nextArticle.slug)}
            >
              <small>Next</small>
              <strong>{nextArticle.title}</strong>
            </button>
          )}
        </nav>
      </article>
    </div>
  )
}
