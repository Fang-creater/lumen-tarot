import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { CardMeaning } from '../../../src/types/card'
import { SUIT_LABEL } from '../../../src/data/deck'
import CardArt from '../../../src/components/CardArt'
import { ScreenHeader } from '../components/Chrome'
import CardSheet from '../components/CardSheet'

type Filter = 'all' | 'major' | 'wands' | 'cups' | 'swords' | 'pentacles'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'major', label: '大牌' },
  { id: 'wands', label: '权杖' },
  { id: 'cups', label: '圣杯' },
  { id: 'swords', label: '宝剑' },
  { id: 'pentacles', label: '星币' },
]

export default function LibraryScreen({ deck }: { deck: CardMeaning[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<CardMeaning | null>(null)

  const cards = useMemo(() => {
    const q = query.trim().toLowerCase()
    return deck.filter((c) => {
      if (filter === 'major' && c.arcana !== 'major') return false
      if (filter !== 'all' && filter !== 'major' && c.suit !== filter) return false
      if (!q) return true
      return c.name.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q) || c.keywords.some((k) => k.includes(q))
    })
  }, [deck, filter, query])

  return (
    <div className="m-page">
      <ScreenHeader eyebrow="THE DECK" title="牌义速查" subtitle={`${deck.length} 张牌 · 正位与逆位`} />

      <div className="px-5 pt-1 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted/55" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜牌名或关键词"
            className="input-ink !py-2.5 !pl-9 !text-[0.8rem]"
            aria-label="搜索牌名"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center text-muted"
              aria-label="清空搜索"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 px-5 pb-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`chip !text-[0.7rem] ${filter === f.id ? 'chip-on' : ''}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <p className="px-5 pb-2 text-[0.62rem] tracking-[0.1em] text-muted/55">共 {cards.length} 张</p>

      <div className="grid grid-cols-2 gap-x-3 gap-y-5 px-5 pb-4">
        {cards.map((card) => (
          <button key={card.id} type="button" onClick={() => setSelected(card)} className="m-tap-card text-left">
            <div className="card-face">
              <CardArt card={card} />
            </div>
            <p className="serif mt-2 text-[0.86rem] text-mist">{card.name}</p>
            <p className="mt-0.5 text-[0.58rem] text-muted/60">
              {card.arcana === 'major' ? '大阿卡纳' : SUIT_LABEL[card.suit ?? '']} · {card.keywords[0]}
            </p>
          </button>
        ))}
      </div>

      {cards.length === 0 && <p className="px-5 py-10 text-center text-[0.8rem] text-muted">没有找到这张牌。</p>}

      {selected && <CardSheet card={selected} mode="library" onClose={() => setSelected(null)} />}
    </div>
  )
}
