import { useMemo, useRef, useState } from 'react'
import { ARCA_SPECIMENS } from '../data/arcaContent'
import { summarizeTokens, tokenizeArca } from '../lib/arcaHighlighter'

export function ArcaCodeSlab() {
  const [selectedId, setSelectedId] = useState(ARCA_SPECIMENS[0].id)
  const activeSpecimen =
    ARCA_SPECIMENS.find((s) => s.id === selectedId) ?? ARCA_SPECIMENS[0]

  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [copied, setCopied] = useState(false)
  const [inspectOpen, setInspectOpen] = useState(false)

  const preRef = useRef<HTMLPreElement | null>(null)
  const gutterRef = useRef<HTMLDivElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const code = drafts[activeSpecimen.id] ?? activeSpecimen.code
  const isEdited = drafts[activeSpecimen.id] !== undefined && drafts[activeSpecimen.id] !== activeSpecimen.code

  const tokens = useMemo(() => tokenizeArca(code), [code])
  const stats = useMemo(() => summarizeTokens(code, tokens), [code, tokens])
  const lineCount = stats.lines
  const visibleInspectTokens = useMemo(
    () => tokens.filter((t) => t.type !== 'whitespace').slice(0, 48),
    [tokens],
  )

  const syncScroll = () => {
    if (!textareaRef.current) return
    const { scrollTop, scrollLeft } = textareaRef.current
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop
      preRef.current.scrollLeft = scrollLeft
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const handleReset = () => {
    setDrafts((prev) => {
      const next = { ...prev }
      delete next[activeSpecimen.id]
      return next
    })
  }

  return (
    <div className="code-slab" id="highlighter">
      <div className="slab-topbar">
        <div className="slab-tabs" role="tablist" aria-label="Arca code examples">
          {ARCA_SPECIMENS.map((spec) => {
            const active = spec.id === activeSpecimen.id
            return (
              <button
                key={spec.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`slab-tab ${active ? 'is-active' : ''}`}
                onClick={() => setSelectedId(spec.id)}
              >
                {spec.filename}
              </button>
            )
          })}
        </div>
        <div className="slab-actions">
          {isEdited && (
            <button type="button" className="slab-btn" onClick={handleReset}>
              Reset
            </button>
          )}
          <button
            type="button"
            className={`slab-btn ${inspectOpen ? 'is-on' : ''}`}
            onClick={() => setInspectOpen((v) => !v)}
          >
            {inspectOpen ? 'Hide Lexer' : 'Inspect Lexer'}
          </button>
          <button type="button" className="slab-btn slab-btn-primary" onClick={handleCopy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="slab-meta-bar">
        <span className="slab-meta-title">{activeSpecimen.summary}</span>
        <span className="slab-meta-badge">{activeSpecimen.backendNote}</span>
      </div>

      <div className="slab-editor-frame">
        <div className="slab-gutter" ref={gutterRef} aria-hidden="true">
          {Array.from({ length: lineCount }, (_, idx) => (
            <span key={idx}>{idx + 1}</span>
          ))}
        </div>
        <div className="slab-overlay-box">
          <pre ref={preRef} className="slab-pre" aria-hidden="true">
            <code>
              {tokens.map((tok, i) => (
                <span key={i} className={`tok-${tok.type}`}>
                  {tok.value}
                </span>
              ))}
              {code.endsWith('\n') ? ' ' : ''}
            </code>
          </pre>
          <textarea
            ref={textareaRef}
            className="slab-textarea"
            aria-label={`Editable ${activeSpecimen.filename} custom Arca syntax playground`}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            value={code}
            onScroll={syncScroll}
            onChange={(e) =>
              setDrafts((prev) => ({
                ...prev,
                [activeSpecimen.id]: e.target.value,
              }))
            }
          />
        </div>
      </div>

      {inspectOpen && (
        <div className="lexer-inspector" aria-label="Custom Arca lexer token stream">
          <div className="lexer-inspector-head">
            <span>Custom Lexer Stream (first {visibleInspectTokens.length} non-whitespace tokens)</span>
            <span>Edit code above to re-tokenize live</span>
          </div>
          <div className="lexer-chip-grid">
            {visibleInspectTokens.map((t, i) => (
              <span key={i} className={`lexer-chip tok-chip-${t.type}`}>
                <em>{t.type}</em>
                <strong>{t.value}</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="slab-telemetry">
        <span>{stats.lines} {stats.lines === 1 ? 'line' : 'lines'}</span>
        <span>{stats.totalTokens} {stats.totalTokens === 1 ? 'token' : 'tokens'}</span>
        <span>{stats.keywords} {stats.keywords === 1 ? 'keyword' : 'keywords'}</span>
        <span>{stats.errorOps} {stats.errorOps === 1 ? 'error op' : 'error ops'} (! / ?)</span>
        <span>{stats.interpolations} template ${'{...}'}</span>
        <span className={stats.externFnCount === 0 ? 'audit-clean' : 'audit-warn'}>
          {stats.externFnCount} extern fn
        </span>
      </div>
    </div>
  )
}
