import { describe, expect, it } from 'vitest'
import type { LlmClient } from './client'
import { generateReply } from './generate-reply'

const good = JSON.stringify({
  speech: 'Chào cậu!',
  action: 'vẫy tay',
  emotion: 'happy',
  emotion_intensity: 7,
  inner_thought: 'vui quá',
  memory_note: ''
})

function fake(outputs: string[]): LlmClient {
  let i = 0
  return {
    async *chatStream() {
      yield outputs[i++]
    }
  }
}
const base = { model: 'x', messages: [{ role: 'user' as const, content: 'hi' }] }

describe('generateReply', () => {
  it('thành công ngay lần đầu và stream speech', async () => {
    const deltas: string[] = []
    const r = await generateReply({
      ...base,
      client: fake([good]),
      onSpeechDelta: (d) => deltas.push(d)
    })
    expect(r).toMatchObject({ attempts: 1, usedFallback: false })
    expect(deltas.join('')).toBe('Chào cậu!')
  })

  it('retry khi JSON sai rồi thành công', async () => {
    const retries: number[] = []
    const r = await generateReply({
      ...base,
      client: fake(['không phải json', good]),
      onRetry: (n) => retries.push(n)
    })
    expect(r.attempts).toBe(2)
    expect(retries).toEqual([1])
    expect(r.reply.emotion).toBe('happy')
  })

  it('fallback sau 3 lần hỏng: cả đoạn là speech, emotion neutral', async () => {
    const r = await generateReply({ ...base, client: fake(['a', 'b', 'hỏng rồi']) })
    expect(r.usedFallback).toBe(true)
    expect(r.attempts).toBe(3)
    expect(r.reply).toMatchObject({ speech: 'hỏng rồi', emotion: 'neutral', emotion_intensity: 0 })
  })

  it('chấp nhận emotion viết hoa và cường độ dạng chuỗi', async () => {
    const loose = JSON.stringify({ speech: 'Hứ', emotion: 'ANGRY', emotion_intensity: '8' })
    const r = await generateReply({ ...base, client: fake([loose]) })
    expect(r.reply).toMatchObject({ emotion: 'angry', emotion_intensity: 8, action: '' })
  })

  it('từ chối emotion lạ rồi fallback', async () => {
    const bad = JSON.stringify({ speech: 'x', emotion: 'vui', emotion_intensity: 3 })
    const r = await generateReply({ ...base, client: fake([bad, bad, bad]) })
    expect(r.usedFallback).toBe(true)
  })
})
