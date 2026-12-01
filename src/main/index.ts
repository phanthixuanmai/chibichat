import { registerIpc } from './ipc'
import { openDatabase } from '../modules/memory/database'
import { app, shell, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import type { Db } from '../modules/memory/database'
import { getSetting, setSetting } from '../modules/memory/repository'
import { backupDatabase } from './backup'

let mainWindow: BrowserWindow | null = null; let petWindow: BrowserWindow | null = null; let tray: Tray | null = null; let hitTimer: NodeJS.Timeout | null = null
let appDb: Db | null = null
function createWindow(): BrowserWindow {
  const window = new BrowserWindow({ width: 900, height: 670, show: false, autoHideMenuBar: true, ...(process.platform === 'linux' ? { icon } : {}), webPreferences: { preload: join(__dirname, '../preload/index.js'), sandbox: false } })
  window.on('ready-to-show', () => window.show()); window.webContents.setWindowOpenHandler((details) => { shell.openExternal(details.url); return { action: 'deny' } })
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) window.loadURL(process.env['ELECTRON_RENDERER_URL']); else window.loadFile(join(__dirname, '../renderer/index.html'))
  mainWindow = window; return window
}
function createPetWindow(): BrowserWindow {
  const window = new BrowserWindow({ width: 260, height: 330, x: appDb ? getSetting(appDb, 'pet.x', 40) : 40, y: appDb ? getSetting(appDb, 'pet.y', 40) : 40, frame: false, transparent: true, resizable: false, movable: true, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, show: false, backgroundColor: '#00000000', webPreferences: { preload: join(__dirname, '../preload/index.js'), sandbox: false } })
  window.setAlwaysOnTop(true, 'floating'); window.setIgnoreMouseEvents(true, { forward: true })
  window.on('moved', () => { const b = window.getBounds(); if (appDb) { setSetting(appDb, 'pet.x', b.x); setSetting(appDb, 'pet.y', b.y) } })
  window.webContents.on('context-menu', () => { Menu.buildFromTemplate([{ label: 'Mở chat', click: () => mainWindow?.show() }, { label: 'Ẩn pet', click: () => window.hide() }, { type: 'separator' }, { label: 'Thoát', click: () => app.quit() }]).popup({ window }) })
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) window.loadURL(`${process.env['ELECTRON_RENDERER_URL']}?pet=1`); else window.loadFile(join(__dirname, '../renderer/index.html'), { query: { pet: '1' } })
  petWindow = window; return window
}
function togglePet(): boolean { if (!petWindow) createPetWindow(); if (!petWindow) return false; if (petWindow.isVisible()) petWindow.hide(); else petWindow.showInactive(); const visible = petWindow.isVisible(); if (appDb) setSetting(appDb, 'pet.enabled', visible); return visible }
function setupTray(): void {
  tray = new Tray(nativeImage.createFromPath(icon)); tray.setToolTip('Chibi Companion'); tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Mở chat', click: () => mainWindow?.show() }, { label: 'Bật/tắt Desktop Pet', click: () => togglePet() }, { label: 'Không làm phiền', type: 'checkbox', click: (item) => mainWindow?.webContents.send('pet:dnd', item.checked) }, { type: 'separator' }, { label: 'Thoát', click: () => app.quit() }
  ])); tray.on('click', () => togglePet())
}
function startHitTest(): void {
  if (!petWindow || hitTimer) return
  hitTimer = setInterval(() => { if (!petWindow || petWindow.isDestroyed() || !petWindow.isVisible()) return; const cursor = screen.getCursorScreenPoint(); const b = petWindow.getBounds(); const dx = cursor.x - (b.x + b.width / 2); const dy = cursor.y - (b.y + b.height * 0.46); const inside = (dx * dx) / (b.width * 0.34) ** 2 + (dy * dy) / (b.height * 0.34) ** 2 < 1; petWindow.setIgnoreMouseEvents(!inside, { forward: true }) }, 50)
}
function startCpuReport(): void {
  let previous = process.cpuUsage(); let at = Date.now()
  setInterval(() => { const now = Date.now(); const usage = process.cpuUsage(previous); const percent = ((usage.user + usage.system) / 1000) / (now - at) * 100; if (petWindow?.isVisible()) console.log(`[pet:cpu] ${percent.toFixed(2)}% over ${now - at}ms`); previous = process.cpuUsage(); at = now }, 10000)
}
function startBackup(dbPath: string): void {
  const run = (): void => { if (appDb && getSetting(appDb, 'backup.enabled', true)) backupDatabase(dbPath, join(app.getPath('userData'), 'backups'), getSetting(appDb, 'db.encrypted', false)) }
  run(); setInterval(run, 24 * 60 * 60 * 1000)
}
app.whenReady().then(() => {
  const dbPath = join(app.getPath('userData'), 'chibi.db'); const db = openDatabase(dbPath); appDb = db; electronApp.setAppUserModelId('com.electron'); mainWindow = createWindow();
  registerIpc(db, { toggle: togglePet, openChat: () => mainWindow?.show() }); app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window)); ipcMain.on('ping', () => console.log('pong'))
  createPetWindow(); setupTray(); startHitTest(); startCpuReport(); startBackup(dbPath); if (getSetting(db, 'pet.enabled', false)) petWindow?.showInactive();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
