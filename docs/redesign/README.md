# UI/UX 리디자인 하네스

> 목표: 지금 레이아웃을 다듬는 수준이 아니라, **전 화면을 정식 SaaS 품질로 다시 설계**한다.
> 이 문서는 그 작업을 Claude Code가 반복 가능하게 수행하기 위한 **방법론 + 절차 + 도구**의 SSOT다.

> ## 현재 상태 — 종료됨 (2026-12-15)
>
> **리디자인은 3라운드를 마지막으로 닫혔다 (owner 결정).** 1·2라운드는 전 화면 재진단, **3라운드는 테마 찾기 결함과 확인 창 통일만** 다룬 마감 라운드였다.
> 마감 기준선은 이 문서가 정한 rubric 통과선(가중 평균 8.0)이 아니라 **7.0**으로 잡았고, 그 선에 **테마 찾기만 6.9로 0.1 모자란 채** 닫기로 정했다. 점수를 올리기 위한 추가 라운드는 하지 않는다.
> 결과와 남은 지적: [audit-final.md](audit-final.md) "3라운드(마감)" · 진행 현황: [screens.md](screens.md)
>
> **이 하네스는 지우지 않는다.** 다음에 화면을 손볼 때 아래 §4 스프린트 루프로 그대로 재개한다. `/redesign-screen <id>`부터 시작하면 된다.

---

## 1. 방법론 — 왜 이렇게 진행하나

조사한 근거와 이 프로젝트에 맞춘 결론이다.

| 원칙 | 근거 | 이 하네스에서의 형태 |
|---|---|---|
| **구조 → 시스템 → 화면** 순서로 고친다 | SaaS 리디자인 실무 합의: 진단 후 IA를 먼저 확정하고, 디자인 시스템은 그 위에, 화면은 마지막. 구조 문제를 화면 단위로 고치면 같은 문제가 여러 화면에서 반복된다 | Phase 1 진단 → 2 방향(IA 포함) → 3 기반(토큰·공용 UI) → 4 화면 스프린트 |
| **보지 않고 고치지 않는다** | 모델은 자기가 만든 화면을 볼 수 없다. 렌더 → 스크린샷 → 비교 → 수정 루프가 품질을 가장 크게 올린다 | `npm run shots`로 화면 × 상태 × 뷰포트를 캡처하고, 모든 판단은 캡처를 근거로 한다 |
| **만드는 쪽과 평가하는 쪽을 분리한다** | Anthropic 하네스 연구: 자기 결과를 스스로 평가하면 관대해진다. 독립된 평가자가 실제 화면을 보고 채점해야 한다 | 별도 컨텍스트의 `ui-evaluator` 서브에이전트가 채점한다. 구현한 대화는 자기 점수를 매기지 않는다 |
| **취향을 채점 가능한 기준으로 바꾼다** | 같은 연구: "좋은 디자인인가?"를 구체 기준(완성도·독창성·크래프트·기능성)으로 쪼개고, 완성도·독창성에 가중치를 둔다. 평가자는 사람 판단과 어긋난 지점을 보고 계속 보정해야 한다 | [rubric.md](rubric.md) 5개 기준 + 차단 조건. 사용자가 점수에 동의하지 않으면 [calibration.md](calibration.md)에 기록해 평가자에 반영한다 |
| **사람은 되돌리기 비싼 결정에만 개입한다** | 효율: 모든 단계를 묻지 않는다 | 사람 게이트 3곳 — ① 방향 선택 ② 기반(디자인 시스템) 승인 ③ 화면별 PR 머지 |
| **작게 나눠 배포한다** | 단계별 롤아웃이 위험을 가두고, 무엇이 효과였는지 알 수 있게 한다 | 1 화면(군) = 1 브랜치 = 1 PR. 기능·데이터 동작은 바꾸지 않는다 |
| **반복에는 상한을 둔다** | 점수는 몇 회 만에 정체하고, 중간 결과가 더 나은 경우도 있다 | 화면당 평가 루프 최대 3회. 정체하면 멈추고 사용자에게 넘긴다 |

