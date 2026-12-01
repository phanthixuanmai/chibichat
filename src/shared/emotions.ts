export const EMOTIONS = [
  'happy',
  'sad',
  'angry',
  'shy',
  'surprised',
  'sleepy',
  'excited',
  'worried',
  'neutral'
] as const

export type Emotion = (typeof EMOTIONS)[number]
