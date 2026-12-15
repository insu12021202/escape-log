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
//   keepScroll  true면 prepare가 맞춘 스크롤 위치 그대로 한 장만 찍는다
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
    id: 'signup',
    path: '/login',
    auth: false,
    states: ['default'],
    prepare: async (page) => {
      await page.getByRole('button', { name: '계정이 없으신가요? 회원가입' }).click()
    },
  },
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
  {
    // 상세 더보기(리뷰 수정·삭제) 펼친 상태
    id: 'detail-menu',
    path: `/review/${DETAIL_ID}`,
    frames: 1,
    states: ['default'],
    prepare: async (page) => {
      await page.getByRole('button', { name: '더보기' }).click()
    },
  },
  { id: 'create-step1', path: '/review/new', states: ['default', 'empty'] },
  // 지점을 고르지 않고 다음 — 오류가 꺼진 테마 칸이 아니라 지점 칸에 붙는다
  {
    id: 'create-step1-next',
    path: '/review/new',
    prepare: async (page) => {
      await page.getByRole('button', { name: '다음', exact: true }).click()
    },
    keepScroll: true,
    states: ['default'],
  },
  { id: 'create-draft-prompt', path: '/review/new', draft: 2, frames: 1, states: ['default'] },
  // 1단계에서 이어 쓰기 — 복원한 지점·테마가 셀렉트에 다시 보여야 한다(F2)
  { id: 'create-resume-step1', path: '/review/new', draft: 1, prepare: resumeDraft, states: ['default'] },
  // 새 지점을 직접 입력하던 중 이어 쓰기 — 지점명·지역·테마명 입력값이 남아야 한다(F2)
  {
    id: 'create-resume-new-vendor',
    path: '/review/new',
    draft: 1,
    draftVendor: { selectedVendorId: '', isNewVendor: true, newVendorName: '룸즈에이', newVendorRegion: '신촌', showRoomForm: true, themeName: '비밀의 정원' },
    prepare: resumeDraft,
    states: ['default'],
  },
  // 기존 지점에서 테마를 직접 추가하던 중 이어 쓰기 — 카드 안 등록이 주 행동
  {
    id: 'create-add-room',
    path: '/review/new',
    draft: 1,
    draftVendor: { selectedVendorId: 'v1', isNewVendor: false, newVendorName: '', newVendorRegion: '', showRoomForm: true, themeName: '비밀의 정원' },
    prepare: resumeDraft,
    states: ['default'],
  },
  // 위 상태에서 등록 전에 '다음'을 누름 — 카드 안 안내가 오류로 바뀌고, 그 오류가 보이게 스크롤된다
  {
    id: 'create-add-room-next',
    path: '/review/new',
    draft: 1,
    draftVendor: { selectedVendorId: 'v1', isNewVendor: false, newVendorName: '', newVendorRegion: '', showRoomForm: true, themeName: '비밀의 정원' },
    prepare: async (page) => {
      await resumeDraft(page)
      await page.getByRole('button', { name: '다음', exact: true }).click()
    },
    keepScroll: true,
    states: ['default'],
  },
  { id: 'create-step2', path: '/review/new', draft: 2, prepare: resumeDraft, states: ['default'] },
  { id: 'create-step3', path: '/review/new', draft: 3, prepare: resumeDraft, states: ['default'] },
  { id: 'create-step4', path: '/review/new', draft: 4, prepare: resumeDraft, states: ['default'] },
  { id: 'edit', path: `/review/${DETAIL_ID}/edit`, states: ['default'] },
  { id: 'room-search', path: '/room/search', states: ['default', 'empty', 'loading', 'error'] },
  {
    id: 'room-search-menu',
    path: '/room/search',
    frames: 1,
    states: ['default'],
    prepare: async (page) => {
      await page.getByRole('button', { name: '괴록 더보기' }).click()
    },
  },
  {
    // 화면 아래쪽 행의 메뉴 — 하단 탭 바에 가리지 않고 위로 열리는지
    id: 'room-search-menu-bottom',
    path: '/room/search',
    keepScroll: true,
    states: ['default'],
    prepare: async (page) => {
      // 버튼이 화면 맨 아래(탭 바 바로 위)에 오게 스크롤한 뒤 연다
      await page.getByRole('button', { name: '어느 겨울밤의 초대장 더보기' }).evaluate((el) => {
        const tabbar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tabbar-height')) || 0
        const r = el.getBoundingClientRect()
        const scroller = document.querySelector('[data-shots-scroller]') ?? document.scrollingElement
        scroller.scrollBy(0, r.bottom - (window.innerHeight - tabbar - 8))
      })
      await page.getByRole('button', { name: '어느 겨울밤의 초대장 더보기' }).click()
    },
  },
  {
    // 새 테마 등록 폼 펼친 상태 — 지점 셀렉트·테마명·포스터 고르기
    id: 'room-search-form',
    path: '/room/search',
    states: ['default'],
    prepare: async (page) => {
      await page.getByRole('button', { name: '테마 등록', expanded: false }).click()
    },
  },
  {
    // 검색 결과가 없을 때 — 머리 요약이 "지점 0곳"으로 남지 않아야 한다
    id: 'room-search-no-result',
    path: '/room/search',
    states: ['default'],
    prepare: async (page) => {
      await page.getByRole('searchbox', { name: '테마 검색' }).fill('없는테마이름')
      await page.waitForTimeout(600)
    },
  },
  {
    // 기존 포스터 바꾸기 패널 — 파일을 고를 수 있어야 하고, 레일 노드가 행에 붙어 있어야 한다
    id: 'room-search-poster-edit',
    path: '/room/search',
    states: ['default'],
    prepare: async (page) => {
      await page.getByRole('button', { name: '괴록 더보기' }).click()
      await page.getByRole('menuitem', { name: '포스터 바꾸기' }).click()
    },
  },
  {
    // 테마 삭제 확인 — 브라우저 기본 confirm이 아니라 앱 확인 창이어야 한다
    id: 'dialog-delete-room',
    path: '/room/search',
    frames: 1,
    states: ['default'],
    prepare: async (page) => {
      await page.getByRole('button', { name: '괴록 더보기' }).click()
      await page.getByRole('menuitem', { name: '테마 삭제' }).click()
    },
  },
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
