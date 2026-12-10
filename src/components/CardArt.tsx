import { useId } from 'react'
import type { CardMeaning } from '../types/card'

const GOLD = '#d6b57a'
const GOLD_SOFT = '#ead8b4'

export const SUIT_COLOR: Record<string, string> = {
  wands: '#e19a6d',
  cups: '#8fbcd9',
  swords: '#c2c9ea',
  pentacles: '#aec08f',
  major: GOLD,
}

function Star4({ cx, cy, r, color = GOLD_SOFT, opacity = 0.95 }: { cx: number; cy: number; r: number; color?: string; opacity?: number }) {
  const k = r * 0.26
  return (
    <path
      d={`M${cx} ${cy - r} L${cx + k} ${cy - k} L${cx + r} ${cy} L${cx + k} ${cy + k} L${cx} ${cy + r} L${cx - k} ${cy + k} L${cx - r} ${cy} L${cx - k} ${cy - k} Z`}
      fill={color}
      opacity={opacity}
    />
  )
}

function Dot({ cx, cy, r = 0.9, color = GOLD, opacity = 0.7 }: { cx: number; cy: number; r?: number; color?: string; opacity?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill={color} opacity={opacity} />
}

function SuitGlyph({ suit, color }: { suit: 'wands' | 'cups' | 'swords' | 'pentacles'; color: string }) {
  const s = { stroke: color, fill: 'none', strokeWidth: 1.1, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (suit) {
    case 'wands':
      return (
        <g {...s}>
          <path d="M12 21V7" />
          <path d="M12 13c-3.2 0-4.6-1.6-4.6-3.6C10 9 12 10.2 12 13Z" />
          <path d="M12 15c3.2 0 4.6-1.6 4.6-3.6C14 11 12 12.2 12 15Z" />
          <path d="M12 7c-1.6-1.2-1.6-3.2 0-4 1.6.8 1.6 2.8 0 4Z" />
        </g>
      )
    case 'cups':
      return (
        <g {...s}>
          <path d="M6.5 5h11c0 4.6-2.2 7.4-5.5 7.4S6.5 9.6 6.5 5Z" />
          <path d="M12 12.4V18" />
          <path d="M8.4 20.2c0-1.3 1.6-2.2 3.6-2.2s3.6.9 3.6 2.2" />
        </g>
      )
    case 'swords':
      return (
        <g {...s}>
          <path d="M12 3.4 12 17.2" />
          <path d="M12 3.4 9.9 7.2M12 3.4l2.1 3.8" />
          <path d="M7.8 14.2h8.4" />
          <path d="M10.2 17.4h3.6" />
          <path d="M12 17.4V21" />
        </g>
      )
    case 'pentacles':
      return (
        <g {...s}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 5.2 14.1 10.2 19.4 10.7 15.4 14.2 16.6 19.4 12 16.6 7.4 19.4 8.6 14.2 4.6 10.7 9.9 10.2Z" />
        </g>
      )
  }
}

function glyphPositions(n: number): { x: number; y: number }[] {
  const cx = 120
  const cy = 186
  const maps: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [[0, -38], [0, 38]],
    3: [[0, -40], [-34, 32], [34, 32]],
    4: [[-32, -34], [32, -34], [-32, 34], [32, 34]],
    5: [[-34, -36], [34, -36], [0, 0], [-34, 36], [34, 36]],
    6: [[-32, -44], [32, -44], [-32, 0], [32, 0], [-32, 44], [32, 44]],
    7: [[-40, -44], [0, -44], [40, -44], [-24, 0], [24, 0], [-40, 44], [40, 44]],
    8: [[-36, -44], [36, -44], [-12, -44], [12, -44], [-36, 44], [36, 44], [-12, 44], [12, 44]],
    9: [[-40, -44], [0, -44], [40, -44], [-40, 0], [0, 0], [40, 0], [-40, 44], [0, 44], [40, 44]],
    10: [[-30, -50], [10, -50], [50, -50], [-10, -17], [30, -17], [-50, 17], [-10, 17], [30, 17], [-30, 50], [10, 50]],
  }
  const pts = maps[n] ?? maps[2]
  return pts.map(([dx, dy]) => ({ x: cx + dx, y: cy + dy }))
}

function MinorArt({ card, color }: { card: CardMeaning; color: string }) {
  const rank = card.rank ?? 1
  const court = rank >= 11
  if (rank === 1) {
    return (
      <g>
        <circle cx={120} cy={186} r={62} stroke={color} strokeOpacity={0.35} fill="none" />
        <circle cx={120} cy={186} r={52} stroke={color} strokeOpacity={0.18} fill="none" strokeDasharray="2 5" />
        <g transform="translate(93 159) scale(2.25)">
          <SuitGlyph suit={card.suit!} color={color} />
        </g>
        <Star4 cx={120} cy={104} r={7} color={color} opacity={0.85} />
        <Star4 cx={120} cy={268} r={4} color={color} opacity={0.5} />
      </g>
    )
  }
  if (court) {
    const isKing = rank === 14
    const isQueen = rank === 13
    const isKnight = rank === 12
    return (
      <g>
        <path d="M76 268V206c0-30 20-52 44-52s44 22 44 52v62" stroke={color} strokeOpacity={0.35} fill="none" />
        <path d="M84 268V210c0-24 16-42 36-42s36 18 36 42v58" stroke={color} strokeOpacity={0.16} fill="none" />
        {(isKing || isQueen) && (
          <g stroke={color} strokeWidth={1.2} fill="none" strokeLinejoin="round">
            <path d={`M97 ${isKing ? 138 : 144}l6 12 6-16 6 16 6-12`} />
            {isQueen && <circle cx={120} cy={150} r={2.4} fill={color} />}
            {isKing && <circle cx={120} cy={144} r={2.4} fill={color} />}
          </g>
        )}
        {isKnight && (
          <g stroke={color} strokeWidth={1.1} fill="none">
            <path d="M104 152l16-14 16 14" />
            <path d="M110 152l10-9 10 9" strokeOpacity={0.5} />
          </g>
        )}
        {!isKing && !isQueen && !isKnight && (
          <g stroke={color} strokeWidth={1.1} fill="none">
            <path d="M120 137c-6 6-6 14 0 22 6-8 6-16 0-22Z" />
          </g>
        )}
        <g transform="translate(96 170) scale(2)">
          <SuitGlyph suit={card.suit!} color={color} />
        </g>
        <circle cx={120} cy={226} r={3} fill={color} opacity={0.6} />
      </g>
    )
  }
  const pts = glyphPositions(rank)
  const scale = rank >= 8 ? 0.85 : rank >= 5 ? 1 : 1.15
  return (
    <g>
      <circle cx={120} cy={186} r={70} stroke={color} strokeOpacity={0.16} fill="none" strokeDasharray="1 6" />
      {pts.map((p, i) => (
        <g key={i} transform={`translate(${p.x - 12 * scale} ${p.y - 12 * scale}) scale(${scale})`}>
          <SuitGlyph suit={card.suit!} color={color} />
        </g>
      ))}
    </g>
  )
}

function MajorArt({ n, color }: { n: number; color: string }) {
  const s = { stroke: color, fill: 'none', strokeWidth: 1.15, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const soft = { ...s, strokeOpacity: 0.45 }
  switch (n) {
    case 0:
      return (
        <g {...s}>
          <path d="M56 246c14-8 24-4 34 2s22 8 34 2 26-8 40 0" {...soft} />
          <path d="M70 246l18-74 12 30 10-52 14 58 12-26 12 64" />
          <circle cx="168" cy="104" r="17" />
          <circle cx="168" cy="104" r="9" fill={color} opacity={0.2} />
          <path d="M188 104h10M182 88l8-6M182 120l8 6M154 88l-8-6M154 120l-8 6" />
          <Star4 cx={120} cy={142} r={6} color={color} opacity={0.8} />
          <path d="M84 270h72" {...soft} />
        </g>
      )
    case 1:
      return (
        <g {...s}>
          <path d="M92 96v150M148 96v150" {...soft} />
          <path d="M96 250c0-20 10-34 24-34s24 14 24 34" {...soft} />
          <path d="M120 92v96M120 92l-7 10M120 92l7 10" />
          <path d="M104 188c8-10 24-10 32 0s-8 22-16 22-24-8-16-22 24-10 32 0" />
          <path d="M120 158v22" />
          <Star4 cx={120} cy={182 - 4} r={5} color={color} />
          <circle cx="84" cy="112" r="9" />
          <path d="M84 103v18M75 112h18" />
          <path d="M150 200l8-10 8 10-8 10Z" />
          <circle cx="158" cy="112" r="8" />
          <path d="M158 105v14" />
        </g>
      )
    case 2:
      return (
        <g {...s}>
          <path d="M78 110v148M162 110v148" />
          <path d="M78 132c12-8 26-8 38 0M124 132c12-8 26-8 38 0" {...soft} />
          <path d="M92 240c10-30 46-30 56 0" {...soft} />
          <path d="M104 154c8 8 24 8 32 0v58c-8 8-24 8-32 0Z" {...soft} />
          <path d="M108 168h24M108 178h24M108 188h16" strokeOpacity={0.6} />
          <path d="M138 96a20 20 0 1 0 0 32 24 24 0 1 1 0-32Z" fill={color} opacity={0.22} stroke="none" />
          <Star4 cx={120} cy={236} r={5} color={color} opacity={0.7} />
        </g>
      )
    case 3:
      return (
        <g {...s}>
          <path d="M120 112c-14 0-22 8-22 18s10 16 22 16 22-6 22-16-8-18-22-18Z" />
          <path d="M98 126c-12-6-24 2-24 14 0 16 16 26 34 30" {...soft} />
          <path d="M142 126c12-6 24 2 24 14 0 16-16 26-34 30" {...soft} />
          <path d="M120 146v76" {...soft} />
          <path d="M120 178c-12-4-18-14-16-26 12 2 20 12 16 26ZM120 206c12-4 18-14 16-26-12 2-20 12-16 26Z" />
          <path d="M96 104c4-10 12-16 24-16s20 6 24 16" {...soft} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Dot key={i} cx={104 + i * 8} cy={96} r={1.6} color={color} />
          ))}
        </g>
      )
    case 4:
      return (
        <g {...s}>
          <path d="M88 220V132h64v88" />
          <path d="M78 220h84" />
          <path d="M96 132l-8-12M144 132l8-12" />
          <path d="M88 148h64M88 170h64" {...soft} />
          <path d="M104 112c-4-12 6-20 16-14 10-6 20 2 16 14" />
          <path d="M106 246l14-26 14 26" {...soft} />
          <path d="M100 96c-8-6-8-16 0-20M140 96c8-6 8-16 0-20" {...soft} />
          <Star4 cx={120} cy={152} r={6} color={color} opacity={0.8} />
        </g>
      )
    case 5:
      return (
        <g {...s}>
          <path d="M120 96v132" />
          <path d="M100 116h40M96 138h48M104 160h32" />
          <path d="M120 96c-10-8-10-20 0-24 10 4 10 16 0 24Z" {...soft} />
          <circle cx="104" cy="226" r="9" />
          <circle cx="136" cy="226" r="9" />
          <path d="M104 235v14M104 244h12M136 235v14M136 244h-12" {...soft} />
          <path d="M92 208c12 4 20 10 28 18M148 208c-12 4-20 10-28 18" {...soft} />
        </g>
      )
    case 6:
      return (
        <g {...s}>
          <path d="M78 116l30-22M162 116l-30-22" {...soft} />
          <path d="M120 100v54" />
          <path d="M120 150c-14 0-22 12-18 24 4 10 12 16 18 26 6-10 14-16 18-26 4-12-4-24-18-24Z" />
          <path d="M120 206l-10 26M120 206l10 26" {...soft} />
          <path d="M92 190c-10 6-14 16-10 26M148 190c10 6 14 16 10 26" {...soft} />
          <Star4 cx={96} cy={110} r={4} color={color} opacity={0.6} />
          <Star4 cx={144} cy={110} r={4} color={color} opacity={0.6} />
        </g>
      )
    case 7:
      return (
        <g {...s}>
          <path d="M84 132h72" />
          <path d="M84 132v40c0 10 8 16 18 16h36c10 0 18-6 18-16v-40" {...soft} />
          <circle cx="120" cy="214" r="26" />
          <circle cx="120" cy="214" r="20" {...soft} />
          <path d="M120 190v48M96 214h48M104 198l32 32M136 198l-32 32" strokeOpacity={0.55} />
          <path d="M92 156c8-8 48-8 56 0M100 168c6-6 34-6 40 0" strokeOpacity={0.35} />
          <path d="M78 250l14-10 14 10M114 250l14-10 14 10M150 250l14-10 14 10" {...soft} />
          <Star4 cx={120} cy={112} r={5} color={color} />
        </g>
      )
    case 8:
      return (
        <g {...s}>
          <path d="M98 210c-10 0-18-8-18-18 0-8 6-14 14-14 6 0 10 4 10 10 0 4-4 6-8 4" />
          <path d="M142 210c10 0 18-8 18-18 0-8-6-14-14-14-6 0-10 4-10 10 0 4 4 6 8 4" />
          <circle cx="120" cy="158" r="22" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (Math.PI * 2 * i) / 12
            return (
              <Dot
                key={i}
                cx={120 + Math.cos(a) * 32}
                cy={158 + Math.sin(a) * 32}
                r={1.3}
                color={color}
              />
            )
          })}
          <path d="M108 154c2-4 6-4 8 0M124 154c2-4 6-4 8 0M112 168c5 4 11 4 16 0" />
          <path d="M104 118c8-8 24-8 32 0" {...soft} />
        </g>
      )
    case 9:
      return (
        <g {...s}>
          <path d="M64 262l34-58 22 30 18-52 38 80" {...soft} />
          <path d="M120 96v54M120 150l-22 26v40" {...soft} />
          <circle cx="132" cy="122" r="16" />
          <path d="M132 112l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill={color} opacity={0.75} stroke="none" />
          <path d="M114 186c8-10 24-10 30 0" />
          <path d="M126 192l6 30" {...soft} />
          <Star4 cx={82} cy={110} r={4} color={color} opacity={0.55} />
        </g>
      )
    case 10:
      return (
        <g {...s}>
          <circle cx="120" cy="180" r="56" />
          <circle cx="120" cy="180" r="44" {...soft} />
          <path d="M120 124v112M64 180h112M80 140l80 80M160 140l-80 80" strokeOpacity={0.55} />
          <circle cx="120" cy="180" r="12" />
          <circle cx="120" cy="180" r="3" fill={color} stroke="none" />
          {[0, 1, 2, 3].map((i) => {
            const a = (Math.PI / 2) * i + Math.PI / 4
            return <Dot key={i} cx={120 + Math.cos(a) * 56} cy={180 + Math.sin(a) * 56} r={2.2} color={color} />
          })}
          <path d="M100 96c6-6 14-6 20 0s14 6 20 0" {...soft} />
        </g>
      )
    case 11:
      return (
        <g {...s}>
          <path d="M120 90v94" />
          <path d="M120 90l-7 12M120 90l7 12" />
          <path d="M96 184h48" />
          <path d="M120 184v18" />
          <path d="M84 214h72" {...soft} />
          <path d="M84 214l-18 30M156 214l18 30" />
          <path d="M84 214l18 30M156 214l-18 30" strokeOpacity={0.5} />
          <circle cx="66" cy="246" r="10" />
          <circle cx="174" cy="246" r="10" />
          <path d="M62 246c4-4 8-4 8 0M170 246c2-4 6-4 8 0" strokeOpacity={0.6} />
          <Star4 cx={120} cy={158} r={6} color={color} opacity={0.8} />
        </g>
      )
    case 12:
      return (
        <g {...s}>
          <path d="M120 92v34" />
          <circle cx="120" cy="80" r="10" {...soft} />
          <path d="M92 132h56" />
          <path d="M120 126l-22 46 22 46 22-46Z" />
          <path d="M98 172l-18 30M142 172l18 30" {...soft} />
          <path d="M76 202h24M140 202h24" {...soft} />
          <path d="M120 218v40" {...soft} />
          <Star4 cx={120} cy={110} r={4} color={color} opacity={0.55} />
        </g>
      )
    case 13:
      return (
        <g {...s}>
          <path d="M74 250c14-8 30-8 44 0s30 8 44 0" {...soft} />
          <path d="M132 104c-24 12-38 40-38 74 0 26 12 46 30 54" />
          <path d="M94 178c22-2 36 8 44 24" />
          <path d="M132 96l16 8-8 16" {...soft} />
          <path d="M108 232c-8-10-6-20 4-22s16 8 10 17-14 8-18 1" />
          <circle cx="84" cy="120" r="16" />
          <path d="M84 104v32" strokeOpacity={0.35} />
          <Star4 cx={150} cy={132} r={4} color={color} opacity={0.6} />
        </g>
      )
    case 14:
      return (
        <g {...s}>
          <path d="M88 128h20v22c0 10-6 16-10 16s-10-6-10-16Z" />
          <path d="M132 116h20v22c0 10-6 16-10 16s-10-6-10-16Z" />
          <path d="M112 140c8 6 12 10 14 20 2-10 6-14 14-20" {...soft} />
          <path d="M120 180l10 18-10 18-10-18Z" />
          <path d="M84 244h72M92 232h56" {...soft} />
          <Dot cx={120} cy={196} r={2.4} color={color} />
          <path d="M76 108c10-10 24-10 34 0M150 108c10-10 24-10 34 0" {...soft} />
        </g>
      )
    case 15:
      return (
        <g {...s}>
          <path d="M120 128l34 26-13 40h-42l-13-40Z" />
          <path d="M120 128v66M86 154h68M99 194l21-28 21 28" strokeOpacity={0.55} />
          <path d="M98 128c-8-12-4-26 8-30M142 128c8-12 4-26-8-30" />
          <path d="M104 220c-16 0-26 10-26 24M136 220c16 0 26 10 26 24" {...soft} />
          <circle cx="104" cy="244" r="5" />
          <circle cx="136" cy="244" r="5" />
          <path d="M109 246h22" strokeOpacity={0.5} />
        </g>
      )
    case 16:
      return (
        <g {...s}>
          <path d="M100 246V140h40v106" />
          <path d="M94 140l6-18h40l6 18" />
          <path d="M120 122l-4-14 8 4-2-14" {...soft} />
          <path d="M148 96l-16 44 16-4-14 38" />
          <path d="M112 168h16M112 188h16" strokeOpacity={0.4} />
          <path d="M76 262l10-8M160 262l10-8" {...soft} />
          <Dot cx={150} cy={192} r={2} color={color} />
          <Dot cx={160} cy={214} r={1.6} color={color} />
          <Dot cx={140} cy={232} r={1.4} color={color} />
        </g>
      )
    case 17:
      return (
        <g {...s}>
          <path d="M120 96v112M80 152h80M92 112l56 80M148 112l-56 80" />
          <Star4 cx={120} cy={152} r={16} color={color} opacity={0.35} />
          <Star4 cx={120} cy={152} r={8} color={GOLD_SOFT} />
          {[
            [76, 110], [164, 110], [72, 180], [168, 180], [120, 84], [150, 220], [90, 220],
          ].map(([x, y], i) => (
            <Star4 key={i} cx={x} cy={y} r={3.4} color={color} opacity={0.7} />
          ))}
          <path d="M72 248c10-6 18-6 26 0s18 6 26 0 18-6 26 0 18 6 26 0" {...soft} />
        </g>
      )
    case 18:
      return (
        <g {...s}>
          <path d="M138 96a26 26 0 1 0 0 44 32 32 0 1 1 0-44Z" fill={color} opacity={0.24} stroke="none" />
          <path d="M120 166c-16 10-16 26-6 38s10 22 0 30" {...soft} />
          <path d="M88 250c10-6 20-6 30 0s20 6 30 0" {...soft} />
          <path d="M78 148h14M78 148v34M88 182h-10" />
          <path d="M148 148h14M148 148v34M148 182h-10" />
          <Dot cx={96} cy={222} r={2} color={color} />
          <Dot cx={132} cy={238} r={1.6} color={color} />
          <Star4 cx={120} cy={112} r={4} color={color} opacity={0.7} />
        </g>
      )
    case 19:
      return (
        <g {...s}>
          <circle cx="120" cy="170" r="30" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (Math.PI * 2 * i) / 12
            return (
              <path
                key={i}
                d={`M${120 + Math.cos(a) * 38} ${170 + Math.sin(a) * 38}L${120 + Math.cos(a) * 50} ${
                  170 + Math.sin(a) * 50
                }`}
                strokeOpacity={0.7}
              />
            )
          })}
          <path d="M108 164c2-4 6-4 8 0M124 164c2-4 6-4 8 0M112 180c5 4 11 4 16 0" />
          <path d="M92 226c4 8 12 12 20 10M148 226c-4 8-12 12-20 10" {...soft} />
          <path d="M84 250h72" {...soft} />
          <Star4 cx={72} cy={120} r={4} color={color} opacity={0.6} />
        </g>
      )
    case 20:
      return (
        <g {...s}>
          <path d="M96 100l48 22v10l-48-22Z" />
          <path d="M96 100v32M144 122v10" />
          <path d="M96 132c-12 8-18 22-16 38M144 132c12 8 18 22 16 38" {...soft} />
          <path d="M84 216c10-8 24-8 34 0M122 216c10-8 24-8 34 0" />
          <path d="M92 240h56" {...soft} />
          <circle cx="120" cy="88" r="8" {...soft} />
          <Star4 cx={120} cy={168} r={5} color={color} opacity={0.7} />
        </g>
      )
    case 21:
      return (
        <g {...s}>
          <ellipse cx="120" cy="178" rx="48" ry="62" />
          <ellipse cx="120" cy="178" rx="40" ry="54" {...soft} />
          {Array.from({ length: 16 }).map((_, i) => {
            const a = (Math.PI * 2 * i) / 16
            return (
              <path
                key={i}
                d={`M${120 + Math.cos(a) * 44} ${178 + Math.sin(a) * 58}q${Math.cos(a + 1.3) * 9} ${
                  Math.sin(a + 1.3) * 9
                } ${Math.cos(a + 2.2) * 5} ${Math.sin(a + 2.2) * 5}`}
                strokeOpacity={0.55}
              />
            )
          })}
          <path d="M120 140c-8 10-8 22 0 30s8 20 0 30" />
          <path d="M108 158c8 4 16 4 24 0M108 188c8-4 16-4 24 0" {...soft} />
          <Star4 cx={120} cy={178} r={5} color={color} opacity={0.8} />
          <Star4 cx={64} cy={96} r={4} color={color} opacity={0.6} />
          <Star4 cx={176} cy={96} r={4} color={color} opacity={0.6} />
          <Star4 cx={64} cy={260} r={4} color={color} opacity={0.6} />
          <Star4 cx={176} cy={260} r={4} color={color} opacity={0.6} />
        </g>
      )
    default:
      return null
  }
}

