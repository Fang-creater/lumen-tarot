import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { X, Loader2, Check, AlertTriangle, Server, Globe, KeyRound, ExternalLink } from 'lucide-react'
import type { AiSettings } from '../lib/llm'
import { testConnection } from '../lib/llm'
import { useFocusTrap } from '../lib/useFocusTrap'

interface SettingsModalProps {
  ai: AiSettings
  onSave: (next: AiSettings) => void
  onClose: () => void
}

export default function SettingsModal({ ai, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<AiSettings>({ ...ai })
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testState, setTestState] = useState<'idle' | 'ok' | 'fail'>('idle')
  const [testMsg, setTestMsg] = useState('')
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose)
  const native = Capacitor.isNativePlatform()

  const update = <K extends keyof AiSettings>(key: K, value: AiSettings[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }))

  const runTest = async () => {
    setTesting(true)
    setTestState('idle')
    setTestMsg('')
    try {
      const reply = await testConnection({ ...draft, enabled: true })
      setTestState('ok')
      setTestMsg(reply.slice(0, 80) || '连接正常')
    } catch (err) {
      setTestState('fail')
      setTestMsg(err instanceof Error ? err.message : '连接失败')
    } finally {
      setTesting(false)
    }
  }

  const handleSave = () => {
    const next: AiSettings = {
      ...draft,
      baseUrl: draft.baseUrl.trim(),
      apiKey: draft.apiKey.trim(),
      model: draft.model.trim(),
      proxyToken: draft.proxyToken.trim(),
      enabled: draft.enabled && Boolean(draft.apiKey.trim()),
    }
    onSave(next)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6">
      <button type="button" aria-label="关闭" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-gold/20 bg-ink-2 sm:rounded-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/8 bg-ink-2/95 px-6 py-4 backdrop-blur">
          <div>
            <p id="settings-title" className="serif text-lg text-mist">AI 设置</p>
            <p className="mt-0.5 text-[0.66rem] tracking-[0.1em] text-muted">接入你自己的模型，让解读更贴身</p>
          </div>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted hover:text-mist" aria-label="关闭">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.04] p-4">
            <p className="text-[0.8rem] leading-[1.9] text-mist/75">
              <span className="text-emerald-200/80">本地镜读一直在工作</span>
              ：不配置 AI，网站也能生成完整的牌义、牌间关系与可执行建议。接入 AI 后，会增加「结合近况的深读」和「追问对话」。
            </p>
          </div>

          <div>
            <p className="text-[0.68rem] tracking-[0.22em] text-gold/70 uppercase">连接方式</p>
            {native && (
              <p className="mt-2 rounded-lg border border-emerald-300/15 bg-emerald-300/[0.04] px-3 py-2 text-[0.72rem] leading-[1.75] text-mist/70">
                Android 版使用系统原生 HTTP 直连，不需要启动本地代理；请填写完整的 Base URL（例如 https://api.deepseek.com/v1）。
              </p>
            )}
            <div className={`mt-3 grid gap-2 sm:grid-cols-2 ${native ? 'hidden' : ''}`}>
              <button
                type="button"
                onClick={() => update('mode', 'proxy')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  draft.mode === 'proxy' ? 'border-gold/55 bg-gold/8' : 'border-white/10 hover:border-gold/30'
                }`}
              >
                <span className="flex items-center gap-2 text-[0.85rem] text-mist">
                  <Server className="h-4 w-4 text-gold/80" /> 本地代理（推荐）
                </span>
                <span className="mt-2 block text-[0.72rem] leading-[1.7] text-muted">
                  经同目录的 <code className="text-gold/70">server.mjs</code> 转发，规避浏览器跨域限制。
                </span>
              </button>
              <button
                type="button"
                onClick={() => update('mode', 'direct')}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  draft.mode === 'direct' ? 'border-gold/55 bg-gold/8' : 'border-white/10 hover:border-gold/30'
                }`}
              >
                <span className="flex items-center gap-2 text-[0.85rem] text-mist">
                  <Globe className="h-4 w-4 text-gold/80" /> 浏览器直连
                </span>
                <span className="mt-2 block text-[0.72rem] leading-[1.7] text-muted">
                  适合支持 CORS 的接口；部署为纯静态页时使用。
                </span>
              </button>
            </div>
          </div>

          {draft.mode === 'proxy' && (
            <label className="block">
              <span className="flex items-center justify-between text-[0.68rem] tracking-[0.18em] text-gold/70 uppercase">
                代理令牌
                <span className="normal-case tracking-normal text-muted/60">可选</span>
              </span>
              <input
                type="password"
                value={draft.proxyToken}
                onChange={(e) => update('proxyToken', e.target.value)}
                placeholder="服务端 PROXY_TOKEN"
                className="input-ink mt-2 !text-[0.85rem]"
                autoComplete="off"
                spellCheck={false}
              />
              <span className="mt-1.5 block text-[0.68rem] leading-[1.7] text-muted/70">
                仅当启动 server.mjs 时设置了 PROXY_TOKEN 才需要填写；普通本机使用留空。
              </span>
            </label>
          )}

          <div className="space-y-4">
            <label className="block">
              <span className="flex items-center justify-between text-[0.68rem] tracking-[0.18em] text-gold/70 uppercase">
                Base URL
                <span className="normal-case tracking-normal text-muted/60">OpenAI 兼容</span>
              </span>
              <input
                value={draft.baseUrl}
                onChange={(e) => update('baseUrl', e.target.value)}
                placeholder="https://api.deepseek.com/v1"
                className="input-ink mt-2 !text-[0.85rem]"
                spellCheck={false}
              />
              <span className="mt-1.5 block text-[0.68rem] leading-[1.7] text-muted/70">
                例如 https://api.openai.com/v1、https://api.deepseek.com/v1、https://api.moonshot.cn/v1。
                DeepSeek API 为预付费按量计费，需先充值；免费的网页版聊天不包含 API。
              </span>
            </label>

            <label className="block">
              <span className="flex items-center justify-between text-[0.68rem] tracking-[0.18em] text-gold/70 uppercase">
                <span className="flex items-center gap-1.5">
                  <KeyRound className="h-3 w-3" /> API Key
                </span>
                <button type="button" onClick={() => setShowKey((v) => !v)} className="text-[0.66rem] normal-case tracking-normal text-muted hover:text-gold/80">
                  {showKey ? '隐藏' : '显示'}
                </button>
              </span>
              <input
                type={showKey ? 'text' : 'password'}
                value={draft.apiKey}
                onChange={(e) => update('apiKey', e.target.value)}
                placeholder="sk-..."
                className="input-ink mt-2 !text-[0.85rem]"
                autoComplete="off"
                spellCheck={false}
              />
              <span className="mt-1.5 block text-[0.68rem] leading-[1.7] text-muted/70">
                只保存在本机浏览器 localStorage，不会上传到任何第三方；请勿在公共电脑上保存。
              </span>
            </label>

            <label className="block">
              <span className="text-[0.68rem] tracking-[0.18em] text-gold/70 uppercase">模型</span>
              <input
                value={draft.model}
                onChange={(e) => update('model', e.target.value)}
                placeholder="deepseek-flash"
                className="input-ink mt-2 !text-[0.85rem]"
                spellCheck={false}
              />
            </label>

            <div>
              <div className="flex items-center justify-between">
                <span className="text-[0.68rem] tracking-[0.18em] text-gold/70 uppercase">温度</span>
                <span className="num text-[0.72rem] text-muted">{draft.temperature.toFixed(2)}</span>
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
              <div className="mt-1.5 flex justify-between text-[0.62rem] text-muted/60">
                <span>更克制</span>
                <span>更有想象力</span>
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/8 px-4 py-3">
            <span>
              <span className="block text-[0.85rem] text-mist">启用 AI 深读与追问</span>
              <span className="mt-0.5 block text-[0.7rem] text-muted">关闭后只使用本地镜读，不会发出任何网络请求。</span>
            </span>
            <span className={`relative h-6 w-11 rounded-full transition-colors ${draft.enabled ? 'bg-gold/70' : 'bg-white/12'}`}>
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => update('enabled', e.target.checked)}
                className="peer sr-only"
              />
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-ink shadow transition-all ${draft.enabled ? 'left-[1.4rem]' : 'left-0.5'}`}
              />
            </span>
          </label>

          {testState !== 'idle' && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-[0.78rem] leading-[1.8] ${
                testState === 'ok'
                  ? 'border-emerald-300/25 bg-emerald-300/[0.06] text-emerald-100/80'
                  : 'border-rose/25 bg-rose/[0.06] text-rose-100/80'
              }`}
            >
              {testState === 'ok' ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>{testState === 'ok' ? `连接成功：${testMsg}` : testMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-5">
            <button
              type="button"
              onClick={runTest}
              disabled={testing || !draft.apiKey.trim()}
              className="btn-ghost !py-2.5"
            >
              {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {testing ? '测试中…' : '测试连接'}
            </button>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-quiet">
                取消
              </button>
              <button type="button" onClick={handleSave} className="btn-gold !py-2.5">
                保存设置
              </button>
            </div>
          </div>

          <p className="flex items-start gap-1.5 text-[0.66rem] leading-[1.8] text-muted/60">
            <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
            AI 生成内容可能有误，请把它当作另一种视角，而不是结论。涉及医疗、法律、投资的决定，请咨询专业人士。
          </p>
        </div>
      </div>
    </div>
  )
}
