import { describe, expect, it } from 'vitest'
import { getSpeedBadge } from './escape-badge'

// 기준: 제한시간 60분 가정. 2/3(40분) 이상 남기면 삼갈죽, 1/2(30분) 이상이면 반갈죽
describe('getSpeedBadge', () => {
  it.each([
    [40, '삼갈죽'],
    [39, '반갈죽'],
    [30, '반갈죽'],
    [29, null],
  ])('성공 + %d분 남김 → %s', (minutes, badge) => {
    expect(getSpeedBadge(minutes, true)).toBe(badge)
  })

  it('실패했거나 남은 시간이 없으면 뱃지가 없다', () => {
    expect(getSpeedBadge(50, false)).toBeNull()
    expect(getSpeedBadge(null, true)).toBeNull()
    expect(getSpeedBadge(0, true)).toBeNull()
  })
})
