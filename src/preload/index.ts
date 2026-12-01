import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { ChatEvent, ChibiApi } from '../shared/types'

const api: ChibiApi = {
  health: () => ipcRenderer.invoke('llm:health'),
  history: (characterId) => ipcRenderer.invoke('chat:history', characterId),
  sendChat: (text) => ipcRenderer.invoke('chat:send', text),
  cancelChat: () => ipcRenderer.invoke('chat:cancel'),
  onChatEvent: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, ev: ChatEvent): void => cb(ev)
    ipcRenderer.on('chat:event', handler)
    return () => ipcRenderer.removeListener('chat:event', handler)
  },
  listCharacters: () => ipcRenderer.invoke('characters:list'),
  getActiveCharacterId: () => ipcRenderer.invoke('characters:getActive'),
  setActiveCharacter: (id) => ipcRenderer.invoke('characters:setActive', id),
  saveCharacter: (input) => ipcRenderer.invoke('characters:save', input),
  deleteCharacter: (id) => ipcRenderer.invoke('characters:delete', id),
  getShowThoughts: () => ipcRenderer.invoke('ui:getShowThoughts'),
  setShowThoughts: (v) => ipcRenderer.invoke('ui:setShowThoughts', v),
  petGetSettings: () => ipcRenderer.invoke('pet:getSettings'),
  petSetSettings: (settings) => ipcRenderer.invoke('pet:setSettings', settings),
  petToggle: () => ipcRenderer.invoke('pet:toggle'),
  petOpenChat: () => ipcRenderer.invoke('pet:openChat')
  ,getTraitLog: (characterId) => ipcRenderer.invoke('traits:log', characterId)
  ,undoTraitChange: (id) => ipcRenderer.invoke('traits:undo', id)
  ,resetTraits: (characterId) => ipcRenderer.invoke('traits:reset', characterId)
  ,setEvolutionEnabled: (enabled) => ipcRenderer.invoke('traits:enabled', enabled)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
