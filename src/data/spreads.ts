import type { CardMeaning, Element } from '../types/card'

export type TopicId = 'love' | 'path' | 'self' | 'social'
export type PositionRole =
  | 'core'
  | 'past'
  | 'present'
  | 'future'
  | 'self'
  | 'other'
  | 'between'
  | 'optionA'
  | 'optionB'
  | 'cost'
  | 'resource'
  | 'action'
  | 'intent'
  | 'build'
  | 'peak'
  | 'release'

export interface SpreadPosition {
  key: string
  label: string
  hint: string
  role: PositionRole
}

export interface Spread {
  id: string
  name: string
  en: string
  count: number
  tagline: string
  description: string
  /** 推荐主题 */
  bestFor: TopicId[]
  positions: SpreadPosition[]
  /** 结果页布局：line = 横排，grid = 两行，path = 弧形 */
  layout: 'line' | 'grid' | 'arc'
}

export const TOPICS: {
  id: TopicId
  label: string
  en: string
  desc: string
  examples: string[]
}[] = [
  {
    id: 'love',
    label: '情感关系',
    en: 'Heart',
    desc: '暗恋、暧昧、异地、分手后的拉扯、朋友与恋人的边界',
    examples: [
      '我和他在暧昧期，他忽冷忽热，我该继续等还是先退一步？',
      '刚结束一段三年的关系，我总在深夜想联系他，怎么办？',
      '我好像对好朋友产生了超出友谊的感觉，要不要说出口？',
    ],
  },
  {
    id: 'path',
    label: '学业与未来',
    en: 'Path',
    desc: '考研保研、实习秋招、出国、转专业、毕业后的第一份选择',
    examples: [
      '考研和秋招同时压过来，我要不要把实习先放下？',
      '拿到两个 offer，一个稳定一个喜欢，我该按什么标准选？',
      '家里希望我考公，但我想做设计，怎么和父母谈这件事？',
    ],
  },
  {
    id: 'self',
    label: '自我成长',
    en: 'Self',
    desc: '自我价值、同辈比较、身材焦虑、独处与内在秩序',
    examples: [
      '看到同学都在进步，我总觉得自己落后，这种焦虑从哪来？',
      '我习惯把别人的需求放在前面，怎么开始练习说不？',
      '我最近对什么都提不起劲，想找回一点自己的节奏。',
    ],
  },
  {
    id: 'social',
    label: '人际与边界',
    en: 'Bonds',
    desc: '宿舍关系、朋友消耗、家庭期待、被讨厌的勇气',
    examples: [
      '室友总在深夜外放，我提过一次没用，还要再谈吗？',
      '朋友一难过就找我倾诉，可我最近也快撑不住了。',
      '妈妈总拿我和表姐比较，我该怎么回应她的期待？',
    ],
  },
]

export const SPREADS: Spread[] = [
  {
    id: 'single',
    name: '此刻之镜',
    en: 'The Mirror',
    count: 1,
    tagline: '一张牌，照见此刻',
    description: '适合已经有明确困惑、只想要一个当下提醒的时刻。',
    bestFor: ['self', 'love', 'path', 'social'],
    layout: 'line',
    positions: [{ key: 'core', label: '此刻', hint: '你现在真正站在哪里', role: 'core' }],
  },
  {
    id: 'three',
    name: '时间之流',
    en: 'The Current',
    count: 3,
    tagline: '过去 · 现在 · 未来',
    description: '看一件事怎么走到今天，又可能往哪里去。适合梳理来龙去脉。',
    bestFor: ['love', 'path', 'social'],
    layout: 'line',
    positions: [
      { key: 'past', label: '来处', hint: '这件事的根，和已经发生的影响', role: 'past' },
      { key: 'present', label: '此刻', hint: '你正身处的能量与位置', role: 'present' },
      { key: 'future', label: '去向', hint: '如果保持现在的节奏，会走向哪里', role: 'future' },
    ],
  },
  {
    id: 'bridge',
    name: '关系之桥',
    en: 'The Bridge',
    count: 3,
    tagline: '我 · 对方 · 我们之间',
    description: '把「他怎么想」拆成三方视角，看见关系里真正卡住的位置。',
    bestFor: ['love', 'social'],
    layout: 'line',
    positions: [
      { key: 'self', label: '我', hint: '你带着怎样的期待和防御', role: 'self' },
      { key: 'other', label: '对方', hint: 'ta 此刻的状态与能给出的东西', role: 'other' },
      { key: 'between', label: '我们之间', hint: '这段关系真正的质地与卡点', role: 'between' },
    ],
  },
  {
    id: 'fork',
    name: '岔路之镜',
    en: 'The Crossroad',
    count: 5,
    tagline: '选项 A · 选项 B · 代价 · 资源 · 下一步',
    description: '在两个选择之间来回拉扯时，把代价和资源摊开看。',
    bestFor: ['path', 'love'],
    layout: 'grid',
    positions: [
      { key: 'optionA', label: '选项 A', hint: '它真实的样子，而不是你想象的样子', role: 'optionA' },
      { key: 'optionB', label: '选项 B', hint: '它真实的样子，而不是你害怕的样子', role: 'optionB' },
      { key: 'cost', label: '代价', hint: '无论选哪边，你都要付的那部分', role: 'cost' },
      { key: 'resource', label: '资源', hint: '你已经拥有、却容易忽略的支持', role: 'resource' },
      { key: 'action', label: '下一步', hint: '这周可以做的第一个小动作', role: 'action' },
    ],
  },
  {
    id: 'moon',
    name: '月亮周期',
    en: 'The Cycle',
    count: 4,
    tagline: '新月 · 上弦 · 满月 · 下弦',
    description: '用一个月亮的周期来规划一件想推进的事，适合长期节奏安排。',
    bestFor: ['path', 'self'],
    layout: 'arc',
    positions: [
      { key: 'intent', label: '新月', hint: '你真正想种下的意图', role: 'intent' },
      { key: 'build', label: '上弦', hint: '需要开始做的具体动作', role: 'build' },
      { key: 'peak', label: '满月', hint: '会被照亮的情绪与结果', role: 'peak' },
      { key: 'release', label: '下弦', hint: '需要放下或修正的部分', role: 'release' },
    ],
  },
]

export const ELEMENT_META: Record<Element, { label: string; short: string; suit: string; note: string }> = {
  fire: { label: '火', short: '火', suit: '权杖', note: '行动、欲望与创造力' },
  water: { label: '水', short: '水', suit: '圣杯', note: '情感、关系与直觉' },
  air: { label: '风', short: '风', suit: '宝剑', note: '思维、语言与抉择' },
  earth: { label: '土', short: '土', suit: '星币', note: '身体、时间与积累' },
}

export function findCard(id: string, deck: CardMeaning[]): CardMeaning {
  return deck.find((c) => c.id === id) ?? deck[0]
}
