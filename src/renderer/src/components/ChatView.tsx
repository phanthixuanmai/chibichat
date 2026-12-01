import { useEffect, useRef, useState } from 'react'
import type { MessageDTO } from '../../../shared/types'

function ThoughtCloud({ text }: { text: string }): React.JSX.Element {
  return <div className="thought">💭 {text}</div>
}

function MessageBubble({
  m,
  showThoughts
}: {
  m: MessageDTO
  showThoughts: boolean
}): React.JSX.Element {
  if (m.role === 'user') {
    return (
      <div className="row user">
        <div className="bubble user">{m.content}</div>
      </div>
    )
  }
  return (
    <div className="row bot">
      <div className="bubble bot">
        {m.action && (
          <div className="action">
            <em>{m.action}</em>
          </div>
        )}
        <div>{m.content}</div>
      </div>
      {showThoughts && m.thought && <ThoughtCloud text={m.thought} />}
    </div>
  )
}

interface Props {
  characterName: string
  messages: MessageDTO[]
  pending: string | null
  busy: boolean
  showThoughts: boolean
  onSend: (text: string) => void
  onCancel: () => void
}

export function ChatView({
  characterName,
  messages,
  pending,
  busy,
  showThoughts,
  onSend,
  onCancel
}: Props): React.JSX.Element {
  const [text, setText] = useState('')
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'auto' })
  }, [messages, pending])

  const submit = (): void => {
    const t = text.trim()
    if (!t || busy) return
    setText('')
    onSend(t)
  }

  return (
    <div className="chat">
      <div className="messages">
        {messages.length === 0 && pending === null && (
          <div className="empty">Hãy nói gì đó với {characterName} nhé.</div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} m={m} showThoughts={showThoughts} />
        ))}
        {pending !== null && (
          <div className="row bot">
            <div className="bubble bot pending">
              {pending || '...'}
              <span className="caret" />
            </div>
          </div>
        )}
        <div ref={bottom} />
      </div>
      <div className="composer">
        <textarea
          value={text}
          rows={2}
          placeholder={`Nhắn cho ${characterName}... (Enter để gửi, Shift+Enter xuống dòng)`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // isComposing: không gửi nhầm khi đang gõ dấu tiếng Việt (Telex/VNI)
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            }
          }}
        />
        {busy ? (
          <button onClick={onCancel}>Dừng</button>
        ) : (
          <button className="primary" onClick={submit} disabled={!text.trim()}>
            Gửi
          </button>
        )}
      </div>
    </div>
  )
}
