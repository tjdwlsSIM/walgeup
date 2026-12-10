/* '근거 및 출처' 섹션의 단일 원본.
   ★ 출처 링크·확인일은 여기에만 둔다. 페이지 HTML 의 <section class="sources"> 는
     이 파일이 만든 사본이다 — 페이지를 직접 고치지 말고 여기를 고친 뒤 실행한다.
       node tools/sources.js        모든 페이지의 출처 섹션을 다시 쓴다
   tests/check-content.js 가 페이지와 이 파일의 결과가 다르면 실패시킨다.

   갱신이 필요한 때
   · 공식 자료를 다시 확인했으면 CHECKED 날짜만 바꾸고 실행
   · 법령 링크(law.go.kr/법령/<법령명>/제N조)는 항상 현행 조문을 보여 주므로
     조문 번호가 바뀌지 않는 한 고칠 필요가 없다
   · 연도별 보도자료(mw2027 등)는 해가 바뀌면 새 자료로 교체한다 */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const CHECKED = '2026년 12월 10일';
const L = (law, jo) => 'https://www.law.go.kr/법령/' + law + '/' + jo;
const S = {
  // 근로기준법
  lsa2:  ['근로기준법 제2조(정의) — 평균임금', L('근로기준법','제2조')],
  lsa18: ['근로기준법 제18조(단시간근로자의 근로조건)', L('근로기준법','제18조')],
  lsa36: ['근로기준법 제36조(금품 청산)', L('근로기준법','제36조')],
  lsa43: ['근로기준법 제43조(임금 지급)', L('근로기준법','제43조')],
  lsa49: ['근로기준법 제49조(임금의 시효)', L('근로기준법','제49조')],
  lsa50: ['근로기준법 제50조(근로시간)', L('근로기준법','제50조')],
  lsa53: ['근로기준법 제53조(연장 근로의 제한)', L('근로기준법','제53조')],
  lsa55: ['근로기준법 제55조(휴일)', L('근로기준법','제55조')],
  lsa56: ['근로기준법 제56조(연장·야간 및 휴일 근로)', L('근로기준법','제56조')],
  lsa60: ['근로기준법 제60조(연차 유급휴가)', L('근로기준법','제60조')],
  lsa61: ['근로기준법 제61조(연차 유급휴가의 사용 촉진)', L('근로기준법','제61조')],
  lsd6:  ['근로기준법 시행령 제6조(통상임금)', L('근로기준법시행령','제6조')],
  lsd30: ['근로기준법 시행령 제30조(휴일) — 주휴일', L('근로기준법시행령','제30조')],
  lsaRev:['근로기준법 개정이유(연도별)', 'https://www.law.go.kr/LSW/lsRvsRsnListP.do?lsId=001872&chrClsCd=010102'],
  pt6:   ['기간제 및 단시간근로자 보호 등에 관한 법률 제6조(단시간근로자의 초과근로 제한)', L('기간제및단시간근로자보호등에관한법률','제6조')],
  sc2024:['대법원 2024. 12. 19. 선고 2020다247190 전원합의체 판결(통상임금)', 'https://scourt.go.kr/sjudge/1734594587787_164947.pdf'],
  // 퇴직급여
  rp4:   ['근로자퇴직급여 보장법 제4조(퇴직급여제도의 설정)', L('근로자퇴직급여보장법','제4조')],
  rp8:   ['근로자퇴직급여 보장법 제8조(퇴직금제도의 설정 등)', L('근로자퇴직급여보장법','제8조')],
  rp9:   ['근로자퇴직급여 보장법 제9조(퇴직금의 지급 등)', L('근로자퇴직급여보장법','제9조')],
  // 최저임금
  mw5:   ['최저임금법 제5조(최저임금액)', L('최저임금법','제5조')],
  mw6:   ['최저임금법 제6조(최저임금의 효력)', L('최저임금법','제6조')],
  mw8:   ['최저임금법 제8조(최저임금의 결정)', L('최저임금법','제8조')],
  mw10:  ['최저임금법 제10조(최저임금의 고시와 효력발생)', L('최저임금법','제10조')],
  mwd5:  ['최저임금법 시행령 제5조(최저임금의 적용을 위한 임금의 환산)', L('최저임금법시행령','제5조')],
  mwTbl: ['최저임금위원회 — 연도별 최저임금 결정현황', 'https://www.minimumwage.go.kr/minWage/policy/decisionMain.do'],
  mw2027:['고용노동부 보도자료 — 2027년도 적용 최저임금 시간급 10,700원', 'https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=19744'],
  // 고용보험
  ei40:  ['고용보험법 제40조(구직급여의 수급 요건)', L('고용보험법','제40조')],
  ei45:  ['고용보험법 제45조(급여의 기초가 되는 임금일액)', L('고용보험법','제45조')],
  ei46:  ['고용보험법 제46조(구직급여일액)', L('고용보험법','제46조')],
  ei50:  ['고용보험법 제50조(소정급여일수 및 피보험기간)', L('고용보험법','제50조')],
  ei58:  ['고용보험법 제58조(이직 사유에 따른 수급자격의 제한)', L('고용보험법','제58조')],
  eid68: ['고용보험법 시행령 제68조(급여기초 임금일액의 상한액)', L('고용보험법시행령','제68조')],
  eid95: ['고용보험법 시행령 제95조(육아휴직 급여)', L('고용보험법시행령','제95조')],
  ei70:  ['고용보험법 제70조(육아휴직 급여)', L('고용보험법','제70조')],
  eid953:['고용보험법 시행령 제95조의3(출생 후 18개월 이내의 자녀에 대한 육아휴직 급여 등의 특례)', L('고용보험법시행령','제95조의3')],
  ge19:  ['남녀고용평등과 일·가정 양립 지원에 관한 법률 제19조(육아휴직)', L('남녀고용평등과일ㆍ가정양립지원에관한법률','제19조')],
  pl2025:['정책브리핑 — 2025년 고용노동부 달라지는 제도 ① 육아휴직', 'https://www.korea.kr/news/policyNewsView.do?newsId=148938182'],
  // 공무원 보수
  ppTbl: ['인사혁신처 — 2026년 공무원 봉급표(공무원보수규정 별표 3~14)', 'https://www.mpm.go.kr/mpm/info/resultPay/bizSalary/2026/'],
  pp2026:['인사혁신처 보도자료 — 2026년 공무원 보수 3.5% 인상, 정액급식비 16만 원(2025-12-30)', 'https://www.mpm.go.kr/mpm/comm/newsPress/newsPressRelease/?cntId=4187&mode=view'],
  pp300: ['정책브리핑 — 9급 공무원 초임보수 2027년까지 월 300만원으로 인상(2025-01-23)', 'https://www.korea.kr/news/policyNewsView.do?newsId=148938988'],
  bud27: ['정책브리핑 — 2027년 예산안 및 2026~2030년 국가재정운용계획(2026-09-01)', 'https://www.korea.kr/briefing/pressReleaseView.do?newsId=156776382'],
  bud27f:['정책브리핑 — 2027년 예산 825조 원 확정(2026-12-03)', 'https://www.korea.kr/news/policyNewsView.do?newsId=148977090'],
  pa7:   ['공무원수당 등에 관한 규정 제7조(정근수당) — 별표 2', L('공무원수당등에관한규정','제7조')],
  pa10:  ['공무원수당 등에 관한 규정 제10조(가족수당)', L('공무원수당등에관한규정','제10조')],
  pa14:  ['공무원수당 등에 관한 규정 제14조(특수업무수당) — 별표 11 교직수당', L('공무원수당등에관한규정','제14조')],
  pa18:  ['공무원수당 등에 관한 규정 제18조(정액급식비)', L('공무원수당등에관한규정','제18조')],
  pa183: ['공무원수당 등에 관한 규정 제18조의3(명절휴가비)', L('공무원수당등에관한규정','제18조의3')],
  pa186: ['공무원수당 등에 관한 규정 제18조의6(직급보조비) — 별표 15', L('공무원수당등에관한규정','제18조의6')],
  gp67:  ['공무원연금법 제67조(기여금)', L('공무원연금법','제67조')],
  mp42:  ['군인연금법 제42조(기여금)', L('군인연금법','제42조')],
  it59:  ['소득세법 제59조(근로소득세액공제)', L('소득세법','제59조')],
  // 4대보험·세금
  np88:  ['국민연금법 제88조(연금보험료의 부과·징수 등)', L('국민연금법','제88조')],
  nhd44: ['국민건강보험법 시행령 제44조(보험료율 등)', L('국민건강보험법시행령','제44조')],
  ltc9:  ['노인장기요양보험법 제9조(장기요양보험료의 산정)', L('노인장기요양보험법','제9조')],
  eid12: ['고용보험료징수법 시행령 제12조(고용보험료율)', L('고용보험및산업재해보상보험의보험료징수등에관한법률시행령','제12조')],
  it47:  ['소득세법 제47조(근로소득공제)', L('소득세법','제47조')],
  it55:  ['소득세법 제55조(세율)', L('소득세법','제55조')],
  // 기관
  moel:  ['고용노동부', 'https://www.moel.go.kr/'],
  c1350: ['고용노동부 고객상담센터(☎1350)', 'https://1350.moel.go.kr/'],
  work24:['고용24 — 실업급여·육아휴직 급여 신청', 'https://www.work24.go.kr/'],
  nts:   ['국세청 — 근로소득 간이세액표·퇴직소득세', 'https://www.nts.go.kr/'],
  nps:   ['국민연금공단', 'https://www.nps.or.kr/'],
  nhis:  ['국민건강보험공단', 'https://www.nhis.or.kr/'],
  klac:  ['대한법률구조공단 — 임금체불 무료 법률구조', 'https://www.klac.or.kr/'],
};
const PAGES = {
  '': ['mwTbl','mw2027','ei46','eid68','np88','nhd44','ltc9','eid12'],
  'annual-leave': ['lsa60','lsa61','lsd6','lsa36','it59','moel'],
  'weekly-holiday': ['lsa55','lsd30','lsa18','mwTbl','c1350'],
  'overtime': ['lsa50','lsa53','lsa56','lsd6','pt6','sc2024','c1350'],
  'guides/overtime-pay': ['lsa50','lsa56','lsd6','pt6','sc2024','lsa49'],
  'parental-leave': ['ei70','eid95','eid953','ge19','pl2025','work24'],
  'guides/parental-leave-pay': ['ei70','eid95','eid953','ge19','pl2025','work24'],
  'public-pay': ['ppTbl','pp2026','pa7','pa10','pa14','pa18','pa183','pa186','gp67','mp42','nhd44','ltc9','it47','it59'],
  'guides/public-pay-2027': ['ppTbl','pp2026','pp300','bud27','bud27f','pa18','pa183'],
  'salary': ['np88','nhd44','ltc9','eid12','it47','it55','it59','nts'],
  'severance': ['rp4','rp8','rp9','lsa2','nts'],
  'insurance': ['np88','nhd44','ltc9','eid12','nps','nhis'],
  'unemployment': ['ei40','ei45','ei46','ei50','eid68','work24'],
  'minimum-wage': ['mw5','mw6','mwd5','lsa55','mwTbl','mw2027'],
  'guides/2026-changes': ['mwTbl','ei46','eid68','np88','nhd44'],
  'guides/2027-changes': ['mwTbl','mw2027','np88','nhd44','ltc9','ei46','lsaRev'],
  'guides/annual-leave-expiry': ['lsa60','lsa61','lsa36','lsa49'],
  'guides/health-insurance-2027': ['nhd44','ltc9','nhis'],
  'guides/insurance-complete': ['np88','nhd44','ltc9','eid12','nps','nhis'],
  'guides/long-term-care-2027': ['ltc9','nhd44','nhis'],
  'guides/minimum-wage-2027-monthly': ['mw5','mwd5','lsa55','mwTbl','mw2027'],
  'guides/minimum-wage-2027-preview': ['mw8','mw10','mwTbl','mw2027'],
  'guides/minimum-wage-2027': ['mw5','mw10','mwd5','mwTbl','mw2027'],
  'guides/minimum-wage-monthly': ['mw5','mwd5','lsa55','lsd30','mwTbl'],
  'guides/parttime-rights': ['lsa55','lsd30','lsa18','lsa60','rp4','c1350'],
  'guides/resignation-checklist': ['lsa36','lsa60','rp8','rp9','ei40','work24'],
  'guides/salary-250-annual-leave': ['lsa60','lsa61','lsd6'],
  'guides/salary-3000': ['np88','nhd44','ltc9','eid12','it55','it59','nts'],
  'guides/severance-complete': ['rp4','rp8','rp9','lsa2','nts'],
  'guides/tongsang-imgeum': ['lsa2','lsd6','sc2024','lsa56','lsa60'],
  'guides/under-1year-resign': ['lsa60','rp4','rp8'],
  'guides/unemployment-2027': ['ei45','ei46','eid68','mwTbl','work24'],
  'guides/unemployment-guide': ['ei40','ei50','work24'],
  'guides/voluntary-resign-benefit': ['ei40','ei58','ei46','work24'],
  'guides/wage-theft': ['lsa36','lsa43','lsa49','c1350','klac'],
  'guides/weekly-holiday-complete': ['lsa55','lsd30','lsa18','mwd5'],
  'guides/year-end-resign-timing': ['ei45','ei46','ei50','lsa60','rp4','rp8'],
};
function block(keys){
  const li = keys.map(k => {
    const s = S[k]; if(!s) throw new Error('unknown source ' + k);
    const host = s[1].includes('law.go.kr') ? '국가법령정보센터' : '';
    return '        <li><a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a>' + (host ? ' <span>' + host + '</span>' : '') + '</li>';
  }).join('\n');
  return '    <section class="sources">\n      <h2>근거 및 출처</h2>\n      <ul>\n' + li +
    '\n      </ul>\n      <p class="note">위 법령·기관 자료는 <b>' + CHECKED + '</b>에 확인했습니다. 법령은 개정될 수 있으니 최신 조문은 국가법령정보센터에서 다시 확인하세요.</p>\n    </section>\n';
}
function apply(p, h){
  const keys = PAGES[p];
  h = h.replace(/\n    <section class="sources">[\s\S]*?<\/section>\n/, '');
  const hi = h.indexOf('자주 묻는 질문</h2>');
  if (hi === -1) throw new Error('FAQ 없음: ' + p);
  const end = h.indexOf('</section>', hi) + '</section>'.length;
  const nl = h.indexOf('\n', end) + 1;
  return h.slice(0, nl) + '\n' + block(keys) + h.slice(nl);
}
const fileOf = (p) => path.join(root, p, 'index.html');
module.exports = { PAGES, block, apply, fileOf };

if (require.main === module) {
  for (const p of Object.keys(PAGES)) {
    const f = fileOf(p), h = fs.readFileSync(f, 'utf8'), out = apply(p, h);
    if (out !== h) { fs.writeFileSync(f, out); console.log('갱신', p || '(홈)'); }
  }
  console.log('완료');
}
