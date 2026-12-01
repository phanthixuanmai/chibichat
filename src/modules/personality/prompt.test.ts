import { describe, expect, it } from 'vitest'
import { EMOTIONS } from '../../shared/emotions'
import {
  EXAMPLE_REPLY,
  LIMITS,
  buildChatMessages,
  buildSystemPrompt,
  truncateWords
} from './prompt'

const base = {
  character: {
    name: 'Mochi',
    persona: 'Cô bé chibi hiếu động.',
    speakingStyle: 'Thân mật, câu ngắn.',
    traits: [
      { name: 'hay xấu hổ', value: 65 },
      { name: 'hiếu động', value: 70 }
    ]
  },
  state: {
    mood: 'happy' as const,
    moodIntensity: 6,
    affection: 45,
    energy: 70
  },
  recent: [{ role: 'user' as const, content: 'Chào Mochi' }],
  now: new Date(2026, 10, 26, 23, 10)
}

describe('prompt', () => {
  it('chứa tên nhân vật, mọi cảm xúc và ví dụ JSON hợp lệ', () => {
    const p = buildSystemPrompt(base)
    expect(p).toContain('Mochi')
    for (const e of EMOTIONS) {
      expect(p).toContain(e)
    }
    expect(p).toContain(JSON.stringify(EXAMPLE_REPLY))
    expect(p).toContain('khuya')
  })

  it('giới hạn ký ức tối đa 5 và tóm tắt tối đa 200 từ', () => {
    const memories = Array.from({ length: 8 }, (_, i) => `ký ức số ${i}`)
    const summary = Array.from({ length: 300 }, (_, i) => `từ${i}`).join(' ')
    const p = buildSystemPrompt({ ...base, memories, summary })
    expect(p).toContain('ký ức số 4')
    expect(p).not.toContain('ký ức số 5')
    expect(p).toContain('từ199')
    expect(p).not.toContain('từ200')
  })

  it('chỉ lấy 10 tin nhắn gần nhất', () => {
    const recent = Array.from({ length: 15 }, (_, i) => ({
      role: 'user' as const,
      content: `tin ${i}`
    }))
    const msgs = buildChatMessages({ ...base, recent })
    expect(msgs).toHaveLength(1 + LIMITS.recent)
    expect(msgs[1].content).toBe('tin 5')
  })

  it('bỏ phần rỗng và báo lỗi khi không có tin nhắn', () => {
    expect(buildSystemPrompt(base)).not.toContain('## Ký ức liên quan')
    expect(() => buildChatMessages({ ...base, recent: [] })).toThrow()
    expect(truncateWords('a b c', 5)).toBe('a b c')
  })
})
