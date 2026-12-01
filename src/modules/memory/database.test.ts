import { describe, expect, it } from 'vitest'
import { openDatabase } from './database'
import { MIGRATIONS, runMigrations } from './migrations'

describe('database', () => {
  it('tạo đủ bảng, nhân vật mặc định và nạp được sqlite-vec', () => {
    const db = openDatabase(':memory:')
    const names = (
      db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as { name: string }[]
    ).map((r) => r.name)

    expect(names).toEqual(
      expect.arrayContaining([
        'characters',
        'state',
        'messages',
        'summaries',
        'facts',
        'trait_log',
        'wardrobe',
        'settings',
        'facts_vec'
      ])
    )
    expect(db.prepare('SELECT COUNT(*) AS c FROM characters').get()).toEqual({ c: 2 })
    expect(db.pragma('user_version', { simple: true })).toBe(
      MIGRATIONS[MIGRATIONS.length - 1].version
    )
    expect(db.prepare('SELECT vec_version() AS v').get()).toHaveProperty('v')
  })

  it('chạy migration lần hai không làm gì', () => {
    const db = openDatabase(':memory:', { vec: false })
    expect(runMigrations(db)).toBe(0)
  })

  it('xoá nhân vật thì xoá luôn dữ liệu liên quan', () => {
    const db = openDatabase(':memory:', { vec: false })
    db.prepare(
      `INSERT INTO messages (character_id, role, content) VALUES (1, 'user', 'chào')`
    ).run()
    db.prepare('DELETE FROM characters WHERE id = 1').run()
    expect(db.prepare('SELECT COUNT(*) AS c FROM messages').get()).toEqual({ c: 0 })
    expect(db.prepare('SELECT COUNT(*) AS c FROM state').get()).toEqual({ c: 1 })
  })

  it('mỗi slot chỉ mặc được một món', () => {
    const db = openDatabase(':memory:', { vec: false })
    const add = db.prepare(
      `INSERT INTO wardrobe (character_id, item_key, name, slot, asset_path, equipped) VALUES (1, ?, ?, 'hat', 'x.png', 1)`
    )
    add.run('hat1', 'Mũ 1')
    expect(() => add.run('hat2', 'Mũ 2')).toThrow(/UNIQUE/)
  })

  it('từ chối emotion ngoài danh sách', () => {
    const db = openDatabase(':memory:', { vec: false })
    expect(() =>
      db
        .prepare(
          `INSERT INTO messages (character_id, role, content, emotion) VALUES (1, 'assistant', 'x', 'lo')`
        )
        .run()
    ).toThrow(/CHECK/)
  })
})
