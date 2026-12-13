<script setup lang="ts">
import { computed } from "vue";
import type { Review } from "@/entities/review/types";
import type { Room } from "@/entities/room/types";
import RadarChart from "@/shared/ui/RadarChart.vue";
import HorizontalBarChart from "./HorizontalBarChart.vue";
import {
  TRAIL_META,
  TRAIL_STEPS,
  getTrailGrade,
  getTrailStepColor,
  getTrailStepLabel,
} from "@/entities/review/lib/trail-grade";

const props = defineProps<{
  reviews: Review[];
  rooms: Record<string, Room>;
}>();

/* ── Summary ── */

const totalCount = computed(() => props.reviews.length);

const successRate = computed(() => {
  if (!totalCount.value) return 0;
  const ok = props.reviews.filter((r) => r.visitMeta.isSuccess).length;
  return Math.round((ok / totalCount.value) * 100);
});

const avgRating = computed(() => {
  if (!totalCount.value) return 0;
  const sum = props.reviews.reduce((s, r) => s + r.rating, 0);
  return +(sum / totalCount.value).toFixed(1);
});

/** 평균 rating을 가장 가까운 길 단계로 표시 */
const avgTrail = computed(() => {
  const rounded = Math.min(5, Math.max(1, Math.round(avgRating.value)));
  return {
    label: getTrailStepLabel(rounded),
    color: TRAIL_META[getTrailGrade(rounded)].strongToken,
  };
});

const avgHeadcount = computed(() => {
  if (!totalCount.value) return 0;
  const sum = props.reviews.reduce((s, r) => s + r.visitMeta.headcount, 0);
  return +(sum / totalCount.value).toFixed(1);
});

/* ── Radar: 세부 지표 평균 ── */

const subMetricKeys: Array<keyof Review["subMetrics"]> = [
  "puzzleQuality",
  "storyDirection",
  "setQuality",
  "horror",
  "puzzleDifficulty",
  "clearDifficulty",
];

const subMetricLabels: Record<string, string> = {
  puzzleQuality: "퍼즐 퀄리티",
  storyDirection: "스토리",
  setQuality: "세트 퀄리티",
  horror: "공포도",
  puzzleDifficulty: "퍼즐 난이도",
  clearDifficulty: "클리어 난이도",
};

const subMetricAverages = computed(() => {
  if (!totalCount.value)
    return Object.fromEntries(subMetricKeys.map((k) => [k, 0]));
  const sums: Record<string, number> = {};
  const counts: Record<string, number> = {};
  for (const key of subMetricKeys) {
    sums[key] = 0;
    counts[key] = 0;
  }
  for (const r of props.reviews) {
    for (const key of subMetricKeys) {
      const v = r.subMetrics[key];
      if (v > 0) {
        sums[key] = (sums[key] ?? 0) + v;
        counts[key] = (counts[key] ?? 0) + 1;
      }
    }
  }
  return Object.fromEntries(
    subMetricKeys.map((k) => {
      const c = counts[k] ?? 0;
      const s = sums[k] ?? 0;
      return [k, c ? +(s / c).toFixed(1) : 0];
    }),
  );
});

/* ── 장르 분포 ── */

const genreDistribution = computed(() => {
  const freq: Record<string, number> = {};
  for (const r of props.reviews) {
    for (const tag of r.visitMeta.genreTags) {
      freq[tag] = (freq[tag] || 0) + 1;
    }
    if (r.visitMeta.customGenre) {
      freq[r.visitMeta.customGenre] = (freq[r.visitMeta.customGenre] || 0) + 1;
    }
  }
  return Object.entries(freq)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
});

/* ── 월별 플레이 추이 (최근 6개월) ── */

const monthlyTrend = computed(() => {
  const now = new Date();
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
    );
  }
  const counts: Record<string, number> = Object.fromEntries(
    months.map((m) => [m, 0]),
  );
  for (const r of props.reviews) {
    if (!r.visitedAt) continue;
    const ym = r.visitedAt.slice(0, 7);
    if (ym in counts) counts[ym] = (counts[ym] ?? 0) + 1;
  }
  return months.map((m) => ({
    label: m.slice(5) + "월",
    value: counts[m] ?? 0,
  }));
});

const monthlyEmpty = computed(() =>
  monthlyTrend.value.every((m) => m.value === 0),
);

const monthlyMax = computed(() =>
  Math.max(...monthlyTrend.value.map((m) => m.value), 1),
);

/* ── 길 분포 (rating 1~5 = 흙길~꽃길 5단계) ── */

const ratingDistribution = computed(() => {
  const counts: number[] = [0, 0, 0, 0, 0];
  for (const r of props.reviews) {
    const idx = Math.round(r.rating) - 1;
    if (idx >= 0 && idx < 5) counts[idx] = (counts[idx] ?? 0) + 1;
  }
  return counts.map((value, i) => ({
    label: TRAIL_STEPS[i]!.label,
    value: value ?? 0,
    color: getTrailStepColor(i + 1),
    // 목록의 기존 등급 필터(?grade=)로 이어진다 — 단계가 속한 등급(꽃·풀·흙)
    to: `/?grade=${TRAIL_STEPS[i]!.grade}`,
    linkLabel: `${TRAIL_STEPS[i]!.label} ${value ?? 0}개, ${TRAIL_META[TRAIL_STEPS[i]!.grade].label} 전체 기록 보기`,
  }));
});
</script>

