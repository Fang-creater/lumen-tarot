import { useState } from 'react'
import { Loader2, Sparkles, Wand2 } from 'lucide-react'
import type { Reading } from '../../../src/lib/reading'
import type { Spread } from '../../../src/data/spreads'
import type { AiSettings } from '../../../src/lib/llm'
import type { TimeFactor } from '../../../src/lib/draw'
import { TIME_LABEL } from '../../../src/lib/draw'
import { streamChat } from '../../../src/lib/llm'
import { buildReadingPrompt } from '../../../src/lib/prompts'
import { updateReading } from '../../../src/lib/storage'
import MarkdownLite from '../../../src/components/MarkdownLite'

export default function AiDeepRead({
  reading,
  question,
  anchor,
  mood,
  spread,
  timeFactor,
  ai,
  savedId,
  onSaved,
  onOpenSettings,
}: {
  reading: Reading
  question: string
  anchor: string
  mood: string
  spread: Spread
  timeFactor: TimeFactor
  ai: AiSettings
  savedId?: string | null
  onSaved?: () => void
  onOpenSettings: () => void
}) {
  const [text, setText] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(true)

  const run = async () => {
    setState('loading')
    setError('')
    setText('')
    setExpanded(true)
    try {
      const full = await streamChat({
        settings: ai,
        messages: buildReadingPrompt(reading, {
          question,
          anchor,
          mood,
          spread,
          timeFactor: TIME_LABEL[timeFactor],
        }),
        maxTokens: 2000,
        onDelta: (delta) => setText((prev) => prev + delta),
      })
      setText(full)
      setState('done')
      if (savedId) {
        updateReading(savedId, { aiText: full })
        onSaved?.()
      }
    } catch (err) {
      setState('error')
      setError(err instanceof Error ? err.message : 'AI 调用失败')
    }
  }

  return (
    <section className="m-card mt-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 text-gold-soft">
            <Sparkles className="h-4 w-4" strokeWidth={1.4} />
          </span>
          <div>
            <h2 className="m-title text-[1rem]">AI 深读</h2>
            <p className="mt-0.5 text-[0.64rem] text-muted">把问题、近况与牌面重新讲成一段话</p>
          </div>
        </div>
        {ai.enabled && <span className="text-[0.58rem] text-emerald-200/65">{ai.model}</span>}
      </div>

      {!ai.enabled ? (
        <div className="mt-3">
          <p className="text-[0.8rem] leading-[1.9] text-mist/72">
            上面的本地镜读已经给出完整解读，不联网也能用。配置 AI 后，可以把「他三天没回消息」这样的近况也读进去。
          </p>
          <button type="button" onClick={onOpenSettings} className="btn-ghost mt-3 !py-2 !text-[0.72rem]">
            <Wand2 className="h-3.5 w-3.5" /> 去「我的」配置 AI
          </button>
        </div>
      ) : state === 'idle' ? (
        <button type="button" onClick={() => void run()} className="btn-gold mt-3 w-full !py-2.5 !text-[0.76rem]">
          <Sparkles className="h-3.5 w-3.5" /> 生成 AI 深读
        </button>
      ) : (
        <div className="mt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[0.62rem] tracking-[0.08em] text-gold/65">
              {state === 'loading' && <Loader2 className="h-3 w-3 animate-spin" />}
              {state === 'loading' ? '正在读牌…' : state === 'done' ? 'AI 深读' : '连接失败'}
            </span>
            <div className="flex items-center gap-2">
              {state === 'done' && (
                <button type="button" onClick={() => setExpanded((v) => !v)} className="text-[0.62rem] text-muted">
                  {expanded ? '收起' : '展开'}
                </button>
              )}
              <button type="button" onClick={() => void run()} className="text-[0.62rem] text-gold/65" disabled={state === 'loading'}>
                {state === 'done' ? '重写' : '重试'}
              </button>
            </div>
          </div>
          {state === 'error' ? (
            <div className="rounded-xl border border-rose/25 bg-rose/[0.05] p-3">
              <p className="text-[0.76rem] leading-[1.8] text-mist/80">{error}</p>
              <button type="button" onClick={onOpenSettings} className="mt-2 text-[0.68rem] text-gold/65">
                检查 AI 设置 →
              </button>
            </div>
          ) : expanded ? (
            <div className="rounded-xl border border-white/6 bg-black/20 p-3">
              {text ? (
                <MarkdownLite text={text} className="!text-[0.8rem]" />
              ) : (
                <div className="space-y-2 py-1">
                  <span className="block h-2.5 w-4/5 animate-pulse rounded bg-white/6" />
                  <span className="block h-2.5 w-3/5 animate-pulse rounded bg-white/6" />
                  <span className="block h-2.5 w-2/3 animate-pulse rounded bg-white/6" />
                </div>
              )}
              {state === 'loading' && <span className="mt-1 inline-block h-3.5 w-[2px] animate-pulse bg-gold/80 align-middle" />}
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
