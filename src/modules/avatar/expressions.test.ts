import { describe, expect, it } from 'vitest'
import { EMOTIONS } from '../../shared/emotions'
import { getExpression } from './expressions'

describe('getExpression', () => {
  it('có biểu cảm cho mọi emotion và blush nằm trong 0..1', () => {
    for (const e of EMOTIONS) {
      const s = getExpression(e, 10)
      expect(s.eyes).toBeTruthy()
      expect(s.blush).toBeGreaterThanOrEqual(0)
      expect(s.blush).toBeLessThanOrEqual(1)
    }
  })
  it('các cảm xúc khác nhau cho biểu cảm khác nhau', () => {
    const faces = new Set(EMOTIONS.map((e) => JSON.stringify(getExpression(e, 6))))
    expect(faces.size).toBe(EMOTIONS.length)
  })
  it('cường độ thay đổi chi tiết, và giá trị ngoài khoảng được kẹp lại', () => {
    expect(getExpression('sad', 8).extras).toContain('tear')
    expect(getExpression('sad', 2).extras).not.toContain('tear')
    expect(getExpression('shy', 10).blush).toBeGreaterThan(getExpression('shy', 2).blush)
    expect(getExpression('happy', 99)).toEqual(getExpression('happy', 10))
  })
})
