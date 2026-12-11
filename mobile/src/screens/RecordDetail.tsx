import { useState } from 'react'
import { Check, TimerReset, Trash2 } from 'lucide-react'
import type { ReadingCard } from '../../../src/lib/reading'
import type { SavedReading } from '../../../src/lib/storage'
import type { AiSettings } from '../../../src/lib/llm'
import { followUpStatus, formatDate } from '../../../src/lib/storage'
import { SPREADS, TOPICS } from '../../../src/data/spreads'
import { ScreenHeader } from '../components/Chrome'
import MobileReport from '../components/MobileReport'
import CardSheet from '../components/CardSheet'
import ChatPanel from '../components/ChatPanel'
import MarkdownLite from '../../../src/components/MarkdownLite'

export default function RecordDetail({
  record,
  ai,
  onBack,
  onPatch,
  onDelete,
  onOpenSettings,
  onSaved,
}: {
  record: SavedReading
  ai: AiSettings
  onBack: () => void
  onPatch: (patch: Partial<SavedReading>) => void
  onDelete: () => void
  onOpenSettings: () => void
  onSaved: () => void
}) {
  const [selected, setSelected] = useState<ReadingCard | null>(null)
  const [note, setNote] = useState(record.note ?? '')
  const [actionNote, setActionNote] = useState(record.actionNote ?? '')
  const [savedNote, setSavedNote] = useState(false)
  const [savedActionNote, setSavedActionNote] = useState(false)
  const spread = SPREADS.find((s) => s.id === record.spreadId) ?? SPREADS[1]
  const topic = TOPICS.find((t) => t.id === record.topic)
  const status = followUpStatus(record)
  const dueText = record.actionDueAt
    ? new Date(record.actionDueAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : ''

  const saveNote = () => {
    onPatch({ note: note.trim() })
    setSavedNote(true)
    window.setTimeout(() => setSavedNote(false), 1600)
  }

  const saveActionNote = () => {
    onPatch({ actionNote: actionNote.trim() })
    setSavedActionNote(true)
    window.setTimeout(() => setSavedActionNote(false), 1600)
  }

  return (
    <div className="m-page-immersive">
      <ScreenHeader
        eyebrow={`${topic?.label ?? ''} · ${formatDate(record.createdAt)}`}
        title="这次解读"
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={() => {
              if (window.confirm('删除这条记录？此操作不可恢复。')) onDelete()
            }}
            className="m-icon-btn"
            aria-label="删除记录"
          >
            <Trash2 className="h-4 w-4 text-rose/70" />
          </button>
        }
      />

      <div className="px-5 pt-1">
        <h1 className="m-title text-[1.3rem] leading-[1.55]">{record.question}</h1>
        <p className="mt-2 text-[0.64rem] tracking-[0.08em] text-muted/65">
          {spread.name}
          {record.mood ? ` · 心情 ${record.mood}` : ''}
        </p>

        <div className="mt-4">
          <MobileReport reading={record.reading} onOpenCard={setSelected} />
        </div>

        {record.action && (
          <section className="m-card mt-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow !text-[0.54rem]">NEXT 72 HOURS</p>
                <p className="serif mt-1.5 text-[0.9rem] leading-[1.8] text-mist">{record.action}</p>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[0.58rem] ${
                  status === 'due'
                    ? 'border-gold/40 bg-gold/8 text-gold-soft'
                    : status === 'done'
                      ? 'border-emerald-300/25 text-emerald-100/75'
                      : 'border-white/10 text-muted'
                }`}
              >
                {status === 'due' ? '待回看' : status === 'pending' ? '进行中' : status === 'done' ? '已做到' : '已回看'}
              </span>
            </div>
            <p className="mt-2 text-[0.62rem] text-muted/65">回看时间：{dueText}</p>

            {record.actionReviewedAt ? (
              <div className="mt-3 rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2.5">
                <p className="text-[0.76rem] leading-[1.8] text-mist/75">
                  {formatDate(record.actionReviewedAt)} 标记为「{record.actionDone ? '做到了' : '这次没做到'}」。
                  {record.actionDone ? '把它记下来。' : '没做到也不等于失败，看看目标是否太大。'}
                </p>
                <button
                  type="button"
                  onClick={() => onPatch({ actionReviewedAt: undefined, actionDone: undefined })}
                  className="mt-1.5 text-[0.66rem] text-gold/65"
                >
                  重新标记
                </button>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPatch({ actionDone: true, actionReviewedAt: Date.now() })}
                  className="chip chip-on !text-[0.7rem]"
                >
                  <Check className="h-3 w-3" /> 做到了
                </button>
                <button
                  type="button"
                  onClick={() => onPatch({ actionDone: false, actionReviewedAt: Date.now() })}
                  className="chip !text-[0.7rem]"
                >
                  还没做到
                </button>
              </div>
            )}

            <div className="mt-3">
              <textarea
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                rows={3}
                maxLength={300}
                placeholder="这三天发生了什么？做到了吗？卡在哪？"
                className="input-ink !text-[0.8rem]"
              />
              <div className="mt-2 flex items-center justify-end gap-2">
                {savedActionNote && <span className="text-[0.64rem] text-emerald-200/70">已保存</span>}
                <button type="button" onClick={saveActionNote} className="btn-quiet !text-[0.7rem]">
                  保存这段记录
                </button>
              </div>
            </div>
          </section>
        )}

        {record.aiText && (
          <section className="m-card mt-3 p-4">
            <p className="eyebrow !text-[0.54rem]">AI DEEP READ</p>
            <div className="mt-2">
              <MarkdownLite text={record.aiText} className="!text-[0.8rem]" />
            </div>
          </section>
        )}

        <ChatPanel
          reading={record.reading}
          ai={ai}
          initialChat={record.chat}
          savedId={record.id}
          onSaved={onSaved}
          onOpenSettings={onOpenSettings}
        />

        <section className="m-card mt-3 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="m-title text-[1rem]">一个月后回看</p>
              <p className="mt-1 text-[0.64rem] text-muted">写下后来的事，不需要写得漂亮。</p>
            </div>
            {savedNote && <span className="flex items-center gap-1 text-[0.64rem] text-emerald-200/70"><Check className="h-3 w-3" /> 已保存</span>}
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            maxLength={500}
            placeholder="例：我最后没有主动联系 ta。三周后发现，我其实更在意被选择的感觉。"
            className="input-ink mt-3 !text-[0.8rem]"
          />
          <div className="mt-2 flex justify-end">
            <button type="button" onClick={saveNote} className="btn-quiet !text-[0.7rem]">
              保存复盘
            </button>
          </div>
        </section>

        <div className="mt-5 flex items-center justify-center gap-2 pb-2">
          <TimerReset className="h-3.5 w-3.5 text-muted/50" />
          <p className="text-[0.62rem] text-muted/45">记录只存在本机</p>
        </div>
      </div>

      {selected && (
        <CardSheet
          card={selected.card}
          reversed={selected.reversed}
          position={selected.position.label}
          core={selected.core}
          lens={selected.lens}
          mode="reading"
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
