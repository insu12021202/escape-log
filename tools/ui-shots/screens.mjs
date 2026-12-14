// 캡처 대상 화면 목록 (리디자인 하네스의 "화면 인벤토리" 코드판).
// 사람이 읽는 인벤토리·진행 현황은 docs/redesign/screens.md — 화면을 추가하면 두 곳을 같이 갱신한다.
//
// 필드
//   id       파일명·명령 인자로 쓰는 키 (kebab-case)
//   path     이동할 URL 경로
//   auth     false면 세션 없이 연다 (로그인 페이지 등)
//   states   찍을 시나리오: default | empty | loading | error | many | long
//   draft    작성 위자드 단계 — 임시 저장 값을 심고 '이어서 쓰기'로 해당 단계를 연다
//   frames   최대 캡처 장 수 덮어쓰기. 모달·시트처럼 화면 고정 상태는 1
//   prepare  화면을 연 뒤 실행할 조작. 리디자인 후에도 깨지지 않도록 클래스명이 아니라
//            role/접근 이름(getByRole)으로만 찾는다. ARIA 역할을 바꾸면 여기도 고친다.

import { SHARE_TOKEN } from './fixtures.mjs'

// 임시 저장 복원 시트에서 '이어서 쓰기'를 눌러 저장된 단계로 들어간다
const resumeDraft = async (page) => {
  await page.getByRole('button', { name: '이어서 쓰기' }).click()
}

const DETAIL_ID = '00000000-0000-4000-8000-000000000101'
const SPOILER_ID = '00000000-0000-4000-8000-000000000104'
const NO_POSTER_ID = '00000000-0000-4000-8000-000000000105'

export const screens = [
  { id: 'login', path: '/login', auth: false, states: ['default'] },
  {
    id: 'list-mine',
    path: '/',
    states: ['default', 'empty', 'loading', 'error', 'many'],
  },
  { id: 'list-all', path: '/?tab=all', states: ['default', 'empty', 'long'] },
  {
    id: 'list-filtered',
    path: '/?tab=all&grade=flower',
    states: ['default'],
  },
  { id: 'detail', path: `/review/${DETAIL_ID}`, states: ['default', 'long', 'loading', 'error'] },
  { id: 'detail-spoiler', path: `/review/${SPOILER_ID}`, states: ['default'] },
  { id: 'detail-noposter', path: `/review/${NO_POSTER_ID}`, states: ['default'] },
  { id: 'create-step1', path: '/review/new', states: ['default', 'empty'] },
  { id: 'create-draft-prompt', path: '/review/new', draft: 2, frames: 1, states: ['default'] },
  { id: 'create-step2', path: '/review/new', draft: 2, prepare: resumeDraft, states: ['default'] },
  { id: 'create-step3', path: '/review/new', draft: 3, prepare: resumeDraft, states: ['default'] },
  { id: 'create-step4', path: '/review/new', draft: 4, prepare: resumeDraft, states: ['default'] },
  { id: 'edit', path: `/review/${DETAIL_ID}/edit`, states: ['default'] },
  { id: 'room-search', path: '/room/search', states: ['default', 'empty', 'error'] },
  { id: 'shared', path: `/share/${SHARE_TOKEN}`, states: ['default', 'error'] },
  { id: 'profile', path: '/profile', states: ['default', 'empty', 'many'] },
  { id: 'author', path: '/author/00000000-0000-4000-8000-000000000002', states: ['default'] },
  { id: 'terms', path: '/terms', auth: false, states: ['default'] },
  { id: 'privacy', path: '/privacy', auth: false, states: ['default'] },
  {
    id: 'dialog-logout',
    path: '/profile',
    frames: 1,
    states: ['default'],
    prepare: async (page) => {
      await page.getByRole('button', { name: '로그아웃' }).first().click()
    },
  },
]

export const viewports = {
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
}
