// 화면 × 상태 × 뷰포트 스크린샷 캡처 (리디자인 하네스의 눈).
// 백엔드에 아무것도 쓰지 않는다: 가짜 세션 주입 + Supabase 요청 전부 로컬 스텁 + 텔레메트리 차단.
//
// 사전 조건: 다른 터미널에서 `npm run dev` (기본 http://localhost:5173)
//
// 사용법
//   npm run shots -- --out .shots/before
//   npm run shots -- --out .shots/after --screens detail,detail-spoiler --viewports mobile
//   npm run shots -- --states default --frames 1
//
// 옵션
//   --out <dir>          저장 폴더 (기본 .shots/latest). .shots/는 git에서 제외된다
//   --screens a,b        screens.mjs의 id만 골라 찍는다 (기본 전체)
//   --states a,b         해당 상태만 (기본 화면별 정의 전체)
//   --viewports a,b      mobile, desktop (기본 둘 다)
//   --frames N           화면을 위→아래로 나눠 찍을 최대 장 수 (기본 3). 긴 화면을 한 장에 담으면
//                        평가 에이전트가 읽을 때 글자가 뭉개지므로 뷰포트 단위로 자른다
//   --base <url>         개발 서버 주소 (기본 http://localhost:5173)

import { chromium } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { screens, viewports } from './screens.mjs'
import { makeSession, dataset, sharedRow, wizardDraft, posterSvg, SHARE_TOKEN } from './fixtures.mjs'

const DRAFT_KEY = 'escape-log:review-draft'

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) out[a.slice(2)] = argv[i + 1]?.startsWith('--') ? true : argv[++i]
  }
  return out
}

function list(v) {
  return typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : null
}

function supabaseHost() {
  const envFile = ['.env.local', '.env'].find((f) => existsSync(f))
  if (!envFile) throw new Error('.env가 없어요. VITE_SUPABASE_URL을 읽어야 스텁 대상을 알 수 있어요.')
  const line = readFileSync(envFile, 'utf8').split(/\r?\n/).find((l) => l.startsWith('VITE_SUPABASE_URL='))
  if (!line) throw new Error(`${envFile}에 VITE_SUPABASE_URL이 없어요.`)
  return new URL(line.slice('VITE_SUPABASE_URL='.length).trim().replace(/^["']|["']$/g, '')).host
}

const args = parseArgs(process.argv.slice(2))
const OUT = args.out ?? '.shots/latest'
const BASE = args.base ?? 'http://localhost:5173'
const FRAMES = Number(args.frames ?? 3)
const pickScreens = list(args.screens)
const pickStates = list(args.states)
const pickViewports = list(args.viewports) ?? Object.keys(viewports)

const host = supabaseHost()
const storageKey = `sb-${host.split('.')[0]}-auth-token`

try {
  await fetch(BASE)
} catch {
  console.error(`개발 서버(${BASE})에 연결할 수 없어요. 먼저 \`npm run dev\`를 실행해 주세요.`)
  process.exit(1)
}

const targets = screens.filter((s) => !pickScreens || pickScreens.includes(s.id))
if (pickScreens) {
  const unknown = pickScreens.filter((id) => !screens.some((s) => s.id === id))
  if (unknown.length) console.warn('알 수 없는 화면 id:', unknown.join(', '))
}

mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
const report = []

function filterByEq(rows, url, column) {
  const v = url.searchParams.get(column)
  if (!v) return rows
  const id = v.replace(/^eq\./, '')
  return rows.filter((r) => r[column] === id || v.includes(r[column]))
}

/** PostgREST `order=col.desc.nullslast,col2.asc` 흉내 — 실제 서버처럼 정렬해야 최신순(F1)이 캡처에 보인다 */
function sortByOrder(rows, url) {
  const spec = url.searchParams.get('order')
  if (!spec) return rows
  const keys = spec.split(',').map((part) => {
    const [col, ...mods] = part.split('.')
    const desc = mods.includes('desc')
    // PostgREST 기본: asc는 nulls last, desc는 nulls first
    const nullsFirst = mods.includes('nullsfirst') || (desc && !mods.includes('nullslast'))
    return { col, desc, nullsFirst }
  })
  return [...rows].sort((a, b) => {
    for (const { col, desc, nullsFirst } of keys) {
      const x = a[col] ?? null
      const y = b[col] ?? null
      if (x === y) continue
      if (x === null) return nullsFirst ? -1 : 1
      if (y === null) return nullsFirst ? 1 : -1
      return (x < y ? -1 : 1) * (desc ? -1 : 1)
    }
    return 0
  })
}

async function stubSupabase(context, state) {
  const data = dataset(state)
  await context.route(`**://${host}/**`, async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const p = url.pathname
    const json = (body, status = 200, headers = {}) =>
      route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(body) })

    if (p.startsWith('/auth/v1/token')) return json(makeSession())
    if (p.startsWith('/auth/v1/user')) return json(makeSession().user)
    if (p.startsWith('/auth/v1/')) return json({})
    if (p.startsWith('/storage/')) {
      // 테마 포스터: .../room-posters/<roomId>/poster.svg → 테마별 가짜 포스터. 그 밖(리뷰 사진 등)은 404
      const m = p.match(/\/object\/public\/[^/]+\/(r\d+)\/poster\.svg$/)
      if (m) return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: posterSvg(m[1]) })
      return route.fulfill({ status: 404, body: '' })
    }

    if (p.startsWith('/rest/v1/')) {
      if (state === 'loading') return new Promise(() => {}) // 영원히 대기 → 스켈레톤/스피너 노출
      if (state === 'error') return json({ message: 'stubbed failure', code: 'XX000' }, 500)
      const isRpc = p.startsWith('/rest/v1/rpc/')
      // 쓰기(POST/PATCH/DELETE)는 스텁 데이터에 반영하지 않는다. 다만 조건에 맞는 행을
      // 그대로 돌려준다 — 영향 행 수 0건을 RLS 차단으로 읽는 코드(테마·지점 수정·삭제)가
      // 캡처에서 늘 "내 것이 아니에요"로 빠지지 않게 한다.
      const isWrite = !isRpc && req.method() !== 'GET' && req.method() !== 'HEAD'

      let rows = []
      if (p.startsWith('/rest/v1/rpc/get_shared_review')) {
        const shared = data.reviews.find((r) => r.share_token === SHARE_TOKEN)
        rows = shared ? [sharedRow(shared)] : []
      } else if (p.startsWith('/rest/v1/reviews')) {
        rows = filterByEq(filterByEq(data.reviews, url, 'id'), url, 'user_id')
        rows = sortByOrder(filterByEq(rows, url, 'room_id'), url)
      } else if (p.startsWith('/rest/v1/rooms')) rows = filterByEq(data.rooms, url, 'id')
      else if (p.startsWith('/rest/v1/vendors')) rows = filterByEq(data.vendors, url, 'id')
      else if (p.startsWith('/rest/v1/tags')) rows = data.tags

      // .single()/.maybeSingle()은 객체를 기대한다
      const accept = req.headers()['accept'] ?? ''
      if (accept.includes('vnd.pgrst.object')) {
        return rows.length ? json(rows[0], isWrite ? 201 : 200) : json({ message: 'not found', code: 'PGRST116' }, 406)
      }
      if (isWrite) return json(rows, 201)
      return json(rows, 200, { 'content-range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` })
    }
    return json({})
  })
}

