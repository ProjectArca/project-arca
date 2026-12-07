export type WikiGroupId =
  | 'getting-started'
  | 'installation'
  | 'std'
  | 'backend'
  | 'desktop'
  | 'iot'

export interface WikiApiRow {
  symbol: string
  signature: string
  description: string
}

export interface WikiApiGroup {
  title: string
  rows: WikiApiRow[]
}

export interface WikiInstallBlock {
  label: string
  snippet: string
  prereqs: string
  note?: string
}

export interface WikiArticle {
  slug: string
  title: string
  group: WikiGroupId
  groupLabel: string
  badge: string
  summary: string
  paragraphs: string[]
  install?: WikiInstallBlock
  apiGroups: WikiApiGroup[]
  exampleTitle: string
  exampleCode: string
  verifyCmd?: string
  docsUrl: string
}

export interface WikiNavGroup {
  id: WikiGroupId
  title: string
  items: { slug: string; label: string; badge?: string }[]
}
