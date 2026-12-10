import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, NotebookPen, Trash2, X, Check, TimerReset } from 'lucide-react'
import type { SavedReading } from '../lib/storage'
import type { CardMeaning } from '../types/card'
import { SPREADS, TOPICS } from '../data/spreads'
import { followUpStatus, formatDate } from '../lib/storage'
import { useFocusTrap } from '../lib/useFocusTrap'
import ReadingReport from './ReadingReport'
import MarkdownLite from './MarkdownLite'
import CardArt from './CardArt'

interface ArchiveProps {
  history: SavedReading[]
  deck: CardMeaning[]
  initialOpenId?: string | null
  onBack: () => void
  onStart: () => void
  onDelete: (id: string) => void
  onNote: (id: string, note: string) => void
  onPatch: (id: string, patch: Partial<SavedReading>) => void
  onClear: () => void
}

export default function Archive({ history, deck, initialOpenId, onBack, onStart, onDelete, onNote, onPatch, onClear }: ArchiveProps) {
  const [openId, setOpenId] = useState<string | null>(initialOpenId ?? null)
  const [confirmClear, setConfirmClear] = useState(false)
  const clearDialogRef = useFocusTrap<HTMLDivElement>(confirmClear, () => setConfirmClear(false))
  const open = useMemo(() => history.find((h) => h.id === openId) ?? null, [history, openId])

  if (open) {
    return (
      <ArchiveDetail
        record={open}
        deck={deck}
        onBack={() => setOpenId(null)}
        onDelete={() => {
          onDelete(open.id)
          setOpenId(null)
        }}
        onNote={(note) => onNote(open.id, note)}
        onPatch={(patch) => onPatch(open.id, patch)}
        onStart={onStart}
      />
    )
  }

  return (
    <div className="relative z-10 px-5 pt-28 pb-24 md:px-8">
      <div className="mx-auto max-w-5xl">
        <button type="button" onClick={onBack} className="btn-quiet">
          <ArrowLeft className="h-3.5 w-3.5" /> 回到首页
        </button>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Your archive</p>
            <h1 className="display mt-3 text-[2rem] text-mist">我的记录</h1>
            <p className="mt-3 max-w-xl text-[0.84rem] leading-[1.95] text-muted">
              每一次抽牌都留在这里。等一个月后再打开，看当时的建议有没有真的发生——
              这比「准不准」更有意思。
            </p>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="btn-quiet !text-[0.72rem]"
              >
                <Trash2 className="h-3.5 w-3.5" /> 清空
              </button>
            )}
            <button type="button" onClick={onStart} className="btn-gold !py-2.5">
              新的一次 <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="panel mt-10 flex flex-col items-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/25 text-gold-soft">
              <NotebookPen className="h-5 w-5" strokeWidth={1.3} />
            </span>
            <p className="serif mt-5 text-lg text-mist">还没有记录</p>
            <p className="mt-2 max-w-sm text-[0.82rem] leading-[1.9] text-muted">
              抽完一次牌，解读会自动保存在这里。它只存在你的浏览器里，换设备不会同步。
            </p>
            <button type="button" onClick={onStart} className="btn-gold mt-6">
              开始第一次抽牌
            </button>
          </div>
        ) : (
          <div className="mt-9 space-y-3">
            {history.map((h) => {
              const spread = SPREADS.find((s) => s.id === h.spreadId)
              const topic = TOPICS.find((t) => t.id === h.topic)
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setOpenId(h.id)}
                  className="panel group flex w-full items-center gap-4 p-4 text-left transition-all duration-300 hover:border-gold/35 md:p-5"
                >
                  <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                    {h.cards.slice(0, 3).map((c, i) => {
                      const card = deck.find((d) => d.id === c.cardId)
                      return card ? (
                        <span
                          key={`${c.cardId}-${i}`}
                          className="block w-9 overflow-hidden rounded-[4px] border border-gold/20"
                          style={{ aspectRatio: '5 / 8.2' }}
                        >
                          <CardArt card={card} reversed={c.orientation === 'reversed'} />
                        </span>
                      ) : null
                    })}
                    {h.cards.length > 3 && (
                      <span className="num ml-1 text-[0.66rem] text-muted/60">+{h.cards.length - 3}</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.62rem] tracking-[0.14em] text-muted/70">
                      <span className="text-gold/70">{topic?.label}</span>
                      <span className="h-2.5 w-px bg-white/12" />
                      <span>{spread?.name}</span>
                      <span className="h-2.5 w-px bg-white/12" />
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" /> {formatDate(h.createdAt)}
                      </span>
                      {h.note && <span className="text-rose/70">· 已复盘</span>}
                      {followUpStatus(h) === 'due' && (
                        <span className="flex items-center gap-1 text-gold/80">
                          <TimerReset className="h-3 w-3" /> 待回看
                        </span>
                      )}
                      {followUpStatus(h) === 'pending' && <span className="text-muted/60">· 72h 行动</span>}
                      {followUpStatus(h) === 'done' && <span className="text-emerald-200/60">· 已做到</span>}
                      {followUpStatus(h) === 'missed' && <span className="text-muted/60">· 已回看</span>}
                    </div>
                    <p className="serif mt-1.5 truncate text-[0.98rem] text-mist">{h.question}</p>
                    <p className="mt-1 truncate text-[0.72rem] text-muted/70">
                      {h.reading.energyWord} · {h.reading.headline}
                    </p>
                  </div>

                  <ChevronRight className="h-4 w-4 shrink-0 text-muted/50 transition-transform group-hover:translate-x-0.5 group-hover:text-gold/70" />
                </button>
              )
            })}
          </div>
        )}
      </div>

      {confirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm">
          <div
            ref={clearDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-dialog-title"
            className="panel w-full max-w-sm p-6"
          >
            <div className="flex items-start justify-between">
              <p id="clear-dialog-title" className="serif text-lg text-mist">清空所有记录？</p>
              <button type="button" onClick={() => setConfirmClear(false)} aria-label="关闭" className="text-muted hover:text-mist">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[0.82rem] leading-[1.9] text-muted">
              这会删除这台浏览器里保存的全部 {history.length} 条解读，无法恢复。
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmClear(false)} className="btn-quiet">
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onClear()
                  setConfirmClear(false)
                }}
                className="rounded-full border border-rose/40 bg-rose/10 px-5 py-2 text-[0.8rem] text-rose/90 transition-colors hover:bg-rose/20"
              >
                确认清空
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ArchiveDetail({
  record,
  deck,
  onBack,
  onDelete,
  onNote,
  onPatch,
  onStart,
}: {
  record: SavedReading
  deck: CardMeaning[]
  onBack: () => void
  onDelete: () => void
  onNote: (note: string) => void
  onPatch: (patch: Partial<SavedReading>) => void
  onStart: () => void
}) {
  const [note, setNote] = useState(record.note ?? '')
  const [saved, setSaved] = useState(false)
  const [actionNote, setActionNote] = useState(record.actionNote ?? '')
  const [actionSaved, setActionSaved] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const deleteDialogRef = useFocusTrap<HTMLDivElement>(confirmDelete, () => setConfirmDelete(false))
  const spread = SPREADS.find((s) => s.id === record.spreadId) ?? SPREADS[1]
  const topic = TOPICS.find((t) => t.id === record.topic)
  const followStatus = followUpStatus(record)
  const dueText = record.actionDueAt
    ? new Date(record.actionDueAt).toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''
  const remainHours = record.actionDueAt ? Math.max(0, Math.ceil((record.actionDueAt - Date.now()) / 3_600_000)) : 0
  void deck

  const saveNote = () => {
    onNote(note.trim())
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }

  const markAction = (done: boolean) => {
    onPatch({ actionDone: done, actionReviewedAt: Date.now() })
  }

  const saveActionNote = () => {
    onPatch({ actionNote: actionNote.trim() })
    setActionSaved(true)
    window.setTimeout(() => setActionSaved(false), 1800)
  }

  return (
    <div className="relative z-10 px-5 pt-28 pb-24 md:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={onBack} className="btn-quiet">
            <ArrowLeft className="h-3.5 w-3.5" /> 返回记录
          </button>
          <div className="flex items-center gap-3">
            <button type="button" onClick={onStart} className="btn-ghost !py-2">
              再抽一次
            </button>
            <button type="button" onClick={() => setConfirmDelete(true)} className="btn-quiet !text-rose/70">
              <Trash2 className="h-3.5 w-3.5" /> 删除
            </button>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="eyebrow">
            {topic?.label} · {formatDate(record.createdAt)}
          </p>
          <h1 className="display mt-4 text-[1.5rem] leading-[1.6] text-mist sm:text-[1.9rem]">{record.question}</h1>
          <p className="mt-3 text-[0.68rem] tracking-[0.14em] text-muted/70">
            {spread.name}
            {record.mood ? ` · 心情 ${record.mood}` : ''}
          </p>
        </div>

        <div className="mt-10">
          <ReadingReport reading={record.reading} spread={spread} />
        </div>

        {record.aiText && (
          <div className="panel mt-8 p-6 md:p-8">
            <p className="eyebrow">AI 深读</p>
            <div className="mt-4">
              <MarkdownLite text={record.aiText} />
            </div>
          </div>
        )}

        {record.chat.length > 0 && (
          <div className="panel mt-8 p-6 md:p-8">
            <p className="eyebrow">当时的追问</p>
            <div className="mt-4 space-y-3">
              {record.chat.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-[0.84rem] leading-[1.9] ${
                      m.role === 'user'
                        ? 'border border-gold/25 bg-gold/10 text-mist'
                        : 'border border-white/8 bg-white/[0.025] text-mist/80'
                    }`}
                  >
                    {m.role === 'assistant' ? <MarkdownLite text={m.content} className="!text-[0.84rem]" /> : m.content}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {record.action && (
          <div className="panel mt-8 p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Next 72 hours</p>
                <p className="serif mt-2 text-[1rem] leading-[1.8] text-mist">{record.action}</p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-[0.64rem] tracking-[0.12em] ${
                  followStatus === 'due'
                    ? 'border-gold/40 bg-gold/8 text-gold-soft'
                    : followStatus === 'done'
                      ? 'border-emerald-300/25 bg-emerald-300/[0.06] text-emerald-100/75'
                      : 'border-white/10 text-muted'
                }`}
              >
                {followStatus === 'due'
                  ? '待回看'
                  : followStatus === 'pending'
                    ? '进行中'
                    : followStatus === 'done'
                      ? '已做到'
                      : '已回看'}
              </span>
            </div>

            <p className="mt-3 text-[0.72rem] tracking-[0.06em] text-muted/70">
              回看时间：{dueText}
              {followStatus === 'pending' && remainHours > 0 ? ` · 还有约 ${remainHours} 小时` : ''}
            </p>

            {record.actionReviewedAt ? (
              <div className="mt-4 space-y-3">
                <p className="rounded-xl border border-white/6 bg-white/[0.02] px-4 py-3 text-[0.82rem] leading-[1.9] text-mist/75">
                  你在 {formatDate(record.actionReviewedAt)} 标记为「{record.actionDone ? '做到了' : '这次没做到'}」。
                  {record.actionDone
                    ? '把它记下来，下一次也更容易迈出第一步。'
                    : '没做到也不等于失败，看看是目标太大，还是时机不对。'}
                </p>
                <button
                  type="button"
                  onClick={() => onPatch({ actionReviewedAt: undefined, actionDone: undefined })}
                  className="btn-quiet !text-[0.72rem]"
                >
                  重新标记这次回看
                </button>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[0.8rem] text-mist/70">
                  {followStatus === 'due' ? '时间到了。做到了吗？' : '可以先做，到时间再回来标记。'}
                </span>
                <button type="button" onClick={() => markAction(true)} className="chip chip-on !text-[0.72rem]">
                  做到了
                </button>
                <button type="button" onClick={() => markAction(false)} className="chip !text-[0.72rem]">
                  还没做到
                </button>
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="action-note" className="text-[0.64rem] tracking-[0.18em] text-muted/60 uppercase">
                这三天发生了什么 <span className="normal-case tracking-normal">（选填）</span>
              </label>
              <textarea
                id="action-note"
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="例：消息最终发出去了，他没有回。但我发现自己没有想象中那么崩。"
                className="input-ink mt-2 !text-[0.84rem]"
              />
              <div className="mt-2 flex items-center justify-end gap-3">
                {actionSaved && <span className="text-[0.7rem] text-emerald-200/75">已保存</span>}
                <button type="button" onClick={saveActionNote} className="btn-quiet !text-[0.74rem]">
                  保存这段记录
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="panel mt-8 p-6 md:p-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="serif text-[1rem] text-mist">一个月后回看</p>
              <p className="mt-1 text-[0.7rem] text-muted">写下后来的事，不需要写得漂亮。</p>
            </div>
            {saved && (
              <span className="flex items-center gap-1.5 text-[0.7rem] text-emerald-200/80">
                <Check className="h-3.5 w-3.5" /> 已保存
              </span>
            )}
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            maxLength={500}
            placeholder="例：我最后没有主动联系 ta。三周后发现，我其实更在意被选择的感觉，而不是 ta 本人。"
            className="input-ink mt-4"
          />
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={saveNote} className="btn-ghost !py-2">
              保存复盘
            </button>
          </div>
        </div>

        {confirmDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm">
            <div
              ref={deleteDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-dialog-title"
              className="panel w-full max-w-sm p-6"
            >
              <p id="delete-dialog-title" className="serif text-lg text-mist">删除这条记录？</p>
              <p className="mt-3 text-[0.82rem] leading-[1.9] text-muted">删除后无法恢复。</p>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className="btn-quiet">
                  取消
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="rounded-full border border-rose/40 bg-rose/10 px-5 py-2 text-[0.8rem] text-rose/90 transition-colors hover:bg-rose/20"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
