import type { CardMeaning, Element } from '../types/card'
import type { PositionRole, Spread, SpreadPosition, TopicId } from '../data/spreads'
import { ELEMENT_META } from '../data/spreads'
import { ROMAN } from '../data/deck'
import { REVERSED_LENSES } from '../data/reversed'
import type { Orientation, TimeFactor } from './draw'

export interface ReadingCard {
  position: SpreadPosition
  card: CardMeaning
  orientation: Orientation
  reversed: boolean
  /** 该位置的处境化解读 */
  note: string
  /** 主题透镜文本 */
  lens: string
  /** 核心牌义（按正逆位） */
  core: string
}

export interface RelationNote {
  kind: string
  text: string
}

export interface Synthesis {
  start: string
  tension: string
  turn: string
  exit: string
  echo: string
}

export interface Reading {
  topic: TopicId
  headline: string
  overview: string
  cards: ReadingCard[]
  relations: RelationNote[]
  elementCount: Record<Element, number>
  majorRatio: number
  reversedCount: number
  synthesis: Synthesis
  energyWord: string
  closing: string
  anchorEcho?: string
}

export interface ReadingInput {
  question: string
  anchor?: string
  mood?: string
  topic: TopicId
  spread: Spread
  cards: { positionKey: string; card: CardMeaning; orientation: Orientation }[]
  seed: number
  timeFactor: TimeFactor
}

const ELEMENT_RELATION: Record<string, string> = {
  'fire-air': '风助火势：想法开始变成行动',
  'water-earth': '水落土中：情绪正在找到落点',
  'fire-water': '火水相激：热情和情绪在互相消耗',
  'air-earth': '风土僵持：想得很多，却迟迟没有落地',
  'fire-earth': '火需要落地：冲劲要换算成时间和步骤',
  'air-water': '风起水动：思绪和情绪互相搅动',
  'fire-fire': '同属火：行动与欲望被叠加',
  'water-water': '同属水：情感浓度很高',
  'air-air': '同属风：思维活跃，也容易过度分析',
  'earth-earth': '同属土：现实感很强，节奏偏慢',
}

const CLASSIC_COMBOS: { pair: [string, string]; text: string }[] = [
  { pair: ['major-13', 'major-17'], text: '死神 + 星星：一段结束之后，疗愈正在慢慢开始。先允许自己难过，再谈重新开始。' },
  { pair: ['major-16', 'major-17'], text: '高塔 + 星星：旧结构塌了，但废墟上已经能看到新的方向。' },
  { pair: ['major-13', 'major-20'], text: '死神 + 审判：一个阶段真正结束，你需要重新校准方向，而不是修补旧剧本。' },
  { pair: ['major-18', 'major-19'], text: '月亮 + 太阳：雾正在散。你以为的「他/它不喜欢我」，可能只是信息不足。' },
  { pair: ['major-15', 'major-08'], text: '恶魔 + 力量：阴影不是要被赶走，而是要被驯服。承认它，反而拿回主动权。' },
  { pair: ['major-02', 'major-01'], text: '女祭司 + 魔术师：直觉与行动在互相校时——先听见，再表达。' },
  { pair: ['major-09', 'major-06'], text: '隐士 + 恋人：独处正在影响你的连接。先弄清楚自己要什么，再谈要不要 ta。' },
  { pair: ['major-04', 'major-10'], text: '皇帝 + 命运之轮：你想控制的部分，正在被变化测试。抓大放小。' },
  { pair: ['major-11', 'major-10'], text: '正义 + 命运之轮：选择的回响会来得比预期快，现在就把标准想清楚。' },
  { pair: ['major-16', 'swords-10'], text: '高塔 + 宝剑十：旧结构彻底结束。最坏的部分已经过去，剩下的是重建。' },
]

const ROLE_INTRO: Record<PositionRole, string> = {
  core: '此刻的主旋律是',
  past: '来处写着',
  present: '你正站在',
  future: '如果维持现在的节奏，会走向',
  self: '你在这段关系里的姿态是',
  other: '对方此刻能拿出的，是',
  between: '你们之间的空气是',
  optionA: '选项 A 的真实质地是',
  optionB: '选项 B 的真实质地是',
  cost: '无论怎么选，都要付的那部分是',
  resource: '你手上其实有',
  action: '这周可以落地的第一步是',
  intent: '新月种下的意图是',
  build: '上弦需要开始的事是',
  peak: '满月会照亮的，是',
  release: '下弦需要放下的，是',
}

