import type { HealthResult } from '../../shared/types'
import type { OllamaMessage } from '../personality/prompt'
import { REPLY_JSON_SCHEMA } from './schema'

export interface ChatRequest {
  model: string
  messages: OllamaMessage[]
  temperature: number
  signal?: AbortSignal
}
export interface LlmClient {
  chatStream(req: ChatRequest): AsyncIterable<string>
}

/** Adapter cho các API OpenAI-compatible (Groq/OpenRouter/Gemini gateway). */
export class OpenAICompatibleClient implements LlmClient {
  constructor(private readonly endpoint: string, private readonly apiKey: string) {}
  async *chatStream(req: ChatRequest): AsyncGenerator<string> {
    const res = await fetch(this.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` }, body: JSON.stringify({ model: req.model, messages: req.messages, temperature: req.temperature, stream: true }), signal: req.signal })
    if (!res.ok || !res.body) throw new OllamaError('OLLAMA_HTTP', `Provider dự phòng báo lỗi ${res.status}`)
    const reader = res.body.getReader(); const decoder = new TextDecoder(); let buffer = ''
    for (;;) { const { done, value } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true }); for (const line of buffer.split('\n').slice(0, -1)) { const clean = line.replace(/^data:\s*/, '').trim(); if (!clean || clean === '[DONE]') continue; const obj = JSON.parse(clean) as { choices?: Array<{ delta?: { content?: string } }> }; const content = obj.choices?.[0]?.delta?.content; if (content) yield content } buffer = buffer.split('\n').at(-1) ?? '' }
  }
}

export class FallbackLlmClient implements LlmClient {
  constructor(private readonly local: LlmClient, private readonly remote?: LlmClient) {}
  async *chatStream(req: ChatRequest): AsyncGenerator<string> {
    if (!this.remote) { yield* this.local.chatStream(req); return }
    try { yield* this.remote.chatStream(req) } catch { yield* this.local.chatStream(req) }
  }
}

export type OllamaErrorCode = 'OLLAMA_UNAVAILABLE' | 'MODEL_MISSING' | 'OLLAMA_HTTP'
export class OllamaError extends Error {
  constructor(
    public readonly code: OllamaErrorCode,
    message: string
  ) {
    super(message)
    this.name = 'OllamaError'
  }
}

export function isAbortError(e: unknown): boolean {
  return (e as { name?: string } | null)?.name === 'AbortError'
}

export class OllamaClient implements LlmClient {
  constructor(
    private readonly baseUrl = 'http://localhost:11434',
    private readonly numCtx = 4096
  ) {}

  private unavailable(): OllamaError {
    return new OllamaError(
      'OLLAMA_UNAVAILABLE',
      `Không kết nối được Ollama tại ${this.baseUrl}. Hãy mở ứng dụng Ollama (biểu tượng ở khay hệ thống) hoặc chạy "ollama serve", rồi thử lại.`
    )
  }

  private missing(model: string): OllamaError {
    return new OllamaError(
      'MODEL_MISSING',
      `Chưa có model "${model}". Mở PowerShell và chạy: ollama pull ${model}`
    )
  }

  async *chatStream(req: ChatRequest): AsyncGenerator<string> {
    let res: Response
    try {
      res = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: req.signal,
        body: JSON.stringify({
          model: req.model,
          messages: req.messages,
          stream: true,
          format: REPLY_JSON_SCHEMA,
          keep_alive: '30m',
          options: { temperature: req.temperature, num_ctx: this.numCtx }
        })
      })
    } catch (e) {
      if (isAbortError(e)) throw e
      throw this.unavailable()
    }
    if (!res.ok || !res.body) {
      const body = await res.text().catch(() => '')
      if (res.status === 404) throw this.missing(req.model)
      throw new OllamaError('OLLAMA_HTTP', `Ollama báo lỗi ${res.status}: ${body.slice(0, 200)}`)
    }

    const reader = res.body.getReader()
    const dec = new TextDecoder()
    let buf = ''
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        let i: number
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim()
          buf = buf.slice(i + 1)
          if (!line) continue
          const obj = JSON.parse(line) as { message?: { content?: string }; error?: string }
          if (obj.error) throw new OllamaError('OLLAMA_HTTP', `Ollama báo lỗi: ${obj.error}`)
          if (obj.message?.content) yield obj.message.content
        }
      }
    } catch (e) {
      if (e instanceof OllamaError || isAbortError(e)) throw e
      if (e instanceof SyntaxError)
        throw new OllamaError('OLLAMA_HTTP', 'Không đọc được phản hồi từ Ollama.')
      throw this.unavailable() // mất kết nối giữa chừng
    } finally {
      try {
        reader.releaseLock()
      } catch {
        /* bỏ qua */
      }
    }
  }

  async checkHealth(model: string): Promise<HealthResult> {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(3000) })
      if (!res.ok)
        return { ok: false, code: 'OLLAMA_UNAVAILABLE', message: this.unavailable().message }
      const data = (await res.json()) as { models?: { name: string }[] }
      const names = (data.models ?? []).map((m) => m.name)
      const wanted = model.includes(':') ? model : `${model}:latest`
      if (!names.includes(wanted))
        return { ok: false, code: 'MODEL_MISSING', message: this.missing(model).message }
      return { ok: true }
    } catch {
      return { ok: false, code: 'OLLAMA_UNAVAILABLE', message: this.unavailable().message }
    }
  }
}
