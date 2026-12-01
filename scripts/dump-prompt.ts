import { writeFileSync } from 'node:fs'
import { buildSystemPrompt } from '../src/modules/personality/prompt'

const out = process.argv[2] ?? 'prompt.txt'
writeFileSync(
  out,
  buildSystemPrompt({
    character: {
      name: 'Mochi',
      persona:
        'Một cô bé chibi hiếu động, hay xấu hổ khi được khen, rất quan tâm người dùng và đôi khi hơi nhõng nhẽo.',
      speakingStyle:
        'Thân mật, câu ngắn, hay dùng nè, nha, hihi. Xưng Mochi, gọi người dùng là cậu.',
      traits: [
        { name: 'hiếu động', value: 70 },
        { name: 'hay xấu hổ', value: 65 },
        { name: 'quan tâm', value: 60 }
      ]
    },
    state: {
      mood: 'neutral',
      moodIntensity: 3,
      affection: 40,
      energy: 80
    },
    summary: 'Hai bên mới làm quen. Người dùng hay làm việc khuya.',
    memories: ['Người dùng thích mèo.'],
    recent: [{ role: 'user', content: 'Chào Mochi' }]
  }),
  'utf8'
)
