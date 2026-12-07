interface HeaderBarProps {
  wikiSlug: string | null
  mobileMenuOpen: boolean
  setMobileMenuOpen: (next: (v: boolean) => boolean) => void
  onOpenWiki: (slug: string) => void
  onOpenLanding: (sectionId: string) => void
}

export function HeaderBar({
  wikiSlug,
  mobileMenuOpen,
  setMobileMenuOpen,
  onOpenWiki,
  onOpenLanding,
}: HeaderBarProps) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          href="#top"
          className="brand-mark"
          aria-label="Arca home"
          onClick={(e) => {
            e.preventDefault()
            onOpenLanding('top')
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" stroke="currentColor" strokeWidth="1.75" />
            <path d="M7 17L12 6L17 17" stroke="currentColor" strokeWidth="1.75" />
            <path d="M9.2 13.2H14.8" stroke="#C83E2B" strokeWidth="1.75" />
          </svg>
          <span>Arca</span>
          <small>v0.2027.01</small>
        </a>

        <nav className="header-nav" aria-label="Primary navigation">
          <a href="#top" className={!wikiSlug ? 'is-active' : ''} onClick={(e) => { e.preventDefault(); onOpenLanding('top') }}>
            Overview
          </a>
          <a href="#/wiki/getting-started/overview" className={wikiSlug ? 'is-active' : ''} onClick={(e) => { e.preventDefault(); onOpenWiki('getting-started/overview') }}>
            Wiki &amp; Libraries (34)
          </a>
          <a href="#/wiki/install/cli" onClick={(e) => { e.preventDefault(); onOpenWiki('install/cli') }}>
            Installation
          </a>
          <a href="#benchmarks" onClick={(e) => { e.preventDefault(); onOpenLanding('benchmarks') }}>
            Benchmarks
          </a>
          <a href="https://github.com/ProjectArca/project-arca/blob/main/docs/releases/v0.2027.01.md" target="_blank" rel="noreferrer">
            Release Notes
          </a>
        </nav>

        <div className="header-end">
          {wikiSlug ? (
            <button type="button" className="header-cta" onClick={() => onOpenLanding('top')}>
              Landing View
            </button>
          ) : (
            <button type="button" className="header-cta" onClick={() => onOpenWiki('getting-started/quickstart')}>
              Open Docs Wiki
            </button>
          )}
          <button
            type="button"
            className="header-menu-btn"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              {mobileMenuOpen ? (
                <>
                  <path d="M4 4L14 14" stroke="currentColor" strokeWidth="1.75" />
                  <path d="M14 4L4 14" stroke="currentColor" strokeWidth="1.75" />
                </>
              ) : (
                <>
                  <path d="M2.5 5H15.5" stroke="currentColor" strokeWidth="1.75" />
                  <path d="M2.5 9H15.5" stroke="currentColor" strokeWidth="1.75" />
                  <path d="M2.5 13H15.5" stroke="currentColor" strokeWidth="1.75" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav id="mobile-nav-panel" className="mobile-nav-panel" aria-label="Mobile navigation">
          <div className="container mobile-nav-links">
            <a href="#top" onClick={(e) => { e.preventDefault(); onOpenLanding('top') }}>Overview</a>
            <a href="#/wiki/getting-started/overview" onClick={(e) => { e.preventDefault(); onOpenWiki('getting-started/overview') }}>Wiki &amp; Libraries (34)</a>
            <a href="#/wiki/install/cli" onClick={(e) => { e.preventDefault(); onOpenWiki('install/cli') }}>Installation Guide</a>
            <a href="#benchmarks" onClick={(e) => { e.preventDefault(); onOpenLanding('benchmarks') }}>Benchmarks</a>
            <a href="#syntax" onClick={(e) => { e.preventDefault(); onOpenLanding('syntax') }}>Syntax &amp; Highlighter</a>
          </div>
        </nav>
      )}
    </header>
  )
}
