import { describe, expect, it } from 'vitest'
import { SpeechStreamExtractor } from './speech-extractor'

describe('SpeechStreamExtractor', () => {
  const json = '{"speech":"Chào \\"cậu\\"!\\nHihi \\u00e0","action":"vẫy","emotion":"happy"}'

  it('trích đúng speech dù chunk bị cắt ở bất kỳ chỗ nào', () => {
    for (let step = 1; step <= 9; step++) {
      const ex = new SpeechStreamExtractor()
      let out = ''
      for (let i = 0; i < json.length; i += step) {
        out += ex.feed(json.slice(i, i + step))
      }
      expect(out).toBe('Chào "cậu"!\nHihi à')
    }
  })

  it('chịu được khoảng trắng và dừng sau khi hết speech', () => {
    const ex = new SpeechStreamExtractor()
    expect(ex.feed('{ "speech" :  "Xin ')).toBe('Xin ')
    expect(ex.feed('chào", "action": "x"')).toBe('chào')
    expect(ex.feed(', "speech": "khác"')).toBe('')
  })
})
