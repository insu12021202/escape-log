import { computed, onScopeDispose, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'

/**
 * 셸 '리뷰 쓰기' 무게 규칙 — direction.md §2-3 "화면마다 강한 행동 하나"
 * 화면에 자기 주요 행동(상세 공유하기, 빈·에러 상태의 다음 행동)이 보이면
 * 셸의 채운 '리뷰 쓰기'를 한 단계 낮춘다(채운 버튼 → 테두리 버튼).
 */
const holders = ref(0)

export const shellCtaYielded = computed(() => holders.value > 0)

/** `when`이 참인 동안 셸 CTA를 낮춘다. 컴포넌트가 사라지면 자동으로 돌려놓는다. */
export function useYieldShellCta(when: MaybeRefOrGetter<boolean>) {
  let held = false
  const set = (value: boolean) => {
    if (value === held) return
    held = value
    holders.value += value ? 1 : -1
  }
  watch(() => toValue(when), set, { immediate: true })
  onScopeDispose(() => set(false))
}
