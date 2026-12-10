export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles'
export type Element = 'fire' | 'water' | 'air' | 'earth'
export type Arcana = 'major' | 'minor'

/** 逆位时按主题细分的透镜文本。 */
export interface ReversedLens {
  love: string
  path: string
  self: string
}

/** 单张牌的静态牌义数据。所有文本均为中文，第二人称、具体、非宿命论。 */
export interface CardMeaning {
  /** 稳定 ID：major-00 … major-21；wands-01 … pentacles-14 */
  id: string
  /** 中文牌名，如「愚者」「圣杯三」 */
  name: string
  /** 英文牌名，如「The Fool」 */
  nameEn: string
  arcana: Arcana
  suit?: Suit
  /** 小阿卡纳点数：1…10，11=侍从 12=骑士 13=皇后 14=国王 */
  rank?: number
  element: Element
  /** 3-4 个中文关键词 */
  keywords: string[]
  /** 正位核心牌义，约 70-100 字 */
  upright: string
  /** 逆位核心牌义，约 70-100 字 */
  reversed: string
  /** 情感与关系透镜，约 55-80 字 */
  love: string
  /** 学业与未来规划透镜，约 55-80 字 */
  path: string
  /** 自我成长与人际边界透镜，约 55-80 字 */
  self: string
  /** 一句开放式自问，15-35 字 */
  prompt: string
  /** 一个具体到动作的建议，20-40 字，禁止「注意沟通/保持平衡/相信直觉」式套话 */
  advice: string
}
