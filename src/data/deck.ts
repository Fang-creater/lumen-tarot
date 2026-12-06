import type { CardMeaning } from '../types/card'

export interface DeckIndex {
  all: CardMeaning[]
  byId: Map<string, CardMeaning>
}

export function buildDeck(groups: CardMeaning[][]): DeckIndex {
  const all = groups.flat()
  if (all.length !== 78) {
    console.warn(`牌库数量异常：${all.length}，应为 78`)
  }
  const byId = new Map(all.map((c) => [c.id, c]))
  return { all, byId }
}

export const ELEMENT_MATCH: Record<string, string> = {
  fire: '权杖',
  water: '圣杯',
  air: '宝剑',
  earth: '星币',
}

export const SUIT_LABEL: Record<string, string> = {
  wands: '权杖',
  cups: '圣杯',
  swords: '宝剑',
  pentacles: '星币',
}

export const RANK_LABEL: Record<number, string> = {
  1: '王牌',
  2: '二',
  3: '三',
  4: '四',
  5: '五',
  6: '六',
  7: '七',
  8: '八',
  9: '九',
  10: '十',
  11: '侍从',
  12: '骑士',
  13: '皇后',
  14: '国王',
}

export const ROMAN = [
  '0',
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
  'XVII',
  'XVIII',
  'XIX',
  'XX',
  'XXI',
]
