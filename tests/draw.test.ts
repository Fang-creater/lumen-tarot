import { describe, expect, it } from 'vitest'
import { deckIndex } from '../src/data'
import { SPREADS } from '../src/data/spreads'
import { drawDaily, drawSpread } from '../src/lib/draw'

const three = SPREADS.find((s) => s.id === 'three')!

describe('drawSpread', () => {
  it('同一 seed / 时间因子得到同一组牌', () => {
    const a = drawSpread(three, deckIndex.all, { seed: 424242, timeFactor: 'night' })
    const b = drawSpread(three, deckIndex.all, { seed: 424242, timeFactor: 'night' })
    expect(a).toEqual(b)
  })

  it('不重复、牌数正确、正逆位合法', () => {
    const result = drawSpread(three, deckIndex.all, { seed: 7, timeFactor: 'afternoon' })
    expect(result.cards).toHaveLength(three.count)
    expect(new Set(result.cards.map((c) => c.cardId)).size).toBe(three.count)
    for (const card of result.cards) {
      expect(['upright', 'reversed']).toContain(card.orientation)
      expect(deckIndex.byId.has(card.cardId)).toBe(true)
    }
  })

  it('单张牌阵只抽一张', () => {
    const single = SPREADS.find((s) => s.id === 'single')!
    const result = drawSpread(single, deckIndex.all, { seed: 1, timeFactor: 'morning' })
    expect(result.cards).toHaveLength(1)
  })
})

describe('drawDaily', () => {
  it('同一天返回同一张牌', () => {
    const a = drawDaily(deckIndex.all, '2026-12-10')
    const b = drawDaily(deckIndex.all, '2026-12-10')
    expect(a).toEqual(b)
  })
})
