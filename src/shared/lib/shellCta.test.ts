import { describe, expect, it } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { shellCtaYielded, useYieldShellCta } from './shellCta'

describe('useYieldShellCta', () => {
  it('조건이 참인 화면이 하나라도 있으면 낮추고, 모두 사라지면 돌려놓는다', async () => {
    const a = ref(true)
    const scopeA = effectScope()
    const scopeB = effectScope()
    scopeA.run(() => useYieldShellCta(a))
    scopeB.run(() => useYieldShellCta(() => true))
    expect(shellCtaYielded.value).toBe(true)

    a.value = false
    await nextTick()
    expect(shellCtaYielded.value).toBe(true)

    scopeB.stop()
    expect(shellCtaYielded.value).toBe(false)

    a.value = true
    await nextTick()
    expect(shellCtaYielded.value).toBe(true)
    scopeA.stop()
    expect(shellCtaYielded.value).toBe(false)
  })
})