async function findScroller(page) {
  return page.evaluate(() => {
    const root = document.scrollingElement
    if (root && root.scrollHeight > window.innerHeight + 4) return null
    let best = null
    for (const el of document.querySelectorAll('*')) {
      const s = getComputedStyle(el)
      if (!/(auto|scroll)/.test(s.overflowY) || el.scrollHeight <= el.clientHeight + 4) continue
      if (!best || el.clientHeight * el.clientWidth > best.clientHeight * best.clientWidth) best = el
    }
    if (best) best.setAttribute('data-shots-scroller', '')
    return best ? 'el' : null
  })
}

async function captureFrames(page, base, maxFrames) {
  const mode = await findScroller(page)
  const files = []
  const metrics = await page.evaluate((m) => {
    const el = m === 'el' ? document.querySelector('[data-shots-scroller]') : document.scrollingElement
    return { total: el.scrollHeight, view: m === 'el' ? el.clientHeight : window.innerHeight }
  }, mode)
  const step = Math.floor(metrics.view * 0.9)
  const count = Math.max(1, Math.min(maxFrames, Math.ceil((metrics.total - metrics.view) / step) + 1))
  for (let i = 0; i < count; i++) {
    await page.evaluate(
      ([m, y]) => {
        const el = m === 'el' ? document.querySelector('[data-shots-scroller]') : document.scrollingElement
        el.scrollTo(0, y)
      },
      [mode, i * step],
    )
    await page.waitForTimeout(200)
    const file = count === 1 ? `${base}.png` : `${base}__f${i + 1}.png`
    await page.screenshot({ path: join(OUT, file), animations: 'disabled', caret: 'hide' })
    files.push(file)
  }
  return { files, truncated: metrics.total > metrics.view + step * (count - 1) }
}

