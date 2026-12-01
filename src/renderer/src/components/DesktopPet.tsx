import { useEffect, useState } from 'react'
import { ChibiAvatar } from './ChibiAvatar'
import { useChat } from '../hooks/useChat'
import { animationForAction } from '../../../modules/avatar/animation'

export function DesktopPet(): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [showThought] = useState(true)
  const [idle, setIdle] = useState(false)
  const [activeId, setActiveId] = useState<number | null>(null)
  const [name, setName] = useState('Chibi')
  const chat = useChat(activeId)
  const last = [...chat.messages].reverse().find((m) => m.role === 'assistant')

  useEffect(() => { void window.api.listCharacters().then((items) => { const item = items[0]; if (item) { setActiveId(item.id); setName(item.name) } }) }, [])
  useEffect(() => { const timer = window.setTimeout(() => setIdle(true), 45_000); return () => window.clearTimeout(timer) }, [chat.messages.length])
  return <div className="pet-root">
    {open && <div className="pet-chat"><div className="pet-chat-head"><b>{name}</b><button onClick={() => setOpen(false)}>×</button></div><div className="pet-chat-messages">{chat.messages.slice(-4).map((m) => <div className={`pet-msg ${m.role}` } key={m.id}>{m.content}</div>)}</div><textarea autoFocus rows={2} placeholder="Nói gì đó…" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const t = e.currentTarget.value.trim(); if (t) { e.currentTarget.value = ''; void chat.send(t) } } }} /></div>}
    <div className="pet-bubble-area">{last?.content && <div className="pet-bubble">{last.content}</div>}{showThought && last?.thought && <div className="pet-thought">💭 {last.thought}</div>}</div>
    <button className="pet-avatar-button" title="Mở chat" onClick={() => { setOpen(true); setIdle(false) }}><ChibiAvatar emotion={last?.emotion ?? 'neutral'} intensity={last?.intensity ?? 0} animation={idle ? 'sleep' : animationForAction(last?.action)} size={230} /></button>
    <div className="pet-drag-handle" title="Kéo nhân vật">⋮⋮</div>
    <button className="pet-hide" onClick={() => void window.api.petToggle()}>×</button>
  </div>
}
