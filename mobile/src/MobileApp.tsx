import { useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapacitorApp } from '@capacitor/app'
import { deckIndex } from '../../src/data'
import type { TopicId } from '../../src/data/spreads'
import type { AiSettings } from '../../src/lib/llm'
import { loadAiSettings, saveAiSettings } from '../../src/lib/llm'
import type { SavedReading } from '../../src/lib/storage'
import { clearHistory, deleteReading, isFollowUpDue, loadHistory, updateReading } from '../../src/lib/storage'
import HomeScreen from './screens/HomeScreen'
import RecordsScreen from './screens/RecordsScreen'
import LibraryScreen from './screens/LibraryScreen'
import SettingsScreen from './screens/SettingsScreen'
import DrawFlow from './screens/DrawFlow'
import RecordDetail from './screens/RecordDetail'
import AboutScreen from './screens/AboutScreen'
import { BottomNav, type Tab } from './components/Chrome'

type View =
  | { kind: 'tabs'; tab: Tab }
  | { kind: 'reading'; topic?: TopicId; from: Tab }
  | { kind: 'record'; id: string }
  | { kind: 'about' }

export default function MobileApp() {
  const [view, setView] = useState<View>({ kind: 'tabs', tab: 'home' })
  const [history, setHistory] = useState<SavedReading[]>(() => loadHistory())
  const [ai, setAi] = useState<AiSettings>(() => loadAiSettings())
  const contentRef = useRef<HTMLDivElement>(null)

  const followUp = useMemo(() => history.find((r) => isFollowUpDue(r)) ?? null, [history])
  const deck = deckIndex.all

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }, [view])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let handle: { remove: () => Promise<void> } | undefined
    CapacitorApp.addListener('backButton', () => {
      if (view.kind === 'reading') setView({ kind: 'tabs', tab: view.from })
      else if (view.kind === 'record') setView({ kind: 'tabs', tab: 'records' })
      else if (view.kind === 'about') setView({ kind: 'tabs', tab: 'settings' })
      else if (view.tab !== 'home') setView({ kind: 'tabs', tab: 'home' })
      else void CapacitorApp.exitApp()
    }).then((listener) => {
      handle = listener
    })
    return () => {
      void handle?.remove()
    }
  }, [view])

  const openReading = (topic?: TopicId, from: Tab = 'home') => {
    setView({ kind: 'reading', topic, from })
  }

  const openRecord = (id: string) => {
    setView({ kind: 'record', id })
  }

  const handleSaved = () => setHistory(loadHistory())

  const handlePatch = (id: string, patch: Partial<SavedReading>) => {
    setHistory(updateReading(id, patch))
  }

  const handleDelete = (id: string) => {
    setHistory(deleteReading(id))
    setView({ kind: 'tabs', tab: 'records' })
  }

  const handleClear = () => {
    setHistory(clearHistory())
  }

  const saveAi = (next: AiSettings) => {
    setAi(next)
    saveAiSettings(next)
  }

  const record = view.kind === 'record' ? history.find((r) => r.id === view.id) : null

  return (
    <div className="m-app">
      <div className="m-app-bg" />
      <main className="m-shell">
        <div className="m-content" ref={contentRef}>
          {view.kind === 'tabs' && (            <>
              {view.tab === 'home' && (
                <HomeScreen
                  deck={deck}
                  history={history}
                  followUp={followUp}
                  aiReady={ai.enabled && Boolean(ai.apiKey)}
                  onStart={(topic) => openReading(topic, 'home')}
                  onOpenRecord={openRecord}
                  onOpenRecords={() => setView({ kind: 'tabs', tab: 'records' })}
                  onOpenFollowUp={(id) => openRecord(id)}
                />
              )}

              {view.tab === 'records' && (
                <RecordsScreen
                  history={history}
                  deck={deck}
                  onOpen={openRecord}
                  onStart={() => openReading(undefined, 'records')}
                />
              )}

              {view.tab === 'library' && <LibraryScreen deck={deck} />}

              {view.tab === 'settings' && (
                <SettingsScreen
                  ai={ai}
                  onSave={saveAi}
                  historyCount={history.length}
                  onClear={handleClear}
                  onOpenAbout={() => setView({ kind: 'about' })}
                />
              )}
            </>
          )}

          {view.kind === 'reading' && (
            <DrawFlow
              deck={deck}
              ai={ai}
              initialTopic={view.topic}
              onBack={() => setView({ kind: 'tabs', tab: view.from })}
              onHome={() => setView({ kind: 'tabs', tab: 'home' })}
              onOpenSettings={() => setView({ kind: 'tabs', tab: 'settings' })}
              onSaved={handleSaved}
            />
          )}

          {view.kind === 'record' && record && (
            <RecordDetail
              record={record}
              ai={ai}
              onBack={() => setView({ kind: 'tabs', tab: 'records' })}
              onPatch={(patch) => handlePatch(record.id, patch)}
              onDelete={() => handleDelete(record.id)}
              onOpenSettings={() => setView({ kind: 'tabs', tab: 'settings' })}
              onSaved={handleSaved}
            />
          )}

          {view.kind === 'about' && <AboutScreen onBack={() => setView({ kind: 'tabs', tab: 'settings' })} />}
        </div>

        <div id="m-footer-root" />

        {view.kind === 'tabs' && (
          <BottomNav
            active={view.tab}
            onSelect={(tab) => setView({ kind: 'tabs', tab })}
            onStartReading={() => openReading(undefined, view.tab)}
          />
        )}
      </main>
    </div>
  )
}
