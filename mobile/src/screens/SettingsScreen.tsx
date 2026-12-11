import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Check, ExternalLink, KeyRound, Loader2, Server, Sparkles, Trash2 } from 'lucide-react'
import type { AiSettings } from '../../../src/lib/llm'
import { testConnection } from '../../../src/lib/llm'
import { ScreenHeader } from '../components/Chrome'

export default function SettingsScreen({
  ai,
  onSave,
  historyCount,
  onClear,
  onOpenAbout,
}: {
  ai: AiSettings
  onSave: (next: AiSettings) => void
  historyCount: number
  onClear: () => void
  onOpenAbout: () => void
}) {
  const [draft, setDraft] = useState<AiSettings>({ ...ai, proxyToken: '' })
  const [saved, setSaved] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testState, setTestState] = useState<'idle' | 'ok' | 'fail'>('idle')
  const [testMsg, setTestMsg] = useState('')
  const native = Capacitor.isNativePlatform()

  const update = <K extends keyof AiSettings>(key: K, value: AiSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const save = () => {
    const next: AiSettings = {
      ...draft,
      mode: native ? 'direct' : draft.mode,
      proxyToken: '',
      baseUrl: draft.baseUrl.trim(),
      apiKey: draft.apiKey.trim(),
      model: draft.model.trim(),
      enabled: draft.enabled && Boolean(draft.apiKey.trim()),
    }
    onSave(next)
    setDraft(next)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }

  const test = async () => {
    setTesting(true)
    setTestState('idle')
    setTestMsg('')
    try {
      const reply = await testConnection({ ...draft, enabled: true })
      setTestState('ok')
      setTestMsg(reply.slice(0, 60) || '连接正常')
    } catch (err) {
      setTestState('fail')
      setTestMsg(err instanceof Error ? err.message : '连接失败')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="m-page">
      <ScreenHeader eyebrow="SETTINGS" title="我的" subtitle="AI、数据与边界" />

      <div className="px-5 pt-2">
        <div className="m-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/25 text-gold-soft">
                <Sparkles className="h-4 w-4" strokeWidth={1.4} />
              </span>
              <div>
                <p className="serif text-[0.96rem] text-mist">启用 AI 深读与追问</p>
                <p className="mt-0.5 text-[0.64rem] text-muted">关闭后只使用本地镜读，不发网络请求</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enabled}
              onClick={() => update('enabled', !draft.enabled)}
              className={`m-switch relative h-6 w-11 shrink-0 rounded-full transition-colors ${draft.enabled ? 'bg-gold/70' : 'bg-white/12'}`}
            >
              <span
                className={`m-switch-knob absolute top-0.5 h-5 w-5 rounded-full bg-ink shadow transition-all ${draft.enabled ? 'left-[1.4rem]' : 'left-0.5'}`}
              />
            </button>
          </div>
        </div>

        <div className="m-card mt-3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[0.64rem] tracking-[0.18em] text-gold/70 uppercase">AI 接口</p>
            <span className="flex items-center gap-1 text-[0.6rem] text-muted/60">
              <Server className="h-3 w-3" /> {native ? '原生直连' : 'OpenAI 兼容'}
            </span>
          </div>

          {native && (
            <p className="mt-3 rounded-lg border border-emerald-300/15 bg-emerald-300/[0.04] px-3 py-2 text-[0.7rem] leading-[1.7] text-mist/70">
              Android App 使用系统原生 HTTP 直连，不需要本地代理。请填写完整 Base URL。
            </p>
          )}

          <label className="mt-4 block">
            <span className="text-[0.62rem] tracking-[0.16em] text-muted/70">Base URL</span>
            <input
              value={draft.baseUrl}
              onChange={(e) => update('baseUrl', e.target.value)}
              placeholder="https://api.deepseek.com/v1"
              className="input-ink mt-1.5 !py-2.5 !text-[0.8rem]"
              spellCheck={false}
            />
          </label>

          <label className="mt-3 block">
            <span className="flex items-center gap-1.5 text-[0.62rem] tracking-[0.16em] text-muted/70">
              <KeyRound className="h-3 w-3" /> API Key
            </span>
            <input
              type="password"
              value={draft.apiKey}
              onChange={(e) => update('apiKey', e.target.value)}
              placeholder="sk-..."
              className="input-ink mt-1.5 !py-2.5 !text-[0.8rem]"
              autoComplete="off"
              spellCheck={false}
            />
            <span className="mt-1 block text-[0.62rem] leading-[1.7] text-muted/55">
              只保存在本机 localStorage，不会上传到任何第三方。
            </span>
          </label>

          <label className="mt-3 block">
            <span className="text-[0.62rem] tracking-[0.16em] text-muted/70">模型</span>
            <input
              value={draft.model}
              onChange={(e) => update('model', e.target.value)}
              placeholder="deepseek-flash"
              className="input-ink mt-1.5 !py-2.5 !text-[0.8rem]"
              spellCheck={false}
            />
          </label>

          <div className="mt-3">
            <div className="flex items-center justify-between">
              <span className="text-[0.62rem] tracking-[0.16em] text-muted/70">温度</span>
              <span className="text-[0.66rem] text-muted">{draft.temperature.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1.2}
              step={0.05}
              value={draft.temperature}
              onChange={(e) => update('temperature', Number(e.target.value))}
              className="range-ink mt-3 w-full"
            />
          </div>

          {testState !== 'idle' && (
            <p
              className={`mt-3 rounded-lg border px-3 py-2 text-[0.7rem] leading-[1.7] ${
                testState === 'ok'
                  ? 'border-emerald-300/25 bg-emerald-300/[0.06] text-emerald-100/80'
                  : 'border-rose/25 bg-rose/[0.06] text-rose-100/80'
              }`}
            >
              {testState === 'ok' ? `连接成功：${testMsg}` : testMsg}
            </p>
          )}

          <div className="mt-4 flex items-center justify-between gap-2">
            <button type="button" onClick={test} disabled={testing || !draft.apiKey.trim()} className="btn-ghost !px-3 !py-2 !text-[0.72rem]">
              {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {testing ? '测试中' : '测试连接'}
            </button>
            <button type="button" onClick={save} className="btn-gold !px-4 !py-2 !text-[0.72rem]">
              {saved ? <Check className="h-3.5 w-3.5" /> : null}
              {saved ? '已保存' : '保存'}
            </button>
          </div>
        </div>

        <div className="m-card mt-3 p-4">
          <p className="text-[0.64rem] tracking-[0.18em] text-gold/70 uppercase">数据</p>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`确定删除本机保存的全部 ${historyCount} 条记录？此操作不可恢复。`)) onClear()
            }}
            className="mt-3 flex w-full items-center justify-between border-t border-white/6 pt-3 text-left"
          >
            <span>
              <span className="block text-[0.84rem] text-mist">清空我的记录</span>
              <span className="mt-0.5 block text-[0.64rem] text-muted">当前 {historyCount} 条，只存在本机</span>
            </span>
            <Trash2 className="h-4 w-4 text-rose/65" />
          </button>
          <button type="button" onClick={onOpenAbout} className="mt-3 flex w-full items-center justify-between border-t border-white/6 pt-3 text-left">
            <span>
              <span className="block text-[0.84rem] text-mist">关于微光塔罗</span>
              <span className="mt-0.5 block text-[0.64rem] text-muted">隐私、使用边界与作者</span>
            </span>
            <ExternalLink className="h-4 w-4 text-gold/60" />
          </button>
        </div>

        <div className="mt-6 rounded-xl border border-rose/15 bg-rose/[0.03] p-4">
          <p className="text-[0.7rem] leading-[1.85] text-mist/65">
            塔罗不是医疗、法律或投资建议。如果你正处在持续的抑郁、被伤害或危险中，请优先联系可信任的人与专业资源：
            <span className="text-rose/90"> 400-161-9995</span>。
          </p>
        </div>

        <p className="mt-6 text-center text-[0.6rem] tracking-[0.08em] text-muted/40">
          微光塔罗 LUMEN · v1.2.0 · © 2026 Fang-creater
        </p>
      </div>
    </div>
  )
}
