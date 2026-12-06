import type { Reading } from './reading'

const OPENERS = [
  '先不急着找答案，我们把这句问题放回牌面里看。',
  '这个问题里，其实藏着两个不同的问题，我拆开说。',
  '你问的是「怎么办」，但牌面更想先回答「你在怕什么」。',
  '先承认一件事：会反复问，说明它对你真的很重要。',
]

const CLOSERS = [
  '不用现在就做决定。先把「我想要什么」和「我怕失去什么」各写一句，答案会自己浮出来。',
  '如果今晚只能做一件小事，就把它缩到十分钟以内，然后真的去做。',
  '你可以把这次抽到的牌当成一个提问者，而不是判决书。',
]

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** 未配置 AI 时的本地追问回应：只基于已抽到的牌，明确标注不是模型生成。 */
export function localReflection(reading: Reading, question: string): string {
  const q = question.trim()
  const short = q.length > 34 ? `${q.slice(0, 34)}…` : q
  const h = hash(q || reading.energyWord)
  const card = reading.cards[h % reading.cards.length]
  const other = reading.cards[(h + 1) % reading.cards.length]
  const opener = OPENERS[h % OPENERS.length]
  const closer = CLOSERS[h % CLOSERS.length]

  const lines = [
    `${opener}你问的是「${short}」。`,
    `这次牌面里，${card.card.name}${card.reversed ? '逆位' : ''}落在「${card.position.label}」：${card.lens}`,
  ]
  if (other !== card) {
    lines.push(`另外，${other.card.name}在「${other.position.label}」补了一句：${other.lens}`)
  }
  lines.push(`也许可以先回答这个问题：${card.card.prompt}`)
  lines.push(`动作上，只取一件：${card.card.advice}`)
  lines.push(closer)
  lines.push('（本地镜读只能依据牌面回应。配置 AI 服务后，可以结合你的近况继续深聊。）')
  return lines.join('\n\n')
}
