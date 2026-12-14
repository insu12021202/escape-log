<script setup lang="ts">
import type { Review } from '@/entities/review/types'

/**
 * 세부 평가 표시 — 품질(퍼즐·스토리·장치)은 막대 + 숫자, 성향(공포도·퍼즐 난이도·클리어 난이도)은
 * 낮음~높음 5칸 척도 (direction §6). 상세의 한 기록과 프로필의 평균이 같은 문법을 쓴다.
 */
const props = defineProps<{
  values: Review['subMetrics']
  /** 측정값이 없는 항목(0)을 "—"로 보일지 */
  allowEmpty?: boolean
  /** 성향 척도 옆에 값(소수 한 자리)을 함께 보일지 — 평균처럼 칸 반올림으로 정밀도가 줄 때 */
  showTendencyValue?: boolean
  /** 하위 제목(완성도·성향) 태그 — 감싸는 패널 제목보다 한 단계 아래로 */
  headingTag?: 'h3' | 'h4'
}>()

const QUALITY_METRICS = [
  { key: 'puzzleQuality', label: '퍼즐' },
  { key: 'storyDirection', label: '스토리·연출' },
  { key: 'setQuality', label: '장치·세트' },
] as const

const TENDENCY_METRICS = [
  { key: 'horror', label: '공포도' },
  { key: 'puzzleDifficulty', label: '퍼즐 난이도' },
  { key: 'clearDifficulty', label: '클리어 난이도' },
] as const

type MetricKey = keyof Review['subMetrics']

function value(key: MetricKey): number {
  return props.values[key] ?? 0
}
</script>

<template>
  <!-- 자기 폭이 넉넉하면(상세 본문) 두 묶음을 나란히, 좁으면(프로필 반쪽 패널·모바일) 위아래로 -->
  <div class="sub-metrics">
    <div class="sub-metrics__groups">
    <div>
      <component :is="headingTag ?? 'h3'" class="sub-metrics__subheading">완성도</component>
      <ul class="sub-metrics__list">
        <li v-for="m in QUALITY_METRICS" :key="m.key" class="sub-metrics__quality-row">
          <span class="sub-metrics__label">{{ m.label }}</span>
          <span class="sub-metrics__track" aria-hidden="true">
            <span class="sub-metrics__fill" :style="{ width: (value(m.key) / 5) * 100 + '%' }" />
          </span>
          <span class="sub-metrics__value tnum">
            <template v-if="allowEmpty && !value(m.key)">—</template>
            <template v-else>{{ value(m.key).toFixed(1) }}<span class="sr-only"> / 5</span></template>
          </span>
        </li>
      </ul>
    </div>
    <div>
      <div class="sub-metrics__subheading-row">
        <component :is="headingTag ?? 'h3'" class="sub-metrics__subheading">성향</component>
        <span class="sub-metrics__ends" aria-hidden="true"><span>낮음</span><span>높음</span></span>
      </div>
      <ul class="sub-metrics__list">
        <li v-for="m in TENDENCY_METRICS" :key="m.key" class="sub-metrics__tendency-row">
          <span class="sub-metrics__label">{{ m.label }}</span>
          <span
            class="sub-metrics__scale"
            role="img"
            :aria-label="`${m.label} 5단계 중 ${Math.round(value(m.key))}`"
          >
            <span
              v-for="n in 5"
              :key="n"
              class="sub-metrics__dot"
              :class="{ 'is-on': n <= Math.round(value(m.key)) }"
            />
          </span>
          <span class="sub-metrics__value tnum">
            <template v-if="showTendencyValue">{{ value(m.key) ? value(m.key).toFixed(1) : '—' }}</template>
          </span>
        </li>
      </ul>
    </div>
    </div>
  </div>
</template>

<style scoped>
.sub-metrics {
  container-type: inline-size;
}

.sub-metrics__groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.sub-metrics__subheading {
  margin-bottom: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-muted);
}

.sub-metrics__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  list-style: none;
}

.sub-metrics__quality-row {
  display: grid;
  grid-template-columns: var(--metric-label-width) 1fr var(--metric-value-width);
  align-items: center;
  gap: var(--space-3);
}

/* 성향 행도 값 열 자리를 둬 품질 막대와 오른쪽 끝선을 맞춘다 */
.sub-metrics__tendency-row,
.sub-metrics__subheading-row {
  display: grid;
  grid-template-columns: var(--metric-label-width) 1fr var(--metric-value-width);
  align-items: center;
  gap: var(--space-3);
}

.sub-metrics__subheading-row {
  align-items: baseline;
}

.sub-metrics__label {
  font-size: var(--text-md);
  color: var(--color-text);
}

.sub-metrics__track {
  height: var(--bar-height);
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
  overflow: hidden;
}

.sub-metrics__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--brand-500);
}

.sub-metrics__value {
  text-align: right;
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.sub-metrics__scale {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--space-1);
}

.sub-metrics__dot {
  height: var(--bar-height);
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
}

.sub-metrics__dot.is-on {
  background: var(--ink-700);
}

.sub-metrics__ends {
  display: flex;
  justify-content: space-between;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

/* 두 묶음 나란히 — 상세 데스크톱 오른쪽 열(카드 안쪽 약 630px)에서 켜지고,
   프로필 반쪽 패널(약 500px)에서는 위아래로 쌓인다. 컨테이너 쿼리는 변수를 못 써 값 그대로 */
@container (min-width: 560px) {
  .sub-metrics__groups {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-12);
  }
}
</style>
