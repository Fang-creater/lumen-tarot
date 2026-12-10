import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, RotateCcw, Sparkles, Wind, Wand2, ShieldAlert, Phone } from 'lucide-react'
import type { CardMeaning } from '../types/card'
import type { Spread, TopicId } from '../data/spreads'
import { SPREADS, TOPICS } from '../data/spreads'
import type { AiSettings } from '../lib/llm'
import { checkSafety, CRISIS_RESOURCES } from '../lib/safety'
import type { DrawResult } from '../lib/draw'
import { drawSpread, TIME_LABEL } from '../lib/draw'
import { buildReading } from '../lib/reading'
import type { Reading } from '../lib/reading'
import { buildReadingPrompt } from '../lib/prompts'
import { streamChat } from '../lib/llm'
import type { ChatMessage } from '../lib/llm'
import { addReading, newId, updateReading } from '../lib/storage'
import TarotCard from './TarotCard'
import ResultView from './ResultView'

interface ReadingFlowProps {
  deck: CardMeaning[]
  ai: AiSettings
  initialTopic?: TopicId
  onOpenSettings: () => void
  onHome: () => void
  onSaved: () => void
}

type Step = 'ask' | 'spread' | 'draw' | 'result'

const MOODS = ['有点焦虑', '疲惫', '期待又害怕', '平静', '说不清']

const STEP_META: { id: Step; index: string; label: string }[] = [
  { id: 'ask', index: '01', label: '写下心事' },
  { id: 'spread', index: '02', label: '选择牌阵' },
  { id: 'draw', index: '03', label: '抽牌' },
  { id: 'result', index: '04', label: '解读' },
]

