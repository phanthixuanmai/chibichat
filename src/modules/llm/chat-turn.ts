import type { ChatEvent, MessageDTO } from '../../shared/types'
import type { Db } from '../memory/database'
import {
  addMessage,
  getActiveCharacterId,
  getCharacter,
  getRecentMessages,
  getSetting,
  getState,
  updateMood
} from '../memory/repository'
import { toProfile } from '../personality/profile'
import { LIMITS, buildChatMessages, type ChatTurn } from '../personality/prompt'
import { fitToBudget } from './budget'
import { OllamaError, isAbortError, type LlmClient } from './client'
import { generateReply } from './generate-reply'
import { reflectCharacter } from '../personality/reflection'

export interface ChatTurnDeps {
  db: Db
  client: LlmClient
  emit: (e: ChatEvent) => void
  now?: () => Date
}

// Tin cũ của nhân vật đưa lại cho model dưới dạng JSON để nó giữ đúng định dạng.
function toChatTurn(m: MessageDTO): ChatTurn {
  if (m.role !== 'assistant') return { role: 'user', content: m.content }
  return {
    role: 'assistant',
    content: JSON.stringify({
      speech: m.content,
      action: m.action ?? '',
      emotion: m.emotion ?? 'neutral',
      emotion_intensity: m.intensity ?? 0
    })
  }
}

export async function runChatTurn(
  deps: ChatTurnDeps,
  userText: string,
  signal?: AbortSignal
): Promise<void> {
  const { db, client, emit } = deps
  const text = userText.trim()
  if (!text) return

  const character = getCharacter(db, getActiveCharacterId(db))!
  emit({
    type: 'user-saved',
    message: addMessage(db, { characterId: character.id, role: 'user', content: text })
  })

  const recent = getRecentMessages(db, character.id, LIMITS.recent).map(toChatTurn)
  const messages = fitToBudget(
    buildChatMessages({
      character: toProfile(character),
      state: getState(db, character.id),
      userName: getSetting(db, 'user.name', ''),
      recent,
      now: (deps.now ?? (() => new Date()))()
    })
  )

  try {
    const result = await generateReply({
      client,
      model: getSetting(db, 'llm.model', 'qwen2.5:7b'),
      messages,
      signal,
      onSpeechDelta: (t) => emit({ type: 'speech-delta', text: t }),
      onRetry: (attempt) => emit({ type: 'retry', attempt })
    })
    const r = result.reply
    const saved = addMessage(db, {
      characterId: character.id,
      role: 'assistant',
      content: r.speech,
      emotion: r.emotion,
      intensity: r.emotion_intensity,
      action: r.action || null,
      thought: r.inner_thought || null
    })
    updateMood(db, character.id, r.emotion, r.emotion_intensity)
    const count = (db.prepare('SELECT COUNT(*) AS c FROM messages WHERE character_id = ?').get(character.id) as { c: number }).c
    const interval = getSetting(db, 'evolution.interval', 10)
    if (interval > 0 && count % (interval * 2) === 0) setImmediate(() => reflectCharacter(db, character.id))
    emit({ type: 'done', message: saved, usedFallback: result.usedFallback })
  } catch (e) {
    if (isAbortError(e)) emit({ type: 'cancelled' })
    else if (e instanceof OllamaError) emit({ type: 'error', code: e.code, message: e.message })
    else emit({ type: 'error', code: 'UNKNOWN', message: `Có lỗi không mong muốn: ${String(e)}` })
  }
}
