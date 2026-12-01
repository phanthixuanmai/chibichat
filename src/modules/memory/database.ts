import Database from 'better-sqlite3'
import * as sqliteVec from 'sqlite-vec'
import { runMigrations } from './migrations'

export type Db = Database.Database

export function openDatabase(file: string, opts: { vec?: boolean } = {}): Db {
  const db = new Database(file)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  runMigrations(db)

  if (opts.vec !== false) {
    sqliteVec.load(db)
    const row = db.prepare(`SELECT value FROM settings WHERE key = 'embedding.dim'`).get() as {
      value: string
    }
    ensureFactsVec(db, Number(row.value))
  }

  return db
}

export function ensureFactsVec(db: Db, dim: number): void {
  if (!Number.isInteger(dim) || dim <= 0) {
    throw new Error(`embedding.dim không hợp lệ: ${dim}`)
  }
  db.exec(`CREATE VIRTUAL TABLE IF NOT EXISTS facts_vec USING vec0(embedding float[${dim}])`)
}
