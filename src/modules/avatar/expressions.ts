import type { Emotion } from '../../shared/emotions'

export type EyeKind = 'open' | 'arc' | 'wide' | 'half' | 'sad' | 'angry' | 'sparkle' | 'shy'
export type MouthKind = 'smile' | 'open-smile' | 'frown' | 'o' | 'flat' | 'wavy' | 'small'
export type BrowKind = 'flat' | 'up' | 'worried' | 'angry'
export type Extra = 'tear' | 'sweat' | 'zzz' | 'anger' | 'sparkle'

export interface ExpressionSpec {
  eyes: EyeKind
  mouth: MouthKind
  brows: BrowKind
  blush: number // 0..1
  mouthScale: number // 0.7..1.3
  extras: Extra[]
}

const BASE: Record<Emotion, { eyes: EyeKind; mouth: MouthKind; brows: BrowKind; blush: number }> = {
  happy: { eyes: 'arc', mouth: 'smile', brows: 'up', blush: 0.3 },
  sad: { eyes: 'sad', mouth: 'frown', brows: 'worried', blush: 0 },
  angry: { eyes: 'angry', mouth: 'frown', brows: 'angry', blush: 0 },
  shy: { eyes: 'shy', mouth: 'small', brows: 'worried', blush: 1 },
  surprised: { eyes: 'wide', mouth: 'o', brows: 'up', blush: 0 },
  sleepy: { eyes: 'half', mouth: 'small', brows: 'flat', blush: 0 },
  excited: { eyes: 'sparkle', mouth: 'open-smile', brows: 'up', blush: 0.4 },
  worried: { eyes: 'open', mouth: 'wavy', brows: 'worried', blush: 0 },
  neutral: { eyes: 'open', mouth: 'flat', brows: 'flat', blush: 0 }
}

function extrasFor(emotion: Emotion, i: number): Extra[] {
  switch (emotion) {
    case 'sad':
      return i >= 6 ? ['tear'] : []
    case 'angry':
      return i >= 4 ? ['anger'] : []
    case 'worried':
      return i >= 4 ? ['sweat'] : []
    case 'sleepy':
      return ['zzz']
    case 'excited':
      return ['sparkle']
    default:
      return []
  }
}

export function getExpression(emotion: Emotion, intensity: number): ExpressionSpec {
  const i = Math.min(10, Math.max(0, Math.round(intensity)))
  const b = BASE[emotion]
  return {
    eyes: b.eyes,
    mouth: b.mouth,
    brows: b.brows,
    blush: Math.min(1, b.blush * (0.5 + i / 10)),
    mouthScale: 0.7 + i * 0.06,
    extras: extrasFor(emotion, i)
  }
}
