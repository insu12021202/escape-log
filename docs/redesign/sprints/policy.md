# 스프린트 계약 — policy

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-policy` (← `feature/redesign-login`)
- 대상 캡처 id: `terms` `privacy` (모든 상태)
- Before: `.shots/policy/before/`. 진단 기준선은 `.shots/baseline/`
- 관련 진단: audit.md §6 policy 행 / foundation.md "다음 스프린트로 넘긴 것" policy 항목(조항 제목 크기, 목록 간격, 폭 680 날값, 자간)

## 목표

약관·개인정보를 **읽기 좋은 문서**로 만든다. 두 화면이 같은 틀(공용 PolicyDocument)을 쓰고, 조항 제목은 `--text-lg`, 본문은 넉넉한 줄 간격과 읽기 폭 토큰. 데스크톱은 왼쪽 sticky 목차로 조항을 건너뛸 수 있다.

## 범위

| 파일 | 변경 |
|---|---|
| `pages/policy/ui/PolicyDocument.vue` (신규, 같은 슬라이스) | 44px 뒤로, h1, 개정일, 데스크톱 목차(본문 h2로 생성), 본문 타이포 |
| `pages/policy/ui/TermsPage.vue`, `PrivacyPage.vue` | 본문 문구는 그대로, 틀만 PolicyDocument로 |
| `app/styles/global.css` | `--doc-width` 토큰 |

## 바꾸면 안 되는 것

- 약관·개인정보 본문 문구 전부, 개정일
- 라우트 `/terms`, `/privacy` (로그인 전에도 열림)

## 완료 기준

- [x] rubric 통과 기준 (가중 평균 ≥ 8.0, 모든 기준 ≥ 7, 차단 0)
- [x] 캡처 상태: default × mobile·desktop (+ 긴 문서 접힘)
- [x] 두 화면이 같은 틀

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 1 | 7 | 6 | 6 | 7 | 7 | 6.6 | 0 | 불통과 |
| 2 | 7 | 7 | 8 | 7 | 8 | 7.3 | 0 | 불통과 |
| 3 | 8 | 8 | 8 | 8 | 8 | **8.0** | 0 | **통과** |

- 캡처: `.shots/policy/r1~r3/`, 전후 비교 `.shots/policy/r3/compare.html`
- 1회차 → 2회차: 문서 화면만 공개 셸 넓은 폭(`route.meta.wide`)으로 본문 680 확보, 목차 라벨·레일·현재 조항 표시, 뒤로 버튼 문서 열로, 목차 폭 토큰, 문단 뒤 목록 간격, 문의 메일 링크
- 2회차 → 3회차: 현재 조항 계산을 스크롤 위치로(바닥이면 마지막), 클릭 즉시 반영, 레일 노드, 셸 폭 `--doc-shell`, 바닥글 현재 문서 밑줄
- 남은 지적(후속): 레일 끝을 첫·마지막 노드 중심에 맞추기, 비활성 노드 대비, 2px 날값 2곳과 밑줄 오프셋 토큰 통일

## 사용자 검토

- 결과: (자동 실행 — 사용자 검토 전)
- 보정 필요 사항:
