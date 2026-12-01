import type { Db } from '../memory/database'
import { evolveTraits, getCharacter, getRecentMessages, getSetting } from '../memory/repository'

const POSITIVE = /cảm ơn|thích|vui|yêu|giỏi|tuyệt|nhớ|quan tâm/i
const NEGATIVE = /buồn|mệt|ghét|bực|cô đơn|không thích/i

/** Reflection nhẹ, chạy nền sau mỗi N lượt; luôn đi qua clamp ±3 và neo ±25. */
export function reflectCharacter(db: Db, characterId: number): void {
  if (!getSetting(db, 'evolution.enabled', true)) return
  const messages = getRecentMessages(db, characterId, 12); const text = messages.map((m) => m.content).join(' ')
  if (!text) return
  const changes: Array<{ trait: string; delta: number; reason: string }> = []
  const reason = `Reflection từ ${messages.length} lượt gần đây: ${text.slice(0, 120)}`
  const character = getCharacter(db, characterId); if (!character) return
  const names = character.traits.map((t) => t.name)
  if (POSITIVE.test(text)) {
    const warm = names.find((n) => /ấm|quan tâm|thân|vui/i.test(n)); if (warm) changes.push({ trait: warm, delta: 2, reason })
  } else if (NEGATIVE.test(text)) {
    const calm = names.find((n) => /điềm|bình|trầm/i.test(n)); if (calm) changes.push({ trait: calm, delta: 1, reason })
  }
  if (changes.length) evolveTraits(db, characterId, changes)
}
