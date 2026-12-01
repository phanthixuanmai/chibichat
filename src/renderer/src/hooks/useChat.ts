import { useCallback, useEffect, useState } from 'react'
import type { MessageDTO } from '../../../shared/types'

export interface ChatError {
  code: string
  message: string
}
export interface UseChat {
  messages: MessageDTO[]
  pending: string | null // phần speech đang stream, null khi không có lượt nào chạy
  busy: boolean
  error: ChatError | null
  send: (text: string) => Promise<void>
  cancel: () => void
}

export function useChat(characterId: number | null): UseChat {
  const [messages, setMessages] = useState<MessageDTO[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ChatError | null>(null)

  useEffect(() => {
    if (characterId === null) return
    let alive = true
    void window.api.history(characterId).then((h) => {
      if (!alive) return
      setMessages(h)
      setPending(null)
      setError(null)
    })
    return () => {
      alive = false
    }
  }, [characterId])

  useEffect(
    () =>
      window.api.onChatEvent((ev) => {
        switch (ev.type) {
          case 'user-saved':
            setMessages((m) => [...m, ev.message])
            break
          case 'speech-delta':
            setPending((p) => (p ?? '') + ev.text)
            break
          case 'retry':
            setPending('') // lần trước sai định dạng, xoá chữ đã hiện để stream lại
            break
          case 'done':
            setMessages((m) => [...m, ev.message])
            setPending(null)
            setBusy(false)
            break
          case 'cancelled':
            setPending(null)
            setBusy(false)
            break
          case 'error':
            setPending(null)
            setBusy(false)
            setError({ code: ev.code, message: ev.message })
            break
        }
      }),
    []
  )

  const send = useCallback(async (text: string) => {
    setError(null)
    setBusy(true)
    setPending('')
    try {
      const r = await window.api.sendChat(text)
      if (!r.ok) {
        setBusy(false)
        setPending(null)
        setError({ code: 'BUSY', message: r.error ?? 'Không gửi được tin nhắn.' })
      }
    } catch (e) {
      setBusy(false)
      setPending(null)
      setError({ code: 'UNKNOWN', message: String(e) })
    }
  }, [])

  const cancel = useCallback(() => void window.api.cancelChat(), [])
  return { messages, pending, busy, error, send, cancel }
}