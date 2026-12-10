import { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, HeartHandshake, Compass, ShieldCheck, History, Sparkles, TimerReset } from 'lucide-react'
import type { CardMeaning } from '../types/card'
import type { TopicId } from '../data/spreads'
import { TOPICS } from '../data/spreads'
import CardArt from './CardArt'
import TarotCard from './TarotCard'
import { drawDaily } from '../lib/draw'
import { loadDaily, localDateKey, saveDaily } from '../lib/storage'
import type { DailyState } from '../lib/storage'

interface HomeProps {
  deck: CardMeaning[]
  onStart: (topic: TopicId) => void
  onOpenArchive: () => void
  onOpenAbout: () => void
  historyCount: number
  followUp?: { id: string; action: string; question: string } | null
  onOpenFollowUp: (id: string) => void
}

const TOPIC_ICON: Record<TopicId, typeof HeartHandshake> = {
  love: HeartHandshake,
  path: Compass,
  self: Sparkles,
  social: ShieldCheck,
}

export default function Home({ deck, onStart, onOpenArchive, onOpenAbout, historyCount, followUp, onOpenFollowUp }: HomeProps) {
  const today = localDateKey()
  const dailyDraw = useMemo(() => drawDaily(deck, today), [deck, today])
  const [daily, setDaily] = useState<DailyState | null>(() => loadDaily())
  const dailyCard = daily ? deck.find((c) => c.id === daily.cardId) ?? dailyDraw.card : dailyDraw.card
  const dailyRevealed = daily?.revealed ?? false

  const heroCards = useMemo(() => {
    const pick = (id: string) => deck.find((c) => c.id === id) ?? deck[0]
    return [pick('major-02'), pick('major-17'), pick('major-19')]
  }, [deck])

  const revealDaily = () => {
    const state: DailyState = {
      date: today,
      cardId: dailyDraw.card.id,
      orientation: dailyDraw.orientation,
      revealed: true,
    }
    setDaily(state)
    saveDaily(state)
  }

  const dailyText =
    dailyDraw.orientation === 'upright' ? dailyDraw.card.upright : dailyDraw.card.reversed
  const dailyLens = dailyDraw.card.self

  return (
    <div className="relative z-10">
      {/* ---------- HERO ---------- */}
      <section id="top" className="relative overflow-hidden px-5 pt-28 pb-20 md:px-8 md:pt-36 md:pb-28">
        <div className="pointer-events-none absolute top-24 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 opacity-40 blur-[2px]">
          <div className="absolute inset-0 rounded-full border border-gold/12" />
          <div className="absolute inset-[9%] rounded-full border border-gold/10" />
          <div className="absolute inset-[18%] rounded-full border border-gold/8" />
          <div className="spin-slow absolute inset-0">
            <span className="absolute top-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-gold/70" />
          </div>
          <div className="spin-slower absolute inset-[9%]">
            <span className="absolute top-1/2 right-0 h-1 w-1 translate-x-1/2 rounded-full bg-rose/70" />
          </div>
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-[1.05fr_0.95fr] md:gap-8">
          <div className="fade-up">
            <p className="eyebrow">Tarot · AI Reflection</p>
            <h1 className="display mt-6 text-[2.1rem] leading-[1.3] text-mist sm:text-[3.1rem] md:text-[3.6rem]">
              把牌面，
              <br />
              读成你<span className="gold-sheen">此刻的心事</span>。
            </h1>
            <p className="mt-7 max-w-md text-[0.94rem] leading-[2] text-mist/65">
              给正在纠结感情、实习、考研、去留的你，一次安静的自我对话。
              塔罗不替你预言命运，它把你还说不出口的那部分，摆到桌面上。
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => onStart('love')} className="btn-gold">
                开始一次抽牌 <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </button>
              <a href="#daily" className="btn-ghost">
                先抽今日一牌
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.7rem] tracking-[0.12em] text-muted/80">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-gold/60" /> 无需注册
              </span>
              <span>记录只存在你的浏览器</span>
              <span>不替你做重大决定</span>
            </div>
          </div>

          <div className="relative mx-auto hidden h-[26rem] w-full max-w-sm items-center justify-center sm:flex md:h-[30rem]">
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(214,181,122,0.16),transparent_62%)]" />
            <div className="absolute h-64 w-64 rounded-full border border-gold/15 md:h-80 md:w-80" />
            <div className="absolute h-44 w-44 rounded-full border border-gold/10 md:h-56 md:w-56" />
            <div className="absolute h-2 w-2 rounded-full bg-gold/70 blur-[1px]" style={{ top: '12%', left: '22%' }} />
            <div className="absolute h-1 w-1 rounded-full bg-rose/70" style={{ bottom: '18%', right: '16%' }} />
            {heroCards.map((card, i) => {
              const poses = [
                { rotate: -15, x: -104, y: 14, z: 1, key: 'left' },
                { rotate: 0, x: 0, y: -8, z: 3, key: 'mid' },
                { rotate: 13, x: 104, y: 18, z: 2, key: 'right' },
              ]
              const p = poses[i]
              return (
                <div
                  key={card.id}
                  className="absolute w-[8.6rem] md:w-[10.2rem]"
                  style={{
                    transform: `translate(${p.x}px, ${p.y}px) rotate(${p.rotate}deg)`,
                    zIndex: p.z,
                  }}
                >
                  <div className="float-slow" style={{ animationDelay: `${i * 1.4}s` }}>
                    <div className="card-face">
                      <CardArt card={card} reversed={false} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ---------- 72 小时回访 ---------- */}
      {followUp && (
        <section className="relative px-5 pb-2 md:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="panel flex flex-col gap-3 border-gold/25 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/35 text-gold-soft">
                  <TimerReset className="h-4 w-4" strokeWidth={1.4} />
                </span>
                <div>
                  <p className="text-[0.62rem] tracking-[0.22em] text-gold/70 uppercase">72 小时到了</p>
                  <p className="mt-1 text-[0.85rem] leading-[1.8] text-mist/80">
                    你写下「{followUp.action}」。做到了吗？没做到也可以回来看看卡在哪。
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => onOpenFollowUp(followUp.id)} className="btn-ghost shrink-0 !py-2.5">
                回看一眼 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ---------- 心事入口 ---------- */}
      <section id="topics" className="relative px-5 py-16 md:px-8 md:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Where it begins</p>
              <h2 className="display mt-3 text-2xl text-mist md:text-[2rem]">你带着什么来？</h2>
            </div>
            <button type="button" onClick={onOpenArchive} className="btn-quiet">
              <History className="h-3.5 w-3.5" />
              我的记录{historyCount > 0 ? ` · ${historyCount}` : ''}
            </button>
          </div>

          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOPICS.map((topic, i) => {
              const Icon = TOPIC_ICON[topic.id]
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onStart(topic.id)}
                  className="panel group relative overflow-hidden p-6 text-left transition-all duration-500 hover:-translate-y-1 hover:border-gold/40"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <span className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gold/5 blur-2xl transition-opacity duration-500 group-hover:opacity-100 md:opacity-0" />
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/25 text-gold-soft/90">
                    <Icon className="h-4 w-4" strokeWidth={1.4} />
                  </span>
                  <span className="mt-5 flex items-baseline justify-between">
                    <span className="serif text-lg tracking-[0.08em] text-mist">{topic.label}</span>
                    <span className="font-display text-[0.6rem] tracking-[0.3em] text-gold/50 uppercase">{topic.en}</span>
                  </span>
                  <span className="mt-2.5 block text-[0.8rem] leading-[1.9] text-muted">{topic.desc}</span>
                  <span className="mt-5 flex items-center gap-1.5 text-[0.72rem] tracking-[0.16em] text-gold/70 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    从这里开始 <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* ---------- 今日一牌 ---------- */}
      <section id="daily" className="relative px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
          <div className="order-2 md:order-1">
            <p className="eyebrow">Card of the day</p>
            <h2 className="display mt-3 text-2xl text-mist md:text-[2rem]">今日一牌</h2>
            <p className="mt-4 max-w-sm text-[0.88rem] leading-[2] text-muted">
              每天一张，问自己一个问题：今天，我愿意把注意力放在哪里？
              同一天打开，你会抽到同一张牌——它是一个提醒，不是判决。
            </p>

            <div className="mt-7 panel-soft max-w-md p-6">
              {dailyRevealed ? (
                <div className="fade-in">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="serif text-lg text-gold-soft">{dailyCard.name}</span>
                    <span className="text-[0.68rem] tracking-[0.18em] text-muted">
                      {dailyDraw.orientation === 'upright' ? '正位' : '逆位'} · {dailyCard.nameEn}
                    </span>
                  </div>
                  <p className="mt-4 text-[0.88rem] leading-[1.95] text-mist/80">{dailyText}</p>
                  <div className="hairline my-4 opacity-60" />
                  <p className="text-[0.82rem] leading-[1.9] text-muted">{dailyLens}</p>
                  <p className="mt-4 font-serif text-[0.86rem] text-rose/80">「{dailyCard.prompt}」</p>
                </div>
              ) : (
                <div className="flex items-start gap-4">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 text-gold-soft">
                    <Sparkles className="h-4 w-4" strokeWidth={1.3} />
                  </span>
                  <div>
                    <p className="text-[0.86rem] leading-[1.9] text-mist/75">
                      牌面还盖着。先深呼吸一次，再翻开它——今天的提示会以文字形式展开。
                    </p>
                    <button type="button" onClick={revealDaily} className="btn-ghost mt-4">
                      翻开今天的牌
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="order-1 flex justify-center md:order-2">
            <div className="relative w-[13rem] sm:w-[15rem] md:w-[17rem]">
              <div className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(214,181,122,0.14),transparent_65%)]" />
              <TarotCard
                card={dailyCard}
                reversed={dailyRevealed && dailyDraw.orientation === 'reversed'}
                faceDown={!dailyRevealed}
                interactive
                onClick={dailyRevealed ? undefined : revealDaily}
                delay={120}
                label="今日"
              />
              <p className="mt-4 text-center text-[0.66rem] tracking-[0.24em] text-muted/60">
                {dailyRevealed ? '点击卡片可再看一次' : '轻触卡片，翻开'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 怎么用 ---------- */}
      <section id="how" className="relative px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-xl">
            <p className="eyebrow">How it works</p>
            <h2 className="display mt-3 text-2xl text-mist md:text-[2rem]">一次完整的占卜，是什么样子</h2>
            <p className="mt-4 text-[0.88rem] leading-[2] text-muted">
              先用本地镜读把牌义、牌间关系与可执行建议串起来；如果配置了 AI 服务，
              它还会结合你写下的近况，给出更贴身的深读与追问。
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                step: '01',
                title: '写下心事',
                text: '选一个主题，写下具体的问题。补一句最近发生的事，解读会回扣它。',
                icon: BookOpen,
              },
              {
                step: '02',
                title: '亲手抽牌',
                text: '洗牌、呼吸、从牌堆里挑出属于你的那几张。这次抽牌会被记录下来，方便之后复盘。',
                icon: Sparkles,
              },
              {
                step: '03',
                title: '带走下一步',
                text: '看完逐牌与关系后，你会得到一个 72 小时内能做的小动作，和一句留给自己的问题。',
                icon: Compass,
              },
            ].map((item) => (
              <div key={item.step} className="panel relative overflow-hidden p-7">
                <span className="num absolute top-5 right-6 text-[2.4rem] leading-none text-gold/10">{item.step}</span>
                <item.icon className="h-5 w-5 text-gold-soft/80" strokeWidth={1.3} />
                <h3 className="serif mt-5 text-[1.05rem] tracking-[0.06em] text-mist">{item.title}</h3>
                <p className="mt-3 text-[0.83rem] leading-[1.95] text-muted">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-rose/15 bg-rose/[0.03] p-6 sm:flex-row sm:items-center">
            <p className="max-w-2xl text-[0.8rem] leading-[1.9] text-mist/65">
              塔罗不是医疗、法律或投资建议。如果你正处在持续的抑郁、被伤害或危险中，
              请优先联系可信任的人与专业资源：心理援助热线 <span className="text-rose/90">400-161-9995</span>。
            </p>
            <button type="button" onClick={onOpenAbout} className="btn-quiet shrink-0">
              了解边界与隐私 <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
