import { describe, expect, it } from 'vitest'
import { followUpStatus, isFollowUpDue } from '../src/lib/storage'
import type { SavedReading } from '../src/lib/storage'

function record(patch: Partial<SavedReading>): SavedReading {
  return {
    id: 'r1',
    createdAt: 0,
    question: 'q',
    topic: 'love',
    spreadId: 'three',
    seed: 1,
    timeFactor: 'night',
    cards: [],
    reading: {} as SavedReading['reading'],
    chat: [],
    ...patch,
  }
}

describe('72 小时跟进', () => {
  it('未到期是 pending', () => {
    const r = record({ action: '发一条消息', actionDueAt: 1000 })
    expect(followUpStatus(r, 500)).toBe('pending')
    expect(isFollowUpDue(r, 500)).toBe(false)
  })

  it('到期且未回看是 due', () => {
    const r = record({ action: '发一条消息', actionDueAt: 1000 })
    expect(followUpStatus(r, 2000)).toBe('due')
    expect(isFollowUpDue(r, 2000)).toBe(true)
  })

  it('回看后不再提醒', () => {
    const done = record({ action: 'x', actionDueAt: 1000, actionReviewedAt: 2000, actionDone: true })
    const missed = record({ action: 'x', actionDueAt: 1000, actionReviewedAt: 2000, actionDone: false })
    expect(followUpStatus(done, 3000)).toBe('done')
    expect(followUpStatus(missed, 3000)).toBe('missed')
    expect(isFollowUpDue(done, 3000)).toBe(false)
    expect(isFollowUpDue(missed, 3000)).toBe(false)
  })

  it('没有行动时是 none', () => {
    expect(followUpStatus(record({}), 9999)).toBe('none')
  })
})
