import { describe, expect, it } from 'vitest'
import { TRAIL_META, TRAIL_STEPS, getTrailGrade, getTrailStepLabel, isLifeTheme, normalizeRating } from './trail-grade'

describe('normalizeRating', () => {
  it('소수·문자열·범위 밖 값을 1~5 정수로 보정한다', () => {
    expect(normalizeRating(4.5)).toBe(5)
    expect(normalizeRating('3' as unknown as number)).toBe(3)
    expect(normalizeRating(0)).toBe(1)
    expect(normalizeRating(7)).toBe(5)
    expect(normalizeRating(Number.NaN)).toBe(1)
  })
})

describe('getTrailGrade', () => {
  it.each([
    [1, 'dirt'],
    [2, 'dirt'],
    [3, 'grass'],
    [4, 'flower'],
    [5, 'flower'],
  ])('rating %d → %s', (rating, grade) => {
    expect(getTrailGrade(rating)).toBe(grade)
  })
})

describe('getTrailStepLabel', () => {
  it('rating을 5단계 라벨로 바꾼다', () => {
    expect([1, 2, 3, 4, 5].map(getTrailStepLabel)).toEqual(['흙길', '흙풀길', '풀길', '풀꽃길', '꽃길'])
  })
})

describe('isLifeTheme', () => {
  it('5단계이면서 재방문 의사가 있을 때만 참이다', () => {
    expect(isLifeTheme(5, true)).toBe(true)
    expect(isLifeTheme(5, false)).toBe(false)
    expect(isLifeTheme(4, true)).toBe(false)
  })
})

describe('쉬운 말 (F4)', () => {
  it("'재밌었어요'는 풀꽃길(4)에만 붙는다", () => {
    const owners = [
      ...TRAIL_STEPS.filter((s) => s.hint === '재밌었어요').map((s) => s.label),
      ...Object.values(TRAIL_META).filter((m) => m.hint === '재밌었어요').map((m) => m.label),
    ]
    expect(owners).toEqual(['풀꽃길'])
  })
})
