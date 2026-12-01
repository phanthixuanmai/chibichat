import type { CharacterDTO, CharacterInput } from '../../shared/character'
import type { Emotion } from '../../shared/emotions'
import type { MessageDTO } from '../../shared/types'
import type { Db } from './database'

// ---------- settings (giá trị lưu dạng JSON) ----------
export function getSetting<T>(db: Db, key: string, fallback: T): T {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    { value: string } | undefined
  if (!row) return fallback
  try {
    return JSON.parse(row.value) as T
  } catch {
    return fallback
  }
}

export function setSetting(db: Db, key: string, value: unknown): void {
  db.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run(key, JSON.stringify(value), Date.now())
}

// ---------- characters ----------
interface CharacterRow {
  id: number
  name: string
  persona: string
  speaking_style: string
  traits_json: string
  age: number | null
  self_call: string
  user_call: string
  catchphrases_json: string
  likes_json: string
  dislikes_json: string
  is_sample: number
  base_traits_json: string
}

const CHAR_COLS = `id, name, persona, speaking_style, traits_json, age, self_call, user_call,
  catchphrases_json, likes_json, dislikes_json, is_sample, base_traits_json`

function parseJson<T>(s: string, fallback: T): T {
  try {
    return JSON.parse(s) as T
  } catch {
    return fallback
  }
}

function toCharacter(r: CharacterRow): CharacterDTO {
  return {
    id: r.id,
    name: r.name,
    age: r.age,
    backstory: r.persona,
    selfCall: r.self_call,
    userCall: r.user_call,
    speakingStyle: r.speaking_style,
    catchphrases: parseJson(r.catchphrases_json, []),
    likes: parseJson(r.likes_json, []),
    dislikes: parseJson(r.dislikes_json, []),
    traits: parseJson(r.traits_json, []),
    isSample: r.is_sample === 1
  }
}

export function listCharacters(db: Db): CharacterDTO[] {
  const rows = db.prepare(`SELECT ${CHAR_COLS} FROM characters ORDER BY id`).all() as CharacterRow[]
  return rows.map(toCharacter)
}

export function getCharacter(db: Db, id: number): CharacterDTO | undefined {
  const row = db.prepare(`SELECT ${CHAR_COLS} FROM characters WHERE id = ?`).get(id) as
    CharacterRow | undefined
  return row ? toCharacter(row) : undefined
}

export function saveCharacter(db: Db, input: CharacterInput): CharacterDTO {
  const p = {
    name: input.name,
    persona: input.backstory,
    style: input.speakingStyle,
    traits: JSON.stringify(input.traits),
    age: input.age,
    selfCall: input.selfCall,
    userCall: input.userCall,
    phrases: JSON.stringify(input.catchphrases),
    likes: JSON.stringify(input.likes),
    dislikes: JSON.stringify(input.dislikes)
  }
  const id = db.transaction((): number => {
    if (input.id) {
      const r = db
      .prepare(
          `UPDATE characters SET name=@name, persona=@persona, speaking_style=@style, traits_json=@traits,
             age=@age, self_call=@selfCall, user_call=@userCall, catchphrases_json=@phrases,
             likes_json=@likes, dislikes_json=@dislikes WHERE id=@id`
        )
        .run({ ...p, id: input.id })
      if (r.changes === 0) throw new Error('Không tìm thấy nhân vật')
      return input.id
    }
    const r = db
      .prepare(
        `INSERT INTO characters (name, persona, speaking_style, traits_json, base_traits_json, age, self_call, user_call,
           catchphrases_json, likes_json, dislikes_json)
         VALUES (@name, @persona, @style, @traits, @traits, @age, @selfCall, @userCall, @phrases, @likes, @dislikes)`
      )
      .run(p)
    const newId = Number(r.lastInsertRowid)
    db.prepare('INSERT INTO state (character_id) VALUES (?)').run(newId)
    return newId
  })()
  return getCharacter(db, id)!
}

export function getActiveCharacterId(db: Db): number {
  const id = getSetting<number>(db, 'app.active_character_id', 0)
  if (id && getCharacter(db, id)) return id
  return listCharacters(db)[0].id
}

export function setActiveCharacterId(db: Db, id: number): void {
  if (!getCharacter(db, id)) throw new Error('Không tìm thấy nhân vật')
  setSetting(db, 'app.active_character_id', id)
}

