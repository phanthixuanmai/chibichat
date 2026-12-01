import { describe, expect, it } from 'vitest'
import type { ChatEvent } from '../../shared/types'
import { openDatabase } from '../memory/database'
import { getRecentMessages, getState } from '../memory/repository'
import { OllamaError, type ChatRequest, type LlmClient } from './client'
import { fitToBudget } from './budget'
import { runChatTurn } from './chat-turn'

const good = JSON.stringify({
  speech: 'Hihi, chào cậu nè!',
  action: 'vẫy tay',
  emotion: 'happy',
  emotion_intensity: 8,
  inner_thought: 'vui ghê',
  memory_note: ''
})

describe('runChatTurn', () => {
  it('lưu cả hai tin nhắn, cập nhật tâm trạng và gửi đúng prompt', async () => {
    const db = openDatabase(':memory:', { vec: false })
    const events: ChatEvent[] = []
    let seen: ChatRequest | undefined
    const client: LlmClient = {
      async *chatStream(req) {
        seen = req
        yield good
      }
    }

    await runChatTurn({ db, client, emit: (e) => events.push(e) }, 'Chào Mochi')

    const msgs = getRecentMessages(db, 1, 10)
    expect(msgs.map((m) => m.role)).toEqual(['user', 'assistant'])
    expect(msgs[1]).toMatchObject({
      emotion: 'happy',
      intensity: 8,
      action: 'vẫy tay',
      thought: 'vui ghê'
    })
    expect(getState(db, 1)).toMatchObject({ mood: 'happy', moodIntensity: 8 })
    expect(events[events.length - 1].type).toBe('done')
    expect(seen!.messages[0].content).toContain('Mochi')
    expect(seen!.messages[seen!.messages.length - 1].content).toBe('Chào Mochi')
  })

  it('báo lỗi rõ ràng khi Ollama chưa chạy và vẫn giữ tin nhắn người dùng', async () => {
    const db = openDatabase(':memory:', { vec: false })
    const events: ChatEvent[] = []
    const client: LlmClient = {
      chatStream() {
        throw new OllamaError('OLLAMA_UNAVAILABLE', 'Không kết nối được Ollama')
      }
    }

    await runChatTurn({ db, client, emit: (e) => events.push(e) }, 'Alo?')

    expect(events[events.length - 1]).toMatchObject({
      type: 'error',
      code: 'OLLAMA_UNAVAILABLE'
    })
    expect(getRecentMessages(db, 1, 10).map((m) => m.role)).toEqual(['user'])
  })

  it('chỉ đưa 10 tin gần nhất vào prompt và giữ trong ngân sách token', () => {
    const long = 'a'.repeat(1000)
    const msgs = [
      { role: 'system' as const, content: 's'.repeat(1500) },
      ...Array.from({ length: 10 }, () => ({ role: 'user' as const, content: long }))
    ]
    const fitted = fitToBudget(msgs)
    expect(fitted[0].role).toBe('system')
    expect(fitted.length).toBeLessThan(msgs.length)
    expect(fitted.length).toBeGreaterThan(1)
  })
})
