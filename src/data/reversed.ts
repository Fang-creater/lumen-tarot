import type { ReversedLens } from '../types/card'
import { majorReversed } from './reversed-major'
import { wandsReversed } from './reversed-wands'
import { cupsReversed } from './reversed-cups'
import { swordsReversed } from './reversed-swords'
import { pentaclesReversed } from './reversed-pentacles'

/** 逆位时按主题细分的镜读文本；缺失时回退到正位透镜。 */
export const REVERSED_LENSES: Record<string, ReversedLens> = {
  ...majorReversed,
  ...wandsReversed,
  ...cupsReversed,
  ...swordsReversed,
  ...pentaclesReversed,
}
