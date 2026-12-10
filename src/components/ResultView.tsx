import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Bot, Copy, Loader2, Send, Sparkles, Square, Wand2, Check } from 'lucide-react'
import type { Reading } from '../lib/reading'
import type { Spread } from '../data/spreads'
import type { TimeFactor } from '../lib/draw'
import { TIME_LABEL } from '../lib/draw'
import type { AiSettings, ChatMessage } from '../lib/llm'
import { streamChat } from '../lib/llm'
import { buildChatPrompt } from '../lib/prompts'
import { localReflection } from '../lib/chat'
import { checkSafety, CRISIS_RESOURCES } from '../lib/safety'
import { FOLLOW_UP_MS, updateReading } from '../lib/storage'
import { TOPICS } from '../data/spreads'
import ReadingReport from './ReadingReport'
import MarkdownLite from './MarkdownLite'

interface ResultViewProps {
  reading: Reading
  spread: Spread
  question: string
  anchor: string
  mood: string
  timeFactor: TimeFactor
  ai: AiSettings
  aiText: string
  aiState: 'idle' | 'loading' | 'done' | 'error'
  aiError: string
  onRunAi: () => void
  onOpenSettings: () => void
  onRetry: () => void
  onChatSaved: (chat: ChatMessage[]) => void
  onActionSaved: () => void
  savedId: string | null
}

