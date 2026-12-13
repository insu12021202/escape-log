// 두 캡처 폴더를 나란히 비교하는 HTML을 만든다 (사람 검토 게이트용).
// 사용법: npm run shots:compare -- .shots/before .shots/after
// 결과: <after>/compare.html — 브라우저로 열어 화면별 Before/After를 비교한다.

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const [beforeDir, afterDir] = process.argv.slice(2)
if (!beforeDir || !afterDir) {
  console.error('사용법: npm run shots:compare -- <before 폴더> <after 폴더>')
  process.exit(1)
}

function load(dir) {
  const f = join(dir, 'report.json')
  if (!existsSync(f)) throw new Error(`${f}가 없어요. 먼저 npm run shots로 캡처해 주세요.`)
  return JSON.parse(readFileSync(f, 'utf8'))
}

const before = load(beforeDir)
const after = load(afterDir)
const key = (r) => `${r.screen}__${r.state}__${r.viewport}`
const beforeMap = new Map(before.map((r) => [key(r), r]))
const rel = (dir, file) => relative(resolve(afterDir), resolve(dir, file)).replace(/\\/g, '/')

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const col = (dir, r) =>
  r ? r.files.map((f) => `<img loading="lazy" src="${esc(rel(dir, f))}">`).join('') || '<p class="miss">캡처 실패</p>' : '<p class="miss">없음</p>'

const rows = after
  .map((r) => {
    const b = beforeMap.get(key(r))
    return `<section><h2>${esc(r.screen)} <small>${esc(r.state)} · ${esc(r.viewport)}</small></h2>
<div class="pair ${r.viewport}"><div><h3>Before</h3>${col(beforeDir, b)}</div><div><h3>After</h3>${col(afterDir, r)}</div></div></section>`
  })
  .join('\n')

const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><title>UI 비교</title>
<style>
body{font-family:system-ui,sans-serif;margin:24px;background:#f4f4f5;color:#18181b}
section{background:#fff;border-radius:12px;padding:16px 20px;margin-bottom:20px}
h2{font-size:16px;margin:0 0 12px}h2 small{color:#71717a;font-weight:400}
h3{font-size:12px;color:#71717a;margin:0 0 8px;text-transform:uppercase;letter-spacing:.06em}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}
.pair img{display:block;width:100%;border:1px solid #e4e4e7;border-radius:8px;margin-bottom:8px}
.pair.mobile{max-width:900px}.miss{color:#a1a1aa}
</style>
<h1>UI 비교 — ${esc(beforeDir)} → ${esc(afterDir)}</h1>
${rows}
</html>`

const out = join(afterDir, 'compare.html')
writeFileSync(out, html)
console.log(`비교 페이지 → ${out}`)
