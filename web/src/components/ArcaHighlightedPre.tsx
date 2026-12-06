import { useMemo } from 'react'
import { tokenizeArca } from '../lib/arcaHighlighter'

interface ArcaHighlightedPreProps {
  code: string
  className?: string
  showLineNumbers?: boolean
}

export function ArcaHighlightedPre({
  code,
  className = '',
  showLineNumbers = false,
}: ArcaHighlightedPreProps) {
  const tokens = useMemo(() => tokenizeArca(code), [code])
  const lines = useMemo(() => code.split('\n'), [code])

  return (
    <div className={`arca-pre-wrap ${className}`}>
      {showLineNumbers && (
        <div className="arca-gutter" aria-hidden="true">
          {lines.map((_, idx) => (
            <span key={idx}>{idx + 1}</span>
          ))}
        </div>
      )}
      <pre className="arca-code-pre" aria-label="Highlighted Arca code">
        <code>
          {tokens.map((tok, i) => (
            <span key={i} className={`tok-${tok.type}`}>
              {tok.value}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
