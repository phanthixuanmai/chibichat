import { describe, expect, it } from 'vitest'
import { emptyCharacterInput } from '../../shared/character'
import { openDatabase } from './database'
import {
  addMessage,
  deleteCharacter,
  getActiveCharacterId,
  getRecentMessages,
  getSetting,
  listCharacters,
  saveCharacter,
  setActiveCharacterId,
  setSetting
} from './repository'

const mem = () => openDatabase(':memory:', { vec: false })

describe('repository', () => {
  it('có 2 nhân vật mẫu tiếng Việt', () => {
    const list = listCharacters(mem())
    expect(list.filter((c) => c.isSample).map((c) => c.name)).toEqual(['Mochi', 'Kuro'])
    expect(list[0].traits).toHaveLength(5)
  })

  it('tạo, sửa, xoá nhân vật', () => {
    const db = mem()
    const created = saveCharacter(db, { ...emptyCharacterInput(), name: 'Lam', likes: ['mưa'] })
    expect(created.id).toBeGreaterThan(2)
    const edited = saveCharacter(db, { ...created, name: 'Lam Lam' })
    expect(edited.name).toBe('Lam Lam')
    setActiveCharacterId(db, created.id)
    expect(deleteCharacter(db, created.id)).toBe(1)
    expect(getActiveCharacterId(db)).toBe(1)
  })

  it('không xoá nhân vật cuối cùng', () => {
    const db = mem()
    deleteCharacter(db, 2)
    expect(() => deleteCharacter(db, 1)).toThrow()
  })

  it('lưu tin nhắn đủ trường và giữ thứ tự, giới hạn limit', () => {
    const db = mem()
    addMessage(db, { characterId: 1, role: 'user', content: 'a' })
    addMessage(db, {
      characterId: 1,
      role: 'assistant',
      content: 'b',
      emotion: 'shy',
      intensity: 7,
      action: 'đỏ mặt',
      thought: 'ngại quá'
    })
    addMessage(db, { characterId: 1, role: 'user', content: 'c' })

    const all = getRecentMessages(db, 1, 10)
    expect(all.map((m) => m.content)).toEqual(['a', 'b', 'c'])
    expect(all[1]).toMatchObject({
      emotion: 'shy',
      intensity: 7,
      action: 'đỏ mặt',
      thought: 'ngại quá'
    })
    expect(getRecentMessages(db, 1, 2).map((m) => m.content)).toEqual(['b', 'c'])
    expect(getRecentMessages(db, 2, 10)).toEqual([])
  })

  it('đọc ghi settings dạng JSON', () => {
    const db = mem()
    expect(getSetting(db, 'ui.show_thoughts', false)).toBe(true)
    setSetting(db, 'ui.show_thoughts', false)
    expect(getSetting(db, 'ui.show_thoughts', true)).toBe(false)
  })
})
