import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CalendarDays, ChevronRight, Sparkles, TimerReset } from 'lucide-react'
import type { CardMeaning } from '../../../src/types/card'
import { TOPICS, type TopicId } from '../../../src/data/spreads'
import type { SavedReading, DailyState } from '../../../src/lib/storage'
import { formatDate, loadDaily, localDateKey, saveDaily } from '../../../src/lib/storage'
import { drawDaily } from '../../../src/lib/draw'
import CardArt from '../../../src/components/CardArt'
import { MoonMark, Orbit, TopicSymbol } from '../components/Celestial'
import CardSheet from '../components/CardSheet'

const notes = {
  love: '心动与相处',
  path: '方向与选择',
  self: '探索内心',
  social: '相处的距离',
}

function DailyCard({ deck }: { deck: CardMeaning[] }) {
  const [today, setToday] = useState(() => localDateKey())
  const [daily, setDaily] = useState<DailyState | null>(loadDaily)
  const [detail, setDetail] = useState(false)

  useEffect(() => {
    const refresh = () => {
      if (localDateKey() === today) return
      setToday(localDateKey())
      setDaily(loadDaily())
      setDetail(false)
    }
    const midnight = new Date()
    midnight.setHours(24, 0, 0, 0)
    const timer = window.setTimeout(refresh, midnight.getTime() - Date.now() + 50)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [today])

  const draw = useMemo(() => drawDaily(deck, today), [deck, today])
  const card = deck.find(c => c.id === daily?.cardId) ?? draw.card
  const revealed = Boolean(daily?.revealed)
  const reversed = (daily?.orientation ?? draw.orientation) === 'reversed'
  const date = new Date(today + 'T12:00:00')

  function reveal() {
    if (revealed) return setDetail(true)
    const state = { date: today, cardId: card.id, orientation: draw.orientation, revealed: true }
    setDaily(state)
    saveDaily(state)
  }

  return (
    <>
      <section className="daily">
        <header className="home-header">
          <h1><MoonMark /><span>微光塔罗<small>LUMEN</small></span></h1>
          <time dateTime={today}><CalendarDays size={15} strokeWidth={1.6} />
            {date.getMonth() + 1}月{date.getDate()}日 <span>星期{'日一二三四五六'[date.getDay()]}</span>
          </time>
        </header>

        <h2 className="daily-title"><i/>今日一牌<i/></h2>
        <p className="daily-caption" aria-live="polite">
          {revealed ? `${card.name} · ${reversed ? '逆位' : '正位'}` : '静下心来，想一想今天最在意的事'}
        </p>
        <div className="daily-stage">
          <Orbit />
          <button type="button" className="daily-card card-3d" onClick={reveal} aria-label={revealed ? '查看' + card.name + '的牌义' : '翻开今日一牌'}>
            <span className={`flip-shell relative block h-full ${revealed ? 'is-flipped' : ''}`} aria-hidden="true">
              <img className="flip-face absolute inset-0 h-full w-full" src="./lunar-back.svg" alt="" draggable={false} />
              <span className="flip-face flip-back absolute inset-0"><CardArt card={card} reversed={reversed}/></span>
            </span>
          </button>
        </div>
        <button type="button" className="btn-gold daily-button" onClick={reveal}>
          <Sparkles size={18} strokeWidth={1.6} />
          {revealed ? '查看今日解读' : '翻开今日一牌'}
        </button>
      </section>
      {revealed && (
        <button type="button" className="daily-note m-card m-fade-slide" onClick={reveal}>
          <span>{reversed ? card.reversed : card.upright}</span>
          <span className="text-gold-soft">{card.prompt}</span>
        </button>
      )}
      {detail && (
        <CardSheet card={card} reversed={reversed} position="今日一牌" mode="reading"
          core={reversed ? card.reversed : card.upright} onClose={() => setDetail(false)} />
      )}
    </>
  )
}

export default function HomeScreen({
  deck, history, followUp, onStart, onOpenRecord, onOpenRecords,
}: {
  deck: CardMeaning[]
  history: SavedReading[]
  followUp: SavedReading | null
  onStart: (topic?: TopicId) => void
  onOpenRecord: (id: string) => void
  onOpenRecords: () => void
}) {
  return (
    <div className="m-page home">
      <div className="home-first">
        <DailyCard deck={deck} />
        <section className="home-section">
          <div className="section-line">
            <h2>主题抽牌</h2>
            <button type="button" onClick={() => onStart()}>自由提问 <ArrowRight size={15}/></button>
          </div>
          <div className="topic-grid">
            {TOPICS.map(topic => (
              <button key={topic.id} type="button" className={`topic topic-${topic.id}`} onClick={() => onStart(topic.id)}>
                <TopicSymbol topic={topic.id} />
                <span>{topic.label}<small>{notes[topic.id]}</small></span>
              </button>
            ))}
          </div>
        </section>
      </div>
      {followUp && (
        <button type="button" className="m-card follow-up" onClick={() => onOpenRecord(followUp.id)}>
          <TimerReset className="shrink-0 text-gold" size={20}/>
          <span>72 小时过去了，回看一下「{followUp.action}」</span>
          <ChevronRight className="shrink-0" size={16}/>
        </button>
      )}

      {history.length > 0 && (
        <section className="home-section">
          <div className="section-line">
            <h2>最近记录</h2>
            <button type="button" onClick={onOpenRecords}>全部记录 <ArrowRight size={15}/></button>
          </div>
          <div className="space-y-2.5">
            {history.slice(0, 2).map(item => (
              <button key={item.id} type="button" onClick={() => onOpenRecord(item.id)} className="m-card flex w-full items-center gap-3 p-3.5 text-left">
                <span className="flex -space-x-2">
                  {item.cards.slice(0, 2).map(c => {
                    const card = deck.find(d => d.id === c.cardId)
                    return card && <span key={card.id} className="block w-8"><CardArt card={card} reversed={c.orientation === 'reversed'} /></span>
                  })}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[.94rem]">{item.question}</span>
                  <span className="mt-1 block text-xs text-muted">{formatDate(item.createdAt)} · {item.reading.energyWord}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-muted" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
