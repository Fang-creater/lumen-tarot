import { useState } from 'react'
import { ChevronDown, Quote } from 'lucide-react'
import type { Reading, ReadingCard } from '../../../src/lib/reading'
import type { Element } from '../../../src/types/card'
import { ELEMENT_META } from '../../../src/data/spreads'
import CardArt from '../../../src/components/CardArt'

function SectionHead({ index, title, hint }: { index: string; title: string; hint?: string }) {
  return (
    <div className="mt-7 mb-3 flex items-end justify-between border-b border-white/8 pb-2.5">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[0.62rem] tracking-[0.28em] text-gold/50">{index}</span>
        <h2 className="m-title text-[1.02rem]">{title}</h2>
      </div>
      {hint && <span className="text-[0.62rem] tracking-[0.06em] text-muted/65">{hint}</span>}
    </div>
  )
}

const SYNTHESIS = [
  { key: 'start', label: '起点' },
  { key: 'tension', label: '张力' },
  { key: 'turn', label: '转折' },
  { key: 'exit', label: '出口' },
  { key: 'echo', label: '回响' },
] as const

export default function MobileReport({
  reading,
  onOpenCard,
}: {
  reading: Reading
  onOpenCard: (rc: ReadingCard) => void
}) {
  const [expanded, setExpanded] = useState<number | null>(0)
  const dominant = (Object.keys(reading.elementCount) as Element[]).sort(
    (a, b) => reading.elementCount[b] - reading.elementCount[a],
  )[0]

  return (
    <div>
      {/* 概览 */}
      <section className="m-card p-5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.6rem] tracking-[0.12em] text-muted/75">
          <span className="text-gold/75">大阿卡纳 {Math.round(reading.majorRatio * 100)}%</span>
          <span className="h-2 w-px bg-white/15" />
          <span>逆位 {reading.reversedCount} 张</span>
          <span className="h-2 w-px bg-white/15" />
          <span>主导 {ELEMENT_META[dominant].label}</span>
        </div>
        <blockquote className="serif mt-3 text-[1.02rem] leading-[1.75] text-mist/90">「{reading.headline}」</blockquote>
        <div className="mt-4 inline-flex rounded-full border border-gold/30 bg-gold/8 px-3 py-1.5 text-[0.68rem] tracking-[0.14em] text-gold-soft">
          能量词 · {reading.energyWord}
        </div>
        {reading.anchorEcho && <p className="mt-3 text-[0.72rem] leading-[1.8] text-muted/80">{reading.anchorEcho}</p>}
        <div className="mt-4 border-t border-white/6 pt-3">
          {reading.overview.split('\n\n').map((p, i) => (
            <p key={i} className="mb-2 text-[0.84rem] leading-[1.95] text-mist/78 last:mb-0">
              {p}
            </p>
          ))}
        </div>
      </section>

      <SectionHead index="I" title="牌阵" hint="点击查看逐牌" />
      <div className="m-scroll-x -mx-1 px-1">
        {reading.cards.map((rc) => (
          <button
            key={rc.position.key}
            type="button"
            className="m-tap-card w-[5.4rem] shrink-0 text-left"
            onClick={() => onOpenCard(rc)}
          >
            <div className="card-face">
              <CardArt card={rc.card} reversed={rc.reversed} />
            </div>
            <p className="mt-2 text-[0.58rem] tracking-[0.12em] text-gold/65">{rc.position.label}</p>
            <p className="serif truncate text-[0.82rem] text-mist">{rc.card.name}</p>
            <p className="text-[0.58rem] text-muted">{rc.reversed ? '逆位' : '正位'}</p>
          </button>
        ))}
      </div>

      <SectionHead index="II" title="逐牌解读" hint="按位置读" />
      <div className="m-card px-4">
        {reading.cards.map((rc, i) => {
          const open = expanded === i
          return (
            <div key={rc.position.key} className="m-accordion">
              <button
                type="button"
                onClick={() => setExpanded(open ? null : i)}
                className="flex w-full items-center gap-3 py-3.5 text-left"
                aria-expanded={open}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/25 text-[0.6rem] text-gold/70">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.6rem] tracking-[0.14em] text-muted/70">{rc.position.label}</span>
                  <span className="serif block truncate text-[0.9rem] text-mist">
                    {rc.card.name}
                    <span className="ml-1.5 text-[0.64rem] text-muted">{rc.reversed ? '逆位' : '正位'}</span>
                  </span>
                </span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <div className="pb-4 pl-10">
                  <p className="text-[0.82rem] leading-[1.9] text-mist/78">{rc.core}</p>
                  <p className="mt-2 text-[0.82rem] leading-[1.9] text-mist/70">{rc.lens}</p>
                  <button
                    type="button"
                    onClick={() => onOpenCard(rc)}
                    className="mt-2 text-[0.7rem] tracking-[0.08em] text-gold/70"
                  >
                    查看牌面与动作 →
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {reading.cards.length > 1 && (
        <>
          <SectionHead index="III" title="牌间关系" hint="元素与对话" />
          <div className="m-card px-4 py-1">
            {reading.relations.length ? (
              reading.relations.map((r, i) => (
                <div key={i} className="border-b border-white/6 py-3 last:border-0">
                  <p className="text-[0.6rem] tracking-[0.1em] text-gold/65">{r.kind}</p>
                  <p className="mt-1 text-[0.8rem] leading-[1.85] text-mist/74">{r.text}</p>
                </div>
              ))
            ) : (
              <p className="py-4 text-[0.8rem] text-muted">这次没有明显的牌间关系，把注意力放回每张牌本身。</p>
            )}
          </div>
        </>
      )}

      <SectionHead index="IV" title="综合解读" hint="起点 → 回响" />
      <div className="m-card px-4">
        {SYNTHESIS.map((item) => (
          <div key={item.key} className="border-l border-white/10 py-3.5 pl-4 last:border-l-0">
            <div className="flex items-baseline gap-2">
              <span className="serif text-[0.9rem] text-mist">{item.label}</span>
              {item.key === 'exit' && <span className="h-1.5 w-1.5 rounded-full bg-gold" />}
            </div>
            <p className={`mt-1.5 text-[0.82rem] leading-[1.9] ${item.key === 'exit' ? 'text-mist/90' : 'text-mist/72'}`}>
              {reading.synthesis[item.key]}
            </p>
          </div>
        ))}
      </div>

      <section className="m-card mt-6 p-5">
        <Quote className="h-5 w-5 text-gold/30" />
        <p className="mt-2 whitespace-pre-line text-[0.84rem] leading-[1.95] text-mist/80">{reading.closing}</p>
        <p className="mt-4 border-t border-white/6 pt-3 text-[0.66rem] leading-[1.8] text-muted/70">
          牌显示的是当下能量，你的选择随时可以改变走向。
        </p>
      </section>
    </div>
  )
}
