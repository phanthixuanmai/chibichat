import { useEffect, useState } from 'react'
import type { TraitLogItem } from '../../../shared/types'

export function TraitJournal({ characterId, onClose }: { characterId: number; onClose: () => void }): React.JSX.Element {
  const [items, setItems] = useState<TraitLogItem[]>([]); const [enabled, setEnabled] = useState(true)
  const reload = (): void => { void window.api.getTraitLog(characterId).then(setItems) }
  useEffect(() => reload(), [characterId])
  return <div className="settings-overlay"><div className="settings-card trait-journal"><div className="creator-head"><h2>Nhật ký tính cách</h2><button onClick={onClose}>Đóng</button></div><label className="setting-line"><span>Cho phép tiến hóa</span><input type="checkbox" checked={enabled} onChange={(e) => { setEnabled(e.target.checked); void window.api.setEvolutionEnabled(e.target.checked) }} /></label><button onClick={() => { void window.api.resetTraits(characterId).then(reload) }}>Đặt lại về tính cách gốc</button><div className="trait-log">{items.length === 0 ? <small>Chưa có thay đổi nào.</small> : items.map((x) => <div className="trait-log-item" key={x.id}><div><b>{x.trait}</b> {x.delta > 0 ? '+' : ''}{x.delta} → {x.valueAfter}<small>{x.reason}</small></div><button onClick={() => void window.api.undoTraitChange(x.id).then(reload)}>Hoàn tác</button></div>)}</div></div></div>
}
