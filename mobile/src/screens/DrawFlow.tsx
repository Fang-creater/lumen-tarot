import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Check, ChevronRight, Shuffle, Sparkles, Wand2 } from 'lucide-react'
import type { CardMeaning } from '../../../src/types/card'
import { SPREADS, TOPICS, type Spread, type TopicId } from '../../../src/data/spreads'
import type { AiSettings } from '../../../src/lib/llm'
import { checkSafety, CRISIS_RESOURCES } from '../../../src/lib/safety'
import { drawSpread } from '../../../src/lib/draw'
import { buildReading, type ReadingCard } from '../../../src/lib/reading'
import { addReading, loadHistory, newId, type SavedReading } from '../../../src/lib/storage'
import CardArt from '../../../src/components/CardArt'
import { ScreenHeader } from '../components/Chrome'
import CardSheet from '../components/CardSheet'
import ResultScreen from './ResultScreen'

type Step = 'ask' | 'spread' | 'draw' | 'result'
const MOODS = ['有点焦虑', '疲惫', '期待又害怕', '平静', '说不清']
const slots = Array.from({ length: 16 }, (_, i) => i)
const suggested = { love: 'bridge', path: 'fork', self: 'moon', social: 'three' }
const prompts = {
  love: ['这周我要不要主动约他见一面？', '怎样表达我对这段关系的期待？', '我还放不下上一段感情，能从哪里开始？'],
  path: ['考研和工作，我该怎么权衡？', '我想换专业，第一步可以做什么？', '面对两份工作，我最看重什么？'],
  self: ['怎样找回自己的生活节奏？', '我该怎么面对和同龄人的差距？', '总是在意别人的看法，我能做些什么？'],
  social: ['如何跟朋友说清楚我的界限？', '我和室友有分歧，该怎么开口？', '如何回应父母对我的期待？'],
}

function SpreadMark({ spread }: { spread: Spread }) {
  const layouts: Record<string, number[][]> = {
    single: [[28, 24, 0]],
    three: [[10, 24, 0], [28, 24, 0], [46, 24, 0]],
    bridge: [[10, 30, -11], [28, 14, 0], [46, 30, 11]],
    fork: [[10, 13, 0], [46, 13, 0], [10, 36, 0], [46, 36, 0], [28, 24, 0]],
    moon: [[10, 24, -15], [28, 12, 0], [46, 24, 15], [28, 36, 0]],
  }
  return (
    <svg width="58" viewBox="0 0 56 48" aria-hidden="true">
      {layouts[spread.id].map(([x,y,angle],i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
          <rect x="-6.5" y="-10" width="13" height="20" rx="2" fill="currentColor" fillOpacity=".1" stroke="currentColor"/>
          <path d="M0-5 1-1 4 0 1 1 0 5-1 1-4 0-1-1Z" fill="currentColor"/>
        </g>
      ))}
    </svg>
  )
}

