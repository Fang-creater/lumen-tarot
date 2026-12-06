import { useEffect, useState } from 'react'
import { X, Compass, Quote } from 'lucide-react'
import type { Reading, ReadingCard } from '../lib/reading'
import type { Spread } from '../data/spreads'
import { ELEMENT_META, TOPICS } from '../data/spreads'
import type { Element } from '../types/card'
import CardArt from './CardArt'
import TarotCard from './TarotCard'

interface ReadingReportProps {
  reading: Reading
  spread: Spread
}

const SYNTHESIS_META = [
  { key: 'start', label: '起点', en: 'Origin' },
  { key: 'tension', label: '张力', en: 'Tension' },
  { key: 'turn', label: '转折', en: 'Turn' },
  { key: 'exit', label: '出口', en: 'Exit' },
  { key: 'echo', label: '回响', en: 'Echo' },
] as const

export default function ReadingReport({ reading, spread }: ReadingReportProps) {
  const [selected, setSelected] = useState<ReadingCard | null>(null)
  const topic = TOPICS.find((t) => t.id === reading.topic)

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [selected])

  const layoutClass =
    spread.layout === 'grid'
      ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5'
      : 'flex flex-wrap justify-center gap-4 md:gap-6'

  return (
    <div className="space-y-12">
      {/* 概览 */}
      <section className="panel relative overflow-hidden p-6 md:p-8">
        <span className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-gold/6 blur-3xl" />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.68rem] tracking-[0.18em] text-muted">
          <span className="text-gold/80">{topic?.label ?? reading.topic}</span>
          <span className="h-3 w-px bg-white/12" />
          <span>{spread.name}</span>
          <span className="h-3 w-px bg-white/12" />
          <span>{reading.cards.length} 张</span>
          <span className="h-3 w-px bg-white/12" />
          <span>大阿卡纳 {Math.round(reading.majorRatio * 100)}%</span>
          <span className="h-3 w-px bg-white/12" />
          <span>逆位 {reading.reversedCount} 张</span>
        </div>

        <blockquote className="serif mt-5 text-[1.15rem] leading-[1.8] text-mist/90 md:text-[1.3rem]">
          「{reading.headline}」
        </blockquote>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-gold/30 bg-gold/8 px-3.5 py-1.5 text-[0.72rem] tracking-[0.16em] text-gold-soft">
            能量词 · {reading.energyWord}
          </span>
          {reading.anchorEcho && <span className="text-[0.72rem] leading-relaxed text-muted/80">{reading.anchorEcho}</span>}
        </div>

        <div className="mt-6 border-t border-white/6 pt-5">
          <p className="prose-lumen whitespace-pre-line">{reading.overview}</p>
        </div>
      </section>

      {/* 牌阵 */}
      <section>
        <SectionHead index="I" title="牌阵" en="The Spread" hint={`${spread.name} · ${spread.tagline}`} />
        <div className={`mt-7 ${layoutClass}`}>
          {reading.cards.map((rc, i) => (
            <div
              key={rc.position.key}
              className={`${spread.layout === 'grid' ? 'w-full' : 'w-[6.4rem] sm:w-[9rem] md:w-[9.6rem]'} fade-up`}
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <TarotCard
                card={rc.card}
                reversed={rc.reversed}
                label={rc.position.label}
                index={i + 1}
                interactive
                onClick={() => setSelected(rc)}
                className="w-full"
              />
              <div className="mt-2.5 px-0.5">
                <p className="serif text-[0.92rem] text-mist">{rc.card.name}</p>
                <p className="mt-0.5 text-[0.66rem] tracking-[0.14em] text-muted">
                  {rc.reversed ? '逆位' : '正位'} · {rc.card.keywords.slice(0, 3).join(' / ')}
                </p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-center text-[0.7rem] tracking-[0.12em] text-muted/60">点击任意一张牌，查看位置化的逐牌解读</p>
      </section>

      {/* 关系 */}
      <section>
        <SectionHead
          index="II"
          title="牌间关系"
          en="Between the Cards"
          hint={reading.cards.length > 1 ? '花色、比例与相邻牌之间的对话' : '单张牌阵，聚焦当下的能量'}
        />
        {reading.cards.length > 1 && (
          <div className="panel-soft mt-6 grid gap-5 p-5 sm:grid-cols-2 md:p-6">
            <div>
              <p className="text-[0.66rem] tracking-[0.22em] text-gold/70 uppercase">元素分布</p>
              <div className="mt-3 space-y-2.5">
                {(Object.keys(reading.elementCount) as Element[]).map((el) => {
                  const count = reading.elementCount[el]
                  const pct = reading.cards.length ? (count / reading.cards.length) * 100 : 0
                  return (
                    <div key={el} className="flex items-center gap-3">
                      <span className="w-10 text-[0.74rem] text-mist/80">{ELEMENT_META[el].label}</span>
                      <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/8">
                        <span
                          className="block h-full rounded-full bg-gradient-to-r from-gold/70 to-rose/60 transition-all duration-700"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="num w-6 text-right text-[0.7rem] text-muted">{count}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div>
              <p className="text-[0.66rem] tracking-[0.22em] text-gold/70 uppercase">牌面结构</p>
              <dl className="mt-3 space-y-2 text-[0.8rem] leading-[1.8] text-mist/75">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">大阿卡纳</dt>
                  <dd>
                    {reading.cards.filter((c) => c.card.arcana === 'major').length} / {reading.cards.length}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">逆位</dt>
                  <dd>{reading.reversedCount} 张</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">主导元素</dt>
                  <dd>{ELEMENT_META[dominantOf(reading)].label} · {ELEMENT_META[dominantOf(reading)].suit}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        <ul className="mt-5 space-y-3">
          {reading.relations.length > 0 ? (
            reading.relations.map((r, i) => (
              <li key={i} className="flex gap-4 rounded-xl border border-white/6 bg-white/[0.015] px-4 py-3.5">
                <span className="mt-0.5 shrink-0 rounded-full border border-gold/25 px-2.5 py-1 text-[0.6rem] tracking-[0.1em] text-gold/75">
                  {r.kind}
                </span>
                <p className="text-[0.84rem] leading-[1.85] text-mist/78">{r.text}</p>
              </li>
            ))
          ) : (
            <li className="text-[0.82rem] text-muted">单张牌没有牌间关系——把注意力放回这张牌本身。</li>
          )}
        </ul>
      </section>

      {/* 综合 */}
      <section>
        <SectionHead index="III" title="综合解读" en="The Reading" hint="起点 → 张力 → 转折 → 出口 → 回响" />
        <div className="mt-6 space-y-1">
          {SYNTHESIS_META.map((meta, i) => (
            <div key={meta.key} className="group relative grid gap-3 border-l border-white/8 py-4 pl-6 sm:grid-cols-[6.5rem_1fr] sm:gap-6">
              <span className={`absolute top-6 -left-[5px] h-2.5 w-2.5 rounded-full ${meta.key === 'exit' ? 'bg-gold' : 'bg-white/20'} ring-4 ring-ink`} />
              <div>
                <p className="serif text-[0.95rem] tracking-[0.14em] text-mist">{meta.label}</p>
                <p className="mt-0.5 font-display text-[0.55rem] tracking-[0.3em] text-muted/60 uppercase">{meta.en}</p>
              </div>
              <p className={`text-[0.88rem] leading-[2] ${meta.key === 'exit' ? 'text-mist/90' : 'text-mist/72'}`}>
                {reading.synthesis[meta.key]}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 收尾 */}
      <section className="panel relative overflow-hidden p-6 md:p-8">
        <Quote className="absolute top-6 right-7 h-8 w-8 text-gold/10" />
        <p className="eyebrow">留给你</p>
        <div className="prose-lumen mt-4 whitespace-pre-line">
          <p>{reading.closing}</p>
        </div>
        <p className="mt-6 flex items-center gap-2 text-[0.72rem] tracking-[0.08em] text-muted/70">
          <Compass className="h-3.5 w-3.5 text-gold/60" />
          牌显示的是当下能量，你的选择随时可以改变走向。
        </p>
      </section>

      {selected && <CardDetail rc={selected} topicLabel={topic?.label ?? ''} onClose={() => setSelected(null)} />}
    </div>
  )
}

function SectionHead({ index, title, en, hint }: { index: string; title: string; en: string; hint: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/8 pb-3">
      <div className="flex items-baseline gap-3">
        <span className="font-display text-[0.7rem] tracking-[0.3em] text-gold/55">{index}</span>
        <h2 className="serif text-[1.15rem] tracking-[0.1em] text-mist">{title}</h2>
        <span className="font-display text-[0.55rem] tracking-[0.28em] text-muted/50 uppercase">{en}</span>
      </div>
      <p className="text-[0.68rem] tracking-[0.06em] text-muted/70">{hint}</p>
    </div>
  )
}

function dominantOf(reading: Reading): Element {
  return (Object.keys(reading.elementCount) as Element[]).sort(
    (a, b) => reading.elementCount[b] - reading.elementCount[a],
  )[0]
}

function CardDetail({ rc, topicLabel, onClose }: { rc: ReadingCard; topicLabel: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <button type="button" aria-label="关闭" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-gold/20 bg-ink-2 sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/8 bg-ink-2/95 px-5 py-4 backdrop-blur">
          <div className="flex items-baseline gap-3">
            <span className="text-[0.66rem] tracking-[0.22em] text-gold/70 uppercase">{rc.position.label}</span>
            <span className="serif text-lg text-mist">{rc.card.name}</span>
            <span className="text-[0.68rem] text-muted">{rc.reversed ? '逆位' : '正位'}</span>
          </div>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted transition-colors hover:text-mist" aria-label="关闭">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 p-5 sm:grid-cols-[9.5rem_1fr] md:p-7">
          <div>
            <div className="card-face">
              <CardArt card={rc.card} reversed={rc.reversed} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {rc.card.keywords.map((k) => (
                <span key={k} className="rounded-full border border-gold/20 px-2 py-0.5 text-[0.6rem] text-gold/70">
                  {k}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <p className="text-[0.62rem] tracking-[0.24em] text-gold/60 uppercase">位置提示</p>
              <p className="mt-1.5 text-[0.8rem] leading-[1.8] text-muted">{rc.position.hint}</p>
            </div>
            <div>
              <p className="text-[0.62rem] tracking-[0.24em] text-gold/60 uppercase">牌面核心 · {rc.reversed ? '逆位' : '正位'}</p>
              <p className="mt-1.5 text-[0.9rem] leading-[1.95] text-mist/85">{rc.core}</p>
            </div>
            <div>
              <p className="text-[0.62rem] tracking-[0.24em] text-gold/60 uppercase">{topicLabel}透镜</p>
              <p className="mt-1.5 text-[0.9rem] leading-[1.95] text-mist/85">{rc.lens}</p>
            </div>
            <div className="rounded-xl border border-white/6 bg-white/[0.02] p-4">
              <p className="text-[0.62rem] tracking-[0.24em] text-gold/60 uppercase">可以做的动作</p>
              <p className="mt-1.5 text-[0.85rem] leading-[1.9] text-mist/80">{rc.card.advice}</p>
            </div>
            <div>
              <p className="text-[0.62rem] tracking-[0.24em] text-gold/60 uppercase">留给你的问题</p>
              <p className="serif mt-1.5 text-[0.92rem] leading-[1.8] text-rose/85">「{rc.card.prompt}」</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
