import { useState } from 'react'
import { ArcaCodeSlab } from './components/ArcaCodeSlab'
import { BenchmarkBench } from './components/BenchmarkBench'
import { EcosystemSection } from './components/EcosystemSection'
import { SyntaxReference } from './components/SyntaxReference'

export function App() {
  const [cliMode, setCliMode] = useState<'install' | 'release' | 'cranelift'>('install')
  const [copiedCli, setCopiedCli] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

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
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-mark" aria-label="Arca home">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" stroke="currentColor" strokeWidth="1.75" />
              <path d="M7 17L12 6L17 17" stroke="currentColor" strokeWidth="1.75" />
              <path d="M9.2 13.2H14.8" stroke="#C83E2B" strokeWidth="1.75" />
            </svg>
            <span>Arca</span>
            <small>v0.2027.01</small>
          </a>

          <nav className="header-nav" aria-label="Primary navigation">
            <a href="#highlighter">Highlighter</a>
            <a href="#benchmarks">Benchmarks</a>
            <a href="#syntax">Syntax</a>
            <a href="#ecosystem">Libraries (34)</a>
            <a
              href="https://github.com/ProjectArca/project-arca/blob/main/docs/releases/v0.2027.01.md"
              target="_blank"
              rel="noreferrer"
            >
              Release Notes
            </a>
          </nav>

          <div className="header-end">
            <a href="#quickstart" className="header-cta">
              Install CLI
            </a>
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
              <a href="#highlighter" onClick={() => setMobileMenuOpen(false)}>
                Highlighter
              </a>
              <a href="#benchmarks" onClick={() => setMobileMenuOpen(false)}>
                Benchmarks
              </a>
              <a href="#syntax" onClick={() => setMobileMenuOpen(false)}>
                Syntax
              </a>
              <a href="#ecosystem" onClick={() => setMobileMenuOpen(false)}>
                Ecosystem
              </a>
              <a href="#quickstart" onClick={() => setMobileMenuOpen(false)}>
                Pipeline &amp; CLI
              </a>
            </div>
          </nav>
        )}
      </header>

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
                <a href="#benchmarks" className="btn-solid">
                  Explore Benchmarks
                </a>
                <a href="#highlighter" className="btn-outline">
                  Try Live Highlighter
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
          <EcosystemSection />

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

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-left">
            <strong>arca-lang.pages.dev</strong>
            <span>Arca Systems-to-Web Language · Dual C &amp; Cranelift Backends</span>
          </div>
          <div className="footer-right">
            <span>Custom Arca Lexer Engine · 0 external highlighter dependencies</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
