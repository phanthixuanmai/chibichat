import type { CharacterDTO, CharacterInput } from './character'
import type { Emotion } from './emotions'

export interface MessageDTO {
  id: number
  role: 'user' | 'assistant' | 'system'
  content: string
  emotion: Emotion | null
  intensity: number | null
  action: string | null
  thought: string | null
  createdAt: number
}

export type ChatEvent =
  | { type: 'user-saved'; message: MessageDTO }
  | { type: 'speech-delta'; text: string }
  | { type: 'retry'; attempt: number }
  | { type: 'done'; message: MessageDTO; usedFallback: boolean }
  | { type: 'cancelled' }
  | { type: 'error'; code: string; message: string }

export type HealthResult =
  { ok: true } | { ok: false; code: 'OLLAMA_UNAVAILABLE' | 'MODEL_MISSING'; message: string }

export interface ChibiApi {
  health(): Promise<HealthResult>
  history(characterId: number): Promise<MessageDTO[]>
  sendChat(text: string): Promise<{ ok: boolean; error?: string }>
  cancelChat(): Promise<void>
  onChatEvent(cb: (e: ChatEvent) => void): () => void
  listCharacters(): Promise<CharacterDTO[]>
  getActiveCharacterId(): Promise<number>
  setActiveCharacter(id: number): Promise<void>
  saveCharacter(input: CharacterInput): Promise<CharacterDTO>
  deleteCharacter(id: number): Promise<number>
  getShowThoughts(): Promise<boolean>
  setShowThoughts(v: boolean): Promise<void>
  petGetSettings(): Promise<PetSettings>
  petSetSettings(settings: Partial<PetSettings>): Promise<PetSettings>
  petToggle(): Promise<boolean>
  petOpenChat(): Promise<void>
  getTraitLog(characterId: number): Promise<TraitLogItem[]>
  undoTraitChange(id: number): Promise<void>
  resetTraits(characterId: number): Promise<void>
  setEvolutionEnabled(enabled: boolean): Promise<void>
}

export type PetFrequency = 'off' | 'low' | 'medium' | 'high'
export interface PetSettings {
  enabled: boolean
  x: number
  y: number
  doNotDisturb: boolean
  frequency: PetFrequency
  autostart: boolean
}
export interface TraitLogItem { id: number; trait: string; delta: number; valueAfter: number; reason: string; createdAt: number }
