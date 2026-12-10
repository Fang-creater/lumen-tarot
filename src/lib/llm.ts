import { Capacitor, CapacitorHttp } from '@capacitor/core'

export type AiMode = 'proxy' | 'direct'

export interface AiSettings {
  enabled: boolean
  mode: AiMode
  baseUrl: string
  apiKey: string
  model: string
  temperature: number
  /** 仅本地代理模式：服务端设置 PROXY_TOKEN 时填写 */
  proxyToken: string
}

export const DEFAULT_AI: AiSettings = {
  enabled: false,
  mode: 'proxy',
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-flash',
  temperature: 0.85,
  proxyToken: '',
}

const SETTINGS_KEY = 'lumen.ai.v1'

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return capacitorAdjusted({ ...DEFAULT_AI })
    return capacitorAdjusted({ ...DEFAULT_AI, ...(JSON.parse(raw) as Partial<AiSettings>) })
  } catch {
    return capacitorAdjusted({ ...DEFAULT_AI })
  }
}

function capacitorAdjusted(settings: AiSettings): AiSettings {
  // APK 内没有本地 Node 代理，统一走原生 HTTP 直连。
  if (Capacitor.isNativePlatform()) return { ...settings, mode: 'direct' }
  return settings
}

export function saveAiSettings(settings: AiSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* 忽略隐私模式下的写入失败 */
  }
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export class AiError extends Error {
  status?: number
  hint?: string
  constructor(message: string, status?: number, hint?: string) {
    super(message)
    this.name = 'AiError'
    this.status = status
    this.hint = hint
  }
}

function endpoints(baseUrl: string): string[] {
  const base = baseUrl.trim().replace(/\/+$/, '')
  if (!base) return []
  if (base.endsWith('/chat/completions')) return [base]
  if (/\/v\d+$/.test(base)) return [`${base}/chat/completions`]
  return [`${base}/v1/chat/completions`, `${base}/chat/completions`]
}

async function readError(res: Response): Promise<AiError> {  let detail = ''
  try {
    const text = await res.text()
    try {
      const json = JSON.parse(text) as { error?: { message?: string }; message?: string }
      detail = json.error?.message || json.message || text
    } catch {
      detail = text
    }
  } catch {
    /* ignore */
  }
  const hint =
    res.status === 401
      ? 'API Key 可能无效或已过期。'
      : res.status === 404
        ? '接口地址可能不对，检查 Base URL 是否包含 /v1。'
        : res.status === 429
          ? '调用太频繁或额度用尽，稍后再试。'
          : res.status >= 500
            ? '服务端暂时不可用，稍后再试。'
            : undefined
  return new AiError(detail.slice(0, 300) || `请求失败（HTTP ${res.status}）`, res.status, hint)
}

export interface StreamOptions {
  settings: AiSettings
  messages: ChatMessage[]
  onDelta?: (delta: string) => void
  signal?: AbortSignal
  maxTokens?: number
}

async function nativeChat(settings: AiSettings, messages: ChatMessage[], maxTokens: number): Promise<string> {
  const url = endpoints(settings.baseUrl)[0]
  if (!url || url.startsWith('/')) {
    throw new AiError('Android 版需要完整的接口地址', undefined, '请在「AI 设置」里填写 https://api.deepseek.com/v1 这类完整 Base URL。')
  }

  let res
  try {
    res = await CapacitorHttp.request({
      url,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      data: {
        model: settings.model,
        messages,
        stream: false,
        temperature: settings.temperature,
        max_tokens: maxTokens,
      },
      responseType: 'json',
      connectTimeout: 30_000,
      readTimeout: 120_000,
    })
  } catch (err) {
    throw new AiError(
      `无法连接 AI 接口：${err instanceof Error ? err.message : '未知错误'}`,
      undefined,
      '检查手机网络与 Base URL；部分网络需要代理。',
    )
  }

  let data: any = res.data
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      /* 保留原文 */
    }
  }

  if (res.status >= 400) {
    const message =
      (data && (data.error?.message || data.message)) || `请求失败（HTTP ${res.status}）`
    throw new AiError(String(message).slice(0, 300), res.status)
  }

  const content = data?.choices?.[0]?.message?.content
  if (!content) {
    throw new AiError('模型没有返回内容', undefined, '检查模型名称是否正确，或换一个兼容的模型。')
  }
  return String(content)
}

