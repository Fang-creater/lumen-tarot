import type { ReactNode } from 'react'
import { BookHeart, ChevronLeft, Feather, Flower2, House, MoonStar } from 'lucide-react'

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

const NAV_ITEMS: { id: Tab | 'draw'; label: string; icon: typeof House }[] = [
  { id: 'home', label: '首页', icon: House },
  { id: 'draw', label: '抽牌', icon: MoonStar },
  { id: 'records', label: '记录', icon: BookHeart },
  { id: 'library', label: '牌库', icon: Flower2 },
  { id: 'settings', label: '我的', icon: Feather },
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
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = active === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`m-tab ${isActive ? 'm-tab-active' : ''}`}
              onClick={() => (item.id === 'draw' ? onStartReading() : onSelect(item.id))}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
            >
              <span className="m-tab-icon">
                <Icon />
              </span>
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