export default function ReadingFlow({ deck, ai, initialTopic, onOpenSettings, onHome, onSaved }: ReadingFlowProps) {
  const [step, setStep] = useState<Step>('ask')
  const [topic, setTopic] = useState<TopicId>(initialTopic ?? 'love')
  const [question, setQuestion] = useState('')
  const [anchor, setAnchor] = useState('')
  const [mood, setMood] = useState('')
  const [spreadId, setSpreadId] = useState('three')
  const [spreadTouched, setSpreadTouched] = useState(false)
  const [drawResult, setDrawResult] = useState<DrawResult | null>(null)
  const [shuffling, setShuffling] = useState(false)
  const [picked, setPicked] = useState<number[]>([])
  const [flipped, setFlipped] = useState<number>(0)
  const [reading, setReading] = useState<Reading | null>(null)
  const [aiText, setAiText] = useState('')
  const [aiState, setAiState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [aiError, setAiError] = useState('')
  const savedId = useRef<string | null>(null)
  const crisisRef = useRef<HTMLDivElement | null>(null)

  const spread = SPREADS.find((s) => s.id === spreadId) ?? SPREADS[1]
  const questionText = `${question} ${anchor}`.trim()
  const safety = useMemo(() => checkSafety(questionText), [questionText])
  const crisis = safety?.kind === 'crisis' ? safety : null

  useEffect(() => {
    if (crisis) {
      crisisRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [Boolean(crisis)])

  useEffect(() => {
    if (!spreadTouched) {
      const recommended = topic === 'love' ? 'bridge' : topic === 'path' ? 'fork' : topic === 'self' ? 'moon' : 'three'
      setSpreadId(recommended)
    }
  }, [topic, spreadTouched])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  const reset = (keepTopic = true) => {
    setStep('ask')
    setDrawResult(null)
    setPicked([])
    setFlipped(0)
    setReading(null)
    setAiText('')
    setAiState('idle')
    setAiError('')
    savedId.current = null
    if (!keepTopic) setTopic('love')
  }

  const goSpread = () => {
    if (question.trim().length < 4) return
    setStep('spread')
  }

  const beginShuffle = () => {
    setShuffling(true)
    const result = drawSpread(spread, deck, { question })
    window.setTimeout(() => {
      setDrawResult(result)
      setShuffling(false)
      setPicked([])
      setFlipped(0)
      setStep('draw')
    }, 1600)
  }

  const pickCard = (i: number) => {
    if (!drawResult) return
    setPicked((prev) => {
      if (prev.includes(i)) return prev.filter((x) => x !== i)
      if (prev.length >= spread.count) return prev
      return [...prev, i]
    })
  }

  const autoPick = () => {
    if (!drawResult || FAN_SIZE < spread.count) return
    const pool = fanIndices()
    const chosen: number[] = []
    for (let i = 0; i < spread.count; i += 1) {
      const idx = Math.floor(Math.random() * pool.length)
      chosen.push(pool.splice(idx, 1)[0])
    }
    setPicked(chosen)
  }

  useEffect(() => {
    if (picked.length !== spread.count) {
      setFlipped(0)
      return
    }
    const timers = spread.positions.map((_, i) =>
      window.setTimeout(() => setFlipped(i + 1), 260 * i + 120),
    )
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [picked.length, spread.count, spread.positions])

  const openReading = () => {
    if (!drawResult) return
    const cards = drawResult.cards.map((dc) => ({
      positionKey: dc.positionKey,
      card: deck.find((c) => c.id === dc.cardId) ?? deck[0],
      orientation: dc.orientation,
    }))
    const built = buildReading({
      question,
      anchor: anchor.trim() || undefined,
      mood: mood || undefined,
      topic,
      spread,
      cards,
      seed: drawResult.seed,
      timeFactor: drawResult.timeFactor,
    })
    setReading(built)
    const id = newId()
    savedId.current = id
    addReading({
      id,
      createdAt: Date.now(),
      question,
      anchor,
      mood,
      topic,
      spreadId: spread.id,
      seed: drawResult.seed,
      timeFactor: drawResult.timeFactor,
      cards: drawResult.cards.map((c) => ({ positionKey: c.positionKey, cardId: c.cardId, orientation: c.orientation })),
      reading: built,
      chat: [],
    })
    onSaved()
    setStep('result')
  }

  const runAi = async () => {
    if (!reading || !drawResult) return
    setAiState('loading')
    setAiError('')
    setAiText('')
    try {
      const messages = buildReadingPrompt(reading, {
        question,
        anchor,
        mood,
        spread,
        timeFactor: TIME_LABEL[drawResult.timeFactor],
      })
      const full = await streamChat({
        settings: ai,
        messages,
        onDelta: (delta) => setAiText((prev) => prev + delta),
        maxTokens: 2000,
      })
      setAiText(full)
      setAiState('done')
      if (savedId.current) updateReading(savedId.current, { aiText: full })
    } catch (err) {
      setAiState('error')
      setAiError(err instanceof Error ? err.message : 'AI 调用失败')
    }
  }

  const saveChat = (chat: ChatMessage[]) => {
    if (savedId.current) updateReading(savedId.current, { chat })
  }

  const stepIndex = STEP_META.findIndex((s) => s.id === step)

  return (
    <div className="relative z-10 px-5 pt-28 pb-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <Stepper current={stepIndex} onJump={(id) => { if (id === 'ask') setStep('ask'); if (id === 'spread' && question.trim().length >= 4) setStep('spread') }} />

        {step === 'ask' && (
          <div className="mx-auto mt-12 max-w-3xl fade-up">
            <div className="text-center">
              <p className="eyebrow">Step 01 / 心事</p>
              <h1 className="display mt-4 text-[1.9rem] text-mist sm:text-[2.4rem]">此刻，你想问什么？</h1>
              <p className="mx-auto mt-3 max-w-lg text-[0.84rem] leading-[1.95] text-muted">
                问题越具体，牌面越容易回扣。避免「我的未来会怎样」，试着写成「这周我要不要主动约他见一面」。
              </p>
            </div>

            <div className="mt-9 flex flex-wrap justify-center gap-2">
              {TOPICS.map((t) => (
                <button key={t.id} type="button" onClick={() => setTopic(t.id)} className={`chip ${topic === t.id ? 'chip-on' : ''}`}>
                  {t.label}
                </button>
              ))}
            </div>

            <div className="panel mt-6 p-6 md:p-8">
              <label htmlFor="question" className="flex items-baseline justify-between">
                <span className="text-[0.72rem] tracking-[0.24em] text-gold/70 uppercase">你的问题</span>
                <span className="text-[0.68rem] text-muted/60">{question.length} / 200</span>
              </label>
              <textarea
                id="question"
                value={question}
                maxLength={200}
                onChange={(e) => setQuestion(e.target.value)}
                rows={4}
                placeholder={
                  TOPICS.find((t) => t.id === topic)?.examples[0] ?? '写下你此刻真正想问的那句话…'
                }
                className="input-ink mt-3 min-h-[7.5rem]"
              />

              <div className="mt-4">
                <p className="text-[0.68rem] tracking-[0.18em] text-muted/70">不知道怎么写？点一句换成自己的：</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(TOPICS.find((t) => t.id === topic)?.examples ?? []).map((ex) => (
                    <button key={ex} type="button" onClick={() => setQuestion(ex)} className="chip !text-[0.72rem]">
                      {ex.length > 24 ? `${ex.slice(0, 24)}…` : ex}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="anchor" className="text-[0.72rem] tracking-[0.18em] text-gold/70 uppercase">
                    最近发生了什么 <span className="text-muted/50">（选填）</span>
                  </label>
                  <input
                    id="anchor"
                    value={anchor}
                    maxLength={120}
                    onChange={(e) => setAnchor(e.target.value)}
                    placeholder="例：他三天没回我消息，但我看到他发了朋友圈"
                    className="input-ink mt-2"
                  />
                </div>
                <div>
                  <p className="text-[0.72rem] tracking-[0.18em] text-gold/70 uppercase">此刻的心情</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {MOODS.map((m) => (
                      <button key={m} type="button" onClick={() => setMood(mood === m ? '' : m)} className={`chip !text-[0.72rem] ${mood === m ? 'chip-on' : ''}`}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {safety?.kind === 'redflag' && (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose/25 bg-rose/[0.05] p-4">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose" />
                  <p className="text-[0.78rem] leading-[1.85] text-mist/75">
                    你提到的情况涉及{safety.labels.join('、')}。塔罗不能替代专业帮助，如果涉及人身安全或健康，请优先联系可信任的人、学校心理中心或相关机构。
                  </p>
                </div>
              )}

              {crisis ? (
                <div ref={crisisRef} className="mt-6 rounded-xl border border-rose/30 bg-rose/[0.06] p-5">
                  <div className="flex items-center gap-2 text-rose">
                    <ShieldAlert className="h-4 w-4" />
                    <span className="text-[0.8rem] tracking-[0.14em]">我们先把牌收起来</span>
                  </div>
                  <p className="mt-3 text-[0.85rem] leading-[1.9] text-mist/80">
                    你写下的内容让这次抽牌需要先停一停。占卜不适合处理这样的时刻，
                    你值得被真实的人接住。请联系下面任意一个渠道，或告诉一个你信任的人。
                  </p>
                  <div className="mt-4 space-y-2">
                    {CRISIS_RESOURCES.map((r) => (
                      <a key={r.name} href={r.href} className="flex items-center justify-between rounded-lg border border-white/8 px-4 py-3 transition-colors hover:border-rose/40">
                        <span className="text-[0.82rem] text-mist/85">{r.name}</span>
                        <span className="flex items-center gap-2 text-[0.78rem] text-rose/90">
                          <Phone className="h-3.5 w-3.5" /> {r.detail}
                        </span>
                      </a>
                    ))}
                  </div>
                  <p className="mt-4 text-[0.75rem] leading-[1.8] text-muted">
                    如果你现在安全、只是想聊聊别的事，可以把问题改成更具体的日常困惑再继续。
                  </p>
                </div>
              ) : (
                <div className="mt-7 flex items-center justify-between gap-3">
                  <button type="button" onClick={onHome} className="btn-quiet">
                    <ArrowLeft className="h-3.5 w-3.5" /> 先不抽了
                  </button>
                  <button type="button" disabled={question.trim().length < 4} onClick={goSpread} className="btn-gold">
                    下一步 · 选牌阵 <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'spread' && (
          <div className="mt-12 fade-up">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">Step 02 / 牌阵</p>
              <h1 className="display mt-4 text-[1.9rem] text-mist sm:text-[2.4rem]">让问题决定牌阵</h1>
              <p className="mt-3 text-[0.84rem] leading-[1.95] text-muted">
                牌阵不是越多越好。选一个和你的问题形状相近的，解读会更集中。
              </p>
            </div>

            <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {SPREADS.map((s) => {
                const active = s.id === spreadId
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setSpreadId(s.id); setSpreadTouched(true) }}
                    className={`panel group relative overflow-hidden p-6 text-left transition-all duration-400 ${
                      active ? 'border-gold/60 shadow-[0_0_44px_-18px_rgba(214,181,122,0.55)]' : 'hover:border-gold/35'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="serif text-[1.05rem] tracking-[0.06em] text-mist">{s.name}</span>
                          <span className="font-display text-[0.58rem] tracking-[0.28em] text-gold/50 uppercase">{s.en}</span>
                        </div>
                        <p className="mt-1 text-[0.72rem] tracking-[0.1em] text-gold/65">{s.tagline}</p>
                      </div>
                      <span className="num flex shrink-0 items-center gap-1.5 text-[0.68rem] text-muted/60">
                        {active && (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gold text-ink">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        )}
                        {s.count} 张
                      </span>
                    </div>
                    <p className="mt-3 min-h-[2.6rem] text-[0.78rem] leading-[1.8] text-muted">{s.description}</p>
                    <SpreadDiagram spread={s} active={active} />
                  </button>
                )
              })}
            </div>

            <div className="mt-9 flex items-center justify-between gap-3">
              <button type="button" onClick={() => setStep('ask')} className="btn-quiet">
                <ArrowLeft className="h-3.5 w-3.5" /> 改问题
              </button>
              <button type="button" onClick={beginShuffle} disabled={shuffling} className="btn-gold">
                {shuffling ? '洗牌中…' : `洗牌 · 抽 ${spread.count} 张`} <Sparkles className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 'draw' && drawResult && (
          <DrawStage
            deck={deck}
            spread={spread}
            drawResult={drawResult}
            picked={picked}
            flipped={flipped}
            onPick={pickCard}
            onAuto={autoPick}
            onRevealAll={() => setFlipped(spread.count)}
            onOpen={openReading}
            onBack={() => setStep('spread')}
            onRestart={() => reset(false)}
          />
        )}

        {step === 'result' && reading && drawResult && (
          <ResultView
            reading={reading}
            spread={spread}
            question={question}
            anchor={anchor}
            mood={mood}
            timeFactor={drawResult.timeFactor}
            ai={ai}
            aiText={aiText}
            aiState={aiState}
            aiError={aiError}
            onRunAi={runAi}
            onOpenSettings={onOpenSettings}
            onRetry={() => reset(false)}
            onChatSaved={saveChat}
            onActionSaved={onSaved}
            savedId={savedId.current}
          />
        )}
      </div>
    </div>
  )
}

function Stepper({ current, onJump }: { current: number; onJump: (id: Step) => void }) {
  return (
    <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
      {STEP_META.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <div key={s.id} className="flex flex-1 items-center gap-2 last:flex-none">
            <button type="button" onClick={() => onJump(s.id)} className="group flex items-center gap-2">
              <span
                className={`num flex h-7 w-7 items-center justify-center rounded-full border text-[0.62rem] transition-colors ${
                  active
                    ? 'border-gold/70 bg-gold/15 text-gold-soft'
                    : done
                      ? 'border-gold/35 text-gold/60'
                      : 'border-white/10 text-muted/60'
                }`}
              >
                {done ? <Check className="h-3 w-3" /> : s.index}
              </span>
              <span className={`hidden text-[0.7rem] tracking-[0.14em] sm:block ${active ? 'text-mist' : 'text-muted/60'}`}>
                {s.label}
              </span>
            </button>
            {i < STEP_META.length - 1 && <span className={`h-px flex-1 ${done ? 'bg-gold/30' : 'bg-white/8'}`} />}
          </div>
        )
      })}
    </div>
  )
}

function SpreadDiagram({ spread, active }: { spread: Spread; active: boolean }) {
  return (
    <div className="mt-5 flex items-end gap-1.5">
      {spread.positions.map((p, i) => (
        <span key={p.key} className="flex flex-col items-center gap-1.5">
          <span
            className={`block h-9 w-6 rounded-[3px] border transition-colors ${
              active ? 'border-gold/50 bg-gold/10' : 'border-white/12 bg-white/[0.02]'
            }`}
            style={{ height: `${34 - (i % 2) * 6}px` }}
          />
          <span className={`text-[0.55rem] tracking-[0.06em] ${active ? 'text-gold/70' : 'text-muted/50'}`}>{p.label}</span>
        </span>
      ))}
    </div>
  )
}

const FAN_SIZE = 19

function fanIndices(): number[] {
  return Array.from({ length: FAN_SIZE }, (_, i) => i)
}

interface DrawStageProps {
  deck: CardMeaning[]
  spread: Spread
  drawResult: DrawResult
  picked: number[]
  flipped: number
  onPick: (i: number) => void
  onAuto: () => void
  onRevealAll: () => void
  onOpen: () => void
  onBack: () => void
  onRestart: () => void
}

function DrawStage({ deck, spread, drawResult, picked, flipped, onPick, onAuto, onRevealAll, onOpen, onBack, onRestart }: DrawStageProps) {
  const complete = picked.length === spread.count
  const allFlipped = flipped >= spread.count
  const pool = useMemo(() => fanIndices(), [])

  return (
    <div className="mt-10 fade-up">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Step 03 / 抽牌</p>
        <h1 className="display mt-4 text-[1.9rem] text-mist sm:text-[2.2rem]">
          {complete ? '牌已经选好了' : '先从牌堆里挑出你的牌'}
        </h1>
        <p className="mt-3 text-[0.84rem] leading-[1.95] text-muted">
          {complete
            ? '深呼吸一次，然后翻开它们。逆位不代表坏运气，它只是另一种表达。'
            : `凭第一感觉点选 ${spread.count} 张。选好后可以翻开；也可以让牌替你选。`}
        </p>
        <p className="mt-2 font-display text-[0.62rem] tracking-[0.24em] text-gold/50">
          {TIME_LABEL[drawResult.timeFactor]}
        </p>
      </div>

      {!complete && (
        <div className="relative mt-8 flex min-h-[17rem] flex-col items-center justify-between py-3">
          <div className="pointer-events-none absolute bottom-4 h-64 w-[42rem] max-w-none rounded-[50%] bg-[radial-gradient(ellipse,rgba(214,181,122,0.10),transparent_65%)]" />
          <div className="flex items-center gap-2.5 text-[0.68rem] tracking-[0.24em] text-muted/60">
            <span className="breathe h-1.5 w-1.5 rounded-full bg-gold/70" />
            深呼吸 · 凭第一感觉
          </div>
          <div className="flex items-end justify-center px-2">
            {pool.map((i) => {
              const offset = i - (pool.length - 1) / 2
              const rotate = offset * 1.7
              const lift = Math.abs(offset) * 4.2
              const isPicked = picked.includes(i)
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onPick(i)}
                  aria-label={`第 ${i + 1} 张牌`}
                  className={`group relative origin-bottom transition-all duration-500 hover:!-translate-y-4 ${
                    i === 0 ? '' : '-ml-[1.15rem] sm:-ml-[1.85rem]'
                  } w-[2.2rem] sm:w-[3.4rem]`}
                  style={{
                    transform: `translateY(${isPicked ? -30 - lift : -lift}px) rotate(${rotate}deg)`,
                    zIndex: isPicked ? 40 : i,
                  }}
                >
                  <span
                    className={`card-back block aspect-[5/8.2] w-full transition-shadow ${
                      isPicked ? 'shadow-[0_0_0_2px_rgba(214,181,122,0.9),0_18px_30px_-12px_rgba(0,0,0,0.9)]' : ''
                    }`}
                  />
                </button>
              )
            })}
          </div>
        </div>
      )}

      {complete && (
        <div className="mt-9 flex flex-wrap items-end justify-center gap-4 sm:gap-7">
          {spread.positions.map((pos, i) => {
            const dc = drawResult.cards[i]
            const card = deck.find((c) => c.id === dc.cardId) ?? deck[0]
            return (
              <TarotCard
                key={pos.key}
                card={card}
                reversed={dc.orientation === 'reversed'}
                faceDown={i >= flipped}
                label={pos.label}
                delay={i * 80}
                className="w-[6.6rem] sm:w-[8.2rem]"
              />
            )
          })}
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={onBack} className="btn-quiet">
          <ArrowLeft className="h-3.5 w-3.5" /> 换牌阵
        </button>

        {!complete && (
          <>
            <button type="button" onClick={onAuto} className="btn-ghost">
              <Wand2 className="h-4 w-4" /> 让牌替我选
            </button>
            <span className="chip !cursor-default text-muted">
              <Wind className="h-3 w-3" /> 已选 {picked.length} / {spread.count}
            </span>
          </>
        )}

        {complete && !allFlipped && (
          <button type="button" onClick={onRevealAll} className="btn-gold">
            翻开牌面 <Sparkles className="h-4 w-4" />
          </button>
        )}

        {complete && allFlipped && (
          <>
            <button type="button" onClick={onOpen} className="btn-gold">
              阅读这次解读 <ArrowRight className="h-4 w-4" />
            </button>
            <button type="button" onClick={onRestart} className="btn-quiet" title="重新开始">
              <RotateCcw className="h-3.5 w-3.5" /> 重来
            </button>
          </>
        )}
      </div>
    </div>
  )
}