export async function streamChat({ settings, messages, onDelta, signal, maxTokens = 1800 }: StreamOptions): Promise<string> {
  if (!settings.apiKey) {
    throw new AiError('还没有填写 API Key', undefined, '打开「AI 设置」填入你的密钥，或继续使用本地镜读。')
  }

  // Android / iOS：WebView 的 fetch 会被 CORS 限制，改用 Capacitor 原生 HTTP。
  // 原生端不支持 SSE 流式；一次性返回完整文本，界面仍会正常显示。
  if (Capacitor.isNativePlatform()) {
    const full = await nativeChat(settings, messages, maxTokens)
    onDelta?.(full)
    return full
  }

  const candidates = settings.mode === 'proxy' ? ['/api/chat'] : endpoints(settings.baseUrl)
  if (!candidates.length) {
    throw new AiError('还没有填写接口地址', undefined, '在「AI 设置」里填写 Base URL，例如 https://api.deepseek.com/v1。')
  }

  let lastError: unknown = null
  for (const url of candidates) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      }
      if (settings.mode === 'proxy') {
        headers['x-llm-base'] = settings.baseUrl
        headers['x-llm-key'] = settings.apiKey
        headers['x-llm-model'] = settings.model
        if (settings.proxyToken.trim()) headers['x-proxy-token'] = settings.proxyToken.trim()
      } else {
        headers.Authorization = `Bearer ${settings.apiKey}`
      }

      const res = await fetch(url, {
        method: 'POST',
        headers,
        signal,
        body: JSON.stringify({
          model: settings.model,
          messages,
          stream: true,
          temperature: settings.temperature,
          max_tokens: maxTokens,
        }),
      })

      if (!res.ok) throw await readError(res)
      if (!res.body) throw new AiError('接口没有返回流式内容', undefined, '可以改用「本地镜读」，或在设置里检查模型是否支持 stream。')

      const reader = res.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let buffer = ''
      let full = ''
      let done = false

      while (!done) {
        const { value, done: streamDone } = await reader.read()
        if (streamDone) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const rawLine of lines) {
          const line = rawLine.trim()
          if (!line || line.startsWith(':')) continue
          if (!line.startsWith('data:')) continue
          const data = line.slice(5).trim()
          if (data === '[DONE]') {
            done = true
            break
          }
          try {
            const json = JSON.parse(data) as {
              choices?: { delta?: { content?: string }; message?: { content?: string } }[]
            }
            const delta = json.choices?.[0]?.delta?.content ?? json.choices?.[0]?.message?.content ?? ''
            if (delta) {
              full += delta
              onDelta?.(delta)
            }
          } catch {
            /* 跳过无法解析的行（注释或心跳） */
          }
        }
      }

      if (!full.trim()) {
        throw new AiError('模型没有返回内容', undefined, '检查模型名称是否正确，或换一个兼容的模型。')
      }
      return full
    } catch (err) {
      lastError = err
      if (err instanceof DOMException && err.name === 'AbortError') throw err
      if (err instanceof AiError && (err.status === 401 || err.status === 403)) throw err
    }
  }

  if (lastError instanceof Error) {
    const hint = (lastError as AiError).hint
    throw new AiError(lastError.message, (lastError as AiError).status, hint || '检查接口地址、Key 与模型名；跨域被拦截时可以改用服务端代理模式。')
  }
  throw new AiError('无法连接 AI 服务')
}

export async function testConnection(settings: AiSettings): Promise<string> {
  const text = await streamChat({
    settings,
    messages: [
      { role: 'system', content: '你是连通性测试助手，只回复「连接正常」。' },
      { role: 'user', content: 'ping' },
    ],
    maxTokens: 20,
  })
  return text.trim()
}
