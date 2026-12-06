import type { CardMeaning } from '../types/card'
import type { PositionRole, Spread } from '../data/spreads'

export type Orientation = 'upright' | 'reversed'
export type TimeFactor = 'morning' | 'afternoon' | 'night'

export interface DrawnCard {
  positionKey: string
  cardId: string
  orientation: Orientation
}

export interface DrawResult {
  seed: number
  timeFactor: TimeFactor
  spreadId: string
  cards: DrawnCard[]
}

/** 位置在抽牌时被加权（更强调当下与出口） */
const IMPORTANT_ROLES: PositionRole[] = [
  'core',
  'present',
  'between',
  'action',
  'intent',
  'future',
]

const TIME_BOOST: Record<TimeFactor, string[]> = {
  morning: ['fire', 'air'],
  afternoon: ['water', 'earth'],
  night: ['major'],
}

export const TIME_LABEL: Record<TimeFactor, string> = {
  morning: '清晨 · 火与风',
  afternoon: '午后 · 水与土',
  night: '夜晚 · 大阿卡纳',
}

export function getTimeFactor(date = new Date()): TimeFactor {
  const h = date.getHours()
  if (h >= 6 && h < 12) return 'morning'
  if (h >= 12 && h < 18) return 'afternoon'
  return 'night'
}

/** mulberry32：可复现的 PRNG */
export function makeRng(seed: number) {
  let a = seed >>> 0
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createSeed(question: string): number {
  const bytes = new Uint32Array(4)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 0xffffffff)
  }
  const text = `${question}|${Date.now()}|${Array.from(bytes).join('-')}`
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) * 1000 + (Date.now() % 1000)
}

function weight(card: CardMeaning, important: boolean, boost: string[]): number {
  const major = card.arcana === 'major'
  const base = important && major ? 60 / 28 : 1
  const hit =
    (boost.includes('major') && major ? 1 : 0) + (boost.includes(card.element) ? 1 : 0)
  return base * (hit ? 1.08 : 1)
}

function pickWeighted(pool: CardMeaning[], weights: number[], rng: () => number): CardMeaning {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rng() * total
  for (let i = 0; i < pool.length; i += 1) {
    r -= weights[i]
    if (r <= 0) return pool[i]
  }
  return pool[pool.length - 1]
}

export interface DrawOptions {
  seed?: number
  timeFactor?: TimeFactor
  question?: string
}

export function drawSpread(spread: Spread, deck: CardMeaning[], opts: DrawOptions = {}): DrawResult {
  const seed = opts.seed ?? createSeed(opts.question ?? '')
  const timeFactor = opts.timeFactor ?? getTimeFactor()
  const rng = makeRng(seed)
  const pool = [...deck]
  const boost = TIME_BOOST[timeFactor]
  const cards: DrawnCard[] = []

  for (const pos of spread.positions) {
    const important = IMPORTANT_ROLES.includes(pos.role)
    const picked = pickWeighted(
      pool,
      pool.map((card) => weight(card, important, boost)),
      rng,
    )
    pool.splice(pool.indexOf(picked), 1)
    const uprightChance = important ? 0.7 : 0.6
    cards.push({
      positionKey: pos.key,
      cardId: picked.id,
      orientation: rng() < uprightChance ? 'upright' : 'reversed',
    })
  }

  return { seed, timeFactor, spreadId: spread.id, cards }
}

/** 今日一牌：以日期为种子，同一天所有人重复抽到同一张 */
export function drawDaily(deck: CardMeaning[], dateKey: string): { card: CardMeaning; orientation: Orientation } {
  let h = 2166136261
  for (let i = 0; i < dateKey.length; i += 1) {
    h ^= dateKey.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const seed = (h >>> 0) ^ 0x9e3779b9
  const rng = makeRng(seed)
  const idx = Math.floor(rng() * deck.length)
  return { card: deck[idx], orientation: rng() < 0.65 ? 'upright' : 'reversed' }
}