export default function ResultView(props: ResultViewProps) {
  const {
    reading,
    spread,
    question,
    anchor,
    mood,
    timeFactor,
    ai,
    aiText,
    aiState,
    aiError,
    onRunAi,
    onOpenSettings,
    onRetry,
    onChatSaved,
    onActionSaved,
    savedId,
  } = props

  const [chat, setChat] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatting, setChatting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [action, setAction] = useState('')
  const [actionDueAt, setActionDueAt] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const topic = TOPICS.find((t) => t.id === reading.topic)

  const startedAt = useMemo(
    () => new Date().toLocaleString('zh-CN', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    [],
  )

  const send = async () => {
    const text = chatInput.trim()
    if (!text || chatting) return
    const next: ChatMessage[] = [...chat, { role: 'user', content: text }]
    setChat(next)
    setChatInput('')

    const safety = checkSafety(text)
    if (safety?.kind === 'crisis') {
      const resources = CRISIS_RESOURCES.map((r) => `- ${r.name}：${r.detail}`).join('\n')
      const reply = `**我们先把牌放下。** 你写下的内容让我更想确认你的安全，而不是继续解读。\n\n如果此刻你有伤害自己的念头，请马上联系下面任意一个渠道，或告诉一个你信任的人：\n\n${resources}\n\n你不需要一个人扛过这一晚。等你安全一些，随时可以回来。`
      const merged = [...next, { role: 'assistant' as const, content: reply }]
      setChat(merged)
      onChatSaved(merged)
      return
    }

    if (!ai.enabled) {
      const reply = localReflection(reading, text)
      const merged = [...next, { role: 'assistant' as const, content: reply }]
      setChat(merged)
      onChatSaved(merged)
      return
    }

    setChatting(true)
    const controller = new AbortController()
    abortRef.current = controller
    const withPlaceholder = [...next, { role: 'assistant' as const, content: '' }]
    setChat(withPlaceholder)
    try {
      const messages = buildChatPrompt(reading, next, text)
      const full = await streamChat({
        settings: ai,
        messages,
        signal: controller.signal,
        maxTokens: 900,
        onDelta: (delta) =>
          setChat((prev) => {
            const copy = [...prev]
            copy[copy.length - 1] = { role: 'assistant', content: (copy[copy.length - 1]?.content ?? '') + delta }
            return copy
          }),
      })
      const merged = [...next, { role: 'assistant' as const, content: full }]
      setChat(merged)
      onChatSaved(merged)
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === 'AbortError'
          ? '（已停止生成）'
          : `这次连接没有成功：${err instanceof Error ? err.message : '未知错误'}。本地镜读可以先这样回应：\n\n${localReflection(reading, text)}`
      const merged = [...next, { role: 'assistant' as const, content: message }]
      setChat(merged)
      onChatSaved(merged)
    } finally {
      setChatting(false)
      abortRef.current = null
    }
  }

  const copyAll = async () => {
    const lines = [
      `微光塔罗 · ${spread.name}`,
      `问题：${question}`,
      anchor ? `近况：${anchor}` : '',
      mood ? `心情：${mood}` : '',
      '',
      `牌面：${reading.cards.map((c) => `${c.position.label}=${c.card.name}${c.reversed ? '（逆位）' : ''}`).join('；')}`,
      `能量词：${reading.energyWord}`,
      '',
      reading.overview,
      '',
      '【逐牌】',
      ...reading.cards.map((c) => `${c.position.label}｜${c.card.name}${c.reversed ? '逆位' : ''}：${c.core}\n${c.lens}`),
      '',
      '【综合】',
      `起点：${reading.synthesis.start}`,
      `张力：${reading.synthesis.tension}`,
      `转折：${reading.synthesis.turn}`,
      `出口：${reading.synthesis.exit}`,
      `回响：${reading.synthesis.echo}`,
      action.trim() ? `\n【接下来 72 小时】\n${action.trim()}` : '',
      aiText ? `\n【AI 深读】\n${aiText}` : '',
      '',
      TIME_LABEL[timeFactor],
    ].filter(Boolean)
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* 剪贴板不可用时静默 */
    }
  }

  const saveAction = () => {
    const text = action.trim()
    if (!text) return
    if (!savedId) {
      setActionError('记录还没有准备好，稍等几秒再试。')
      return
    }
    const dueAt = Date.now() + FOLLOW_UP_MS
    updateReading(savedId, {
      action: text,
      actionDueAt: dueAt,
      actionDone: undefined,
      actionReviewedAt: undefined,
      actionNote: undefined,
    })
    setActionDueAt(dueAt)
    setActionError('')
    onActionSaved()
  }

  const dueLabel = actionDueAt
    ? new Date(actionDueAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div className="mt-12 fade-in">
      {/* 头部 */}
      <div className="mx-auto max-w-4xl text-center">
        <p className="eyebrow">Step 04 / 解读 · {startedAt}</p>
        <h1 className="display mt-4 text-[1.55rem] leading-[1.6] text-mist sm:text-[2rem]">{question}</h1>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[0.66rem] tracking-[0.16em] text-muted/80">
          <span className="text-gold/70">{topic?.label}</span>
          <span className="h-2.5 w-px bg-white/12" />
          <span>{spread.name}</span>
          {mood && (
            <>
              <span className="h-2.5 w-px bg-white/12" />
              <span>心情 · {mood}</span>
            </>
          )}
          <span className="h-2.5 w-px bg-white/12" />
          <span className="num">{TIME_LABEL[timeFactor]}</span>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-4xl">
        <ReadingReport reading={reading} spread={spread} />
      </div>

      {/* 72 小时行动 */}
      <div className="mx-auto mt-8 max-w-4xl">
        <div className="panel p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Next 72 hours</p>
              <h2 className="serif mt-2 text-[1.05rem] tracking-[0.06em] text-mist">把出口收窄成一件小事</h2>
            </div>
            <span className="text-[0.64rem] tracking-[0.14em] text-muted/60">可选 · 只存本机</span>
          </div>
          <p className="mt-3 text-[0.84rem] leading-[1.95] text-mist/70">
            写下你准备在三天内做的事。到时间打开「我的记录」，会看到一次回看提醒——不是监督，只是给这次抽牌一个落点。
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              value={action}
              onChange={(e) => setAction(e.target.value)}
              maxLength={80}
              placeholder="例：周二 20:00 前给他发一条明确的消息"
              className="input-ink flex-1 !py-3 !text-[0.84rem]"
              aria-label="接下来 72 小时要做的事"
            />
            <button type="button" onClick={saveAction} disabled={!action.trim()} className="btn-gold shrink-0 !py-3">
              {actionDueAt ? '更新' : '存下这件事'}
            </button>
          </div>
          {actionError && <p className="mt-2 text-[0.74rem] text-rose/80">{actionError}</p>}
          {actionDueAt && !actionError && (
            <p className="mt-2 text-[0.74rem] leading-[1.8] text-emerald-200/70" aria-live="polite">
              已记下。{dueLabel} 打开「我的记录」回看；没做到也可以如实写。
            </p>
          )}
        </div>
      </div>

      {/* AI 深读 */}
      <div className="mx-auto mt-14 max-w-4xl">
        <div className="panel relative overflow-hidden p-6 md:p-8" aria-busy={aiState === 'loading'}>
          <p className="sr-only" role="status" aria-live="polite">
            {aiState === 'loading' ? 'AI 正在生成解读' : aiState === 'done' ? 'AI 解读已生成' : ''}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 text-gold-soft">
                <Bot className="h-4 w-4" strokeWidth={1.4} />
              </span>
              <div>
                <p className="serif text-[1rem] tracking-[0.08em] text-mist">AI 深读</p>
                <p className="mt-0.5 text-[0.68rem] tracking-[0.08em] text-muted">
                  结合你的问题与近况，把牌面重新讲成一段完整的话
                </p>
              </div>
            </div>
            {ai.enabled ? (
              <span className="flex items-center gap-1.5 text-[0.64rem] tracking-[0.14em] text-emerald-200/70">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/80" /> {ai.model}
              </span>
            ) : (
              <span className="text-[0.64rem] tracking-[0.14em] text-muted/70">未连接</span>
            )}
          </div>

          {!ai.enabled && (
            <div className="mt-5">
              <p className="text-[0.85rem] leading-[1.95] text-mist/75">
                上面的「本地镜读」已经根据牌义、位置与牌间关系生成了完整解读，不联网也能用。
                如果你希望它更贴身——把你写下的近况、心情也读进去，并支持后续追问——可以接入你自己的 AI 服务。
              </p>
              <p className="mt-2 text-[0.75rem] leading-[1.8] text-muted">
                密钥只保存在你的浏览器里，请求经本地代理发往你配置的接口。支持 OpenAI 兼容协议（DeepSeek、Moonshot、OpenAI 等）。
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" onClick={onOpenSettings} className="btn-ghost">
                  <Wand2 className="h-4 w-4" /> 配置 AI 服务
                </button>
                <a href="#chat" className="btn-quiet">
                  先试试本地追问 <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}

          {ai.enabled && aiState === 'idle' && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-[0.85rem] leading-[1.9] text-mist/75">
                牌已经摊开了。让 AI 用你的语言，把这组牌重新讲一遍——它会回扣你写下的问题、近况和心情。
              </p>
              <button type="button" onClick={onRunAi} className="btn-gold">
                <Sparkles className="h-4 w-4" /> 生成 AI 深读
              </button>
            </div>
          )}

          {ai.enabled && aiState === 'loading' && (
            <div className="mt-5">
              <div className="mb-3 flex items-center gap-2 text-[0.7rem] tracking-[0.14em] text-gold/70">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> 正在读牌…
              </div>
              {aiText ? (
                <MarkdownLite text={aiText} />
              ) : (
                <div className="space-y-2">
                  {[80, 95, 70].map((w, i) => (
                    <span key={i} className="block h-2.5 animate-pulse rounded bg-white/6" style={{ width: `${w}%` }} />
                  ))}
                </div>
              )}
              <span className="mt-1 inline-block h-4 w-[2px] animate-pulse bg-gold/80 align-middle" />
            </div>
          )}

          {aiState === 'done' && aiText && (
            <div className="mt-5">
              <MarkdownLite text={aiText} />
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={onRunAi} className="btn-quiet">
                  <Sparkles className="h-3.5 w-3.5" /> 重新生成
                </button>
                <button type="button" onClick={copyAll} className="btn-quiet">
                  <Copy className="h-3.5 w-3.5" /> 复制完整解读
                </button>
              </div>
            </div>
          )}

          {aiState === 'error' && (
            <div className="mt-5 rounded-xl border border-rose/25 bg-rose/[0.05] p-4">
              <p className="text-[0.82rem] leading-[1.85] text-mist/80">AI 连接失败：{aiError}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" onClick={onRunAi} className="btn-ghost !py-2">
                  重试
                </button>
                <button type="button" onClick={onOpenSettings} className="btn-quiet">
                  检查设置 <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 追问 */}
      <div id="chat" className="mx-auto mt-8 max-w-4xl scroll-mt-24">
        <div className="panel p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="serif text-[1rem] tracking-[0.08em] text-mist">还想再问一句？</p>
              <p className="mt-1 text-[0.7rem] tracking-[0.06em] text-muted">
                {ai.enabled ? '基于同一组牌继续聊，不会重新抽牌。' : '未连接 AI 时，这里会用本地镜读回应，并明确标注。'}
              </p>
            </div>
            {!ai.enabled && (
              <button type="button" onClick={onOpenSettings} className="btn-quiet !text-[0.7rem]">
                连接 AI <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {chat.length > 0 && (
            <div className="mt-5 space-y-3.5">
              {chat.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-[0.84rem] leading-[1.9] ${
                      msg.role === 'user'
                        ? 'border border-gold/25 bg-gold/10 text-mist'
                        : 'border border-white/8 bg-white/[0.025] text-mist/80'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <>
                        {!ai.enabled && !aiText && (
                          <span className="mb-1 block text-[0.6rem] tracking-[0.16em] text-muted/60">本地镜读回应</span>
                        )}
                        <MarkdownLite text={msg.content || '…'} className="!text-[0.84rem]" />
                      </>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex items-end gap-2">
            <textarea
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void send()
                }
              }}
              rows={1}
              maxLength={300}
              placeholder={ai.enabled ? '比如：那我这周要不要主动联系 ta？' : '比如：我该怎么判断自己是不是在自欺欺人？'}
              className="input-ink max-h-32 min-h-[3rem] flex-1 !py-3"
            />
            {chatting ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="btn-ghost !px-4 !py-3"
                aria-label="停止生成"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void send()}
                disabled={!chatInput.trim()}
                className="btn-gold !px-5 !py-3"
                aria-label="发送"
              >
                <Send className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 操作 */}
      <div className="mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-between gap-4">
        <button type="button" onClick={onRetry} className="btn-quiet">
          <ArrowLeft className="h-3.5 w-3.5" /> 再抽一次
        </button>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={copyAll} className="btn-ghost !py-2.5">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? '已复制' : '复制解读'}
          </button>
          <button type="button" onClick={onOpenSettings} className="btn-ghost !py-2.5">
            <Wand2 className="h-4 w-4" /> AI 设置
          </button>
        </div>
      </div>

      <p className="mx-auto mt-8 max-w-4xl text-center text-[0.68rem] leading-[1.8] text-muted/60">
        记录已自动保存在这台设备的浏览器里。它不会上传，也不会出现在别人的页面上。
      </p>
    </div>
  )
}
