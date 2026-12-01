import { useCallback, useEffect, useState } from 'react'
import { emptyCharacterInput, type CharacterDTO, type CharacterInput } from '../../shared/character'
import type { HealthResult, PetSettings } from '../../shared/types'
import { CharacterEditor } from './components/CharacterEditor'
import { ChatView } from './components/ChatView'
import { ChibiAvatar } from './components/ChibiAvatar'
import { useChat } from './hooks/useChat'
import { ChibiCreator } from './components/ChibiCreator'
import { animationForAction } from '../../modules/avatar/animation'
import { DesktopPet } from './components/DesktopPet'
import { TraitJournal } from './components/TraitJournal'

const OLLAMA_CODES = ['OLLAMA_UNAVAILABLE', 'MODEL_MISSING']

export default function App(): React.JSX.Element {
  if (new URLSearchParams(window.location.search).has('pet')) return <DesktopPet />
  const [characters, setCharacters] = useState<CharacterDTO[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [editing, setEditing] = useState<CharacterInput | null>(null)
  const [showThoughts, setShowThoughts] = useState(true)
  const [health, setHealth] = useState<HealthResult | null>(null)
  const [creator, setCreator] = useState(false)
  const [petSettings, setPetSettings] = useState<PetSettings | null>(null)
  const [journal, setJournal] = useState(false)
  const [onboarding, setOnboarding] = useState(() => localStorage.getItem('chibi.onboarding.done') !== '1')
  const chat = useChat(activeId)

  const reload = useCallback(async () => {
    const [list, id] = await Promise.all([
      window.api.listCharacters(),
      window.api.getActiveCharacterId()
    ])
    setCharacters(list)
    setActiveId(id)
  }, [])
  const checkHealth = useCallback(() => void window.api.health().then(setHealth), [])

  useEffect(() => {
    void reload()
    void window.api.getShowThoughts().then(setShowThoughts)
    checkHealth()
  }, [reload, checkHealth])

  useEffect(() => {
    if (chat.error && OLLAMA_CODES.includes(chat.error.code)) checkHealth()
  }, [chat.error, checkHealth])

  const active = characters.find((c) => c.id === activeId)
  const lastBot = [...chat.messages].reverse().find((m) => m.role === 'assistant')

  if (editing) {
    return (
      <div className="app">
        <CharacterEditor
          initial={editing}
          canDelete={characters.length > 1}
          onCancel={() => setEditing(null)}
          onSaved={async (c) => {
            await window.api.setActiveCharacter(c.id)
            await reload()
            setEditing(null)
          }}
          onDelete={async () => {
            if (editing.id) await window.api.deleteCharacter(editing.id)
            await reload()
            setEditing(null)
          }}
        />
      </div>
    )
  }

  return (
    <div className="app">
      <header>
        <select
          value={activeId ?? ''}
          disabled={chat.busy}
          onChange={async (e) => {
            await window.api.setActiveCharacter(Number(e.target.value))
            setActiveId(Number(e.target.value))
          }}
        >
          {characters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button disabled={!active || chat.busy} onClick={() => active && setEditing(active)}>
          Sửa
        </button>
        <button disabled={chat.busy} onClick={() => setEditing(emptyCharacterInput())}>
          Nhân vật mới
        </button>
        <span className="spacer" />
        <button onClick={() => setCreator(true)}>🎨 Tạo chibi</button>
        <button onClick={() => void window.api.petToggle()}>🐾 Desktop Pet</button>
        <button onClick={() => void window.api.petGetSettings().then(setPetSettings)}>⚙ Pet</button>
        <button disabled={!active} onClick={() => setJournal(true)}>📔 Tính cách</button>
        <label className="toggle">
          <input
            type="checkbox"
            checked={showThoughts}
            onChange={(e) => {
              setShowThoughts(e.target.checked)
              void window.api.setShowThoughts(e.target.checked)
            }}
          />
          Hiện suy nghĩ
        </label>
      </header>

      {health && !health.ok && (
        <div className="banner">
          {health.message} <button onClick={checkHealth}>Kiểm tra lại</button>
        </div>
      )}
      {chat.error && !OLLAMA_CODES.includes(chat.error.code) && (
        <div className="banner">{chat.error.message}</div>
      )}

      <main>
        <aside>
          <ChibiAvatar
            emotion={lastBot?.emotion ?? 'neutral'}
            intensity={lastBot?.intensity ?? 0}
            animation={animationForAction(lastBot?.action)}
          />
          <div className="name">{active?.name}</div>
          <div className="mood">
            {lastBot?.emotion ? `${lastBot.emotion} (${lastBot.intensity ?? 0}/10)` : 'neutral'}
          </div>
        </aside>
        {active && (
          <ChatView
            characterName={active.name}
            messages={chat.messages}
            pending={chat.pending}
            busy={chat.busy}
            showThoughts={showThoughts}
            onSend={(t) => void chat.send(t)}
            onCancel={chat.cancel}
          />
        )}
      </main>
      {creator && <ChibiCreator emotion={lastBot?.emotion ?? 'neutral'} action={lastBot?.action} onClose={() => setCreator(false)} />}
      {petSettings && <div className="settings-overlay"><div className="settings-card"><div className="creator-head"><h2>Desktop Pet</h2><button onClick={() => setPetSettings(null)}>Đóng</button></div><label className="setting-line">Tần suất chủ động<select value={petSettings.frequency} onChange={(e) => { const frequency = e.target.value as PetSettings['frequency']; setPetSettings({ ...petSettings, frequency }); void window.api.petSetSettings({ frequency }) }}><option value="off">Tắt</option><option value="low">Ít</option><option value="medium">Vừa</option><option value="high">Nhiều</option></select></label><label className="setting-line"><span>Không làm phiền</span><input type="checkbox" checked={petSettings.doNotDisturb} onChange={(e) => { const doNotDisturb = e.target.checked; setPetSettings({ ...petSettings, doNotDisturb }); void window.api.petSetSettings({ doNotDisturb }) }} /></label><label className="setting-line"><span>Tự khởi động cùng Windows</span><input type="checkbox" checked={petSettings.autostart} onChange={(e) => { const autostart = e.target.checked; setPetSettings({ ...petSettings, autostart }); void window.api.petSetSettings({ autostart }) }} /></label><p className="creator-help">Pet tự ngủ gật sau 45 giây không tương tác. Log CPU idle được in ở console main mỗi 10 giây khi pet đang hiển thị.</p></div></div>}
      {journal && active && <TraitJournal characterId={active.id} onClose={() => setJournal(false)} />}
      {onboarding && <div className="settings-overlay"><div className="settings-card"><h2>Chào mừng đến với Chibi Companion</h2><p>Ứng dụng dùng Ollama chạy cục bộ để trò chuyện. Hãy cài Ollama, mở nó, rồi tải model:</p><pre>ollama pull qwen2.5:7b</pre><p>Nếu Ollama chưa sẵn sàng, banner phía trên sẽ hướng dẫn lỗi cụ thể. Bạn có thể đóng hướng dẫn và mở lại từ Cài đặt.</p><button className="primary" onClick={() => { localStorage.setItem('chibi.onboarding.done', '1'); setOnboarding(false) }}>Bắt đầu</button></div></div>}
    </div>
  )
}
