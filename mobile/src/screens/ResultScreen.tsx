import { useState } from 'react'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import type { Reading, ReadingCard } from '../../../src/lib/reading'
import type { Spread } from '../../../src/data/spreads'
import type { AiSettings } from '../../../src/lib/llm'
import type { TimeFactor } from '../../../src/lib/draw'
import { TIME_LABEL } from '../../../src/lib/draw'
import CompositeReport from '../components/MobileReport'
import CardSheet from '../components/CardSheet'
import ActionComposer from '../components/ActionComposer'
import AiDeepRead from '../components/AiDeepRead'
import ChatPanel from '../components/ChatPanel'
import { ScreenHeader } from '../components/Chrome'

export default function ResultScreen({
  reading,
  spread,
  question,
  anchor,
  mood,
  timeFactor,
  ai,
  savedId,
  onBack,
  onHome,
  onAgain,
  onOpenSettings,
  onSaved,
}: {
  reading: Reading
  spread: Spread
  question: string
  anchor: string
  mood: string
  timeFactor: TimeFactor
  ai: AiSettings
  savedId: string | null
  onBack: () => void
  onHome: () => void
  onAgain: () => void
  onOpenSettings: () => void
  onSaved: () => void
}) {
  const [selected, setSelected] = useState<ReadingCard | null>(null)

  return (
    <div className="m-page-immersive">
      <ScreenHeader eyebrow="YOUR READING" title="解读" onBack={onBack} />

      <div className="px-5 pt-1">
        <p className="eyebrow !text-xs tracking-[0.26em] text-gold/60">
          {TIME_LABEL[timeFactor]} · {spread.name}
        </p>
        <h1 className="m-title mt-2 text-[1.35rem] leading-[1.55]">{question}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted/70">
          <span>{reading.cards.length} 张</span>
          <span className="h-2 w-px bg-white/15" />
          <span>{mood ? `心情 ${mood}` : savedId ? '牌面已记录' : '未保存'}</span>
          {anchor && (
            <>
              <span className="h-2 w-px bg-white/15" />
              <span className="truncate">已结合近况</span>
            </>
          )}
        </div>

        <div className="mt-4">
          <CompositeReport reading={reading} onOpenCard={setSelected} />
        </div>

        {savedId && <ActionComposer savedId={savedId} onSaved={onSaved} />}

        <AiDeepRead
          reading={reading}
          question={question}
          anchor={anchor}
          mood={mood}
          spread={spread}
          timeFactor={timeFactor}
          ai={ai}
          savedId={savedId}
          onSaved={onSaved}
          onOpenSettings={onOpenSettings}
        />

        <ChatPanel
          reading={reading}
          ai={ai}
          savedId={savedId}
          onSaved={onSaved}
          onOpenSettings={onOpenSettings}
        />

        <div className="mt-5 flex items-center justify-between">
          <button type="button" onClick={onHome} className="btn-quiet !text-[0.82rem]">
            <ArrowLeft className="h-3.5 w-3.5" /> 回首页
          </button>
          <button type="button" onClick={onAgain} className="btn-ghost !py-2 !text-[0.82rem]">
            <RotateCcw className="h-3.5 w-3.5" /> 再抽一次
          </button>
        </div>

        <p className="mt-5 text-center text-xs leading-[1.8] text-muted/45">
          {savedId ? '记录已自动保存在本机' : '本次解读未能保存，请检查本机存储空间'}
          <br />
          牌显示的是当下能量，你的选择随时可以改变走向。
        </p>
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