const REVERSED_LEAD = [
  '逆位不是坏消息，它更像一面「还没说出口」的镜子：',
  '这张牌翻了过来，能量没有消失，只是被压进了内里：',
  '逆位在这里提示的是延迟与偏转，而不是判决：',
]

function hash(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function pick<T>(key: string, list: T[]): T {
  return list[hash(key) % list.length]
}

function firstClause(text: string): string {
  const cleaned = text.replace(/^逆位(时|的|：|:)?[，,。；：:]?\s*/, '')
  return cleaned.split(/[，。；]/)[0] ?? cleaned
}

function reversedTag(c: ReadingCard): string {
  if (!c.reversed) return ''
  return c.core.trim().startsWith('逆位') ? '' : '（逆位）'
}

const LENS_BY_TOPIC: Record<TopicId, 'love' | 'path' | 'self'> = {
  love: 'love',
  path: 'path',
  self: 'self',
  social: 'self',
}

export function buildReading(input: ReadingInput): Reading {
  const { question, anchor, mood, topic, spread, cards, seed } = input
  const lensKey = LENS_BY_TOPIC[topic]
  const seedKey = `${seed}-${question}`
  const view: ReadingCard[] = cards.map(({ positionKey, card, orientation }) => {
    const pos = spread.positions.find((p) => p.key === positionKey) ?? spread.positions[0]
    const reversed = orientation === 'reversed'
    const core = reversed ? card.reversed : card.upright
    const uprightLens = card[lensKey]
    const lens = reversed ? (REVERSED_LENSES[card.id]?.[lensKey] ?? uprightLens) : uprightLens
    const intro = ROLE_INTRO[pos.role]
    const revLead = reversed ? pick(seedKey + card.id, REVERSED_LEAD) : ''
    const note = `${intro}「${card.name}${reversed ? '·逆位' : ''}」。${revLead}${firstClause(core)}。`
    return { position: pos, card, orientation, reversed, note, lens, core }
  })

  const elementCount: Record<Element, number> = { fire: 0, water: 0, air: 0, earth: 0 }
  view.forEach((c) => {
    elementCount[c.card.element] += 1
  })
  const majorCount = view.filter((c) => c.card.arcana === 'major').length
  const majorRatio = majorCount / view.length
  const reversedCount = view.filter((c) => c.reversed).length

  const sortedElements = (Object.keys(elementCount) as Element[]).sort(
    (a, b) => elementCount[b] - elementCount[a],
  )
  const dominant = sortedElements[0]
  const dominantNote = ELEMENT_META[dominant].note
  const counts = sortedElements.map((e) => elementCount[e])
  const maxCount = Math.max(...counts)
  const minCount = Math.min(...counts)
  const evenSpread = maxCount === minCount
  const missing = sortedElements.filter((e) => elementCount[e] === 0)
  const missingText =
    !evenSpread && missing.length && view.length >= 3
      ? `牌面没有出现${missing.map((e) => ELEMENT_META[e].label).join('、')}的能量，${missing
          .map((e) => ELEMENT_META[e].note)
          .join('、')}这次可能是被放在一边的部分。`
      : ''

  const elementText =
    view.length === 1
      ? `这张牌落在${ELEMENT_META[dominant].label}元素上，主题是${dominantNote}。`
      : evenSpread
        ? `四种元素分布得相当平均（各 ${maxCount} 张），说明这件事同时牵着行动、情绪、思考与现实，很难靠单点突破。`
        : `${ELEMENT_META[dominant].label}元素最突出（${elementCount[dominant]} 张），这支能量在说：${dominantNote}。${missingText}`

  const majorText =
    view.length === 1
      ? majorCount
        ? '大阿卡纳出现在这里：这张牌谈的是阶段性的主题，不是一时情绪。'
        : '一张小阿卡纳：这次更多是日常层面的选择与微调。'
      : majorRatio > 0.5
        ? '大阿卡纳超过一半，说明这件事正处在转折带上，不是日常的小波动。'
        : majorRatio >= 0.3
          ? '大阿卡纳与日常牌混在一起：命运给了一个方向，但具体怎么走仍由你决定。'
          : '以小阿卡纳为主，意味着这次更多是日常层面的选择与微调——主动权大部分在你手里。'

  const majorPhrase = majorCount === 0 ? '没有大阿卡纳' : `${majorCount} 张大阿卡纳`
  const reversedPhrase = reversedCount === 0 ? '全部正位' : `${reversedCount} 张逆位`

  const overview = [
    `你问的是「${question.trim()}」。这次「${spread.name}」翻开了 ${view.length} 张牌，其中${majorPhrase}、${reversedPhrase}。`,
    `${majorText}${elementText}`,
  ].join('\n\n')

  // ---------- 牌间关系 ----------
  const relations: RelationNote[] = []
  const suitName = (id: string) => id.split('-')[0]

  for (let i = 1; i < view.length; i += 1) {
    const a = view[i - 1]
    const b = view[i]
    const key = `${a.card.element}-${b.card.element}`
    let rel = ELEMENT_RELATION[key]
    let type = '对话'
    let source = '牌性'
    if (a.card.arcana === 'major' && b.card.arcana === 'major') {
      rel = `两张命运牌并列：${a.card.name} 与 ${b.card.name} 把转折叠在了一起`
      type = '递进'
      source = '愚人之旅'
    } else if (a.card.arcana !== b.card.arcana) {
      rel = `大牌定方向、小牌给落点：${a.card.name} 指出「为什么」，${b.card.name} 显示「怎么做」`
      type = '因果'
      source = '大牌与日常牌'
    } else if (suitName(a.card.id) === suitName(b.card.id) && a.card.suit) {
      rel = `同一花色（${ELEMENT_META[a.card.element].suit}）：${a.card.name} 到 ${b.card.name} 是同一条线的递进`
      type = '递进'
      source = '数字旅程'
    }
    if (!rel) {
      rel = '两张牌在互相提醒：一个说「现在」，一个说「再等等」'
      type = '对话'
    }
    if (b.reversed && !a.reversed) {
      type = '转折'
    }
    const orientationHint =
      b.reversed && !a.reversed
        ? '，但后一张是逆位，推进到一半会卡住'
        : a.reversed && !b.reversed
          ? '，前一张的逆位正在被后一张慢慢解开'
          : ''
    relations.push({
      kind: `${a.position.label} → ${b.position.label} · ${type}`,
      text: `${rel}${orientationHint}。（来源：${source}）`,
    })
  }

  // 镜像牌
  const majors = view.filter((c) => c.card.arcana === 'major')
  for (let i = 0; i < majors.length; i += 1) {
    const n = Number(majors[i].card.id.slice(-2))
    const mirrorN = 21 - n
    const mirror = majors.find((c) => c !== majors[i] && Number(c.card.id.slice(-2)) === mirrorN)
    if (mirror && n < mirrorN) {
      relations.push({
        kind: '镜像张力',
        text: `${majors[i].card.name} 与 ${mirror.card.name} 在牌序上互为镜像：一个在教「${majors[i].card.keywords[0]}」，一个在提醒「${mirror.card.keywords[0]}」。这不是二选一，而是同一件事的两面。`,
      })
    }
  }

  // 同数字共振
  const rankGroups = new Map<number, ReadingCard[]>()
  view.forEach((c) => {
    if (!c.card.rank) return
    const arr = rankGroups.get(c.card.rank) ?? []
    arr.push(c)
    rankGroups.set(c.card.rank, arr)
  })
  rankGroups.forEach((group, rank) => {
    if (group.length >= 2) {
      const suits = new Set(group.map((g) => g.card.suit))
      if (suits.size >= 2) {
        relations.push({
          kind: `数字 ${rank} 共振`,
          text: `${group.map((g) => g.card.name).join('、')} 都停在数字 ${rank} 的位置：同一阶段的议题在不同领域重复出现，值得一起处理。`,
        })
      }
    }
  })

  // 经典组合
  const ids = view.map((c) => c.card.id)
  CLASSIC_COMBOS.forEach((combo) => {
    if (ids.includes(combo.pair[0]) && ids.includes(combo.pair[1])) {
      relations.push({ kind: '经典组合', text: combo.text })
    }
  })

  // ---------- 综合解读 ----------
  const coreCard =
    view.find((c) => c.position.role === 'core' || c.position.role === 'present') ?? view[0]
  const tensionCard =
    view.find((c) => c.position.role === 'cost' || c.position.role === 'between') ??
    view.find((c) => c.reversed) ??
    view[view.length - 1]
  const turnCard =
    view.find((c) => c.card.arcana === 'major' && c !== coreCard) ??
    view[Math.floor(view.length / 2)]
  const exitCard =
    view.find((c) => c.position.role === 'action') ??
    [...view].reverse().find((c) => ['future', 'release', 'between'].includes(c.position.role)) ??
    view[view.length - 1]

  const start = `起点在「${coreCard.position.label}」：${coreCard.card.name}${reversedTag(
    coreCard,
  )}在说——${firstClause(coreCard.core)}。${coreCard.lens}`

  const tension = `张力落在「${tensionCard.position.label}」：${tensionCard.card.name}${reversedTag(
    tensionCard,
  )}。${firstClause(tensionCard.core)}。也就是说，真正卡住你的不一定是对方或环境，而是你还在用旧的方式保护自己。`

  const turn = `转折来自「${turnCard.position.label}」的 ${turnCard.card.name}${reversedTag(
    turnCard,
  )}：${firstClause(turnCard.core)}。这张牌给你的不是「等」，而是一个可以主动调整的角度——把注意力从「ta 会不会」移回「我愿不愿意」。`

  const exit = `出口要收窄成一件能做的小事：${exitCard.card.advice.replace(/[。！？!?]+$/g, '')}。不要把它理解成必须完成的任务，它更像一次实验——做完之后，记录一下你的身体和情绪是变松了，还是更紧了。`

  const echoBody = anchor
    ? `你写下「${anchor.slice(0, 26)}${anchor.length > 26 ? '…' : ''}」。这段话里最值得被看见的，不是事件本身，而是它让你开始怀疑自己。牌面这次没有替你判断对错，它只是把「你还在乎什么」照了出来。`
    : '牌面没有替你决定任何事。它只是把你已经知道、却还没敢承认的那部分放到桌面上。'

  const echo = `${echoBody}牌显示的是当下能量，你的选择随时可以改变走向。`

  const energyModifier =
    majorRatio > 0.5 ? pick(seedKey + 'mod', ['将转', '改道', '换幕']) : reversedCount > view.length / 2 ? pick(seedKey + 'mod', ['回内', '慢放', '收线']) : pick(seedKey + 'mod', ['微调', '并行', '试水'])
  const elementWord = pick(seedKey + 'word', {
    fire: ['燃点', '升温', '起势'],
    water: ['回潮', '浸润', '退潮'],
    air: ['清空', '理绪', '松绑'],
    earth: ['落地', '夯实', '定桩'],
  }[dominant])
  const energyWord = `${elementWord} · ${energyModifier}`

  const headline = pick(seedKey + 'head', [
    '牌面没有催你做决定，它在帮你把「在意」和「害怕」分开。',
    '你不需要一次想清楚，只需要先做对一小步。',
    '这次的关键词不是「等答案」，而是「先听见自己」。',
    `你已经在答案附近了，只是还没允许自己承认。`,
    '把「他会不会」放一放，先看看「我还想不想要」。',
  ])

  const closing = `${exitCard.card.prompt}\n\n${mood ? `你进来时的心情是「${mood}」，离开时可以再问自己一次：此刻的我，和刚才有什么不一样？` : '如果愿意，可以在关掉页面之前，用一句话写下你准备做的那件事。'}`

  return {
    topic,
    headline,
    overview,
    cards: view,
    relations,
    elementCount,
    majorRatio,
    reversedCount,
    synthesis: { start, tension, turn, exit, echo },
    energyWord,
    closing,
    anchorEcho: anchor
      ? `你提到「${anchor.slice(0, 30)}${anchor.length > 30 ? '…' : ''}」，这次解读已经把它放回牌面里一起看。`
      : undefined,
  }
}

export function romanFor(card: CardMeaning): string {
  if (card.arcana === 'major') {
    return ROMAN[Number(card.id.slice(-2))]
  }
  return String(card.rank ?? '')
}

export function orientationLabel(reversed: boolean): string {
  return reversed ? '逆位' : '正位'
}
