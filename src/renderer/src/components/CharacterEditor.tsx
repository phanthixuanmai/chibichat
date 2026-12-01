import { useState } from 'react'
import {
  CharacterInputSchema,
  PERSONALITY_AXES,
  type CharacterDTO,
  type CharacterInput
} from '../../../shared/character'

interface Props {
  initial: CharacterInput
  canDelete: boolean
  onSaved: (c: CharacterDTO) => void
  onCancel: () => void
  onDelete: () => void
}

const split = (s: string): string[] =>
  s
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean)

export function CharacterEditor({
  initial,
  canDelete,
  onSaved,
  onCancel,
  onDelete
}: Props): React.JSX.Element {
  const [f, setF] = useState({
    name: initial.name,
    age: initial.age === null ? '' : String(initial.age),
    backstory: initial.backstory,
    selfCall: initial.selfCall,
    userCall: initial.userCall,
    speakingStyle: initial.speakingStyle,
    catchphrases: initial.catchphrases.join(', '),
    likes: initial.likes.join(', '),
    dislikes: initial.dislikes.join(', '),
    traits: PERSONALITY_AXES.map((a) => initial.traits.find((t) => t.name === a.name)?.value ?? 50)
  })
  const [err, setErr] = useState<string | null>(null)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]): void =>
    setF((p) => ({ ...p, [k]: v }))

  const submit = async (): Promise<void> => {
    const parsed = CharacterInputSchema.safeParse({
      id: initial.id,
      name: f.name,
      age: f.age.trim() === '' ? null : Number(f.age),
      backstory: f.backstory,
      selfCall: f.selfCall,
      userCall: f.userCall,
      speakingStyle: f.speakingStyle,
      catchphrases: split(f.catchphrases),
      likes: split(f.likes),
      dislikes: split(f.dislikes),
      traits: PERSONALITY_AXES.map((a, i) => ({ name: a.name, value: f.traits[i] }))
    })
    if (!parsed.success) {
      setErr(parsed.error.issues[0].message)
      return
    }
    try {
      onSaved(await window.api.saveCharacter(parsed.data))
    } catch (e) {
      setErr(String(e))
    }
  }

  return (
    <div className="editor">
      <h2>{initial.id ? 'Sửa nhân vật' : 'Tạo nhân vật mới'}</h2>
      <label>
        Tên
        <input value={f.name} onChange={(e) => set('name', e.target.value)} />
      </label>
      <label>
        Tuổi
        <input type="number" min={1} value={f.age} onChange={(e) => set('age', e.target.value)} />
      </label>
      <label>
        Tiểu sử
        <textarea rows={4} value={f.backstory} onChange={(e) => set('backstory', e.target.value)} />
      </label>
      <div className="two">
        <label>
          Tự xưng
          <input value={f.selfCall} onChange={(e) => set('selfCall', e.target.value)} />
        </label>
        <label>
          Gọi người dùng là
          <input value={f.userCall} onChange={(e) => set('userCall', e.target.value)} />
        </label>
      </div>
      <label>
        Giọng điệu
        <textarea
          rows={3}
          value={f.speakingStyle}
          onChange={(e) => set('speakingStyle', e.target.value)}
        />
      </label>
      <label>
        Câu cửa miệng (cách nhau bằng dấu phẩy)
        <input value={f.catchphrases} onChange={(e) => set('catchphrases', e.target.value)} />
      </label>
      <label>
        Thích (cách nhau bằng dấu phẩy)
        <input value={f.likes} onChange={(e) => set('likes', e.target.value)} />
      </label>
      <label>
        Ghét (cách nhau bằng dấu phẩy)
        <input value={f.dislikes} onChange={(e) => set('dislikes', e.target.value)} />
      </label>

      <h3>Tính cách</h3>
      {PERSONALITY_AXES.map((a, i) => (
        <div className="axis" key={a.name}>
          <span>{a.low}</span>
          <input
            type="range"
            min={0}
            max={100}
            value={f.traits[i]}
            onChange={(e) =>
              set(
                'traits',
                f.traits.map((v, j) => (j === i ? Number(e.target.value) : v))
              )
            }
          />
          <span>{a.high}</span>
          <b>{f.traits[i]}</b>
        </div>
      ))}

      {err && <div className="error">{err}</div>}
      <div className="actions">
        <button className="primary" onClick={() => void submit()}>
          Lưu
        </button>
        <button onClick={onCancel}>Huỷ</button>
        {initial.id && canDelete && (
          <button
            className="danger"
            onClick={() =>
              window.confirm('Xoá nhân vật này cùng toàn bộ lịch sử chat?') && onDelete()
            }
          >
            Xoá nhân vật
          </button>
        )}
      </div>
    </div>
  )
}
