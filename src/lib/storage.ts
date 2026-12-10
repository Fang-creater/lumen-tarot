import type { Reading } from './reading'
import type { TopicId } from '../data/spreads'
import type { Orientation, TimeFactor } from './draw'
import type { ChatMessage } from './llm'

export interface SavedReading {
  id: string
  createdAt: number
  question: string
  anchor?: string
  mood?: string
  topic: TopicId
  spreadId: string
  seed: number
  timeFactor: TimeFactor
  cards: { positionKey: string; cardId: string; orientation: Orientation }[]
  reading: Reading
  aiText?: string
  chat: ChatMessage[]
  note?: string
  /** 用户自己定的 72 小时行动 */
  action?: string
  /** 行动到期回看时间 */
  actionDueAt?: number
  /** 是否已完成行动；未回看时为空 */
  actionDone?: boolean
  /** 完成 72 小时回看的时间 */
  actionReviewedAt?: number
  /** 回看时写下的补充 */
  actionNote?: string
}

export const FOLLOW_UP_MS = 72 * 60 * 60 * 1000

export function isFollowUpDue(record: SavedReading, now = Date.now()): boolean {
  return Boolean(record.action && record.actionDueAt && record.actionDueAt <= now && !record.actionReviewedAt)
}

export function followUpStatus(record: SavedReading, now = Date.now()): 'none' | 'pending' | 'due' | 'done' | 'missed' {
  if (!record.action || !record.actionDueAt) return 'none'
  if (record.actionReviewedAt) return record.actionDone ? 'done' : 'missed'
  return record.actionDueAt <= now ? 'due' : 'pending'
}

const HISTORY_KEY = 'lumen.history.v1'
const MAX_HISTORY = 40

export function loadHistory(): SavedReading[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const list = JSON.parse(raw) as SavedReading[]
    if (!Array.isArray(list)) return []
    return list.filter((r) => r && r.id && r.reading).sort((a, b) => b.createdAt - a.createdAt)
  } catch {
    return []
  }
}

function persist(list: SavedReading[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_HISTORY)))
  } catch {
    /* 空间不足时静默失败，不影响当前解读 */
  }
}

export function addReading(record: SavedReading): SavedReading[] {
  const list = [record, ...loadHistory().filter((r) => r.id !== record.id)].slice(0, MAX_HISTORY)
  persist(list)
  return list
}

export function updateReading(id: string, patch: Partial<SavedReading>): SavedReading[] {
  const list = loadHistory().map((r) => (r.id === id ? { ...r, ...patch } : r))
  persist(list)
  return list
}

export function deleteReading(id: string): SavedReading[] {
  const list = loadHistory().filter((r) => r.id !== id)
  persist(list)
  return list
}

export function clearHistory(): SavedReading[] {
  try {
    localStorage.removeItem(HISTORY_KEY)
  } catch {
    /* ignore */
  }
  return []
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function formatDate(ts: number): string {
  const d = new Date(ts)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  if (sameDay) return `今天 ${time}`
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${time}`
}

const DAILY_KEY = 'lumen.daily.v1'

export interface DailyState {
  date: string
  cardId: string
  orientation: Orientation
  revealed: boolean
}

export function localDateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function loadDaily(): DailyState | null {
  try {
    const raw = localStorage.getItem(DAILY_KEY)
    if (!raw) return null
    const state = JSON.parse(raw) as DailyState
    if (state.date !== localDateKey()) return null
    return state
  } catch {
    return null
  }
}

export function saveDaily(state: DailyState) {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}
