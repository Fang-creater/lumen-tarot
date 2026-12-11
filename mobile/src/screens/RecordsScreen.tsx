import { CalendarDays, ChevronRight, NotebookPen, TimerReset } from 'lucide-react'
import type { CardMeaning } from '../../../src/types/card'
import type { SavedReading } from '../../../src/lib/storage'
import { followUpStatus, formatDate } from '../../../src/lib/storage'
import { SPREADS, TOPICS } from '../../../src/data/spreads'
import CardArt from '../../../src/components/CardArt'
import { ScreenHeader } from '../components/Chrome'

export default function RecordsScreen({
  history,
  deck,
  onOpen,
  onStart,
}: {
  history: SavedReading[]
  deck: CardMeaning[]
  onOpen: (id: string) => void
  onStart: () => void
}) {
  return (
    <div className="m-page">
      <ScreenHeader eyebrow="YOUR ARCHIVE" title="我的记录" subtitle="记录只存在这台设备" />

      <div className="px-5 pt-2">
        {history.length === 0 ? (
          <div className="m-card mt-4 px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-gold/25 text-gold-soft">
              <NotebookPen className="h-5 w-5" strokeWidth={1.3} />
            </span>
            <p className="serif mt-4 text-lg text-mist">还没有记录</p>
            <p className="mt-2 text-[0.78rem] leading-[1.9] text-muted">抽完一次牌，解读会自动保存在这里。</p>
            <button type="button" onClick={onStart} className="btn-gold mt-5">
              开始第一次抽牌
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="mb-1 text-[0.66rem] tracking-[0.12em] text-muted/60">共 {history.length} 次</p>
            {history.map((item) => {
              const spread = SPREADS.find((s) => s.id === item.spreadId)
              const topic = TOPICS.find((t) => t.id === item.topic)
              const status = followUpStatus(item)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="m-card flex w-full items-center gap-3 p-3.5 text-left"
                >
                  <div className="flex shrink-0 -space-x-2">
                    {item.cards.slice(0, 3).map((c, i) => {
                      const card = deck.find((d) => d.id === c.cardId)
                      return card ? (
                        <span key={i} className="block w-8 overflow-hidden rounded-[3px] border border-gold/20" style={{ aspectRatio: '5 / 8.2' }}>
                          <CardArt card={card} reversed={c.orientation === 'reversed'} />
                        </span>
                      ) : null
                    })}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.58rem] tracking-[0.1em] text-muted/70">
                      <span className="text-gold/70">{topic?.label}</span>
                      <span className="h-2 w-px bg-white/15" />
                      <span>{spread?.name}</span>
                      {status === 'due' && (
                        <span className="flex items-center gap-1 text-gold/80">
                          <TimerReset className="h-3 w-3" /> 待回看
                        </span>
                      )}
                      {status === 'pending' && <span className="text-muted/60">72h 行动</span>}
                      {status === 'done' && <span className="text-emerald-200/65">已做到</span>}
                    </div>
                    <p className="serif mt-1 truncate text-[0.88rem] text-mist">{item.question}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[0.62rem] text-muted/65">
                      <CalendarDays className="h-3 w-3" /> {formatDate(item.createdAt)} · {item.reading.energyWord}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted/45" />
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
