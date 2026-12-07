import { useEffect, useState } from 'react'
import { ArcaCodeSlab } from './components/ArcaCodeSlab'
import { BenchmarkBench } from './components/BenchmarkBench'
import { EcosystemSection } from './components/EcosystemSection'
import { HeaderBar } from './components/HeaderBar'
import { SyntaxReference } from './components/SyntaxReference'
import { WikiView } from './components/WikiView'
import { findWikiArticle } from './data/librariesData'

function parseWikiHash(): string | null {
  const h = window.location.hash
  if (h.startsWith('#/wiki/')) return h.slice('#/wiki/'.length) || 'getting-started/overview'
  if (h.startsWith('#wiki/')) return h.slice('#wiki/'.length) || 'getting-started/overview'
  if (h === '#/wiki' || h === '#wiki') return 'getting-started/overview'
  return null
}

export function App() {
  const [cliMode, setCliMode] = useState<'install' | 'release' | 'cranelift'>('install')
  const [copiedCli, setCopiedCli] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [wikiSlug, setWikiSlug] = useState<string | null>(() => parseWikiHash())

  useEffect(() => {
    const onHash = () => setWikiSlug(parseWikiHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const metaDesc = document.querySelector('meta[name="description"]')
    if (wikiSlug) {
      const article = findWikiArticle(wikiSlug)
      document.title = `Arca Wiki — ${article.title} (v0.2027.01)`
      metaDesc?.setAttribute('content', `${article.title}: ${article.summary}`)
    } else {
      document.title = 'Arca v0.2027.01 — Zero-GC Systems-to-Web Language · Native Speed'
      metaDesc?.setAttribute(
        'content',
        'Arca compiles TypeScript-and-Go ergonomics to native C (-O3), Cranelift, WASM, and --no-std MCUs with zero Garbage Collector: 90.7k–119k RPS, 4.8 MB RSS, 80 KB binaries, generics, and 34 built-in & ecosystem libraries.',
      )
    }
  }, [wikiSlug])

  const openWiki = (slug: string) => {
    setWikiSlug(slug)
    window.location.hash = `#/wiki/${slug}`
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openLandingSection = (sectionId: string) => {
    setWikiSlug(null)
    window.location.hash = `#${sectionId}`
    setMobileMenuOpen(false)
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
    }, 30)
  }

  const cliCommand =
    cliMode === 'install'
      ? 'curl -fsSL https://raw.githubusercontent.com/ProjectArca/project-arca/main/scripts/install.sh | sh'
      : cliMode === 'release'
        ? 'arca build src/main.arca'
        : 'arca build src/main.arca --backend=cranelift'

  const copyCli = async () => {
    try {
      await navigator.clipboard.writeText(cliCommand)
      setCopiedCli(true)
      window.setTimeout(() => setCopiedCli(false), 1600)
    } catch {
      setCopiedCli(false)
    }
  }

  return (
    <div className="page-shell">
      <HeaderBar
        wikiSlug={wikiSlug}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        onOpenWiki={openWiki}
        onOpenLanding={openLandingSection}
      />

      {wikiSlug ? (
        <main id="wiki">
          <WikiView
            activeSlug={wikiSlug}
            onSelectSlug={(slug) => openWiki(slug)}
            onBackHome={() => openLandingSection('top')}
          />
        </main>
      ) : (
      <main id="top">
        <section className="hero-band">
          <div className="container hero-grid">
            <div className="hero-copy">
              <h1>
                Readable like TypeScript.
                <br />
                Compiled like C.
              </h1>
              <p className="hero-lead">
                Arca is a static systems-to-web language with zero garbage collection, one error
                model (<code>T ! E</code>), and dual native backends (<code>zig cc -O3</code> and
                Cranelift). Built for HTTP services, SQLite WAL apps, PQC crypto, and SIMD compute.
              </p>

              <div className="cli-strip">
                <div className="cli-mode-row" role="group" aria-label="Install and backend modes">
                  <button
                    type="button"
                    className={cliMode === 'install' ? 'is-active' : ''}
                    onClick={() => setCliMode('install')}
                  >
                    Install CLI (curl | sh)
                  </button>
                  <button
                    type="button"
                    className={cliMode === 'release' ? 'is-active' : ''}
                    onClick={() => setCliMode('release')}
                  >
                    C Backend (-O3 Release)
                  </button>
                  <button
                    type="button"
                    className={cliMode === 'cranelift' ? 'is-active' : ''}
                    onClick={() => setCliMode('cranelift')}
                  >
                    Cranelift Dev (&lt;200 ms)
                  </button>
                </div>
                <div className="cli-command-box">
                  <code>
                    <span className="cli-prompt">$</span> {cliCommand}
                  </code>
                  <button type="button" onClick={copyCli}>
                    {copiedCli ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="hero-actions">
                <a
                  href="#/wiki/getting-started/overview"
                  className="btn-solid"
                  onClick={(e) => {
                    e.preventDefault()
                    openWiki('getting-started/overview')
                  }}
                >
                  Explore Docs &amp; Library Wiki
                </a>
                <a href="#benchmarks" className="btn-outline">
                  Benchmarks
                </a>
              </div>

              <dl className="hero-measurements" aria-label="Audited Arca performance highlights">
                <div>
                  <dt>HTTP @ c=50</dt>
                  <dd>119,073 RPS</dd>
                </div>
                <div>
                  <dt>Peak HTTP RSS</dt>
                  <dd>4.73 MB</dd>
                </div>
                <div>
                  <dt>Release Binary</dt>
                  <dd>79 KB</dd>
                </div>
                <div>
                  <dt>Warm Build</dt>
                  <dd>52 ms</dd>
                </div>
              </dl>
            </div>

            <div className="hero-workbench">
              <ArcaCodeSlab />
            </div>
          </div>
        </section>

        <div className="container">
          <BenchmarkBench />
          <SyntaxReference />
          <EcosystemSection onOpenWiki={openWiki} />

          <section className="quickstart-section" id="quickstart">
            <div className="quickstart-grid">
              <div>
                <h2>Compiler Pipeline &amp; Documentation</h2>
                <p>
                  Every Arca program flows through Lexer, Parser, HIR monomorphization, Borrow/Mut
                  Checker, AIR SSA optimizer (<code>mem2reg</code> + DCE), and C99, Cranelift, WASM,
                  or freestanding <code>--no-std</code> MCU targets — verified with ASan+UBSan and
                  10M+ fuzzing iterations.
                </p>
                <div className="doc-link-row">
                  <a
                    href="https://github.com/ProjectArca/project-arca/blob/main/docs/releases/v0.2027.01.md"
                    target="_blank"
                    rel="noreferrer"
                  >
                    v0.2027.01 Release Notes
                  </a>
                  <a
                    href="https://github.com/ProjectArca/project-arca/blob/main/docs/guides/libraries.md"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Std Library Docs
                  </a>
                  <a
                    href="https://github.com/ProjectArca/project-arca/blob/main/docs/guides/external-libs.md"
                    target="_blank"
                    rel="noreferrer"
                  >
                    External Packages Docs
                  </a>
                  <a
                    href="https://github.com/ProjectArca/project-arca/blob/main/docs/design/README.md"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Design ADRs
                  </a>
                </div>
              </div>
              <div className="quickstart-commands">
                <div>
                  <span>Check types &amp; mutability (JSON diagnostics)</span>
                  <code>arca check --json src/main.arca</code>
                </div>
                <div>
                  <span>Format to canonical semicolon-free style</span>
                  <code>arca fmt src/main.arca</code>
                </div>
                <div>
                  <span>Fast native build via Cranelift</span>
                  <code>arca build src/main.arca --backend=cranelift</code>
                </div>
                <div>
                  <span>Production -O3 binary via deterministic C backend</span>
                  <code>arca build src/main.arca</code>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      )}

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-left">
            <strong>arca-lang.pages.dev</strong>
            <span>Arca Systems-to-Web Language · Dual C &amp; Cranelift Backends</span>
          </div>
          <div className="footer-right">
            <a href="/llms.txt">llms.txt</a>
            <span>·</span>
            <a href="/llms-full.txt">llms-full.txt</a>
            <span>·</span>
            <a href="/sitemap.xml">sitemap.xml</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
