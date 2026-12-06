export type ArcaTokenType =
  | 'comment'
  | 'keyword'
  | 'type'
  | 'boolean'
  | 'string'
  | 'template-delim'
  | 'template-text'
  | 'interp-brace'
  | 'number'
  | 'error-op'
  | 'operator'
  | 'fn-call'
  | 'property'
  | 'punctuation'
  | 'identifier'
  | 'whitespace'

export interface ArcaToken {
  type: ArcaTokenType
  value: string
  line: number
}

export interface TokenSummary {
  lines: number
  totalTokens: number
  keywords: number
  types: number
  errorOps: number
  interpolations: number
  externFnCount: number
}

const KEYWORDS = new Set([
  'fn', 'let', 'mut', 'const', 'struct', 'enum', 'extend', 'interface',
  'implements', 'match', 'if', 'else', 'while', 'loop', 'break', 'continue',
  'return', 'defer', 'import', 'export', 'from', 'as', 'fail', 'try',
  'catch', 'throw', 'spawn', 'test', 'extern',
])

const PRIMITIVE_TYPES = new Set([
  'i8', 'i16', 'i32', 'i64', 'u8', 'u16', 'u32', 'u64',
  'f32', 'f64', 'int', 'bool', 'char', 'string', 'void',
  'dyn', 'Option', 'ref', 'ptr',
])

const BOOLEANS = new Set(['true', 'false'])

function isIdentStart(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_'
}

function isIdentChar(ch: string): boolean {
  return isIdentStart(ch) || (ch >= '0' && ch <= '9')
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9'
}

function peekNonSpaceChar(src: string, idx: number): string {
  let i = idx
  while (i < src.length && (src[i] === ' ' || src[i] === '\t')) i++
  return src[i] ?? ''
}

function prevSignificantToken(tokens: ArcaToken[]): ArcaToken | undefined {
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (tokens[i].type !== 'whitespace' && tokens[i].type !== 'comment') {
      return tokens[i]
    }
  }
  return undefined
}

/**
 * Custom from-scratch lexer for the Arca programming language.
 * Handles comments, `let mut`, `.` enum/method access, `T ! E` / `?`,
 * and nested `${...}` expressions inside backtick template literals.
 */