interface CardArtProps {
  card: CardMeaning
  reversed?: boolean
  className?: string
}

export default function CardArt({ card, reversed = false, className }: CardArtProps) {
  const color = SUIT_COLOR[card.suit ?? 'major'] ?? GOLD
  const n = Number(card.id.slice(-2))
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const bgId = `bg-${uid}`
  const glowId = `glow-${uid}`
  const clipId = `clip-${uid}`

  const bg: Record<string, [string, string, string]> = {
    fire: ['#2a1511', '#1a0d0d', 'rgba(225,154,109,0.30)'],
    water: ['#0e1c2a', '#0a121b', 'rgba(143,188,217,0.26)'],
    air: ['#161b2c', '#0c0f19', 'rgba(194,201,234,0.24)'],
    earth: ['#161d14', '#0b100c', 'rgba(174,192,143,0.24)'],
    major: ['#1e1833', '#0d0a16', 'rgba(214,181,122,0.28)'],
  }
  const [c1, c2, glow] = bg[card.arcana === 'major' ? 'major' : card.element]

  let h = 2166136261
  for (let i = 0; i < card.id.length; i += 1) {
    h ^= card.id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const dots = Array.from({ length: 30 }).map((_, i) => {
    const x = ((h >>> (i % 24)) % 200) + 20
    const y = ((h >>> ((i * 7) % 24)) % 330) + 35
    return { x: ((x * (i + 3)) % 210) + 15, y, r: (i % 3) * 0.35 + 0.5, o: 0.18 + (i % 5) * 0.08 }
  })

  return (
    <svg
      viewBox="0 0 240 400"
      className={className}
      role="img"
      aria-label={`${card.name}${reversed ? '逆位' : '正位'}`}
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="62%" stopColor={c2} />
          <stop offset="100%" stopColor="#07060c" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="34%" r="66%">
          <stop offset="0%" stopColor={glow} />
          <stop offset="70%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="240" height="400" rx="12" />
        </clipPath>
      </defs>

      <rect width="240" height="400" rx="12" fill={`url(#${bgId})`} />
      <rect width="240" height="400" rx="12" fill={`url(#${glowId})`} />
      <g clipPath={`url(#${clipId})`}>
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={GOLD_SOFT} opacity={d.o} />
        ))}
        <g transform={reversed ? 'rotate(180 120 200)' : undefined}>
          <circle cx="120" cy="200" r="88" stroke={color} strokeOpacity="0.18" fill="none" />
          <circle cx="120" cy="200" r="82" stroke={color} strokeOpacity="0.08" fill="none" strokeDasharray="1 5" />
          {card.arcana === 'major' ? <MajorArt n={n} color={color} /> : <MinorArt card={card} color={color} />}
        </g>

        {/* 顶部编号 */}
        <g fill={color} opacity="0.92">
          <text
            x="120"
            y="46"
            textAnchor="middle"
            fontFamily="Cormorant Garamond, Noto Serif SC, serif"
            fontSize="17"
            letterSpacing="3"
          >
            {card.arcana === 'major' ? roman(n) : card.rank}
          </text>
          <path d="M92 56h56" stroke={color} strokeOpacity="0.4" strokeWidth="0.7" />
        </g>

        {/* 底部牌名 */}
        <g>
          <path d="M74 328h92" stroke={color} strokeOpacity="0.3" strokeWidth="0.7" />
          <text
            x="120"
            y="352"
            textAnchor="middle"
            fill={GOLD_SOFT}
            fontFamily="Noto Serif SC, Songti SC, serif"
            fontSize="17"
            letterSpacing="3"
          >
            {card.name}
          </text>
          <text
            x="120"
            y="368"
            textAnchor="middle"
            fill={color}
            opacity="0.62"
            fontFamily="Cormorant Garamond, serif"
            fontSize="7.5"
            letterSpacing="2.2"
          >
            {card.nameEn.toUpperCase()}
          </text>
        </g>

        {/* 角饰 */}
        {[
          [24, 24],
          [216, 24],
          [24, 376],
          [216, 376],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`} stroke={color} strokeOpacity="0.55" fill="none">
            <path d="M-6 0h12M0 -6v12" strokeWidth="0.8" />
            <circle r="1.4" fill={color} stroke="none" />
          </g>
        ))}

        <rect
          x="7"
          y="7"
          width="226"
          height="386"
          rx="9"
          fill="none"
          stroke={GOLD}
          strokeOpacity="0.42"
          strokeWidth="0.9"
        />
        <rect
          x="12"
          y="12"
          width="216"
          height="376"
          rx="6"
          fill="none"
          stroke={GOLD}
          strokeOpacity="0.16"
          strokeWidth="0.6"
        />
      </g>
    </svg>
  )
}

function roman(n: number): string {
  const map = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']
  return map[n] ?? String(n)
}
