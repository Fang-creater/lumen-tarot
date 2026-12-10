import { useEffect, useMemo, useState } from 'react'
import Header from './components/Header'
import Starfield from './components/Starfield'
import Home from './components/Home'
import ReadingFlow from './components/ReadingFlow'
import Archive from './components/Archive'
import Library from './components/Library'
import SettingsModal from './components/SettingsModal'
import AboutModal from './components/AboutModal'
import { deckIndex } from './data'
import type { TopicId } from './data/spreads'
import { loadAiSettings, saveAiSettings } from './lib/llm'
import type { AiSettings } from './lib/llm'
import { addReading, clearHistory, deleteReading, loadHistory, updateReading } from './lib/storage'
import type { SavedReading } from './lib/storage'
import { Moon, ShieldCheck } from 'lucide-react'

type View = 'home' | 'reading' | 'archive' | 'library'

export default function App() {
  const [view, setView] = useState<View>('home')
  const [topic, setTopic] = useState<TopicId | undefined>(undefined)
  const [flowKey, setFlowKey] = useState(0)
  const [history, setHistory] = useState<SavedReading[]>(() => loadHistory())
  const [ai, setAi] = useState<AiSettings>(() => loadAiSettings())
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [archiveOpenId, setArchiveOpenId] = useState<string | null>(null)

  const followUp = useMemo(() => {
    const due = history.find((r) => r.action && r.actionDueAt && r.actionDueAt <= Date.now() && !r.actionReviewedAt)
    return due ? { id: due.id, action: due.action as string, question: due.question } : null
  }, [history])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [view])

  const start = (nextTopic?: TopicId) => {
    setTopic(nextTopic)
    setFlowKey((k) => k + 1)
    setView('reading')
  }

  const navigate = (next: 'home' | 'archive' | 'library') => {
    setArchiveOpenId(null)
    setView(next)
  }

  const openFollowUp = (id: string) => {
    setArchiveOpenId(id)
    setView('archive')
  }

  const openArchive = () => {
    setArchiveOpenId(null)
    setView('archive')
  }

  const saveAi = (next: AiSettings) => {
    setAi(next)
    saveAiSettings(next)
  }

  const handleDelete = (id: string) => setHistory(deleteReading(id))
  const handleNote = (id: string, note: string) => setHistory(updateReading(id, { note }))
  const handlePatch = (id: string, patch: Partial<SavedReading>) => setHistory(updateReading(id, patch))
  const handleClear = () => setHistory(clearHistory())

  const handleSaved = () => setHistory(loadHistory())

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-ink">
      <div className="aurora" />
      <Starfield />
      <div className="grain" />
      <div className="vignette" />

      <Header
        view={view}
        aiReady={ai.enabled && Boolean(ai.apiKey)}
        onNavigate={navigate}
        onSettings={() => setSettingsOpen(true)}
      />

      <main className="relative">
        {view === 'home' && (
          <Home
            deck={deckIndex.all}
            historyCount={history.length}
            followUp={followUp}
            onOpenFollowUp={openFollowUp}
            onStart={start}
            onOpenArchive={openArchive}
            onOpenAbout={() => setAboutOpen(true)}
          />
        )}

        {view === 'reading' && (
          <ReadingFlow
            key={flowKey}
            deck={deckIndex.all}
            ai={ai}
            initialTopic={topic}
            onOpenSettings={() => setSettingsOpen(true)}
            onHome={() => setView('home')}
            onSaved={handleSaved}
          />
        )}

        {view === 'archive' && (
          <Archive
            key={archiveOpenId ?? 'archive'}
            history={history}
            deck={deckIndex.all}
            initialOpenId={archiveOpenId}
            onBack={() => {
              setArchiveOpenId(null)
              setView('home')
            }}
            onStart={() => start(undefined)}
            onDelete={handleDelete}
            onNote={handleNote}
            onPatch={handlePatch}
            onClear={handleClear}
          />
        )}

        {view === 'library' && (
          <Library deck={deckIndex.all} onBack={() => setView('home')} onStart={() => start(undefined)} />
        )}
      </main>

      <Footer
        onAbout={() => setAboutOpen(true)}
        onSettings={() => setSettingsOpen(true)}
        onArchive={openArchive}
        onLibrary={() => setView('library')}
        aiReady={ai.enabled && Boolean(ai.apiKey)}
      />

      {settingsOpen && <SettingsModal ai={ai} onSave={saveAi} onClose={() => setSettingsOpen(false)} />}
      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}
    </div>
  )
}

