import { ipcMain, app } from 'electron'
import { z } from 'zod'
import { CharacterInputSchema } from '../shared/character'
import { OllamaClient } from '../modules/llm/client'
import { runChatTurn } from '../modules/llm/chat-turn'
import type { Db } from '../modules/memory/database'
import { deleteCharacter, getActiveCharacterId, getRecentMessages, getSetting, listCharacters, saveCharacter, setActiveCharacterId, setSetting, getTraitLog, undoTraitChange, resetTraits } from '../modules/memory/repository'
import type { PetSettings } from '../shared/types'

const id = z.number().int().positive()
interface PetControls { toggle: () => boolean; openChat: () => void }
export function registerIpc(db: Db, pet?: PetControls): void {
  const client = new OllamaClient(); let current: AbortController | null = null
  const model = (): string => getSetting(db, 'llm.model', 'qwen2.5:7b')
  ipcMain.handle('llm:health', () => client.checkHealth(model()))
  ipcMain.handle('chat:history', (_e, v: unknown) => getRecentMessages(db, id.parse(v), 200))
  ipcMain.handle('chat:send', async (e, text: unknown) => {
    if (current) return { ok: false, error: 'Nhân vật đang trả lời, chờ chút nhé.' }
    current = new AbortController(); const content = z.string().trim().min(1).max(4000).parse(text)
    try { await runChatTurn({ db, client, emit: (ev) => { if (!e.sender.isDestroyed()) e.sender.send('chat:event', ev) } }, content, current.signal); return { ok: true } } finally { current = null }
  })
  ipcMain.handle('chat:cancel', () => { current?.abort() })
  ipcMain.handle('characters:list', () => listCharacters(db)); ipcMain.handle('characters:getActive', () => getActiveCharacterId(db))
  ipcMain.handle('characters:setActive', (_e, v: unknown) => { if (current) throw new Error('Đang trò chuyện, chưa đổi nhân vật được.'); setActiveCharacterId(db, id.parse(v)) })
  ipcMain.handle('characters:save', (_e, input: unknown) => saveCharacter(db, CharacterInputSchema.parse(input)))
  ipcMain.handle('characters:delete', (_e, v: unknown) => deleteCharacter(db, id.parse(v)))
  ipcMain.handle('ui:getShowThoughts', () => getSetting(db, 'ui.show_thoughts', true)); ipcMain.handle('ui:setShowThoughts', (_e, v: unknown) => setSetting(db, 'ui.show_thoughts', z.boolean().parse(v)))
  const getPetSettings = (): PetSettings => ({ enabled: getSetting(db, 'pet.enabled', false), x: getSetting(db, 'pet.x', 40), y: getSetting(db, 'pet.y', 40), doNotDisturb: getSetting(db, 'pet.dnd', false), frequency: getSetting(db, 'pet.frequency', 'medium') as PetSettings['frequency'], autostart: app.getLoginItemSettings().openAtLogin })
  ipcMain.handle('pet:getSettings', getPetSettings)
  ipcMain.handle('pet:setSettings', (_e, raw: unknown) => { const p = z.object({ enabled: z.boolean().optional(), x: z.number().int().optional(), y: z.number().int().optional(), doNotDisturb: z.boolean().optional(), frequency: z.enum(['off', 'low', 'medium', 'high']).optional(), autostart: z.boolean().optional() }).parse(raw); if (p.enabled !== undefined) setSetting(db, 'pet.enabled', p.enabled); if (p.x !== undefined) setSetting(db, 'pet.x', p.x); if (p.y !== undefined) setSetting(db, 'pet.y', p.y); if (p.doNotDisturb !== undefined) setSetting(db, 'pet.dnd', p.doNotDisturb); if (p.frequency !== undefined) setSetting(db, 'pet.frequency', p.frequency); if (p.autostart !== undefined) app.setLoginItemSettings({ openAtLogin: p.autostart }); return getPetSettings() })
  ipcMain.handle('pet:toggle', () => pet?.toggle() ?? false); ipcMain.handle('pet:openChat', () => pet?.openChat())
  ipcMain.handle('traits:log', (_e, v: unknown) => getTraitLog(db, id.parse(v)))
  ipcMain.handle('traits:undo', (_e, v: unknown) => undoTraitChange(db, id.parse(v)))
  ipcMain.handle('traits:reset', (_e, v: unknown) => resetTraits(db, id.parse(v)))
  ipcMain.handle('traits:enabled', (_e, v: unknown) => setSetting(db, 'evolution.enabled', z.boolean().parse(v)))
}
