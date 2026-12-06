import { useEffect, useState } from 'react'
import { Moon, Settings2, Sparkles, Archive, ArrowLeft, LayoutGrid } from 'lucide-react'

interface HeaderProps {
  view: 'home' | 'reading' | 'archive' | 'library'
  aiReady: boolean
  onNavigate: (view: 'home' | 'archive' | 'library') => void
  onSettings: () => void
}

export default function Header({ view, aiReady, onNavigate, onSettings }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-40 transition-colors duration-500 ${
        scrolled ? 'border-b border-white/6 bg-ink/80 backdrop-blur-xl' : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-8">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="group flex items-center gap-3 text-left"
          aria-label="回到首页"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-gold/35 bg-ink/60 backdrop-blur">
            <Moon className="h-4 w-4 text-gold-soft transition-transform duration-500 group-hover:-rotate-12" strokeWidth={1.4} />
            <span className="absolute inset-0 rounded-full border border-gold/10" />
          </span>
          <span className="leading-none">
            <span className="block font-serif text-[0.98rem] tracking-[0.24em] text-mist">微光塔罗</span>
            <span className="mt-1 block font-display text-[0.58rem] tracking-[0.5em] text-gold/60">LUMEN</span>
          </span>
        </button>

        <nav className="hidden items-center gap-7 text-[0.78rem] tracking-[0.18em] text-muted md:flex">
          {view === 'home' ? (
            <>
              <a href="#topics" className="transition-colors hover:text-gold-soft">心事</a>
              <a href="#daily" className="transition-colors hover:text-gold-soft">今日一牌</a>
              <button type="button" onClick={() => onNavigate('library')} className="transition-colors hover:text-gold-soft">
                牌库
              </button>
              <button type="button" onClick={() => onNavigate('archive')} className="transition-colors hover:text-gold-soft">
                我的记录
              </button>
            </>
          ) : (
            <button type="button" onClick={() => onNavigate('home')} className="flex items-center gap-2 transition-colors hover:text-gold-soft">
              <ArrowLeft className="h-3.5 w-3.5" /> 回到首页
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-white/8 px-3 py-1.5 text-[0.66rem] tracking-[0.16em] text-muted sm:flex">
            <span className={`h-1.5 w-1.5 rounded-full ${aiReady ? 'bg-emerald-300/80' : 'bg-gold/60'}`} />
            {aiReady ? 'AI 深读已连接' : '本地镜读'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/8 text-muted transition-colors hover:border-gold/40 hover:text-gold-soft md:hidden"
            aria-label="牌义速查"
          >
            <LayoutGrid className="h-4 w-4" strokeWidth={1.4} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('archive')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/8 text-muted transition-colors hover:border-gold/40 hover:text-gold-soft md:hidden"
            aria-label="我的记录"
          >
            <Archive className="h-4 w-4" strokeWidth={1.4} />
          </button>
          <button
            type="button"
            onClick={onSettings}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/8 text-muted transition-colors hover:border-gold/40 hover:text-gold-soft"
            aria-label="AI 设置"
          >
            <Settings2 className="h-4 w-4" strokeWidth={1.4} />
          </button>
        </div>
      </div>
      <div className={`hairline mx-auto max-w-6xl transition-opacity duration-500 ${scrolled ? 'opacity-40' : 'opacity-0'}`} />
    </header>
  )
}

export function Sparkle({ className = '' }: { className?: string }) {
  return <Sparkles className={className} strokeWidth={1.3} />
}
