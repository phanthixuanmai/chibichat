import { useMemo, useRef, useState } from 'react'
import { EMOTIONS, type Emotion } from '../../../shared/emotions'
import { animationForAction, type AvatarAnimation } from '../../../modules/avatar/animation'
import { DEFAULT_WARDROBE, SAMPLE_MANIFEST, type AssetManifestItem, type LayerType } from '../../../modules/avatar/layer-manifest'
import { ChibiAvatar } from './ChibiAvatar'

interface Preset { name: string; wardrobe: Record<LayerType, string>; colors: Record<string, string> }
const KEY = 'chibi.wardrobe.presets'
const loadPresets = (): Preset[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Preset[] } catch { return [] } }

interface Props { emotion: Emotion; action?: string | null; onClose: () => void }

export function ChibiCreator({ emotion, action, onClose }: Props): React.JSX.Element {
  const [wardrobe, setWardrobe] = useState({ ...DEFAULT_WARDROBE })
  const [colors, setColors] = useState<Record<string, string>>(() => Object.fromEntries(SAMPLE_MANIFEST.items.map((x) => [x.id, x.color ?? '#ffffff'])))
  const [presets, setPresets] = useState(loadPresets)
  const [presetName, setPresetName] = useState('Bộ đồ mới')
  const [animation, setAnimation] = useState<AvatarAnimation>(() => animationForAction(action))
  const fileInput = useRef<HTMLInputElement>(null)
  const groups = useMemo(() => [...new Set(SAMPLE_MANIFEST.items.map((x) => x.type))], [])
  const selected = (type: LayerType): AssetManifestItem[] => SAMPLE_MANIFEST.items.filter((x) => x.type === type)

  const save = (): void => {
    const next = [...presets.filter((p) => p.name !== presetName), { name: presetName, wardrobe, colors }]
    setPresets(next); localStorage.setItem(KEY, JSON.stringify(next))
  }
  const importAsset = (file: File): void => {
    const id = `custom-${Date.now()}`
    const item: AssetManifestItem = { id, type: 'accessory', file: file.name, zIndex: 75, anchor: { x: 0, y: 0 }, tintable: false, label: `Tự làm: ${file.name}` }
    // Keep imported files in the browser session; the manifest contract remains file + item metadata.
    SAMPLE_MANIFEST.items.push(item)
    setWardrobe((p) => ({ ...p, accessory: id }))
  }
  return <div className="creator-overlay">
    <div className="creator-card">
      <div className="creator-head"><div><h2>🎨 Xưởng chibi</h2><small>Manifest layer · 240 × 300 px · SVG/PNG</small></div><button onClick={onClose}>Đóng</button></div>
      <div className="creator-body">
        <div className={`creator-preview animation-${animation}`}><ChibiAvatar emotion={emotion} intensity={8} wardrobe={wardrobe} colors={colors} animation={animation} size={260} /></div>
        <div className="creator-controls">
          <div className="creator-section"><b>Trang phục & phụ kiện</b>{groups.map((type) => <label className="wardrobe-row" key={type}><span>{type}</span><select value={wardrobe[type]} onChange={(e) => setWardrobe((p) => ({ ...p, [type]: e.target.value }))}>{selected(type).map((item) => <option key={item.id} value={item.id}>{item.label ?? item.id}</option>)}</select>{selected(type).some((x) => x.tintable) && <input type="color" value={colors[wardrobe[type]] ?? '#ffffff'} onChange={(e) => setColors((p) => ({ ...p, [wardrobe[type]]: e.target.value }))} />}</label>)}</div>
          <div className="creator-section"><b>Emotion & hành động</b><div className="creator-pills">{EMOTIONS.map((e) => <button className={e === emotion ? 'selected' : ''} key={e}>{e}</button>)}</div><select value={animation} onChange={(e) => setAnimation(e.target.value as AvatarAnimation)}><option value="idle">idle · chớp mắt / thở</option><option value="wave">vẫy tay</option><option value="jump">nhảy</option><option value="sleep">ngủ gật</option><option value="shy-cover">che mặt xấu hổ</option></select><small>LLM action: {action || '—'} → {animationForAction(action)}</small></div>
          <div className="creator-section"><b>Wardrobe</b><div className="preset-row"><input value={presetName} onChange={(e) => setPresetName(e.target.value)} /><button className="primary" onClick={save}>Lưu preset</button></div>{presets.length > 0 && <select onChange={(e) => { const p = presets.find((x) => x.name === e.target.value); if (p) { setWardrobe(p.wardrobe); setColors(p.colors) } }} defaultValue=""><option value="" disabled>Nạp preset đã lưu…</option>{presets.map((p) => <option key={p.name}>{p.name}</option>)}</select>}</div>
          <input ref={fileInput} hidden type="file" accept=".svg,.png,.jpg,.jpeg" onChange={(e) => { const f = e.target.files?.[0]; if (f) importAsset(f) }} />
          <button onClick={() => fileInput.current?.click()}>＋ Import asset tự làm</button>
          <p className="creator-help">Thêm item mới: thả file vào <code>assets/&lt;loại&gt;/</code>, thêm một object vào <code>manifest.json</code> với id, type, file, zIndex, anchor, tintable.</p>
        </div>
      </div>
    </div>
  </div>
}