export interface TraitLogRow { id: number; trait: string; delta: number; valueAfter: number; reason: string; createdAt: number }
export function getTraitBaseline(db: Db, characterId: number): Array<{ name: string; value: number }> {
  const r = db.prepare('SELECT base_traits_json FROM characters WHERE id = ?').get(characterId) as { base_traits_json: string } | undefined
  return parseJson(r?.base_traits_json ?? '[]', [])
}
export function getTraitLog(db: Db, characterId: number): TraitLogRow[] {
  const rows = db.prepare('SELECT id, trait, delta, value_after, reason, created_at FROM trait_log WHERE character_id = ? ORDER BY created_at DESC, id DESC').all(characterId) as Array<{ id: number; trait: string; delta: number; value_after: number; reason: string; created_at: number }>
  return rows.map((r) => ({ id: r.id, trait: r.trait, delta: r.delta, valueAfter: r.value_after, reason: r.reason, createdAt: r.created_at }))
}
export function evolveTraits(db: Db, characterId: number, changes: Array<{ trait: string; delta: number; reason: string }>): TraitLogRow[] {
  const current = getCharacter(db, characterId); if (!current) return []
  const baseline = getTraitBaseline(db, characterId); const base = new Map(baseline.map((x) => [x.name, x.value])); const values = new Map(current.traits.map((x) => [x.name, x.value])); const applied: TraitLogRow[] = []
  db.transaction(() => { for (const change of changes) { const old = values.get(change.trait); const root = base.get(change.trait); if (old === undefined || root === undefined) continue; const delta = Math.max(-3, Math.min(3, Math.round(change.delta))); const next = Math.max(0, Math.min(100, Math.max(root - 25, Math.min(root + 25, old + delta)))); const actual = next - old; if (!actual) continue; values.set(change.trait, next); db.prepare('INSERT INTO trait_log (character_id, trait, delta, value_after, reason) VALUES (?, ?, ?, ?, ?)').run(characterId, change.trait, actual, next, change.reason); applied.push({ id: Number((db.prepare('SELECT last_insert_rowid() AS id').get() as { id: number }).id), trait: change.trait, delta: actual, valueAfter: next, reason: change.reason, createdAt: Date.now() }) } db.prepare('UPDATE characters SET traits_json = ? WHERE id = ?').run(JSON.stringify([...values].map(([name, value]) => ({ name, value }))), characterId) })()
  return applied
}
export function undoTraitChange(db: Db, logId: number): void { const r = db.prepare('SELECT character_id, trait, delta FROM trait_log WHERE id = ?').get(logId) as { character_id: number; trait: string; delta: number } | undefined; if (!r) return; evolveTraits(db, r.character_id, [{ trait: r.trait, delta: -r.delta, reason: 'Hoàn tác thay đổi trước đó' }]) }
export function resetTraits(db: Db, characterId: number): void { const base = getTraitBaseline(db, characterId); db.transaction(() => { db.prepare('UPDATE characters SET traits_json = ? WHERE id = ?').run(JSON.stringify(base), characterId); const insert = db.prepare('INSERT INTO trait_log (character_id, trait, delta, value_after, reason) VALUES (?, ?, 0, ?, ?)'); for (const item of base) insert.run(characterId, item.name, item.value, 'Đặt lại về neo tính cách gốc') })() }

/** Xoá nhân vật (kéo theo tin nhắn, trạng thái...). Trả về id nhân vật đang hoạt động sau khi xoá. */
export function deleteCharacter(db: Db, id: number): number {
  const total = (db.prepare('SELECT COUNT(*) AS c FROM characters').get() as { c: number }).c
  if (total <= 1) throw new Error('Cần giữ lại ít nhất một nhân vật')
  db.prepare('DELETE FROM characters WHERE id = ?').run(id)
  const next = getActiveCharacterId(db)
  setActiveCharacterId(db, next)
  return next
}

// ---------- state ----------
export interface CharacterStateRow {
  mood: Emotion
  moodIntensity: number
  affection: number
  energy: number
}

export function getState(db: Db, characterId: number): CharacterStateRow {
  const r = db
    .prepare('SELECT mood, mood_intensity, affection, energy FROM state WHERE character_id = ?')
    .get(characterId) as
    { mood: Emotion; mood_intensity: number; affection: number; energy: number } | undefined
  if (!r) return { mood: 'neutral', moodIntensity: 0, affection: 20, energy: 100 }
  return { mood: r.mood, moodIntensity: r.mood_intensity, affection: r.affection, energy: r.energy }
}

export function updateMood(db: Db, characterId: number, mood: Emotion, intensity: number): void {
  const now = Date.now()
  db.prepare(
    'UPDATE state SET mood = ?, mood_intensity = ?, last_interaction_at = ?, updated_at = ? WHERE character_id = ?'
  ).run(mood, intensity, now, now, characterId)
}

// ---------- messages ----------
interface MessageRow {
  id: number
  role: MessageDTO['role']
  content: string
  emotion: Emotion | null
  intensity: number | null
  action: string | null
  thought: string | null
  created_at: number
}

export interface NewMessage {
  characterId: number
  role: MessageDTO['role']
  content: string
  emotion?: Emotion | null
  intensity?: number | null
  action?: string | null
  thought?: string | null
}

export function addMessage(db: Db, m: NewMessage): MessageDTO {
  const createdAt = Date.now()
  const dto = {
    role: m.role,
    content: m.content,
    emotion: m.emotion ?? null,
    intensity: m.intensity ?? null,
    action: m.action ?? null,
    thought: m.thought ?? null,
    createdAt
  }
  const r = db
    .prepare(
      `INSERT INTO messages (character_id, role, content, emotion, intensity, action, thought, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      m.characterId,
      dto.role,
      dto.content,
      dto.emotion,
      dto.intensity,
      dto.action,
      dto.thought,
      createdAt
    )
  return { id: Number(r.lastInsertRowid), ...dto }
}

/** `limit` tin nhắn mới nhất, xếp từ cũ đến mới. */
export function getRecentMessages(db: Db, characterId: number, limit: number): MessageDTO[] {
  const rows = db
    .prepare(
      `SELECT id, role, content, emotion, intensity, action, thought, created_at
       FROM messages WHERE character_id = ? ORDER BY created_at DESC, id DESC LIMIT ?`
    )
    .all(characterId, limit) as MessageRow[]
  return rows.reverse().map((r) => ({
    id: r.id,
    role: r.role,
    content: r.content,
    emotion: r.emotion,
    intensity: r.intensity,
    action: r.action,
    thought: r.thought,
    createdAt: r.created_at
  }))
}
