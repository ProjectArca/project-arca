import { SYNTAX_RULES } from '../data/arcaContent'
import { ArcaHighlightedPre } from './ArcaHighlightedPre'

export function SyntaxReference() {
  return (
    <section className="syntax-section" id="syntax">
      <div className="section-head">
        <div>
          <h2>Language Ergonomics &amp; Canonical Grammar</h2>
          <p className="section-lead">
            Semicolon-free canonical formatting aligned with <code>arca fmt</code> and compiler
            diagnostics (<code>arca check --json</code>).
          </p>
        </div>
      </div>

      <div className="syntax-matrix">
        {SYNTAX_RULES.map((rule) => (
          <article key={rule.title} className="syntax-cell">
            <div className="syntax-cell-copy">
              <h3>{rule.title}</h3>
              <p>{rule.note}</p>
            </div>
            <ArcaHighlightedPre code={rule.code} className="syntax-cell-code" />
          </article>
        ))}
      </div>
    </section>
  )
}