function Footer({
  onAbout,
  onSettings,
  onArchive,
  onLibrary,
  aiReady,
}: {
  onAbout: () => void
  onSettings: () => void
  onArchive: () => void
  onLibrary: () => void
  aiReady: boolean
}) {
  return (
    <footer className="relative z-10 border-t border-white/6 px-5 py-10 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <Moon className="h-4 w-4 text-gold/70" strokeWidth={1.3} />
              <span className="font-serif text-[0.9rem] tracking-[0.2em] text-mist">微光塔罗</span>
              <span className="font-display text-[0.56rem] tracking-[0.4em] text-gold/50">LUMEN</span>
            </div>
            <p className="mt-3 text-[0.74rem] leading-[1.9] text-muted/70">
              塔罗不替你决定人生。它只是把你还说不出口的那部分，摆到桌面上。
              愿你在每一次抽牌之后，都更靠近自己一点。
            </p>
            <p className="mt-4 flex items-center gap-1.5 text-[0.68rem] text-muted/50">
              <ShieldCheck className="h-3.5 w-3.5" /> 记录仅存本机 · 不提供医疗、法律、投资建议
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-12 gap-y-5 text-[0.76rem] text-muted/80 sm:grid-cols-3">
            <div>
              <p className="text-[0.6rem] tracking-[0.24em] text-gold/50 uppercase">Explore</p>
              <div className="mt-3 flex flex-col gap-2">
                <button type="button" onClick={onArchive} className="text-left transition-colors hover:text-gold-soft">
                  我的记录
                </button>
                <button type="button" onClick={onLibrary} className="text-left transition-colors hover:text-gold-soft">
                  牌义速查
                </button>
                <button type="button" onClick={onAbout} className="text-left transition-colors hover:text-gold-soft">
                  关于塔罗
                </button>
              </div>
            </div>
            <div>
              <p className="text-[0.6rem] tracking-[0.24em] text-gold/50 uppercase">Settings</p>
              <div className="mt-3 flex flex-col gap-2">
                <button type="button" onClick={onSettings} className="text-left transition-colors hover:text-gold-soft">
                  AI 配置 {aiReady ? '· 已连接' : ''}
                </button>
                <button type="button" onClick={onAbout} className="text-left transition-colors hover:text-gold-soft">
                  隐私与边界
                </button>
              </div>
            </div>
            <div>
              <p className="text-[0.6rem] tracking-[0.24em] text-gold/50 uppercase">Crisis</p>
              <div className="mt-3 flex flex-col gap-2">
                <a href="tel:4001619995" className="transition-colors hover:text-rose/90">
                  心理援助 400-161-9995
                </a>
                <a href="tel:120" className="transition-colors hover:text-rose/90">
                  紧急医疗 120
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/6 pt-6 text-[0.66rem] tracking-[0.06em] text-muted/45 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} 微光塔罗 LUMEN · Designed &amp; built by{' '}
            <a
              href="https://github.com/Fang-creater"
              target="_blank"
              rel="noreferrer"
              className="text-gold/55 transition-colors hover:text-gold-soft"
            >
              Fang-creater
            </a>
          </p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="h-3 w-3" /> 本地运行 · 无账号 · 无追踪
          </p>
        </div>
      </div>
    </footer>
  )
}
