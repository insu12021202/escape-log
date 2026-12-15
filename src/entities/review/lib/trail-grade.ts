/**
 * 재미 등급("길") — 방탈출 업계 은어를 서비스 표시 체계로 채택.
 * 별점(rating 1~5)을 꽃길/풀길/흙길 3단계로 번역한다.
 * 신규 DB 컬럼 없이 rating에서 파생하는 순수 로직. Spec: §3 (재미 등급 결정 로그)
 */
export type TrailGrade = 'flower' | 'grass' | 'dirt'

export interface TrailGradeMeta {
  grade: TrailGrade
  /** 표시 라벨 — 꽃길 / 풀길 / 흙길 */
  label: string
  /** 용어를 모르는 사용자를 위한 쉬운 말 (필터·온보딩 병기) */
  hint: string
  /** 색 토큰 (중간 톤) — 타임라인 노드·요약 바 */
  token: string
  /** 색 토큰 (진한 톤) — 칩 텍스트 가독성 */
  strongToken: string
  /** 색 토큰 (연한 톤) — 칩 배경 */
  softToken: string
}

export const TRAIL_META: Record<TrailGrade, TrailGradeMeta> = {
  flower: {
    grade: 'flower',
    label: '꽃길',
    // 꽃길 묶음 = 풀꽃길(재밌었어요) + 꽃길(최고였어요). '재밌었어요'는 풀꽃길 전용 (F4)
    hint: '좋았어요',
    token: 'var(--trail-flower)',
    strongToken: 'var(--trail-flower-strong)',
    softToken: 'var(--trail-flower-soft)',
  },
  grass: {
    grade: 'grass',
    label: '풀길',
    hint: '무난했어요',
    token: 'var(--trail-grass)',
    strongToken: 'var(--trail-grass-strong)',
    softToken: 'var(--trail-grass-soft)',
  },
  dirt: {
    grade: 'dirt',
    label: '흙길',
    hint: '아쉬웠어요',
    token: 'var(--trail-dirt)',
    strongToken: 'var(--trail-dirt-strong)',
    softToken: 'var(--trail-dirt-soft)',
  },
}

/** 최고 평가 + 재방문 의사 → 인생테마 (꽃길의 특별형) */
export const LIFE_THEME_LABEL = '인생테마'

/**
 * 5단계 사다리 — rating(1~5)과 1:1. 별점을 대체하는 표시·입력 체계.
 * 흙길 < 흙풀길 < 풀길 < 풀꽃길 < 꽃길 (커뮤니티 용례 기반)
 */
export interface TrailStep {
  /** rating 값 (1~5) */
  value: number
  /** 단계 라벨 */
  label: string
  /** 용어를 모르는 사용자를 위한 쉬운 말 */
  hint: string
  /** 색 버킷 (타임라인·요약과 동일 축) */
  grade: TrailGrade
}

export const TRAIL_STEPS: TrailStep[] = [
  { value: 1, label: '흙길', hint: '많이 아쉬웠어요', grade: 'dirt' },
  { value: 2, label: '흙풀길', hint: '조금 아쉬웠어요', grade: 'dirt' },
  { value: 3, label: '풀길', hint: '무난했어요', grade: 'grass' },
  { value: 4, label: '풀꽃길', hint: '재밌었어요', grade: 'flower' },
  { value: 5, label: '꽃길', hint: '최고였어요', grade: 'flower' },
]

/** rating → 5단계 라벨 (흙길/흙풀길/풀길/풀꽃길/꽃길) */
export function getTrailStepLabel(rating: number): string {
  const r = normalizeRating(rating)
  return TRAIL_STEPS.find((s) => s.value === r)?.label ?? TRAIL_STEPS[0]!.label
}

/**
 * 단계 색 (CSS background 값) — 경계 단계는 두 버킷 색의 반반 분할.
 * 흙풀길(2)=흙|풀, 풀꽃길(4)=풀|꽃. 나머지는 단색.
 *
 * 섞지 않고 딱 끊는다(direction §2.2). 혼색은 토큰에 없는 주황·올리브를
 * 만들어 등급 색 체계를 흐린다. 노드·칩 모두 좌우 반반(왼쪽 낮은 등급, direction §3)이다.
 * 레일·쌓은 막대만 축 방향을 따른다(getTrailStepRailColor·getTrailStepStackColor).
 */
