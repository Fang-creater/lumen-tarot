import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Compass,
  HeartHandshake,
  Moon,
  ShieldCheck,
  Sparkles,
  TimerReset,
} from 'lucide-react'
import type { CardMeaning } from '../../../src/types/card'
import type { TopicId } from '../../../src/data/spreads'
import { TOPICS } from '../../../src/data/spreads'
import type { SavedReading, DailyState } from '../../../src/lib/storage'
import { formatDate, loadDaily, localDateKey, saveDaily } from '../../../src/lib/storage'
import { drawDaily } from '../../../src/lib/draw'
import CardArt from '../../../src/components/CardArt'
import { CardBack } from '../../../src/components/TarotCard'
import { ScreenHeader } from '../components/Chrome'

const TOPIC_ICON: Record<TopicId, typeof HeartHandshake> = {
  love: HeartHandshake,
  path: Compass,
  self: Sparkles,
  social: ShieldCheck,
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 12) return '早上好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

export default function HomeScreen({
  deck,
  history,
  followUp,
  aiReady,
  onStart,
  onOpenRecord,
  onOpenRecords,
  onOpenFollowUp,
}: {
  deck: CardMeaning[]
  history: SavedReading[]
  followUp: SavedReading | null
  aiReady: boolean
  onStart: (topic?: TopicId) => void
  onOpenRecord: (id: string) => void
  onOpenRecords: () => void
  onOpenFollowUp: (id: string) => void
}) {
  const today = localDateKey()
  const draw = useMemo(() => drawDaily(deck, today), [deck, today])
  const [daily, setDaily] = useState<DailyState | null>(() => loadDaily())
  const dailyCard = daily ? deck.find((c) => c.id === daily.cardId) ?? draw.card : draw.card
  const reported = daily?.revealed ?? false
  const orientation = daily?.orientation ?? draw.orientation
  const dailyText = orientation === 'upright' ? dailyCard.upright : dailyCard.reversed
  const recent = history.slice(0, 2)

  const revealDaily = () => {
    const state: DailyState = {
      date: today,
      cardId: draw.card.id,
      orientation: draw.orientation,
      revealed: true,
    }
    setDaily(state)
    saveDaily(state)
  }

  return (
    <div className="m-page">
      <ScreenHeader
        eyebrow="LUMEN · TAROT"
        title="微光塔罗"
        right={
          <span className="flex items-center gap-1.5 rounded-full border border-white/8 px-2.5 py-1.5 text-[0.58rem] tracking-[0.1em] text-muted">
            <span className={`h-1.5 w-1.5 rounded-full ${aiReady ? 'bg-emerald-300/80' : 'bg-gold/60'}`} />
            {aiReady ? 'AI 已连接' : '本地镜读'}
          </span>
        }
      />

      <div className="px-5 pt-2">
        <p className="text-[0.72rem] tracking-[0.18em] text-gold/65">{greeting()}</p>
        <h2 className="m-title mt-2 text-[2rem] leading-[1.35]">
          此刻，
          <br />
          想聊点什么？
        </h2>
        <p className="m-sub mt-3 max-w-[19rem]">
          把还说不出口的那部分，放到牌面上。塔罗不替你决定，只帮你看清此刻。
        </p>
        <button type="button" onClick={() => onStart()} className="btn-gold mt-5 w-full !py-3.5">
          开始一次抽牌 <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {followUp && (
        <section className="m-section">
          <div className="m-card border-gold/30 p-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/35 text-gold-soft">
                <TimerReset className="h-4 w-4" strokeWidth={1.4} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.58rem] tracking-[0.2em] text-gold/70 uppercase">72 小时到了</p>
                <p className="mt-1 text-[0.8rem] leading-[1.8] text-mist/80">
                  你写下「{followUp.action}」。做到了吗？
                </p>
                <button
                  type="button"
                  onClick={() => onOpenFollowUp(followUp.id)}
                  className="mt-2 text-[0.72rem] tracking-[0.08em] text-gold/80"
                >
                  回看一眼 →
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="m-section">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="eyebrow !text-[0.54rem]">CARD OF THE DAY</p>
            <h2 className="m-title mt-1.5 text-[1.15rem]">今日一牌</h2>
          </div>
          <span className="text-[0.62rem] tracking-[0.1em] text-muted/60">{today}</span>
        </div>
        <div className="m-card p-4">
          <div className="flex gap-4">
            <div className="w-[5.6rem] shrink-0">
              {reported ? (
                <div className="card-face">
                  <CardArt card={dailyCard} reversed={orientation === 'reversed'} />
                </div>
              ) : (
                <button type="button" onClick={revealDaily} className="block w-full" style={{ aspectRatio: '5 / 8.2' }} aria-label="翻开今日一牌">
                  <CardBack />
                </button>
              )}
            </div>
            <div className="min-w-0 flex-1">
              {reported ? (
                <>
                  <div className="flex items-baseline gap-2">
                    <p className="serif text-[1rem] text-gold-soft">{dailyCard.name}</p>
                    <span className="text-[0.6rem] text-muted">{orientation === 'reversed' ? '逆位' : '正位'}</span>
                  </div>
                  <p className="mt-2 line-clamp-4 text-[0.78rem] leading-[1.85] text-mist/75">{dailyText}</p>
                  <p className="serif mt-2 text-[0.76rem] text-rose/80">「{dailyCard.prompt}」</p>
                </>
              ) : (
                <>
                  <p className="serif text-[1rem] text-mist">牌面还盖着</p>
                  <p className="mt-1.5 text-[0.76rem] leading-[1.8] text-muted">
                    先深呼吸一次，翻开今天的一张提醒。它不是判决。
                  </p>
                  <button type="button" onClick={revealDaily} className="btn-ghost mt-3 !px-3 !py-2 !text-[0.72rem]">
                    翻开
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="m-section">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="eyebrow !text-[0.54rem]">WHERE IT BEGINS</p>
            <h2 className="m-title mt-1.5 text-[1.15rem]">你带着什么来？</h2>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {TOPICS.map((topic) => {
            const Icon = TOPIC_ICON[topic.id]
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onStart(topic.id)}
                className="m-card p-4 text-left"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/25 text-gold-soft/85">
                  <Icon className="h-4 w-4" strokeWidth={1.4} />
                </span>
                <span className="serif mt-3 block text-[0.94rem] text-mist">{topic.label}</span>
                <span className="mt-1 block text-[0.66rem] leading-[1.7] text-muted">{topic.desc}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="m-section">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="eyebrow !text-[0.54rem]">YOUR ARCHIVE</p>
            <h2 className="m-title mt-1.5 text-[1.15rem]">最近的记录</h2>
          </div>
          <button type="button" onClick={onOpenRecords} className="text-[0.68rem] tracking-[0.08em] text-muted">
            全部 {history.length > 0 ? `· ${history.length}` : ''} →
          </button>
        </div>
        {recent.length ? (
          <div className="space-y-2.5">
            {recent.map((item) => (
              <button key={item.id} type="button" onClick={() => onOpenRecord(item.id)} className="m-card flex w-full items-center gap-3 p-3.5 text-left">
                <div className="flex -space-x-2">
                  {item.cards.slice(0, 2).map((c, i) => {
                    const card = deck.find((d) => d.id === c.cardId)
                    return card ? (
                      <span key={i} className="block w-7 overflow-hidden rounded-[3px] border border-gold/20" style={{ aspectRatio: '5 / 8.2' }}>
                        <CardArt card={card} reversed={c.orientation === 'reversed'} />
                      </span>
                    ) : null
                  })}
                </div>
                <span className="min-w-0 flex-1">
                  <span className="serif block truncate text-[0.88rem] text-mist">{item.question}</span>
                  <span className="mt-0.5 block text-[0.64rem] text-muted">{formatDate(item.createdAt)} · {item.reading.energyWord}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted/50" />
              </button>
            ))}
          </div>
        ) : (
          <button type="button" onClick={onOpenRecords} className="m-card w-full p-6 text-center">
            <BookOpen className="mx-auto h-5 w-5 text-gold/50" />
            <span className="mt-2 block text-[0.8rem] text-muted">还没有记录，抽一次牌就会保存在这里。</span>
          </button>
        )}
      </section>

      <div className="px-5 pt-8 pb-3 text-center">
        <div className="mx-auto flex items-center justify-center gap-2 text-[0.62rem] tracking-[0.18em] text-muted/50">
          <Moon className="h-3 w-3" />
          微光塔罗 · LUMEN
        </div>
        <p className="mt-2 text-[0.6rem] leading-[1.8] text-muted/40">
          塔罗不替你决定人生，只把此刻照得更清楚。
        </p>
      </div>
    </div>
  )
}
