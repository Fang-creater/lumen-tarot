import { useId } from 'react'
import CardArt from './CardArt'
import type { CardMeaning } from '../types/card'

export function CardBack({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const glowId = `cb-glow-${uid}`
  const dotsId = `cb-dots-${uid}`
  const clipId = `cb-clip-${uid}`
  return (
    <svg viewBox="0 0 240 400" className={className} style={{ display: 'block', width: '100%', height: '100%' }}>
      <defs>
        <radialGradient id={glowId} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="rgba(214,181,122,0.30)" />
          <stop offset="65%" stopColor="rgba(214,181,122,0)" />
        </radialGradient>
        <pattern id={dotsId} width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.7" fill="#d6b57a" opacity="0.35" />
          <circle cx="13" cy="13" r="0.5" fill="#d6b57a" opacity="0.22" />
        </pattern>
        <clipPath id={clipId}>
          <rect width="240" height="400" rx="12" />
        </clipPath>
      </defs>
      <rect width="240" height="400" rx="12" fill="#12102a" />
      <rect width="240" height="400" rx="12" fill={`url(#${glowId})`} />
      <g clipPath={`url(#${clipId})`}>
        <rect width="240" height="400" fill={`url(#${dotsId})`} opacity="0.6" />
        <circle cx="120" cy="200" r="92" fill="none" stroke="#d6b57a" strokeOpacity="0.32" />
        <circle cx="120" cy="200" r="84" fill="none" stroke="#d6b57a" strokeOpacity="0.14" strokeDasharray="2 7" />
        <circle cx="120" cy="200" r="58" fill="none" stroke="#d6b57a" strokeOpacity="0.28" />
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (Math.PI / 4) * i
          return (
            <g key={i}>
              <path
                d={`M${120 + Math.cos(a) * 58} ${200 + Math.sin(a) * 58}L${120 + Math.cos(a) * 84} ${
                  200 + Math.sin(a) * 84
                }`}
                stroke="#d6b57a"
                strokeOpacity="0.18"
              />
              <circle cx={120 + Math.cos(a) * 92} cy={200 + Math.sin(a) * 92} r="1.6" fill="#d6b57a" opacity="0.6" />
            </g>
          )
        })}
        <g transform="translate(120 200)">
          <path
            d="M0 -34 C22 -18 22 18 0 34 C-22 18 -22 -18 0 -34 Z"
            fill="none"
            stroke="#d6b57a"
            strokeOpacity="0.7"
            strokeWidth="1"
          />
          <path d="M-34 0 C-18 -22 18 -22 34 0 C18 22 -18 22 -34 0 Z" fill="none" stroke="#d6b57a" strokeOpacity="0.28" />
          <circle r="5" fill="#ead8b4" opacity="0.9" />
          <circle r="12" fill="none" stroke="#ead8b4" strokeOpacity="0.35" />
          <circle r="26" fill="none" stroke="#d6b57a" strokeOpacity="0.2" />
          <path d="M0 -46 3 -38 11 -37 5 -31 7 -23 0 -27 -7 -23 -5 -31 -11 -37 -3 -38 Z" fill="#ead8b4" opacity="0.85" />
        </g>
        <rect x="7" y="7" width="226" height="386" rx="9" fill="none" stroke="#d6b57a" strokeOpacity="0.4" />
        <rect x="13" y="13" width="214" height="374" rx="6" fill="none" stroke="#d6b57a" strokeOpacity="0.14" />
        {[
          [24, 24],
          [216, 24],
          [24, 376],
          [216, 376],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`} stroke="#d6b57a" strokeOpacity="0.5">
            <path d="M-6 0h12M0 -6v12" strokeWidth="0.8" />
            <circle r="1.4" fill="#d6b57a" stroke="none" />
          </g>
        ))}
      </g>
    </svg>
  )
}

interface TarotCardProps {
  card: CardMeaning
  reversed?: boolean
  faceDown?: boolean
  label?: string
  index?: number
  onClick?: () => void
  className?: string
  delay?: number
  interactive?: boolean
  badge?: string
}

export default function TarotCard({
  card,
  reversed = false,
  faceDown = false,
  label,
  index,
  onClick,
  className = '',
  delay = 0,
  interactive = false,
  badge,
}: TarotCardProps) {
  return (
    <div className={`group relative ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {label && (
        <div className="mb-2.5 flex items-baseline justify-between gap-2 px-0.5">
          <span className="text-[0.66rem] tracking-[0.28em] text-gold/70 uppercase">{label}</span>
          {typeof index === 'number' && (
            <span className="num text-[0.62rem] text-muted/60">{String(index).padStart(2, '0')}</span>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={!interactive}
        aria-label={card.name}
        className={`card-3d relative block w-full text-left ${interactive ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <div className={`flip-shell relative w-full ${faceDown ? '' : 'is-flipped'}`} style={{ aspectRatio: '5 / 8.2' }}>
          <div className="flip-face absolute inset-0">
            <CardBack />
          </div>
          <div className="flip-face flip-back absolute inset-0">
            <div className="card-face h-full w-full">
              <CardArt card={card} reversed={reversed} />
            </div>
          </div>
        </div>
        {badge && (
          <span className="pointer-events-none absolute -top-2 right-2 rounded-full border border-gold/40 bg-ink/90 px-2 py-0.5 text-[0.6rem] tracking-[0.18em] text-gold-soft/90 backdrop-blur">
            {badge}
          </span>
        )}
      </button>
    </div>
  )
}
