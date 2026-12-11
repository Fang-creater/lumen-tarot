import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Check, RotateCcw, Sparkles, Wind, Wand2 } from 'lucide-react'
import type { CardMeaning } from '../../../src/types/card'
import type { Spread, TopicId } from '../../../src/data/spreads'
import { SPREADS, TOPICS } from '../../../src/data/spreads'
import type { AiSettings } from '../../../src/lib/llm'
import { checkSafety, CRISIS_RESOURCES } from '../../../src/lib/safety'
import { drawSpread, TIME_LABEL } from '../../../src/lib/draw'
import type { DrawResult } from '../../../src/lib/draw'
import { buildReading } from '../../../src/lib/reading'
import { addReading, newId } from '../../../src/lib/storage'
import { ScreenHeader } from '../components/Chrome'
import TarotCard, { CardBack } from '../../../src/components/TarotCard'
import ResultScreen from './ResultScreen'

type Step = 'ask' | 'spread' | 'draw' | 'result'

const MOODS = ['有点焦虑', '疲惫', '期待又害怕', '平静', '说不清']
const FAN_SIZE = 16

function fanIndices() {
  return Array.from({ length: FAN_SIZE }, (_, i) => i)
}

export default function DrawFlow({
  deck,
  ai,
  initialTopic,
  onBack,
  onHome,
  onOpenSettings,
  onSaved,
}: {
  deck: CardMeaning[]
  ai: AiSettings
  initialTopic?: TopicId
  onBack: () => void
  onHome: () => void
  onOpenSettings: () => void
  onSaved: () => void
}) {
  const [step, setStep] = useState<Step>('ask')
  const [topic, setTopic] = useState<TopicId>(initialTopic ?? 'love')
  const [question, setQuestion] = useState('')
  const [anchor, setAnchor] = useState('')
  const [mood, setMood] = useState('')
  const [spreadId, setSpreadId] = useState('three')
  const [spreadTouched, setSpreadTouched] = useState(false)
  const [drawResult, setDrawResult] = useState<DrawResult | null>(null)
  const [picked, setPicked] = useState<number[]>([])
  const [flipped, setFlipped] = useState(0)
  const [savedId, setSavedId] = useState<string | null>(null)

  const spread = SPREADS.find((s) => s.id === spreadId) ?? SPREADS[1]
  const safety = checkSafety(`${question} ${anchor}`)
  const crisis = safety?.kind === 'crisis' ? safety : null
  const [footerRoot, setFooterRoot] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setFooterRoot(document.getElementById('m-footer-root'))
  }, [])

  useEffect(() => {
    if (spreadTouched) return
    const next = topic === 'love' ? 'bridge' : topic === 'path' ? 'fork' : topic === 'self' ? 'moon' : 'three'
    setSpreadId(next)
  }, [topic, spreadTouched])

  useEffect(() => {
    document.querySelector('.m-content')?.scrollTo({ top: 0, behavior: 'auto' })
  }, [step])

  useEffect(() => {
    if (picked.length !== spread.count) {
      setFlipped(0)
      return
    }
    const timers = spread.positions.map((_, i) => window.setTimeout(() => setFlipped(i + 1), 220 * i + 100))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [picked.length, spread.count, spread.positions])

  const beginDraw = () => {
    const result = drawSpread(spread, deck, { question })
    setDrawResult(result)
    setPicked([])
    setFlipped(0)
    setStep('draw')
  }

  const pickCard = (index: number) => {
    setPicked((prev) => {
      if (prev.includes(index)) return prev.filter((i) => i !== index)
      if (prev.length >= spread.count) return prev
      return [...prev, index]
    })
  }

  const autoPick = () => {
    const pool = fanIndices()
    const chosen: number[] = []
    for (let i = 0; i < spread.count; i += 1) {
      const idx = Math.floor(Math.random() * pool.length)
      chosen.push(pool.splice(idx, 1)[0])
    }
    setPicked(chosen)
  }

  const openReading = () => {
    if (!drawResult) return
    const cards = drawResult.cards.map((dc) => ({
      positionKey: dc.positionKey,
      card: deck.find((c) => c.id === dc.cardId) ?? deck[0],
      orientation: dc.orientation,
    }))
    const reading = buildReading({
      question,
      anchor: anchor.trim() || undefined,
      mood: mood || undefined,
      topic,
      spread,
      cards,
      seed: drawResult.seed,
      timeFactor: drawResult.timeFactor,
    })
    const id = newId()
    setSavedId(id)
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
      reading,
      chat: [],
    })
    onSaved()
    setStep('result')
  }

  const goBack = () => {
    if (step === 'ask') return onBack()
    if (step === 'spread') return setStep('ask')
    if (step === 'draw') return setStep('spread')
    return onHome()
  }

  if (step === 'result' && drawResult) {
    const cards = drawResult.cards.map((dc) => ({
      positionKey: dc.positionKey,
      card: deck.find((c) => c.id === dc.cardId) ?? deck[0],
      orientation: dc.orientation,
    }))
    const reading = buildReading({
      question,
      anchor: anchor.trim() || undefined,
      mood: mood || undefined,
      topic,
      spread,
      cards,
      seed: drawResult.seed,
      timeFactor: drawResult.timeFactor,
    })
    return (
      <ResultScreen
        reading={reading}
        spread={spread}
        question={question}
        anchor={anchor}
        mood={mood}
        timeFactor={drawResult.timeFactor}
        ai={ai}
        savedId={savedId}
        onHome={onHome}
        onAgain={() => {
          setStep('ask')
          setQuestion('')
          setAnchor('')
          setMood('')
          setDrawResult(null)
          setPicked([])
          setFlipped(0)
          setSavedId(null)
        }}
        onOpenSettings={onOpenSettings}
        onSaved={onSaved}
      />
    )
  }

  const stepLabel = { ask: '01 / 04', spread: '02 / 04', draw: '03 / 04', result: '04 / 04' }[step]

  return (
    <div className="m-page-immersive">
      <ScreenHeader
        eyebrow={`STEP ${stepLabel}`}
        title={step === 'ask' ? '写下心事' : step === 'spread' ? '选择牌阵' : '抽牌'}
        onBack={goBack}
        right={
          <div className="flex gap-1.5">
            {['ask', 'spread', 'draw'].map((s) => (
              <span
                key={s}
                className={`h-1.5 rounded-full transition-all ${
                  step === s ? 'w-5 bg-gold' : ['ask', 'spread', 'draw'].indexOf(s) < ['ask', 'spread', 'draw'].indexOf(step) ? 'w-1.5 bg-gold/45' : 'w-1.5 bg-white/15'
                }`}
              />
            ))}
          </div>
        }
      />

      {step === 'ask' && (
        <div className="m-fade-slide m-step-scroll px-5 pt-1">
          <p className="m-sub">问题越具体，牌面越容易回扣。避免「我的未来会怎样」，试着写成「这周我要不要主动约他见一面」。</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {TOPICS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTopic(item.id)}
                className={`chip !text-[0.72rem] ${topic === item.id ? 'chip-on' : ''}`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="m-card mt-4 p-4">
            <div className="flex items-baseline justify-between">
              <label htmlFor="m-question" className="text-[0.62rem] tracking-[0.18em] text-gold/70 uppercase">
                你的问题
              </label>
              <span className="text-[0.6rem] text-muted/55">{question.length} / 200</span>
            </div>
            <textarea
              id="m-question"
              value={question}
              maxLength={200}
              onChange={(e) => setQuestion(e.target.value)}
              rows={4}
              placeholder={TOPICS.find((t) => t.id === topic)?.examples[0] ?? '写下你此刻真正想问的那句话…'}
              className="input-ink mt-2 min-h-[7.5rem] !text-[0.86rem]"
            />

            <div className="mt-3">
              <p className="text-[0.62rem] text-muted/65">点一句换成自己的：</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(TOPICS.find((t) => t.id === topic)?.examples ?? []).map((ex) => (
                  <button key={ex} type="button" onClick={() => setQuestion(ex)} className="chip !text-[0.68rem]">
                    {ex.length > 22 ? `${ex.slice(0, 22)}…` : ex}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="m-card mt-3 p-4">
            <label htmlFor="m-anchor" className="text-[0.62rem] tracking-[0.18em] text-gold/70 uppercase">
              最近发生了什么 <span className="normal-case tracking-normal text-muted/55">（选填）</span>
            </label>
            <input
              id="m-anchor"
              value={anchor}
              maxLength={120}
              onChange={(e) => setAnchor(e.target.value)}
              placeholder="例：他三天没回我消息，但我看到他发了朋友圈"
              className="input-ink mt-2 !py-2.5 !text-[0.8rem]"
            />
            <p className="mt-4 text-[0.62rem] tracking-[0.18em] text-gold/70 uppercase">此刻的心情</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {MOODS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setMood(mood === item ? '' : item)}
                  className={`chip !text-[0.68rem] ${mood === item ? 'chip-on' : ''}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {safety?.kind === 'redflag' && (
            <div className="mt-3 rounded-xl border border-rose/25 bg-rose/[0.05] p-4">
              <p className="text-[0.74rem] leading-[1.85] text-mist/75">
                你提到的情况涉及{safety.labels.join('、')}。塔罗不能替代专业帮助，如果涉及人身安全或健康，请优先联系可信任的人、学校心理中心或相关机构。
              </p>
            </div>
          )}

          {crisis && (
            <div className="mt-3 rounded-xl border border-rose/30 bg-rose/[0.06] p-4">
              <p className="text-[0.8rem] tracking-[0.1em] text-rose">我们先把牌收起来</p>
              <p className="mt-2 text-[0.78rem] leading-[1.9] text-mist/78">
                你写下的内容让这次抽牌需要先停一停。占卜不适合处理这样的时刻，你值得被真实的人接住。请联系下面任意一个渠道，或告诉一个你信任的人。
              </p>
              <div className="mt-3 space-y-2">
                {CRISIS_RESOURCES.map((r) => (
                  <a key={r.name} href={r.href} className="flex items-center justify-between rounded-lg border border-white/8 px-3 py-2.5">
                    <span className="text-[0.76rem] text-mist/80">{r.name}</span>
                    <span className="text-[0.72rem] text-rose/85">{r.detail}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {step === 'spread' && (
        <div className="m-fade-slide m-step-scroll px-5 pt-1">
          <p className="m-sub">牌阵不是越多越好。选一个和你的问题形状相近的，解读会更集中。</p>
          <div className="mt-4 space-y-2.5">
            {SPREADS.map((s) => {
              const active = s.id === spreadId
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSpreadId(s.id)
                    setSpreadTouched(true)
                  }}
                  className={`m-card w-full p-4 text-left transition-colors ${active ? 'border-gold/55 bg-gold/[0.04]' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="serif text-[0.98rem] text-mist">{s.name}</span>
                        <span className="font-display text-[0.54rem] tracking-[0.25em] text-gold/50 uppercase">{s.en}</span>
                      </div>
                      <p className="mt-1 text-[0.68rem] text-gold/65">{s.tagline}</p>
                    </div>
                    <span className="flex items-center gap-1 text-[0.62rem] text-muted/60">
                      {active && <Check className="h-3.5 w-3.5 text-gold" />}
                      {s.count} 张
                    </span>
                  </div>
                  <p className="mt-2 text-[0.72rem] leading-[1.75] text-muted">{s.description}</p>
                  <div className="mt-3 flex items-end gap-1">
                    {s.positions.map((p, i) => (
                      <span key={p.key} className="flex flex-col items-center gap-1">
                        <span
                          className={`block w-4 rounded-[2px] border ${active ? 'border-gold/45 bg-gold/10' : 'border-white/12'}`}
                          style={{ height: `${22 - (i % 2) * 4}px` }}
                        />
                        <span className="text-[0.5rem] text-muted/55">{p.label}</span>
                      </span>
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {step === 'draw' && drawResult && (
        <DrawStep
          deck={deck}
          spread={spread}
          drawResult={drawResult}
          picked={picked}
          flipped={flipped}
          onPick={pickCard}
          onAuto={autoPick}
          onOpen={openReading}
          onReveal={() => setFlipped(spread.count)}
        />
      )}

      {step === 'ask' && !crisis && footerRoot &&
        createPortal(
          <div className="m-step-footer">
            <div className="m-step-footer-inner">
              <button
                type="button"
                disabled={question.trim().length < 4}
                onClick={() => setStep('spread')}
                className="btn-gold w-full !py-3.5"
              >
                下一步 · 选牌阵 <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>,
          footerRoot,
        )}

      {step === 'spread' && footerRoot &&
        createPortal(
          <div className="m-step-footer">
            <div className="m-step-footer-inner">
              <button type="button" onClick={beginDraw} className="btn-gold w-full !py-3.5">
                洗牌 · 抽 {spread.count} 张 <Sparkles className="h-4 w-4" />
              </button>
            </div>
          </div>,
          footerRoot,
        )}
    </div>
  )
}

function DrawStep({
  deck,
  spread,
  drawResult,
  picked,
  flipped,
  onPick,
  onAuto,
  onOpen,
  onReveal,
}: {
  deck: CardMeaning[]
  spread: Spread
  drawResult: DrawResult
  picked: number[]
  flipped: number
  onPick: (i: number) => void
  onAuto: () => void
  onOpen: () => void
  onReveal: () => void
}) {
  const complete = picked.length === spread.count
  const allFlipped = flipped >= spread.count

  return (
    <div className="m-fade-slide px-5 pt-1">
      <p className="m-sub">
        {complete ? '深呼吸一次，然后翻开它们。逆位不代表坏运气，只是另一种表达。' : `凭第一感觉点选 ${spread.count} 张，也可以让牌替你选。`}
      </p>
      <div className="mt-2 flex items-center justify-center gap-2 text-[0.62rem] tracking-[0.16em] text-gold/60">
        <span>{TIME_LABEL[drawResult.timeFactor]}</span>
        <span className="h-2.5 w-px bg-white/12" />
        <span>已选 {picked.length} / {spread.count}</span>
      </div>

      {!complete && (
        <>
          <div className="mt-4 grid grid-cols-4 gap-2.5">
            {fanIndices().map((i) => {
              const pickedIndex = picked.indexOf(i)
              const isPicked = pickedIndex >= 0
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onPick(i)}
                  aria-label={`第 ${i + 1} 张牌${isPicked ? '，已选中' : ''}`}
                  aria-pressed={isPicked}
                  className={`relative block w-full overflow-hidden rounded-[5px] border transition-all ${
                    isPicked
                      ? 'border-gold/85 shadow-[0_0_0_2px_rgba(214,181,122,0.22),0_10px_24px_-12px_rgba(214,181,122,0.5)] -translate-y-1'
                      : 'border-white/12'
                  }`}
                  style={{ aspectRatio: '5 / 8.2' }}
                >
                  <CardBack />
                  {isPicked && (
                    <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-gold text-[0.55rem] font-medium text-ink">
                      {pickedIndex + 1}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button type="button" onClick={onAuto} className="btn-ghost !py-2 !text-[0.72rem]">
              <Wand2 className="h-3.5 w-3.5" /> 让牌替我选
            </button>
            <span className="chip !cursor-default !text-[0.66rem] text-muted">
              <Wind className="h-3 w-3" /> 凭第一感觉
            </span>
          </div>
        </>
      )}

      {complete && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {spread.positions.map((pos, i) => {
              const dc = drawResult.cards[i]
              const card = deck.find((c) => c.id === dc.cardId) ?? deck[0]
              return (
                <div key={pos.key} className="w-full">
                  <TarotCard
                    card={card}
                    reversed={dc.orientation === 'reversed'}
                    faceDown={i >= flipped}
                    label={pos.label}
                    delay={i * 80}
                    className="w-full"
                  />
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2">
            {!allFlipped ? (
              <button type="button" onClick={onReveal} className="btn-gold w-full !py-3">
                翻开牌面 <Sparkles className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button type="button" onClick={onOpen} className="btn-gold flex-1 !py-3">
                  阅读这次解读 <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="m-icon-btn shrink-0"
                  aria-label="重新开始"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </>
      )}

      {complete && allFlipped && (
        <p className="mt-4 text-center text-[0.62rem] leading-[1.8] text-muted/45">
          这组牌已经保存在本机，稍后可以在「记录」里回看。
        </p>
      )}
    </div>
  )
}
