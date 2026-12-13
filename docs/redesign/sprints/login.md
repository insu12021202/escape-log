# 스프린트 계약 — login

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-login` (← `feature/redesign-profile`)
- 대상 캡처 id: `login` (모든 상태)
- Before: `.shots/login/before/`. 진단 기준선은 `.shots/baseline/`
- 관련 진단: audit.md §6 login 행 / foundation.md "다음 스프린트로 넘긴 것" login 항목(로고 중복, 360·48 날값)

## 목표

로그인을 **"무엇을 하는 곳인지 → 바로 들어가기"**로 정리한다. 헤더 로고와 카드 로고가 겹치던 것을 없애고, h1("로그인"/"회원가입")과 한 줄 설명으로 시작한다. 입력은 보이는 라벨을 단다. 데스크톱은 왼쪽에 다섯 갈래 길(등급 색·이름·한 줄 뜻)을 보여 이 앱이 무엇을 기록하는지 첫 화면에서 알린다.

## 범위

| 파일 | 변경 |
|---|---|
| `pages/login/ui/LoginPage.vue` | 카드 로고 제거, h1·설명, 보이는 라벨, 처리 중은 AppButton `loading`, 동의 행 44px, 전환 링크 44px, 데스크톱 길 소개 + 폼 패널, 날값 → 토큰(`--auth-width` 등) |
| `app/styles/global.css` | `--auth-width` 등 필요한 토큰 |

## 바꾸면 안 되는 것

- 로그인·회원가입·Google 로그인 호출, 검증(`canSubmit`, 동의 필수), 에러 문구(ERRORS), 가입 완료 흐름, 리다이렉트
- 라우트 `/login`, 약관·개인정보 링크

## 완료 기준

- [ ] rubric 통과 기준 (가중 평균 ≥ 8.0, 모든 기준 ≥ 7, 차단 0)
- [ ] 캡처 상태: default (+ 있으면 signup·error) × mobile·desktop
- [ ] 로고가 한 화면에 한 번만
- [ ] 입력마다 보이는 라벨

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | |

## 사용자 검토

- 결과: (자동 실행 — 사용자 검토 전)
- 보정 필요 사항:
