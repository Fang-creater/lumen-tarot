import type { ReactNode } from 'react'
import { ChevronLeft, Home, LayoutGrid, NotebookText, Sparkles, UserRound } from 'lucide-react'

export function ScreenHeader({
  title,
  subtitle,
  eyebrow,
  onBack,
  right,
}: {
  title?: string
  subtitle?: string
  eyebrow?: string
  onBack?: () => void
  right?: ReactNode
}) {
  return (
    <header className="m-header">
      <div className="m-header-inner">
        <div className="flex min-w-0 items-center gap-2.5">
          {onBack && (
            <button type="button" className="m-icon-btn shrink-0" onClick={onBack} aria-label="返回">
              <ChevronLeft className="h-5 w-5" strokeWidth={1.6} />
            </button>
          )}
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow !text-[0.56rem] !tracking-[0.3em]">{eyebrow}</p>}
            {title && (
              <h1 className={`m-title truncate ${eyebrow ? 'mt-1 text-[1.15rem]' : 'text-[1.3rem]'}`}>{title}</h1>
            )}
            {subtitle && <p className="mt-0.5 truncate text-[0.68rem] tracking-[0.04em] text-muted/80">{subtitle}</p>}
          </div>
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  )
}

export type Tab = 'home' | 'records' | 'library' | 'settings'

const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'records', label: '记录', icon: NotebookText },
  { id: 'library', label: '牌库', icon: LayoutGrid },
  { id: 'settings', label: '我的', icon: UserRound },
]

export function BottomNav({
  active,
  onSelect,
  onStartReading,
}: {
  active: Tab
  onSelect: (tab: Tab) => void
  onStartReading: () => void
}) {
  return (
    <nav className="m-tabbar" aria-label="主导航">
      <div className="m-tabbar-inner">
        <button
          type="button"
          className={`m-tab ${active === 'home' ? 'm-tab-active' : ''}`}
          onClick={() => onSelect('home')}
          aria-current={active === 'home' ? 'page' : undefined}
        >
          <Home />
          <span>首页</span>
        </button>

        <button type="button" className="m-tab" onClick={onStartReading} aria-label="开始抽牌">
          <span className="relative -mt-4 flex h-12 w-12 items-center justify-center rounded-full border border-gold/55 bg-gradient-to-br from-[#e9d3a6] to-[#b8894b] text-[#191206] shadow-[0_12px_30px_-12px_rgba(214,181,122,0.9)]">
            <Sparkles className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <span className="-mt-0.5">抽牌</span>
        </button>

        {TABS.slice(1).map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className={`m-tab ${active === item.id ? 'm-tab-active' : ''}`}
              onClick={() => onSelect(item.id)}
              aria-current={active === item.id ? 'page' : undefined}
            >
              <Icon />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
