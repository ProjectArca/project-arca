import { BACKEND_WIKI_ARTICLES } from './backendLibsData'
import { NATIVE_IOT_WIKI_ARTICLES } from './nativeIotLibsData'
import { STD_CORE_WIKI_ARTICLES } from './stdCoreLibsData'
import { STD_SYS_WIKI_ARTICLES } from './stdSysLibsData'
import { WIKI_GUIDE_ARTICLES } from './wikiGuidesData'
import type { WikiArticle, WikiNavGroup } from './wikiTypes'

export const STD_WIKI_ARTICLES: WikiArticle[] = [
  ...STD_CORE_WIKI_ARTICLES,
  ...STD_SYS_WIKI_ARTICLES,
]

export const ALL_WIKI_ARTICLES: WikiArticle[] = [
  ...WIKI_GUIDE_ARTICLES,
  ...STD_WIKI_ARTICLES,
  ...BACKEND_WIKI_ARTICLES,
  ...NATIVE_IOT_WIKI_ARTICLES,
]

export const ALL_LIBRARY_ARTICLES: WikiArticle[] = [
  ...STD_WIKI_ARTICLES,
  ...BACKEND_WIKI_ARTICLES,
  ...NATIVE_IOT_WIKI_ARTICLES,
]

const GROUP_LABELS: { id: WikiNavGroup['id']; title: string }[] = [
  { id: 'getting-started', title: 'Getting Started' },
  { id: 'installation', title: 'Installation & Setup' },
  { id: 'std', title: 'Internal Standard Library (std/*)' },
  { id: 'backend', title: 'Backend, Web & Data (libs/*)' },
  { id: 'desktop', title: 'Desktop & Native UI (libs/*)' },
  { id: 'iot', title: 'IoT, Edge & Bare-Metal (libs/*)' },
]

export const WIKI_NAV_GROUPS: WikiNavGroup[] = GROUP_LABELS.map((grp) => ({
  id: grp.id,
  title: grp.title,
  items: ALL_WIKI_ARTICLES.filter((a) => a.group === grp.id).map((a) => ({
    slug: a.slug,
    label: a.title,
    badge: grp.id === 'iot' && a.slug === 'libs/arca-hal' ? '--no-std' : undefined,
  })),
}))

export function findWikiArticle(slug: string): WikiArticle {
  return (
    ALL_WIKI_ARTICLES.find((a) => a.slug === slug) ?? ALL_WIKI_ARTICLES[0]
  )
}