참고 자료: [Anthropic — Harness design for long-running application development](https://www.anthropic.com/research/harness-design-long-running-apps), [스크린샷 루프](https://youcanbuildthings.com/articles/claude-code-screenshot-loop-fix-ui/), [SaaS 리디자인 단계론](https://www.aalpha.net/blog/saas-product-redesign-and-redevelopment/), [Rebuild vs Iterate](https://celvix-websites.pages.dev/blog/saas-product-redesign-rebuild-vs-iterate/)

---

## 2. 전체 흐름

```
P0 하네스 ─▶ P1 진단 ─▶ P2 방향 ─▶ P3 기반 ─▶ P4 화면 스프린트 × N ─▶ P5 통합 마감
               │           │◀ 게이트①    │◀ 게이트②       │◀ 게이트③(PR마다)
          audit.md   direction.md   토큰·공용 UI      sprints/<screen>.md
```

| Phase | 명령 | 산출물 | 끝나는 조건 |
|---|---|---|---|
| P0 하네스 | — | 이 문서, 캡처 도구, 평가 기준, 에이전트·커맨드 | PR 머지 |
| P1 진단 | `/redesign-audit` | `docs/redesign/audit.md`, `.shots/baseline/` | 사용자가 진단 결과 확인 |
| P2 방향 | `/redesign-direction` | `docs/redesign/direction.md`, 시안 2~3개 캡처 | **게이트①** 사용자가 시안 하나를 고름 |
| P3 기반 | `/redesign-screen foundation` | 토큰 v4, `shared/ui` 재작성, `AppLayout` | **게이트②** 전 화면 회귀 캡처 확인 후 PR 머지 |
| P4 화면 | `/redesign-screen <screen>` | 화면별 PR + 계약서 + 점수 | **게이트③** 화면마다 PR 머지 |
| P5 마감 | `/redesign-audit final` | 전 화면 일관성·접근성 재진단 | 모든 화면 통과 기준 충족 |

진행 현황은 [screens.md](screens.md)에서 관리한다.

### 자동 실행 모드 — `/redesign-all`

사용자 확인 없이 P1~P5를 한 번에 돈다. 사람 게이트는 평가 점수와 기록된 근거로 대신 결정한다(시안은 가중 점수 최고안 자동 선택, 기각안은 보존). 스프린트마다 브랜치를 쌓아 커밋하고, 마지막에 쌓인 PR을 열어 둔다. **머지는 하지 않는다.**
진행 상태는 `autopilot-log.md`(중단 후 이어서 하기용), 결과는 `autopilot-report.md`와 `.shots/final/compare.html`로 확인한다.

---

## 3. 도구

### 캡처 — `tools/ui-shots/`

백엔드에 아무것도 쓰지 않는다. 가짜 세션을 주입하고, Supabase 요청은 전부 로컬 스텁으로 응답하며, 텔레메트리는 차단한다.

```bash
npm run dev                                   # 다른 터미널
npm run shots -- --out .shots/baseline        # 전 화면 × 전 상태 × 모바일·데스크톱
npm run shots -- --out .shots/detail/after --screens detail,detail-spoiler
npm run shots:compare -- .shots/detail/before .shots/detail/after   # → compare.html
```

- 화면 목록: `tools/ui-shots/screens.mjs` (id, 경로, 상태, 사전 조작)
- 상태: `default` `empty` `loading` `error` `many`(40개) `long`(긴 텍스트)
- 뷰포트: `mobile` 390×844 @2x, `desktop` 1440×900
- 긴 화면은 뷰포트 단위로 잘라 최대 3장(`--frames`)으로 찍는다. 한 장으로 길게 찍으면 평가자가 읽을 때 글자가 뭉개진다.
- 결과: `<out>/index.md`(목록·리다이렉트·콘솔 에러), `report.json`
- **사전 조작은 `getByRole`로만 한다.** 리디자인으로 클래스명이 바뀌어도 캡처가 깨지지 않게 하고, 동시에 ARIA 역할이 유지되는지도 검증된다.

### 평가 — `.claude/agents/ui-evaluator.md`

캡처 폴더와 계약서를 받아 [rubric.md](rubric.md)로 채점하고, 근거(스크린샷 파일)와 함께 고칠 목록을 우선순위대로 돌려준다.

### 함께 쓰는 스킬 (설치돼 있으면)

| 스킬 | 쓰는 곳 |
|---|---|
| `frontend-design` | P2 시안 제작, P3·P4 구현 |
| `design:design-critique` | P1 진단 보조 |
| `design:ux-copy` | P4 카피 정리 ([ux-writing-guide](../ux-writing-guide.md)가 우선) |
| `design:accessibility-review` | P5 마감 |

---

## 4. 화면 스프린트 루프 (P3·P4 공통)

`/redesign-screen <id>`가 실행하는 절차다.

1. **계약** — `templates/sprint-contract.md`를 복사해 `sprints/<id>.md` 작성: 목표, 대상 파일, **바꾸면 안 되는 것**(기능·데이터·라우트·ARIA), 화면별 완료 기준, 캡처 대상. 구조(IA)가 바뀌면 이 단계에서 사용자 확인.
2. **Before 캡처** — `.shots/<id>/before`
3. **구현** — direction.md와 토큰을 따른다. 하드코딩 색·간격 금지.
4. **기계 검증** — `npm run typecheck && npm run lint && npm run build`
5. **After 캡처 → 평가** — `ui-evaluator` 호출. 통과 기준 미달이면 상위 지적부터 고치고 4~5 반복 (**최대 3회**).
6. **검토 자료** — `compare.html` 생성, 계약서에 점수표 기록, PR 제안(점수표·캡처 경로 포함).
7. **보정** — 사용자가 평가에 동의하지 않은 부분은 `calibration.md`에 남긴다.

---

## 5. 가드레일

- **UI만 바꾼다.** 데이터 흐름·API·검증 규칙·라우트는 그대로. 동작 변경이 필요하면 별도 PR + SSOT §7 결정 로그.
- **IA 변경**(탭 구조·내비게이션·화면 합치기/나누기)은 direction.md에서 승인된 것만 하고, 승인되면 SSOT §7에 기록한다.
- FSD 의존 방향, `<script setup lang="ts">`, UI 라이브러리 금지 등 [CLAUDE.md](../../.claude/CLAUDE.md) 규칙은 그대로 적용된다.
- 카피는 [ux-writing-guide.md](../ux-writing-guide.md)와 `shared/lib/messages.ts`가 SSOT다.
- `.shots/`는 커밋하지 않는다. PR에는 점수표와 비교 방법만 남긴다.
