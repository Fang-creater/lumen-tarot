import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Search, X, Sparkles } from 'lucide-react'
import type { CardMeaning } from '../types/card'
import { SUIT_LABEL } from '../data/deck'
import CardArt from './CardArt'

interface LibraryProps {
  deck: CardMeaning[]
  onBack: () => void
  onStart: () => void
}

type Filter = 'all' | 'major' | 'wands' | 'cups' | 'swords' | 'pentacles'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'major', label: '大阿卡纳' },
  { id: 'wands', label: '权杖 · 火' },
  { id: 'cups', label: '圣杯 · 水' },
  { id: 'swords', label: '宝剑 · 风' },
  { id: 'pentacles', label: '星币 · 土' },
]

const ELEMENT_LABEL: Record<string, string> = {
  fire: '火',
  water: '水',
  air: '风',
  earth: '土',
}

export default function Library({ deck, onBack, onStart }: LibraryProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<CardMeaning | null>(null)

  const cards = useMemo(() => {
    const q = query.trim().toLowerCase()
    return deck.filter((c) => {
      if (filter === 'major' && c.arcana !== 'major') return false
      if (filter !== 'all' && filter !== 'major' && c.suit !== filter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.includes(q))
      )
    })
  }, [deck, filter, query])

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

  return (
    <div className="relative z-10 px-5 pt-28 pb-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <button type="button" onClick={onBack} className="btn-quiet">
          <ArrowLeft className="h-3.5 w-3.5" /> 回到首页
        </button>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">The deck</p>
            <h1 className="display mt-3 text-[2rem] text-mist">牌义速查</h1>
            <p className="mt-3 max-w-xl text-[0.84rem] leading-[1.95] text-muted">
              78 张牌，四个花色与 22 张大阿卡纳。正位不是好运，逆位也不是坏消息——
              它们只是同一股能量的不同表达方式。
            </p>
          </div>
          <button type="button" onClick={onStart} className="btn-gold !py-2.5">
            抽一次牌 <Sparkles className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`chip !text-[0.72rem] ${filter === f.id ? 'chip-on' : ''}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted/60" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜牌名或关键词"
              className="input-ink !py-2.5 !pl-9 !text-[0.8rem]"
              aria-label="搜索牌名"
            />
          </div>
        </div>

        <p className="mt-4 text-[0.7rem] tracking-[0.1em] text-muted/60">共 {cards.length} 张</p>

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {cards.map((card, i) => (
            <button
              key={card.id}
              type="button"
              onClick={() => setSelected(card)}
              className="group text-left fade-up"
              style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
            >
              <div className="card-face">
                <CardArt card={card} />
              </div>
              <div className="mt-2.5 px-0.5">
                <p className="serif text-[0.9rem] text-mist transition-colors group-hover:text-gold-soft">{card.name}</p>
                <p className="mt-0.5 truncate text-[0.62rem] tracking-[0.08em] text-muted/60">
                  {card.arcana === 'major' ? '大阿卡纳' : SUIT_LABEL[card.suit ?? '']} · {ELEMENT_LABEL[card.element]}
                </p>
              </div>
            </button>
          ))}
        </div>

        {cards.length === 0 && (
          <p className="panel mt-8 p-10 text-center text-[0.85rem] text-muted">没有找到这张牌，换个关键词试试。</p>
        )}
      </div>

      {selected && <CardSheet card={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

function CardSheet({ card, onClose }: { card: CardMeaning; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <button type="button" aria-label="关闭" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-gold/20 bg-ink-2 sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/8 bg-ink-2/95 px-5 py-4 backdrop-blur">
          <div className="flex items-baseline gap-3">
            <span className="serif text-lg text-mist">{card.name}</span>
            <span className="font-display text-[0.62rem] tracking-[0.18em] text-muted uppercase">{card.nameEn}</span>
          </div>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted hover:text-mist" aria-label="关闭">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 p-5 sm:grid-cols-[9.5rem_1fr] md:p-7">
          <div>
            <div className="card-face">
              <CardArt card={card} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {card.keywords.map((k) => (
                <span key={k} className="rounded-full border border-gold/20 px-2 py-0.5 text-[0.6rem] text-gold/70">
                  {k}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[0.62rem] tracking-[0.24em] text-gold/60 uppercase">正位</p>
                <p className="mt-1.5 text-[0.84rem] leading-[1.9] text-mist/82">{card.upright}</p>
              </div>
              <div>
                <p className="text-[0.62rem] tracking-[0.24em] text-rose/60 uppercase">逆位</p>
                <p className="mt-1.5 text-[0.84rem] leading-[1.9] text-mist/70">{card.reversed}</p>
              </div>
            </div>

            {[
              { label: '情感关系', text: card.love },
              { label: '学业与未来', text: card.path },
              { label: '自我成长', text: card.self },
            ].map((lens) => (
              <div key={lens.label}>
                <p className="text-[0.62rem] tracking-[0.24em] text-gold/60 uppercase">{lens.label}</p>
                <p className="mt-1.5 text-[0.82rem] leading-[1.9] text-mist/72">{lens.text}</p>
              </div>
            ))}

            <div className="rounded-xl border border-white/6 bg-white/[0.02] p-4">
              <p className="text-[0.62rem] tracking-[0.24em] text-gold/60 uppercase">可以做的动作</p>
              <p className="mt-1.5 text-[0.82rem] leading-[1.9] text-mist/78">{card.advice}</p>
            </div>

            <p className="serif text-[0.9rem] leading-[1.8] text-rose/85">「{card.prompt}」</p>
          </div>
        </div>
      </div>
    </div>
  )
}
