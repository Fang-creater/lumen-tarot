import { describe, expect, it } from 'vitest'
import { deckIndex } from '../src/data'
import { REVERSED_LENSES } from '../src/data/reversed'
import { SPREADS } from '../src/data/spreads'
import { buildReading } from '../src/lib/reading'
import type { Orientation } from '../src/lib/draw'

const three = SPREADS.find((s) => s.id === 'three')!

function makeReading(ids: string[], orientations: Orientation[], topic: 'love' | 'path' | 'self' = 'love') {
  const cards = ids.map((id, i) => ({
    positionKey: three.positions[i].key,
    card: deckIndex.byId.get(id)!,
    orientation: orientations[i],
  }))
  return buildReading({
    question: '我和他在暧昧期，他忽冷忽热，我该继续等还是先退一步？',
    anchor: '他三天没回消息',
    mood: '有点焦虑',
    topic,
    spread: three,
    cards,
    seed: 20261210,
    timeFactor: 'night',
  })
}

describe('buildReading', () => {
  it('逆位时使用逆位透镜，而不是正位文本', () => {
    const reading = makeReading(['major-13', 'major-01', 'major-17'], ['reversed', 'upright', 'upright'])
    const reversedCard = reading.cards[0]
    expect(reversedCard.reversed).toBe(true)
    expect(reversedCard.lens).toBe(REVERSED_LENSES['major-13'].love)
    expect(reversedCard.lens).not.toBe(reversedCard.card.love)
    expect(reading.cards[1].lens).toBe(reading.cards[1].card.love)
  })

  it('生成完整结构与牌间关系', () => {
    const reading = makeReading(['major-13', 'major-01', 'major-17'], ['upright', 'reversed', 'upright'], 'path')
    expect(reading.overview.length).toBeGreaterThan(40)
    expect(reading.cards).toHaveLength(3)
    expect(reading.relations.length).toBeGreaterThan(0)
    expect(reading.synthesis.start).toContain('起点')
    expect(reading.synthesis.exit.length).toBeGreaterThan(20)
    expect(reading.energyWord).toContain('·')
    expect(reading.headline.length).toBeGreaterThan(10)
  })

  it('回扣用户写下的近况', () => {
    const reading = makeReading(['major-13', 'major-01', 'major-17'], ['upright', 'upright', 'upright'])
    expect(reading.anchorEcho).toContain('他三天没回消息')
    expect(reading.synthesis.echo).toContain('他三天没回消息')
  })

  it('每张牌都有透镜文本', () => {
    const ids = deckIndex.all.slice(0, 6).map((c) => c.id)
    const reading = makeReading(ids.slice(0, 3), ['reversed', 'reversed', 'reversed'])
    for (const card of reading.cards) {
      expect(card.lens.length).toBeGreaterThan(20)
    }
  })
})

describe('REVERSED_LENSES', () => {
  it('78 张牌全部有逆位透镜', () => {
    expect(Object.keys(REVERSED_LENSES)).toHaveLength(78)
    for (const card of deckIndex.all) {
      const lens = REVERSED_LENSES[card.id]
      expect(lens, card.id).toBeDefined()
      for (const field of ['love', 'path', 'self'] as const) {
        expect(lens[field].length, `${card.id}.${field}`).toBeGreaterThan(30)
      }
    }
  })
})