export default function DrawFlow({
  deck, ai, initialTopic, onBack, onHome, onOpenSettings, onSaved,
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
  const [spreadId, setSpreadId] = useState<string | null>(null)
  const [picked, setPicked] = useState<number[]>([])
  const [record, setRecord] = useState<SavedReading | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [selected, setSelected] = useState<ReadingCard | null>(null)
  const [flipped, setFlipped] = useState(0)
  const spread = SPREADS.find(s => s.id === (spreadId ?? suggested[topic])) ?? SPREADS[1]
  const safety = checkSafety(`${question} ${anchor}`)
  const crisis = safety?.kind === 'crisis' ? safety : null
  const footer = document.getElementById('m-footer-root')

  useEffect(() => {
    document.querySelector('.m-content')?.scrollTo({ top: 0, behavior: 'auto' })
  }, [step, record])

  useEffect(() => {
    if (!record || step !== 'draw') return
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers = record.cards.map((_, i) => window.setTimeout(() => setFlipped(i + 1), instant ? 0 : 160 + i * 200))
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [step, record])

  function goBack() {
    if (step === 'ask' || step === 'result') return onBack()
    if (step === 'spread') return setStep('ask')
    setRecord(null)
    setFlipped(0)
    setPicked([])
    setStep('spread')
  }

  useEffect(() => {
    function back(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) goBack()
    }
    window.addEventListener('keydown', back)
    return () => window.removeEventListener('keydown', back)
  }, [step, onBack])

  function pick(indices: number[]) {
    if (record) return
    setPicked(indices)
    if (indices.length !== spread.count) return

    // Include the chosen slots in the random seed. Keep the existing spread weights and replay data.
    const result = drawSpread(spread, deck, { question: JSON.stringify([question, indices]) })
    const cards = result.cards.map(dc => ({
      ...dc,
      card: deck.find(c => c.id === dc.cardId) ?? deck[0],
    }))
    const reading = buildReading({
      question: question.trim(), anchor: anchor.trim() || undefined, mood: mood || undefined,
      topic, spread, cards, seed: result.seed, timeFactor: result.timeFactor,
    })
    const entry: SavedReading = {
      ...result, id: newId(), createdAt: Date.now(), question: question.trim(),
      anchor: anchor.trim(), mood, topic, reading, chat: [],
    }
    addReading(entry)
    setSavedId(loadHistory().some(item => item.id === entry.id) ? entry.id : null)
    setRecord(entry)
    onSaved()
  }

  function autoPick() {
    const pool = slots.filter(i => !picked.includes(i))
    const chosen = [...picked]
    while (chosen.length < spread.count) {
      chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
    }
    pick(chosen)
  }

  if (step === 'result' && record) {
    return (
      <ResultScreen
        reading={record.reading} spread={spread} question={record.question}
        anchor={anchor} mood={mood} timeFactor={record.timeFactor} ai={ai} savedId={savedId}
        onHome={onHome} onBack={onBack}
        onAgain={() => {
          setStep('ask')
          setQuestion('')
          setAnchor('')
          setMood('')
          setRecord(null)
          setPicked([])
          setFlipped(0)
          setSavedId(null)
          setSpreadId(null)
        }}
        onOpenSettings={onOpenSettings} onSaved={onSaved}
      />
    )
  }

  const current = step === 'ask' ? 1 : step === 'spread' ? 2 : 3
  const allFlipped = flipped >= spread.count
  return (
    <div className="m-page-immersive flow">
      <ScreenHeader
        eyebrow={`STEP 0${current} / 03`}
        title={step === 'ask' ? '写下心事' : step === 'spread' ? '选择牌阵' : record ? spread.name : '抽牌'}
        onBack={goBack}
        right={<div className="step-progress" aria-hidden="true">{[1,2,3].map(i => <i key={i} className={i <= current ? 'done' : ''} />)}</div>}
      />

      {step === 'ask' && (
        <div key="ask" className="m-fade-slide ask px-5">
          <div className="topic-choices">
            {TOPICS.map(item => (
              <button key={item.id} type="button" aria-pressed={topic === item.id}
                onClick={() => { setTopic(item.id); setSpreadId(null) }}
                className={`chip ${topic === item.id ? 'chip-on' : ''}`}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="m-card mt-4 p-4">
            <div className="flex items-baseline justify-between">
              <label htmlFor="m-question">你想问什么？</label>
              <span className="text-xs text-muted">{question.length} / 200</span>
            </div>
            <textarea id="m-question" className="input-ink mt-3" rows={3} maxLength={200}
              value={question} onChange={e => setQuestion(e.target.value)}
              placeholder="写下具体的人、事或选择，至少 4 个字" />
            <p className="mt-3 text-xs text-muted">试试这些问题</p>
            {prompts[topic].map(ex => (
              <button key={ex} type="button" className="suggestion" onClick={() => setQuestion(ex)}>
                {ex} {question === ex ? <Check size={15}/> : <ChevronRight size={15}/>}
              </button>
            ))}
          </div>
          <div className="m-card mt-3 p-4">
            <label htmlFor="m-anchor">最近发生了什么 <small>选填</small></label>
            <input id="m-anchor" className="input-ink mt-2.5" maxLength={120} value={anchor}
              onChange={e => setAnchor(e.target.value)} placeholder="补充一个让你在意的细节" />
            <p className="field-title mt-4">此刻的心情 <small>选填</small></p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {MOODS.map(item => (
                <button key={item} type="button" aria-pressed={mood === item}
                  className={`chip ${mood === item ? 'chip-on' : ''}`}
                  onClick={() => setMood(mood === item ? '' : item)}>{item}</button>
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
        <div key="spread" className="m-fade-slide px-5">
          <p className="spread-question">{question}</p>
          <div className="mt-4 space-y-3">
            {SPREADS.map(s => (
              <button key={s.id} type="button" className="m-card spread-option" aria-pressed={spread.id === s.id}
                onClick={() => setSpreadId(s.id)}>
                <SpreadMark spread={s} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="serif text-base text-mist">{s.name}</span>
                    <span className="text-xs text-muted">{s.count} 张</span>
                    {s.id === suggested[topic] && <small>推荐</small>}
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted">{s.id === 'fork' ? '两种选择的代价与下一步' : s.tagline}</span>
                </span>
                <span className="spread-tick">{spread.id === s.id && <Check size={14} strokeWidth={2.5}/>}</span>
              </button>
            ))}
          </div>
          <p className="m-sub mt-4" aria-live="polite">{spread.description}</p>
        </div>
      )}

      {step === 'draw' && !record && (
        <div key="draw" className="m-fade-slide px-5 text-center">
          <h2 className="m-title text-xl">{spread.name}</h2>
          <p className="m-sub mt-2" aria-live="polite">凭直觉选 {spread.count} 张牌　<span className="text-gold">已选 {picked.length} / {spread.count}</span></p>
          <div className="draw-grid">
            {slots.map(i => {
              const order = picked.indexOf(i)
              return (
                <button key={i} type="button" aria-label={`第 ${i + 1} 张牌${order >= 0 ? '，已选中' : ''}`}
                  aria-pressed={order >= 0} onClick={() => pick(order < 0 ? [...picked, i] : picked.filter(n => n !== i))}>
                  <img src="./lunar-back.svg" alt="" draggable={false} style={{ animationDelay: 24 * i + 'ms' }} />
                  {order >= 0 && <span>{order + 1}</span>}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-muted">再点一次可取消选择</p>
        </div>
      )}

      {step === 'draw' && record && (
        <div key="reveal" className="m-fade-slide px-5 text-center">
          <p className="spread-question">{record.question}</p>
          <div className={`reveal-layout size-${spread.count}-cards`}>
            {record.reading.cards.map((rc, i) => (
              <button key={rc.position.key} type="button" disabled={i >= flipped} onClick={() => setSelected(rc)}
                aria-label={i >= flipped ? rc.position.label : rc.position.label + ' ' + rc.card.name}>
                <span className="block text-sm text-gold">{rc.position.label}</span>
                <span className="card-3d my-2 block">
                  <span className={`flip-shell relative block aspect-[3/5] ${i < flipped ? 'is-flipped' : ''}`}>
                    <img className="flip-face absolute inset-0 w-full" src="./lunar-back.svg" alt="" draggable={false} />
                    <span className="flip-face flip-back absolute inset-0"><CardArt card={rc.card} reversed={rc.reversed}/></span>
                  </span>
                </span>
                <span className={i < flipped ? 'm-fade-slide' : 'invisible'}>
                  <span className="serif block text-[.94rem]">{rc.card.name}</span>
                  <span className="text-xs text-muted">{rc.reversed ? '逆位' : '正位'}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="m-sub" aria-live="polite">
            {allFlipped && (savedId ? '已保存到记录，点牌面可查看牌义' : '本机空间不足，未能保存本次解读')}
          </p>
        </div>
      )}

      {!crisis && footer && createPortal(
        <div className="m-step-footer">
          {step === 'ask' && (
            <button type="button" disabled={question.trim().length < 4} onClick={() => setStep('spread')} className="btn-gold w-full">
              下一步 · 选牌阵 <ArrowRight size={17} />
            </button>
          )}
          {step === 'spread' && (
            <button type="button" onClick={() => setStep('draw')} className="btn-gold w-full">
              洗牌 · 抽 {spread.count} 张 <Shuffle size={17} />
            </button>
          )}
          {step === 'draw' && !record && (
            <button type="button" onClick={autoPick} className="btn-ghost w-full">
              <Wand2 size={17}/> {picked.length ? '帮我选完剩下的牌' : '让牌替我选'}
            </button>
          )}
          {step === 'draw' && record && (
            <button type="button" disabled={!allFlipped} onClick={() => setStep('result')} className="btn-gold w-full">
              {allFlipped ? '阅读这次解读' : '正在翻牌'} <Sparkles size={17}/>
            </button>
          )}
        </div>, footer
      )}

      {selected && <CardSheet card={selected.card} reversed={selected.reversed} position={selected.position.label}
        core={selected.core} lens={selected.lens} mode="reading" onClose={() => setSelected(null)} />}
    </div>
  )
}