<template>
  <section
    v-if="totalCount > 0"
    class="dashboard"
    aria-labelledby="dashboard-title"
  >
    <h2 id="dashboard-title" class="dashboard__title">나의 방탈출 통계</h2>

    <!-- 요약 4개 — 상세의 사실 2×2와 같은 문법 -->
    <dl class="dashboard__facts">
      <div class="dashboard__fact">
        <dt>다녀온 테마</dt>
        <dd class="tnum">
          {{ totalCount }}<span class="dashboard__unit">개</span>
        </dd>
      </div>
      <div class="dashboard__fact">
        <dt>탈출 성공률</dt>
        <dd class="tnum">
          {{ successRate
          }}<span class="dashboard__unit dashboard__unit--tight">%</span>
        </dd>
      </div>
      <div class="dashboard__fact">
        <dt>평균 길</dt>
        <dd :style="{ color: avgTrail.color }">{{ avgTrail.label }}</dd>
      </div>
      <div class="dashboard__fact">
        <dt>평균 인원</dt>
        <dd class="tnum">
          {{ avgHeadcount }}<span class="dashboard__unit">명</span>
        </dd>
      </div>
    </dl>

    <div class="dashboard__grid">
      <div class="dashboard__col">
        <section class="dashboard__panel">
          <h3 class="dashboard__panel-title">길 분포</h3>
          <HorizontalBarChart :items="ratingDistribution" />
        </section>

        <section class="dashboard__panel">
          <h3 class="dashboard__panel-title">최근 6개월</h3>
          <p v-if="monthlyEmpty" class="dashboard__empty">
            최근 6개월 동안 다녀온 기록이 없어요
          </p>
          <div v-else class="monthly-chart">
            <div
              v-for="m in monthlyTrend"
              :key="m.label"
              class="monthly-chart__col"
            >
              <span class="monthly-chart__value tnum">{{ m.value || "" }}</span>
              <div
                class="monthly-chart__bar"
                :class="{ 'monthly-chart__bar--zero': !m.value }"
                :style="{ height: `${(m.value / monthlyMax) * 100}%` }"
              />
              <span class="monthly-chart__label tnum">{{ m.label }}</span>
            </div>
          </div>
        </section>
      </div>

      <div class="dashboard__col">
        <section class="dashboard__panel">
          <h3 class="dashboard__panel-title">세부 평가 평균</h3>
          <RadarChart
            :values="subMetricAverages"
            :labels="subMetricLabels"
            :max="5"
          />
        </section>

        <section v-if="genreDistribution.length" class="dashboard__panel">
          <h3 class="dashboard__panel-title">장르</h3>
          <HorizontalBarChart
            :items="genreDistribution"
            color="var(--brand-500)"
          />
        </section>
      </div>
    </div>
  </section>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.dashboard__title {
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.dashboard__facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--color-border);
}

.dashboard__fact {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4);
  background: var(--color-surface);
}

.dashboard__fact dt {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.dashboard__fact dd {
  font-size: var(--text-2xl);
  font-weight: var(--weight-heavy);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.dashboard__unit {
  margin-left: var(--space-1);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
}

.dashboard__grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* 모바일은 열 묶음을 풀어 한 줄로 쌓는다 */
.dashboard__col {
  display: contents;
}

.dashboard__panel {
  padding: var(--space-5);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.dashboard__panel-title {
  margin-bottom: var(--space-4);
  font-size: var(--text-base);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.dashboard__unit--tight {
  margin-left: 0;
}

.dashboard__empty {
  padding: var(--space-2) 0;
  font-size: var(--text-md);
  text-align: center;
  color: var(--color-text-muted);
}

/* 월별 세로 막대 */
.monthly-chart {
  display: flex;
  align-items: flex-end;
  gap: var(--space-2);
  height: var(--chart-height);
}

.monthly-chart__col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  height: 100%;
}

.monthly-chart__value {
  min-height: 1.5em;
  margin-bottom: var(--space-1);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
}

.monthly-chart__bar {
  width: 100%;
  max-width: var(--space-10);
  min-height: 2px;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  background: var(--brand-500);
  transition: height var(--transition-base);
}

.monthly-chart__bar--zero {
  background: var(--color-border-strong);
}

.monthly-chart__label {
  margin-top: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .monthly-chart__bar {
    transition: none;
  }
}

@media (min-width: 768px) {
  .dashboard__facts {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (min-width: 1024px) {
  /* 패널 2열 — 각 열의 마지막 패널이 남은 높이를 채워 두 열의 바닥이 맞는다 */
  .dashboard__grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-4);
  }

  .dashboard__col {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .dashboard__col > :last-child {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  /* 늘어난 패널의 빈 안내는 남은 높이 가운데에 */
  .dashboard__col > :last-child .dashboard__empty {
    margin-block: auto;
  }

  .dashboard__panel {
    padding: var(--space-6);
  }
}
</style>
