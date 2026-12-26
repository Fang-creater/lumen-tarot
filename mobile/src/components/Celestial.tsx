import type { TopicId } from '../../../src/data/spreads'

export function MoonMark() {
  return (
    <svg viewBox="0 0 36 36" width="34" height="34" fill="currentColor" aria-hidden="true">
      <path d="M17 3A15.5 15.5 0 1 0 33 22C24 34 2 20 17 3Z" />
      <path d="M23 4Q24 13 31 14Q24 15 23 24Q22 15 15 14Q22 13 23 4M31 2l.8 3 2.7 1-2.7 1-.8 3-.8-3-2.7-1 2.7-1Z" />
      <circle cx="17" cy="20" r="1.1"/>
    </svg>
  )
}

export function Orbit() {
  return (
    <svg className="daily-orbit" viewBox="-172 -134 344 268" aria-hidden="true" fill="none">
      <g stroke="currentColor" strokeWidth=".65">
        <circle r="124" opacity=".42" />
        <circle r="117" opacity=".52" strokeDasharray="1 5"/>
        <circle r="100" opacity=".3" />
        <ellipse rx="160" ry="52" transform="rotate(-21)" opacity=".62" />
      </g>
      {[[117,-42,5],[-117,42,4],[91,84,3],[-94,-81,3],[99,-73,1.6],[-141,6,1.5],[89,45,1.7]].map(([x,y,r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="currentColor"/>
      ))}
      {[[-100,-28,1],[97,19,.85],[-77,72,.55],[144,-65,.55],[-46,-113,.6],[70,-95,.5]].map(([x,y,s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path className="orbit-spark" d="M0-13 Q1-1 9 0Q1 1 0 13Q-1 1-9 0Q-1-1 0-13" fill="currentColor"/>
        </g>
      ))}
    </svg>
  )
}

const symbols = {
  love: <>
    <path d="M24 39C16 33 6 25 6 17C6 7 18 5 24 15C30 5 42 7 42 17C42 25 32 33 24 39Z" fill="currentColor" fillOpacity=".09" />
    <path d="M9 32C-4 32 10 22 12 21M9 32C24 32 58 13 40 13M11 19Q9 14 14 13"/>
    <path d="M32 3V9M29 6H35M36 31V39M32 35H40"/>
  </>,
  path: <>
    <circle cx="24" cy="24" r="17"/>
    <circle cx="24" cy="24" r="13" strokeDasharray="1 4" opacity=".55"/>
    <path d="M24 2V11M24 37V46M2 24H11M37 24H46M34 13L28 28 14 35 20 20Z"/>
    <path d="M34 13L28 28 20 20Z" fill="currentColor" />
  </>,
  self: <>
    <path d="M24 37Q9 26 24 10Q39 26 24 37ZM18 21Q14 17 8 17Q8 32 24 37Q40 32 40 17Q34 17 30 21"/>
    <path d="M9 25L3 24Q8 40 24 37Q40 40 45 24L39 25M16 40Q24 44 32 40"/>
    <path d="M24 1V7M21 4H27M8 10L11 13M40 10L37 13"/>
  </>,
  social: <>
    <circle cx="17" cy="23" r="12"/><circle cx="31" cy="23" r="12"/>
    <path d="M24 13Q14 23 24 33Q34 23 24 13" fill="currentColor" fillOpacity=".3" />
    <path d="M24 1V9M20 5H28M24 38V44M21 41H27"/>
    <path strokeDasharray="1 4" d="M6 12Q20-1 42 12M6 35Q25 49 42 35" opacity=".7"/>
  </>,
}

export function TopicSymbol({ topic }: { topic: TopicId }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" strokeLinecap="round">
      {symbols[topic]}
    </svg>
  )
}