for (const screen of targets) {
  const states = screen.states.filter((s) => !pickStates || pickStates.includes(s))
  for (const state of states) {
    for (const vpName of pickViewports) {
      const vp = viewports[vpName]
      if (!vp) continue
      const { width, height, ...rest } = vp
      const context = await browser.newContext({ viewport: { width, height }, ...rest, reducedMotion: 'reduce', locale: 'ko-KR' })
      // 텔레메트리·분석 요청은 내보내지 않는다
      await context.route(/sentry\.io|_vercel\/insights|vercel-insights|vitals\.vercel/, (r) => r.abort())
      await stubSupabase(context, state)

      const init = {}
      if (screen.auth !== false) init[storageKey] = JSON.stringify(makeSession())
      if (screen.draft) init[DRAFT_KEY] = JSON.stringify(wizardDraft(screen.draft, screen.draftVendor))
      await context.addInitScript((entries) => {
        if (sessionStorage.getItem('__shots_seeded')) return
        sessionStorage.setItem('__shots_seeded', '1')
        for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v)
      }, init)

      const page = await context.newPage()
      const errors = []
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      page.on('pageerror', (e) => errors.push(e.message))

      const base = `${screen.id}__${state}__${vpName}`
      const entry = { screen: screen.id, state, viewport: vpName, path: screen.path, files: [], notes: [] }
      try {
        if (state === 'loading') {
          await page.goto(BASE + screen.path, { waitUntil: 'domcontentloaded' })
          await page.waitForTimeout(900)
        } else {
          await page.goto(BASE + screen.path, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {
            entry.notes.push('networkidle 대기 시간 초과 — 그대로 캡처')
          })
          await page.evaluate(() => document.fonts.ready)
          await page.waitForTimeout(600)
        }
        if (screen.prepare) {
          try {
            await screen.prepare(page)
            await page.waitForTimeout(500)
          } catch (e) {
            entry.notes.push(`prepare 실패: ${e.message.split('\n')[0]}`)
          }
        }
        const finalPath = new URL(page.url()).pathname
        if (finalPath !== new URL(BASE + screen.path).pathname) entry.notes.push(`리다이렉트됨 → ${finalPath}`)
        const maxFrames = screen.frames ?? FRAMES
        // keepScroll: prepare가 맞춰 둔 스크롤 위치 그대로 한 장(화면 아래쪽 메뉴 등)
        const { files, truncated } = screen.keepScroll
          ? await page
              .screenshot({ path: join(OUT, `${base}.png`), animations: 'disabled', caret: 'hide' })
              .then(() => ({ files: [`${base}.png`], truncated: false }))
          : await captureFrames(page, base, maxFrames)
        entry.files = files
        if (truncated && maxFrames > 1) entry.notes.push(`${maxFrames}장 이후 내용은 잘림`)
      } catch (e) {
        entry.notes.push(`캡처 실패: ${e.message.split('\n')[0]}`)
      }
      entry.consoleErrors = [...new Set(errors)].slice(0, 5)
      report.push(entry)
      console.log(`${entry.files.length ? '✓' : '✗'} ${base}${entry.notes.length ? '  — ' + entry.notes.join(' / ') : ''}`)
      await context.close()
    }
  }
}

await browser.close()

// 같은 폴더에 일부 화면만 다시 찍은 경우, 기존 리포트의 나머지 항목은 유지한다
const reportFile = join(OUT, 'report.json')
const entryKey = (r) => `${r.screen}__${r.state}__${r.viewport}`
if (existsSync(reportFile)) {
  const fresh = new Set(report.map(entryKey))
  const kept = JSON.parse(readFileSync(reportFile, 'utf8')).filter((r) => !fresh.has(entryKey(r)))
  report.unshift(...kept)
  const order = new Map(screens.map((s, i) => [s.id, i]))
  report.sort((a, b) => (order.get(a.screen) ?? 999) - (order.get(b.screen) ?? 999))
}
writeFileSync(reportFile, JSON.stringify(report, null, 2))
const md = [
  `# UI 캡처 — ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
  '',
  '| 화면 | 상태 | 뷰포트 | 파일 | 비고 |',
  '|---|---|---|---|---|',
  ...report.map(
    (r) =>
      `| ${r.screen} | ${r.state} | ${r.viewport} | ${r.files.join('<br>') || '—'} | ${[...r.notes, ...r.consoleErrors.map((e) => 'console: ' + e.slice(0, 80))].join('<br>')} |`,
  ),
]
writeFileSync(join(OUT, 'index.md'), md.join('\n'))
console.log(`\n${report.reduce((n, r) => n + r.files.length, 0)}장 저장 → ${OUT}/index.md`)
