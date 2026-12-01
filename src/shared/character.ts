import { z } from 'zod'

export const PERSONALITY_AXES = [
  { name: 'Sôi nổi', low: 'Trầm lặng', high: 'Sôi nổi' },
  { name: 'Ấm áp', low: 'Lạnh lùng', high: 'Ấm áp' },
  { name: 'Ngại ngùng', low: 'Tự tin', high: 'Ngại ngùng' },
  { name: 'Tinh nghịch', low: 'Nghiêm túc', high: 'Tinh nghịch' },
  { name: 'Điềm tĩnh', low: 'Nóng nảy', high: 'Điềm tĩnh' }
] as const

const list = (max: number): z.ZodArray<z.ZodString> =>
  z.array(z.string().trim().min(1).max(60)).max(max)
export const CharacterInputSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1, 'Cần có tên').max(40),
  age: z.number().int().min(1).max(999).nullable(),
  backstory: z.string().trim().max(1500),
  selfCall: z.string().trim().min(1, 'Cần có cách tự xưng').max(20),
  userCall: z.string().trim().min(1, 'Cần có cách gọi người dùng').max(20),
  speakingStyle: z.string().trim().max(500),
  catchphrases: list(8),
  likes: list(10),
  dislikes: list(10),
  traits: z
    .array(
      z.object({
        name: z.string(),
        value: z.number().min(0).max(100)
      })
    )
    .length(5)
})

export type CharacterInput = z.infer<typeof CharacterInputSchema>
export type CharacterDTO = CharacterInput & { id: number; isSample: boolean }

export function emptyCharacterInput(): CharacterInput {
  return {
    name: '',
    age: null,
    backstory: '',
    selfCall: 'mình',
    userCall: 'bạn',
    speakingStyle: '',
    catchphrases: [],
    likes: [],
    dislikes: [],
    traits: PERSONALITY_AXES.map((a) => ({ name: a.name, value: 50 }))
  }
}
