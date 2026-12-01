import { z } from 'zod'
import { EMOTIONS } from '../../shared/emotions'

const intensity = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : v),
  z
    .number()
    .min(0)
    .max(10)
    .transform((n) => Math.round(n))
)

export const ReplySchema = z.object({
  speech: z.string().trim().min(1),
  action: z.string().default(''),
  emotion: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
    z.enum(EMOTIONS)
  ),
  emotion_intensity: intensity,
  inner_thought: z.string().default(''),
  memory_note: z.string().default('')
})
export type CharacterReply = z.infer<typeof ReplySchema>

// Gửi cho Ollama qua tham số "format". speech phải đứng đầu để stream được sớm.
export const REPLY_JSON_SCHEMA = {
  type: 'object',
  properties: {
    speech: { type: 'string' },
    action: { type: 'string' },
    emotion: { type: 'string', enum: [...EMOTIONS] },
    emotion_intensity: { type: 'integer', minimum: 0, maximum: 10 },
    inner_thought: { type: 'string' },
    memory_note: { type: 'string' }
  },
  required: ['speech', 'action', 'emotion', 'emotion_intensity', 'inner_thought', 'memory_note']
}

function extractJsonText(raw: string): string {
  const t = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
  const a = t.indexOf('{')
  const b = t.lastIndexOf('}')
  return a >= 0 && b > a ? t.slice(a, b + 1) : t
}

export type ParseResult = { ok: true; reply: CharacterReply } | { ok: false; reason: string }

export function parseReply(raw: string): ParseResult {
  let json: unknown
  try {
    json = JSON.parse(extractJsonText(raw))
  } catch {
    return { ok: false, reason: 'không phải JSON hợp lệ' }
  }
  const r = ReplySchema.safeParse(json)
  if (r.success) return { ok: true, reply: r.data }
  return {
    ok: false,
    reason: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
  }
}