export function tokenizeArca(source: string): ArcaToken[] {
  const tokens: ArcaToken[] = []
  let i = 0
  let line = 1

  const push = (type: ArcaTokenType, value: string) => {
    tokens.push({ type, value, line })
    for (let k = 0; k < value.length; k++) {
      if (value[k] === '\n') line++
    }
  }

  const scanExpressionRange = (start: number): number => {
    let idx = start
    let depth = 1
    while (idx < source.length && depth > 0) {
      const ch = source[idx]
      if (ch === '{') {
        depth++
        push('punctuation', '{')
        idx++
        continue
      }
      if (ch === '}') {
        depth--
        if (depth === 0) return idx
        push('punctuation', '}')
        idx++
        continue
      }
      const next = scanOne(idx)
      idx = next
    }
    return idx
  }

  const scanTemplateLiteral = (start: number): number => {
    push('template-delim', '`')
    let idx = start + 1
    let buf = ''

    const flushText = () => {
      if (buf.length > 0) {
        push('template-text', buf)
        buf = ''
      }
    }

    while (idx < source.length) {
      const ch = source[idx]
      if (ch === '\\' && idx + 1 < source.length) {
        buf += ch + source[idx + 1]
        idx += 2
        continue
      }
      if (ch === '`') {
        flushText()
        push('template-delim', '`')
        return idx + 1
      }
      if (ch === '$' && source[idx + 1] === '{') {
        flushText()
        push('interp-brace', '${')
        idx += 2
        idx = scanExpressionRange(idx)
        if (source[idx] === '}') {
          push('interp-brace', '}')
          idx++
        }
        continue
      }
      buf += ch
      idx++
    }
    flushText()
    return idx
  }

  const scanOne = (start: number): number => {
    let idx = start
    const ch = source[idx]

    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      while (
        idx < source.length &&
        (source[idx] === ' ' || source[idx] === '\t' || source[idx] === '\n' || source[idx] === '\r')
      ) {
        idx++
      }
      push('whitespace', source.slice(start, idx))
      return idx
    }

    if (ch === '/' && source[idx + 1] === '/') {
      while (idx < source.length && source[idx] !== '\n') idx++
      push('comment', source.slice(start, idx))
      return idx
    }

    if (ch === '"') {
      idx++
      while (idx < source.length) {
        if (source[idx] === '\\' && idx + 1 < source.length) {
          idx += 2
          continue
        }
        if (source[idx] === '"' || source[idx] === '\n') {
          if (source[idx] === '"') idx++
          break
        }
        idx++
      }
      push('string', source.slice(start, idx))
      return idx
    }

    if (ch === '`') {
      return scanTemplateLiteral(idx)
    }

    if (isDigit(ch)) {
      while (idx < source.length && isDigit(source[idx])) idx++
      if (source[idx] === '.' && isDigit(source[idx + 1] ?? '')) {
        idx++
        while (idx < source.length && isDigit(source[idx])) idx++
      }
      push('number', source.slice(start, idx))
      return idx
    }

    if (isIdentStart(ch)) {
      while (idx < source.length && isIdentChar(source[idx])) idx++
      const word = source.slice(start, idx)
      const prev = prevSignificantToken(tokens)
      if (KEYWORDS.has(word)) {
        push('keyword', word)
      } else if (BOOLEANS.has(word)) {
        push('boolean', word)
      } else if (PRIMITIVE_TYPES.has(word)) {
        push('type', word)
      } else if (prev?.type === 'operator' && prev.value === '.') {
        if (peekNonSpaceChar(source, idx) === '(') {
          push('fn-call', word)
        } else {
          push('property', word)
        }
      } else if (peekNonSpaceChar(source, idx) === '(') {
        push('fn-call', word)
      } else if (word[0] >= 'A' && word[0] <= 'Z') {
        push('type', word)
      } else {
        push('identifier', word)
      }
      return idx
    }

    const two = source.slice(idx, idx + 2)
    if (
      two === '->' || two === '=>' || two === '+=' || two === '-=' ||
      two === '*=' || two === '/=' || two === '==' || two === '!=' ||
      two === '<=' || two === '>=' || two === '&&' || two === '||'
    ) {
      push('operator', two)
      return idx + 2
    }

    if (ch === '?' || (ch === '!' && source[idx + 1] !== '=')) {
      push('error-op', ch)
      return idx + 1
    }

    if ('+-*/%=.<>!&|'.includes(ch)) {
      push('operator', ch)
      return idx + 1
    }

    if ('(){}[]:,;'.includes(ch)) {
      push('punctuation', ch)
      return idx + 1
    }

    push('identifier', ch)
    return idx + 1
  }

  while (i < source.length) {
    i = scanOne(i)
  }
  return tokens
}

export function summarizeTokens(source: string, tokens: ArcaToken[]): TokenSummary {
  let keywords = 0
  let types = 0
  let errorOps = 0
  let interpolations = 0
  let externFnCount = 0

  const nonWs = tokens.filter((t) => t.type !== 'whitespace' && t.type !== 'comment')
  for (let i = 0; i < nonWs.length; i++) {
    const t = nonWs[i]
    if (t.type === 'keyword') keywords++
    if (t.type === 'type') types++
    if (t.type === 'error-op') errorOps++
    if (t.type === 'interp-brace' && t.value === '${') interpolations++
    if (t.type === 'keyword' && t.value === 'extern' && nonWs[i + 1]?.value === 'fn') {
      externFnCount++
    }
  }

  return {
    lines: source.split('\n').length,
    totalTokens: nonWs.length,
    keywords,
    types,
    errorOps,
    interpolations,
    externFnCount,
  }
}
