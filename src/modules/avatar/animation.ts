export const ANIMATIONS = ['idle', 'wave', 'jump', 'sleep', 'shy-cover'] as const
export type AvatarAnimation = (typeof ANIMATIONS)[number]

const ACTIONS: Array<[AvatarAnimation, string[]]> = [
  ['wave', ['vẫy', 'chào', 'wave', '挥']],
  ['jump', ['nhảy', 'nhún', 'jump', 'yay']],
  ['sleep', ['ngủ', 'gật', 'buồn ngủ', 'sleep', 'zzz']],
  ['shy-cover', ['che mặt', 'xấu hổ', 'ngại', 'shy', 'blush']]
]

export function animationForAction(action: string | null | undefined): AvatarAnimation {
  const text = (action ?? '').toLowerCase()
  return ACTIONS.find(([, words]) => words.some((word) => text.includes(word)))?.[0] ?? 'idle'
}
