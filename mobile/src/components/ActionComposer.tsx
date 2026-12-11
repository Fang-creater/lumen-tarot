import { useState } from 'react'
import { Check, TimerReset } from 'lucide-react'
import { FOLLOW_UP_MS, updateReading } from '../../../src/lib/storage'

export default function ActionComposer({ savedId, onSaved }: { savedId: string | null; onSaved: () => void }) {
  const [action, setAction] = useState('')
  const [dueAt, setDueAt] = useState<number | null>(null)
  const [error, setError] = useState('')

  const save = () => {
    const text = action.trim()
    if (!text) return
    if (!savedId) {
      setError('记录还没有准备好，稍等几秒再试。')
      return
    }
    const due = Date.now() + FOLLOW_UP_MS
    updateReading(savedId, {
      action: text,
      actionDueAt: due,
      actionDone: undefined,
      actionReviewedAt: undefined,
      actionNote: undefined,
    })
    setDueAt(due)
    setError('')
    onSaved()
  }

  const dueLabel = dueAt
    ? new Date(dueAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <section className="m-card mt-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow !text-[0.54rem]">NEXT 72 HOURS</p>
          <h2 className="m-title mt-1.5 text-[1rem]">把出口收窄成一件小事</h2>
        </div>
        <TimerReset className="h-4 w-4 text-gold/45" />
      </div>
      <p className="mt-2 text-[0.74rem] leading-[1.85] text-muted">
        三天后打开「记录」，会看到一次回看提醒。不是监督，只是给这次抽牌一个落点。
      </p>
      <div className="mt-3 flex gap-2">
        <input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          maxLength={80}
          placeholder="例：周二 20:00 前给他发一条明确的消息"
          className="input-ink flex-1 !py-2.5 !text-[0.78rem]"
          aria-label="接下来 72 小时要做的事"
        />
        <button type="button" onClick={save} disabled={!action.trim()} className="btn-gold shrink-0 !px-4 !py-2 !text-[0.72rem]">
          {dueAt ? '更新' : '存下'}
        </button>
      </div>
      {error && <p className="mt-2 text-[0.7rem] text-rose/80">{error}</p>}
      {dueAt && !error && (
        <p className="mt-2 flex items-center gap-1.5 text-[0.68rem] text-emerald-200/70">
          <Check className="h-3 w-3" /> 已记下，{dueLabel} 回看
        </p>
      )}
    </section>
  )
}
