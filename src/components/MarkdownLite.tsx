import type { ReactNode } from 'react'

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|「[^」]{1,40}」)/g).filter(Boolean)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={`${keyPrefix}-${i}`} className="rounded bg-white/8 px-1.5 py-0.5 text-[0.85em] text-gold-soft">
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('「') && part.endsWith('」')) {
      return (
        <em key={`${keyPrefix}-${i}`} className="not-italic text-rose/90">
          {part}
        </em>
      )
    }
    return <span key={`${keyPrefix}-${i}`}>{part}</span>
  })
}

/** 轻量 Markdown：仅支持标题、无序列表、粗体、行内代码与段落，够 AI 输出使用。 */
export default function MarkdownLite({ text, className = '' }: { text: string; className?: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let list: string[] = []
  let key = 0
  let lastHeading = ''

  const flushList = () => {
    if (!list.length) return
    blocks.push(
      <ul key={`ul-${key++}`}>
        {list.map((item, i) => (
          <li key={i}>{renderInline(item, `li-${key}-${i}`)}</li>
        ))}
      </ul>,
    )
    list = []
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      flushList()
      continue
    }
    if (/^#{1,4}\s/.test(line)) {
      flushList()
      const content = line.replace(/^#{1,4}\s*/, '')
      lastHeading = content
      blocks.push(<h3 key={`h-${key++}`}>{renderInline(content, `h-${key}`)}</h3>)
      continue
    }
    if (/^[-*]\s+/.test(line)) {
      list.push(line.replace(/^[-*]\s+/, ''))
      continue
    }
    flushList()
    if (/^能量词[:：]/.test(line)) {
      const value = line.replace(/^能量词[:：]\s*/, '')
      const underHeading = lastHeading.includes('能量词')
      blocks.push(
        <p key={`e-${key++}`} className="!my-4">
          {!underHeading && <span className="mr-3 text-[0.75rem] tracking-[0.24em] text-muted">能量词</span>}
          <span className="font-serif text-xl tracking-[0.2em] text-gold-soft">{renderInline(value, `e-${key}`)}</span>
        </p>,
      )
      continue
    }
    blocks.push(<p key={`p-${key++}`}>{renderInline(line, `p-${key}`)}</p>)
  }
  flushList()

  return <div className={`prose-lumen ${className}`}>{blocks}</div>
}
