import { INTERNAL_STD_LIBRARIES } from './stdLibrariesData'
import { EXTERNAL_ECOSYSTEM_LIBRARIES } from './ecosystemLibsData'

export type LibScope = 'std' | 'backend' | 'desktop' | 'iot'

export interface ArcaLibrarySpec {
  name: string
  scope: LibScope
  kind: 'Internal stdlib' | 'External C FFI' | 'Pure Arca' | '--no-std HAL'
  summary: string
  keyApis: string
  metric: string
  installToml: string
  usageCode: string
  prereqs: string
  docsAnchor: string
}

export const ARCA_LIBRARIES: ArcaLibrarySpec[] = [
  ...INTERNAL_STD_LIBRARIES,
  ...EXTERNAL_ECOSYSTEM_LIBRARIES,
]