export function getTrailStepColor(rating: number): string {
  switch (normalizeRating(rating)) {
    case 1:
      return 'var(--trail-dirt)'
    case 2:
      return 'linear-gradient(90deg, var(--trail-dirt) 50%, var(--trail-grass) 50%)'
    case 3:
      return 'var(--trail-grass)'
    case 4:
      return 'linear-gradient(90deg, var(--trail-grass) 50%, var(--trail-flower) 50%)'
    default:
      return 'var(--trail-flower)'
  }
}

/**
 * 세로 레일 구간 색 — 경계 단계는 위·아래 반반(가로로 끊긴 두 색).
 * 목록 타임라인에서 그 기록의 구간을 등급 색으로 칠할 때 쓴다.
 */
export function getTrailStepRailColor(
  rating: number,
  /** 세로 레일(목록)은 위/아래, 가로 레일(작성 진행 길)은 왼쪽/오른쪽으로 나눈다 */
  direction: 'vertical' | 'horizontal' = 'vertical',
): string {
  const angle = direction === 'vertical' ? '180deg' : '90deg'
  switch (normalizeRating(rating)) {
    case 1:
      return 'var(--trail-dirt)'
    case 2:
      return `linear-gradient(${angle}, var(--trail-dirt) 50%, var(--trail-grass) 50%)`
    case 3:
      return 'var(--trail-grass)'
    case 4:
      return `linear-gradient(${angle}, var(--trail-grass) 50%, var(--trail-flower) 50%)`
    default:
      return 'var(--trail-flower)'
  }
}

/**
 * 단계 쌓기 색 — 아래가 낮은 등급인 쌓은 막대(프로필 최근 6개월)용.
 * 경계 단계는 아래 반이 낮은 등급, 위 반이 높은 등급이라 흙→꽃 순서가 끊기지 않는다.
 */
export function getTrailStepStackColor(rating: number): string {
  switch (normalizeRating(rating)) {
    case 1:
      return 'var(--trail-dirt)'
    case 2:
      return 'linear-gradient(0deg, var(--trail-dirt) 50%, var(--trail-grass) 50%)'
    case 3:
      return 'var(--trail-grass)'
    case 4:
      return 'linear-gradient(0deg, var(--trail-grass) 50%, var(--trail-flower) 50%)'
    default:
      return 'var(--trail-flower)'
  }
}

/** 단계 연한 색 (칩 배경용) — 경계 단계는 soft 톤 반반 분할 */
export function getTrailStepSoftColor(rating: number): string {
  switch (normalizeRating(rating)) {
    case 1:
      return 'var(--trail-dirt-soft)'
    case 2:
      return 'linear-gradient(90deg, var(--trail-dirt-soft) 50%, var(--trail-grass-soft) 50%)'
    case 3:
      return 'var(--trail-grass-soft)'
    case 4:
      return 'linear-gradient(90deg, var(--trail-grass-soft) 50%, var(--trail-flower-soft) 50%)'
    default:
      return 'var(--trail-flower-soft)'
  }
}

/**
 * rating 정규화 — 1~5 정수로 보정.
 * 과거 별점 입력의 소수(4.5)·DB numeric의 문자열 표현이 들어와도
 * 라벨/색 판정이 갈라지지 않도록 모든 파생 함수의 입구에서 거친다.
 */
export function normalizeRating(rating: number): number {
  const n = Math.round(Number(rating))
  if (!Number.isFinite(n)) return 1
  return Math.min(5, Math.max(1, n))
}

/** rating(1~5) → 길 등급. 4~5 꽃길 / 3 풀길 / 1~2 흙길 */
export function getTrailGrade(rating: number): TrailGrade {
  const r = normalizeRating(rating)
  if (r >= 4) return 'flower'
  if (r === 3) return 'grass'
  return 'dirt'
}

/** rating → 등급 메타(라벨/색) */
export function getTrailMeta(rating: number): TrailGradeMeta {
  return TRAIL_META[getTrailGrade(rating)]
}

/** 인생테마 여부 — 5점이면서 재방문 의사가 있을 때 */
export function isLifeTheme(rating: number, wouldRevisit: boolean): boolean {
  return normalizeRating(rating) === 5 && wouldRevisit
}
