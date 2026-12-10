/* 콘텐츠·SEO 정합성 검사 — 계산이 아니라 "글과 표시가 서로 맞는가"를 본다.
   실행: node tests/check-content.js     (문제 없으면 exit 0, 있으면 exit 1)

   여기서 잡는 것은 전부 실제로 났던 사고다.
   · FAQ JSON-LD 가 페이지에 없는 질문을 선언 — 구글은 구조화 데이터가 화면에 보이는
     내용과 일치하기를 요구한다. 어긋나면 리치결과 수동 조치 대상이 될 수 있다.
   · canonical 이 자기 주소와 다름 / 후행 슬래시 누락 / index.html 링크 — 중복 색인 신호
   · sitemap 에 없는 페이지 — 목록에서만 링크되면 크롤링 우선순위가 밀린다 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const ORIGIN = 'https://walgeupnote.com';

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) files.push(path.relative(root, p).replace(/\\/g, '/'));
  }
})(root);

const strip = (s) => s
  .replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const urlOf = (f) => '/' + f.replace(/index\.html$/, '');
const pageExists = (u) => fs.existsSync(path.join(root, (u.endsWith('/') ? u + 'index.html' : u).slice(1)));

let fail = 0;
const bad = (m) => { console.log('  ✗  ' + m); fail++; };
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

/* ── 1. JSON-LD 파싱 + FAQ 가 페이지 실물과 일치하는가 ── */
for (const f of files) {
  const h = read(f);
  for (const b of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let o;
    try { o = JSON.parse(b[1]); } catch (e) { bad(f + ' — JSON-LD 파싱 실패: ' + e.message); continue; }

    if (o['@type'] === 'FAQPage') {
      /* FAQ 는 <h2>자주 묻는 질문</h2> 아래의 details 만 해당한다.
         결과 영역의 접기 UI(예: "공제 내역 자세히 보기")는 FAQ 가 아니다. */
      const hi = h.indexOf('자주 묻는 질문');
      const sec = hi === -1 ? '' : h.slice(hi, (h.indexOf('</section>', hi) + 1) || h.length);
      const body = [...sec.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<div class="a">([\s\S]*?)<\/div>/g)]
        .map((m) => [strip(m[1]), strip(m[2])]);
      for (const q of o.mainEntity) {
        const hit = body.find(([bq]) => bq === strip(q.name));
        if (!hit) { bad(f + ' — JSON-LD 에만 있는 FAQ: "' + strip(q.name) + '"'); continue; }
        const a = strip(q.acceptedAnswer.text);
        if (hit[1] !== a && !hit[1].startsWith(a)) bad(f + ' — FAQ 답변이 본문과 다름: "' + strip(q.name) + '"');
      }
      const ldQ = o.mainEntity.map((q) => strip(q.name));
      for (const [bq] of body) if (!ldQ.includes(bq)) bad(f + ' — 본문에만 있는 FAQ: "' + bq + '"');
    }

    if (o['@type'] === 'BreadcrumbList') {
      const last = o.itemListElement[o.itemListElement.length - 1].item;
      const canon = (/rel="canonical" href="([^"]+)"/.exec(h) || [])[1];
      if (canon && last !== canon) bad(f + ' — breadcrumb 마지막(' + last + ')이 canonical(' + canon + ')과 다름');
    }
  }
}

/* ── 2. canonical 이 자기 주소를 가리키는가 ── */
for (const f of files) {
  if (/404\.html$/.test(f)) continue;
  const c = (new RegExp('rel="canonical" href="' + ORIGIN + '([^"]+)"').exec(read(f)) || [])[1];
  if (!c) bad(f + ' — canonical 없음');
  else if (c !== urlOf(f)) bad(f + ' — canonical ' + c + ' ≠ 실제 ' + urlOf(f));
}

/* ── 3. 내부 링크: 실체가 있는가 · 후행 슬래시 · index.html 금지 ── */
for (const f of files) {
  const h = read(f);
  for (const u of new Set([...h.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]))) {
    if (u.startsWith('/assets')) continue;
    if (u.includes('index.html')) bad(f + ' — index.html 링크(301 유발): ' + u);
    else if (!u.endsWith('/') && !/\.[a-z0-9]+$/i.test(u)) bad(f + ' — 후행 슬래시 없음: ' + u);
    else if (!pageExists(u)) bad(f + ' — 깨진 링크: ' + u);
  }
}

/* ── 4. sitemap ↔ 실제 페이지 ── */
const sm = read('sitemap.xml');
const locs = [...sm.matchAll(new RegExp('<loc>' + ORIGIN + '([^<]*)</loc>', 'g'))].map((m) => m[1]);
if (new Set(locs).size !== locs.length) bad('sitemap.xml — 중복 URL');
for (const u of locs) if (!pageExists(u)) bad('sitemap.xml — 실체 없는 URL: ' + u);
for (const f of files) {
  if (/404\.html$/.test(f)) continue;
  if (!locs.includes(urlOf(f))) bad('sitemap.xml — 미등록 페이지: ' + urlOf(f));
}

/* ── 5. HTML 구조 (태그 균형 · 계산식 박스 잔재) ── */
for (const f of files) {
  const h = read(f);
  for (const [n, ro, rc] of [['div', /<div\b/g, /<\/div>/g], ['p', /<p\b/g, /<\/p>/g],
    ['section', /<section\b/g, /<\/section>/g], ['details', /<details\b/g, /<\/details>/g]]) {
    const o = (h.match(ro) || []).length, c = (h.match(rc) || []).length;
    if (o !== c) bad(f + ' — <' + n + '> 불균형: ' + o + ' 열림 / ' + c + ' 닫힘');
  }
  for (const m of h.matchAll(/<div class="formula">([\s\S]*?)<\/div>/g)) {
    const c = m[1].trim();
    if (!c) bad(f + ' — 빈 계산식 박스');
    else if (/<br>$/.test(c)) bad(f + ' — 계산식 박스 끝에 <br> 잔재');
  }
}

