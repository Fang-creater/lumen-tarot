import { X } from 'lucide-react'
import type { CardMeaning } from '../../../src/types/card'
import CardArt from '../../../src/components/CardArt'
import { useFocusTrap } from '../../../src/lib/useFocusTrap'

interface CardSheetProps {
  card: CardMeaning
  reversed?: boolean
  position?: string
  lens?: string
  core?: string
  mode?: 'reading' | 'library'
  onClose: () => void
}

export default function CardSheet({ card, reversed = false, position, lens, core, mode = 'library', onClose }: CardSheetProps) {
  const ref = useFocusTrap<HTMLDivElement>(true, onClose)
  const titleId = `mobile-card-${card.id}`

  return (
    <div className="m-sheet-backdrop">
      <button type="button" aria-label="关闭" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className="m-sheet relative">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/8 bg-[#0c0a15]/95 px-5 py-4 backdrop-blur">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span id={titleId} className="serif text-xl text-mist">{card.name}</span>
              <span className="font-display text-[0.58rem] tracking-[0.2em] text-muted uppercase">{card.nameEn}</span>
            </div>
            {(position || reversed) && (
              <p className="mt-1 text-[0.68rem] tracking-[0.12em] text-gold/70">
                {position ? `${position} · ` : ''}
                {reversed ? '逆位' : '正位'}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="m-icon-btn shrink-0" aria-label="关闭">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex gap-4">
            <div className="w-[6.4rem] shrink-0">
              <div className="card-face">
                <CardArt card={card} reversed={reversed} />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap gap-1.5">
                {card.keywords.map((k) => (
                  <span key={k} className="rounded-full border border-gold/20 px-2 py-0.5 text-[0.6rem] text-gold/70">
                    {k}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[0.82rem] leading-[1.9] text-mist/80">
                {mode === 'reading' ? core : reversed ? card.reversed : card.upright}
              </p>
            </div>
          </div>

          {mode === 'reading' ? (
            <div className="mt-5 space-y-4">
              {lens && (
                <div>
                  <p className="text-[0.6rem] tracking-[0.24em] text-gold/60 uppercase">此刻的透镜</p>
                  <p className="mt-1.5 text-[0.84rem] leading-[1.95] text-mist/80">{lens}</p>
                </div>
              )}
              <div className="rounded-xl border border-white/6 bg-white/[0.02] p-4">
                <p className="text-[0.6rem] tracking-[0.24em] text-gold/60 uppercase">可以做的动作</p>
                <p className="mt-1.5 text-[0.82rem] leading-[1.9] text-mist/78">{card.advice}</p>
              </div>
              <p className="serif text-[0.9rem] leading-[1.8] text-rose/85">「{card.prompt}」</p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[0.6rem] tracking-[0.24em] text-gold/60 uppercase">正位</p>
                  <p className="mt-1.5 text-[0.78rem] leading-[1.85] text-mist/78">{card.upright}</p>
                </div>
                <div>
                  <p className="text-[0.6rem] tracking-[0.24em] text-rose/60 uppercase">逆位</p>
                  <p className="mt-1.5 text-[0.78rem] leading-[1.85] text-mist/65">{card.reversed}</p>
                </div>
              </div>
              {[
                { label: '情感关系', text: card.love },
                { label: '学业与未来', text: card.path },
                { label: '自我成长', text: card.self },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-[0.6rem] tracking-[0.24em] text-gold/60 uppercase">{item.label}</p>
                  <p className="mt-1.5 text-[0.8rem] leading-[1.9] text-mist/72">{item.text}</p>
                </div>
              ))}
              <div className="rounded-xl border border-white/6 bg-white/[0.02] p-4">
                <p className="text-[0.6rem] tracking-[0.24em] text-gold/60 uppercase">可以做的动作</p>
                <p className="mt-1.5 text-[0.82rem] leading-[1.9] text-mist/78">{card.advice}</p>
              </div>
              <p className="serif text-[0.9rem] leading-[1.8] text-rose/85">「{card.prompt}」</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
