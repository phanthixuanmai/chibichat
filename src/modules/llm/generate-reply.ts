import type { OllamaMessage } from '../personality/prompt'
import type { LlmClient } from './client'
import { parseReply, type CharacterReply } from './schema'
import { SpeechStreamExtractor } from './speech-extractor'

export const MAX_RETRIES = 2
const TEMPERATURES = [0.7, 0.4, 0.2]

export interface GenerateOptions {
  client: LlmClient
  model: string
  messages: OllamaMessage[]
  signal?: AbortSignal
  onSpeechDelta?: (text: string) => void
  onRetry?: (attempt: number, reason: string) => void
}
export interface GenerateResult {
  reply: CharacterReply
  attempts: number
  usedFallback: boolean
  raw: string
}

/** Fallback: cả đoạn là speech, emotion = neutral. */
export function fallbackReply(raw: string): CharacterReply {
  const trimmed = raw.trim()
  const text = trimmed.startsWith('{') ? new SpeechStreamExtractor().feed(trimmed).trim() : trimmed
  return {
    speech: text || '...',
    action: '',
    emotion: 'neutral',
    emotion_intensity: 0,
    inner_thought: '',
    memory_note: ''
  }
}

export async function generateReply(o: GenerateOptions): Promise<GenerateResult> {
  let lastRaw = ''
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const extractor = new SpeechStreamExtractor()
    let raw = ''
    for await (const chunk of o.client.chatStream({
      model: o.model,
      messages: o.messages,
      temperature: TEMPERATURES[attempt],
      signal: o.signal
    })) {
      raw += chunk
      const delta = extractor.feed(chunk)
      if (delta) o.onSpeechDelta?.(delta)
    }
    lastRaw = raw
    const parsed = parseReply(raw)
    if (parsed.ok) return { reply: parsed.reply, attempts: attempt + 1, usedFallback: false, raw }
    if (attempt < MAX_RETRIES) o.onRetry?.(attempt + 1, parsed.reason)
  }
  return {
    reply: fallbackReply(lastRaw),
    attempts: MAX_RETRIES + 1,
    usedFallback: true,
    raw: lastRaw
  }
}
