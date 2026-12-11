import { useState } from 'react'
import { ArrowRight, Send, Sparkles } from 'lucide-react'
import type { Reading } from '../../../src/lib/reading'
import type { AiSettings, ChatMessage } from '../../../src/lib/llm'
import { streamChat } from '../../../src/lib/llm'
import { buildChatPrompt } from '../../../src/lib/prompts'
import { localReflection } from '../../../src/lib/chat'
import { checkSafety, CRISIS_RESOURCES } from '../../../src/lib/safety'
import { updateReading } from '../../../src/lib/storage'
import MarkdownLite from '../../../src/components/MarkdownLite'

export default function ChatPanel({
  reading,
  ai,
  initialChat = [],
  savedId,
  onSaved,
  onOpenSettings,
}: {
  reading: Reading
  ai: AiSettings
  initialChat?: ChatMessage[]
  savedId?: string | null
  onSaved?: () => void
  onOpenSettings: () => void
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialChat)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)

  const persist = (chat: ChatMessage[]) => {
    if (savedId) {
      updateReading(savedId, { chat })
      onSaved?.()
    }
  }

  const send = async () => {
    const text = input.trim()
    if (!text || sending) return
    setInput('')
    const next: ChatMessage[] = [...messages, { role: 'user', content: text }]
    setMessages(next)

    const safety = checkSafety(text)
    if (safety?.kind === 'crisis') {
      const resources = CRISIS_RESOURCES.map((r) => `- ${r.name}：${r.detail}`).join('\n')
      const reply = `**先把牌放下。** 你写下的内容让我更想确认你的安全，而不是继续解读。\n\n如果此刻你有伤害自己的念头，请马上联系下面任意一个渠道，或告诉一个你信任的人：\n\n${resources}\n\n你不需要一个人扛过这一晚。`
      const merged = [...next, { role: 'assistant' as const, content: reply }]
      setMessages(merged)
      persist(merged)
      return
    }

    if (!ai.enabled) {
      const reply = localReflection(reading, text)
      const merged = [...next, { role: 'assistant' as const, content: reply }]
      setMessages(merged)
      persist(merged)
      return
    }

    setSending(true)
    setMessages([...next, { role: 'assistant', content: '' }])
    try {
      const full = await streamChat({
        settings: ai,
        messages: buildChatPrompt(reading, next, text),
        maxTokens: 900,
        onDelta: (delta) =>
          setMessages((prev) => {
            const copy = [...prev]
            copy[copy.length - 1] = { role: 'assistant', content: (copy[copy.length - 1]?.content ?? '') + delta }
            return copy
          }),
      })
      const merged = [...next, { role: 'assistant' as const, content: full }]
      setMessages(merged)
      persist(merged)
    } catch (err) {
      const reply = `这次连接没有成功：${err instanceof Error ? err.message : '未知错误'}。\n\n本地镜读可以先这样回应：\n\n${localReflection(reading, text)}`
      const merged = [...next, { role: 'assistant' as const, content: reply }]
      setMessages(merged)
      persist(merged)
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="m-card mt-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="eyebrow !text-[0.54rem]">FOLLOW-UP</p>
          <h2 className="m-title mt-1.5 text-[1rem]">还想再问一句？</h2>
          <p className="mt-1 text-[0.64rem] leading-[1.7] text-muted">
            {ai.enabled ? '基于同一组牌继续聊，不会重新抽牌。' : '未连接 AI 时用本地镜读回应，并明确标注。'}
          </p>
        </div>
        {!ai.enabled && (
          <button type="button" onClick={onOpenSettings} className="shrink-0 text-[0.66rem] text-gold/70">
            连接 AI <ArrowRight className="inline h-3 w-3" />
          </button>
        )}
      </div>

      {messages.length > 0 && (
        <div className="mt-4 space-y-3" aria-live="polite">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[0.8rem] leading-[1.85] ${
                  msg.role === 'user'
                    ? 'border border-gold/25 bg-gold/10 text-mist'
                    : 'border border-white/8 bg-white/[0.025] text-mist/80'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <>
                    {!ai.enabled && !msg.content.startsWith('**先把牌放下') && (
                      <span className="mb-1 block text-[0.56rem] tracking-[0.14em] text-muted/55">本地镜读回应</span>
                    )}
                    <MarkdownLite text={msg.content || '…'} className="!text-[0.8rem]" />
                  </>
                ) : (
                  msg.content
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-end gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send()
            }
          }}
          rows={1}
          maxLength={300}
          placeholder={ai.enabled ? '比如：那我这周要不要主动联系 ta？' : '比如：我该怎么判断自己是不是在自欺欺人？'}
          className="input-ink max-h-28 min-h-[2.9rem] flex-1 !py-2.5 !text-[0.8rem]"
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={!input.trim() || sending}
          className="btn-gold !h-[2.9rem] !w-[2.9rem] shrink-0 !rounded-full !p-0"
          aria-label="发送"
        >
          {sending ? <Sparkles className="h-4 w-4 animate-pulse" /> : <Send className="h-4 w-4" />}
        </button>
      </div>
    </section>
  )
}