/* ── 6. 근거 및 출처 — FAQ 가 있는 페이지(계산기·가이드)는 공식 출처와 확인일을 단다 ──
   출처 링크가 하나도 없던 것이 신뢰도 점검(2026-12)에서 가장 큰 공백이었다.
   외부 링크는 새 창 + rel="noopener". 확인일이 없으면 링크가 언제 맞았는지 알 수 없다. */
for (const f of files) {
  const h = read(f);
  if (!h.includes('자주 묻는 질문</h2>')) continue;
  const m = /<section class="sources">([\s\S]*?)<\/section>/.exec(h);
  if (!m) { bad(f + ' — 근거 및 출처 섹션 없음'); continue; }
  const links = [...m[1].matchAll(/<a href="(https:\/\/[^"]+)"([^>]*)>/g)];
  if (!links.length) bad(f + ' — 근거 및 출처에 외부 링크 없음');
  for (const [, u, attr] of links) if (!/target="_blank"/.test(attr) || !/rel="noopener"/.test(attr)) bad(f + ' — 출처 링크에 target/rel 누락: ' + u);
  if (!/\d{4}년 \d{1,2}월 \d{1,2}일/.test(m[1])) bad(f + ' — 근거 및 출처에 확인일 없음');
}

/* 출처 섹션은 tools/sources.js 가 원본이다. 페이지를 손으로 고쳤거나 원본을 고치고
   반영을 잊었으면 여기서 걸린다 → node tools/sources.js 로 다시 쓴다. */
{
  const SRC = require('../tools/sources.js');
  const listed = new Set(Object.keys(SRC.PAGES).map((p) => (p ? p + '/' : '') + 'index.html'));
  for (const f of files) {
    const h = read(f);
    if (h.includes('자주 묻는 질문</h2>') && !listed.has(f)) bad(f + ' — tools/sources.js PAGES 에 없음');
  }
  for (const p of Object.keys(SRC.PAGES)) {
    const f = (p ? p + '/' : '') + 'index.html';
    if (!fs.existsSync(path.join(root, f))) { bad('tools/sources.js — 없는 페이지: ' + f); continue; }
    const h = read(f);
    if (SRC.apply(p, h) !== h) bad(f + ' — 출처 섹션이 tools/sources.js 와 다름 (node tools/sources.js 실행)');
  }
}

/* ── 7. 가이드 키워드: 목록 카드·본문 상단·모아 보기 버튼이 서로 맞는가 ──
   새 가이드를 만들면 (1) 목록 카드 data-kw + <small class="kw"> (2) 본문 상단 .kwlink
   (3) 그 키워드의 모아 보기 버튼이 있어야 한다. 하나라도 빠지면 키워드로 모아 볼 때 글이 사라진다. */
{
  const idx = read('guides/index.html');
  const btnKw = new Set([...idx.matchAll(/<button type="button" class="chip[^"]*" data-kw="([^"]+)"/g)].map((m) => m[1]));
  const cardKw = {};
  for (const m of idx.matchAll(/<a class="cardlink" href="\/guides\/([^/"]+)\/"( data-kw="([^"]*)")?>/g)) cardKw[m[1]] = m[3];
  for (const f of files) {
    const m = /^guides\/([^/]+)\/index\.html$/.exec(f);
    if (!m) continue;
    const slug = m[1], kw = cardKw[slug];
    if (kw === undefined) { bad(f + ' — 가이드 목록에 카드가 없음'); continue; }
    if (!kw) { bad('guides/index.html — 카드에 키워드(data-kw) 없음: ' + slug); continue; }
    if (!btnKw.has(kw)) bad('guides/index.html — 키워드 모아 보기 버튼 없음: ' + kw);
    const link = /<a class="kwlink" href="\/guides\/\?kw=([^"]+)">([^<]+)<\/a>/.exec(read(f));
    if (!link) bad(f + ' — 본문 상단 키워드 링크(.kwlink) 없음');
    else if (decodeURIComponent(link[1]) !== kw || link[2] !== kw) bad(f + ' — 키워드가 목록(' + kw + ')과 다름: ' + link[2]);
  }
  const all = (/data-kw="" aria-pressed="true">전체 <small>(\d+)<\/small>/.exec(idx) || [])[1];
  if (all && Number(all) !== Object.keys(cardKw).length) bad('guides/index.html — 전체 버튼 숫자(' + all + ')가 실제 글 수(' + Object.keys(cardKw).length + ')와 다름');
  for (const k of btnKw) {
    const n = Object.values(cardKw).filter((v) => v === k).length;
    const shown = (new RegExp('data-kw="' + k + '" aria-pressed="false">[^<]*<small>(\\d+)</small>').exec(idx) || [])[1];
    if (shown && Number(shown) !== n) bad('guides/index.html — 키워드 버튼 숫자(' + shown + ')가 실제 글 수(' + n + ')와 다름: ' + k);
  }
}

console.log(fail ? '\n문제 ' + fail + '건 (' + files.length + '개 파일)' : '검사 통과 — 문제 0건 (' + files.length + '개 파일)');
process.exit(fail ? 1 : 0);
