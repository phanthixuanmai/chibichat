import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'fs'
import { safeStorage } from 'electron'
import { join } from 'path'
import { mkdirSync } from 'fs'

export function backupDatabase(dbPath: string, backupDir: string, encrypt: boolean): string | null {
  if (!existsSync(dbPath)) return null
  mkdirSync(backupDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const output = join(backupDir, `chibi-${stamp}.${encrypt ? 'db.enc' : 'db'}`)
  if (encrypt && safeStorage.isEncryptionAvailable()) writeFileSync(output, safeStorage.encryptString(readFileSync(dbPath).toString('base64')))
  else copyFileSync(dbPath, output)
  return output
}
