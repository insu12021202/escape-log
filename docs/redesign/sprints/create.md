# 스프린트 계약 — create

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-create` (← `feature/redesign-detail`)
- 대상 캡처 id: `create-step1` `create-draft-prompt` `create-step2` `create-step3` `create-step4` `edit`
- Before: `.shots/create/before/` (detail 결과 위에서 찍음). 진단 기준선은 `.shots/baseline/`
- 관련 진단: audit.md §6 create 행 / foundation.md "다음 스프린트로 넘긴 것" create 항목

## 목표

리뷰 쓰기를 **"한 번에 한 질문"** 흐름으로 가볍게 만든다. 카드 속 카드(위자드 헤더 카드 + 섹션 카드)를 걷어 내고, 질문(h1)과 진행 길(4칸)이 화면 맨 위에서 읽히게 한다. 이동 버튼(이전·다음)은 엄지가 닿는 하단 바 하나로 모은다. 몰입 모드에서 빠져나갈 길(닫기)을 명시한다. 데스크톱은 왼쪽에 단계 목록(읽기 전용), 오른쪽에 질문과 입력.

## 범위

| 파일 | 변경 |
|---|---|
| `features/review-create/ui/ReviewCreateForm.vue` | 위자드 머리: 닫기(내 기록으로) + "2 / 4" + 4칸 진행 길 + h1 질문. 헤더 카드·mono·화살표 제거. 섹션은 카드 대신 여백으로 구분. 하단 바: 이전(보조) + 다음/저장(주) AppButton. 지점·테마 직접 추가 토글을 44px 고스트 버튼으로, 테마 등록·사진 재시도·건너뛰기를 AppButton으로. 임시 저장 복원을 하단 시트(데스크톱 중앙)와 AppButton으로. 데스크톱 2단(단계 목록 + 입력). 수정 모드는 섹션 제목 h2 + 같은 하단 바 |
| `features/review-create/ui/{SubMetricsSection,GenreTagSelector,PhotoUploader}.vue` | 라벨·간격·버튼을 폼 문법에 맞춤(필요한 만큼) |
| `pages/review-edit/ui/ReviewEditPage.vue` | 44px 뒤로 링크, h1 `page-title` "리뷰 수정", 로딩 골격, 에러·없음 StateBlock |
| `pages/review-create/ui/ReviewCreatePage.vue` | 주석 정리(필요 시) |

## 바꾸면 안 되는 것

- 기능·데이터: 단계 검증(`validateStep`·`validateForm`), 제출·수정 API, 사진 업로드·재시도·건너뛰기 흐름, 임시 저장(`loadDraft`·`clearDraft`), 지점·테마 직접 등록(`handleCreateRoom`)
- 단계 수(4)와 각 단계의 필드 구성·필수 여부, 입력 제한(100자·3000자·인원 1~10·남은 시간 0~120)
- 라우트: `/review/new`, `/review/:id/edit`
- 캡처 하네스 접근 이름: 복원 시트의 "이어서 쓰기" 버튼
- 카피: 위자드 질문 4개, messages.ts 키

## 완료 기준

- [ ] rubric 통과 기준 (가중 평균 ≥ 8.0, 모든 기준 ≥ 7, 차단 0)
- [ ] 캡처 상태: create-step1 default·empty / draft-prompt / step2~4 / edit × mobile·desktop
- [ ] 모바일에서 다음 버튼이 항상 하단에 보임(스크롤 없이)
- [ ] 몰입 모드에서 닫기(내 기록으로)가 첫 화면에 있음
- [ ] 1440에서 단계 목록 + 입력 2단

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | |

## 사용자 검토

- 결과: (자동 실행 — 사용자 검토 전)
- 보정 필요 사항:
