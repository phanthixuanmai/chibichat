export const LAYER_TYPES = [
  'hair-back',
  'skin',
  'eyes',
  'brows',
  'mouth',
  'blush',
  'clothes',
  'bottoms',
  'shoes',
  'hair-front',
  'accessory'
] as const

export type LayerType = (typeof LAYER_TYPES)[number]

export interface Anchor {
  x: number
  y: number
}

export interface AssetManifestItem {
  id: string
  type: LayerType
  file: string
  zIndex: number
  anchor: Anchor
  tintable: boolean
  label?: string
  color?: string
}

export interface AssetManifest {
  version: 1
  canvas: { width: number; height: number }
  items: AssetManifestItem[]
}

export const SAMPLE_MANIFEST: AssetManifest = {
  version: 1,
  canvas: { width: 240, height: 300 },
  items: [
    { id: 'skin-peach', type: 'skin', file: 'skin/peach.svg', zIndex: 20, anchor: { x: 0, y: 0 }, tintable: true, label: 'Da đào', color: '#ffd9c5' },
    { id: 'hair-back-purple', type: 'hair-back', file: 'hair/back-purple.svg', zIndex: 10, anchor: { x: 0, y: 0 }, tintable: true, label: 'Tóc sau tím', color: '#8f6ad9' },
    { id: 'shirt-pink', type: 'clothes', file: 'clothes/shirt-pink.svg', zIndex: 30, anchor: { x: 0, y: 0 }, tintable: true, label: 'Áo hồng', color: '#f39abb' },
    { id: 'skirt-blue', type: 'bottoms', file: 'bottoms/skirt-blue.svg', zIndex: 40, anchor: { x: 0, y: 0 }, tintable: true, label: 'Váy xanh', color: '#77b8e9' },
    { id: 'hair-front-purple', type: 'hair-front', file: 'hair/front-purple.svg', zIndex: 60, anchor: { x: 0, y: 0 }, tintable: true, label: 'Mái tím', color: '#8f6ad9' },
    { id: 'ribbon-yellow', type: 'accessory', file: 'accessories/ribbon-yellow.svg', zIndex: 70, anchor: { x: 0, y: 0 }, tintable: true, label: 'Nơ vàng', color: '#ffd45c' },
    { id: 'sneaker-white', type: 'shoes', file: 'shoes/sneaker-white.svg', zIndex: 50, anchor: { x: 0, y: 0 }, tintable: true, label: 'Giày trắng', color: '#ffffff' }
  ]
}

export const DEFAULT_WARDROBE: Record<LayerType, string> = {
  'hair-back': 'hair-back-purple', skin: 'skin-peach', eyes: 'eyes-default', brows: 'brows-default',
  mouth: 'mouth-neutral', blush: 'blush-soft', clothes: 'shirt-pink', bottoms: 'skirt-blue',
  shoes: 'sneaker-white', 'hair-front': 'hair-front-purple', accessory: 'ribbon-yellow'
}
