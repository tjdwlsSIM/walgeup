/* 월급노트 공통 스크립트 — 모든 계산기 페이지에서 사용하는 함수

   ★ 연도별 수치는 YEAR_DATA 한 곳에만 둔다.
     예전에 MIN_WAGE_2026 · UI_MAX_2026 · UI_MIN_2026 이라는 상수가 따로 있었는데,
     YEAR_DATA 와 값이 겹치면서 아무도 참조하지 않는 채로 남아 있었다.
     이런 사본은 한쪽만 갱신되며 조용히 어긋난다 — 실제로 국민연금 기준소득월액
     하한이 두 주기(1년) 밀린 것도 같은 유형의 사고였다. 사본을 만들지 마라. */

/* ── 연도별 기준 수치 (계산기 제목 옆 연도 선택으로 전환) ─────────────────────
   2027년: 최저임금·주휴 포함 환산시급·실업급여 1일 하한액·국민연금 요율·
   건강보험 요율(2026-09-08 건강보험정책심의위원회 의결로 7.19% 동결 확정)·
   장기요양 요율(2026-10-30 제5차 장기요양위원회 의결로 0.9994% 확정)은 확정치.
   고용보험 요율·소득세율·실업급여 1일 상한액은 2027년 미발표 →
   2026년 값을 그대로 사용하고 결과에 그 사실을 주석으로 표시.

   unconfirmed 배열이 그 "미발표라서 전년 값을 빌려온 항목"의 목록이다.
   이 배열이 없으면 2027 uiMax(68,100)가 2026 값과 같은 이유를 코드로 구분할 수 없다
   — 미발표라서 같은 것인지, 갱신을 깜빡한 것인지. qa-calculator 가 그 둘을 가려낸다.
   확정치가 발표되면 값을 고치고 이 배열에서 해당 키를 지운다.

   ★ 요율은 보험별로 키를 나눈다. 4대보험을 'rates' 한 덩어리로 묶으면,
     국민연금처럼 법률에 연도별 요율이 못박혀 확정된 항목까지 "미발표"로
     선언하게 된다 — 코드가 거짓말을 하는 것이다. */
const YEAR_DATA = {
  2026: { minWage:10320, minMonthly:2156880, minWageWithHoliday:12384, uiMin:66048, uiMax:68100,
          unconfirmed: [] },
  2027: { minWage:10700, minMonthly:2236300, minWageWithHoliday:12840, uiMin:68480, uiMax:68100,
          /* pensionRate 는 국민연금법 개정으로 확정(2027년 10.0%) → 목록에 없다.
             healthRate 도 2026-09-08 건정심 의결로 7.19% 동결이 확정돼 목록에서 빠졌다
             — 값은 2026년과 같지만 '미발표라서 같은 것'이 아니라 '동결이 확정된 것'이다.
             careRate 도 2026-10-30 제5차 장기요양위원회 의결로 0.9994% 확정돼 빠졌다 */
          unconfirmed: ['uiMax', 'empRate', 'incomeTax'] }
};
/* 기본 연도 = 오늘이 속한 해(YEAR_DATA 에 있는 범위로 제한).
   ★ 예전에는 2026 상수였다 — 그대로 두면 2027년 1월 1일 이후에도 첫 화면이 2026년 기준으로
     계산되고 메뉴에 "2026년 (현재)"가 남는다. 해가 바뀌면 코드 수정 없이 기본값이 넘어가게 했다. */
const YEAR_KEYS = Object.keys(YEAR_DATA).map(Number).sort((a, b) => a - b);
function defaultYear(){
  const now = new Date().getFullYear();
  return Math.min(Math.max(now, YEAR_KEYS[0]), YEAR_KEYS[YEAR_KEYS.length - 1]);
}

/* 현재 선택 연도 (sessionStorage 유지, 없으면 오늘이 속한 해) */
function getYear(){
  try{
    const y = Number(sessionStorage.getItem('wgn-year'));
    return YEAR_DATA[y] ? y : defaultYear();
  }catch(e){ return defaultYear(); }
}
function setYear(y){
  y = YEAR_DATA[Number(y)] ? Number(y) : defaultYear();
  try{ sessionStorage.setItem('wgn-year', String(y)); }catch(e){}
  return y;
}
/* 현재 연도의 기준 수치 묶음 */
function yearData(){ return YEAR_DATA[getYear()]; }
/* 2027년 선택 시, 미발표라 2026년 값을 쓴 항목 안내(문장 끝에 덧붙임). 2026년이면 빈 문자열 */
function unconfirmedNote(items){
  return getYear() === 2027 ? ' ' + items + '은 2027년 기준이 아직 발표되지 않아 2026년 값을 적용했습니다.' : '';
}
/* 선택 연도에서 해당 항목이 '미발표(전년 값 차용)' 인지 판정.
   키: 'uiMax'(실업급여 1일 상한) · 'rates'(4대보험 요율) · 'incomeTax'(소득세율)
   qa-calculator 와 law-monitor 가 "값이 같은 이유"를 판정하는 근거로 쓴다. */
function isUnconfirmed(key, year){
  const Y = YEAR_DATA[year || getYear()];
  return !!(Y && Y.unconfirmed && Y.unconfirmed.indexOf(key) !== -1);
}

const fmt = n => Math.round(n).toLocaleString('ko-KR');
const num = id => Number(document.getElementById(id).value.replace(/[^0-9.]/g,'')) || 0;

/* 금액 입력창(class="money")에 자동 콤마 */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input.money').forEach(el => {
    el.addEventListener('input', () => {
      const raw = el.value.replace(/[^0-9]/g,'');
      el.value = raw ? Number(raw).toLocaleString('ko-KR') : '';
    });
  });
});

/* ── 날짜 입력 검증 ───────────────────────────────────────────
   date 입력을 파싱해 로컬 자정 기준 Date로 반환. 형식 오류·존재하지
   않는 날짜(예: 2026-02-31)·연도 4자리(1900~2100) 범위 밖이면 null. */
function parseDateInput(el){
  const v = (typeof el === 'string') ? el : (el && el.value);
  if(!v) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v).trim());
  if(!m) return null;
  const y = +m[1], mo = +m[2], da = +m[3];
  if(y < 1900 || y > 2100) return null;                 // 연도 4자리·상식 범위
  const d = new Date(y, mo - 1, da);
  if(d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;  // 실존 날짜 확인
  return d;
}

/* date 입력 검증(+min/max). 반환 {date} 또는 {error}.
   error가 있으면 호출부에서 alert 후 중단.
   opts 예: { name:'입사일', min:'1970-01-01', max:'2035-12-31' } */
function checkDate(el, opts){
  opts = opts || {};
  const name = opts.name || '날짜';
  const d = parseDateInput(el);
  if(!d) return { error: name + '를 다시 확인해 주세요. (연도 4자리, 예: 2026-07-15)' };
  const mn = opts.min && parseDateInput(opts.min);
  const mx = opts.max && parseDateInput(opts.max);
  if(mn && d < mn) return { error: josa(name, '이', '가') + ' 너무 이른 날짜입니다. (' + opts.min + ' 이후로 입력해 주세요)' };
  if(mx && d > mx) return { error: josa(name, '이', '가') + ' 너무 늦은 날짜입니다. (' + opts.max + ' 이전으로 입력해 주세요)' };
  return { date: d };
}

/* 오늘 날짜 YYYY-MM-DD (date 입력 max 동적 설정용) */
function todayISO(){
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

/* 결과 명세서 복사: copyResult('#res-pay', '연차수당 산출내역') */
function copyResult(sel, title){
  const rows = [...document.querySelectorAll(sel+' .slip tr')]
    .filter(r => r.style.display !== 'none' && r.cells.length === 2);
  const text = '['+title+']\n'
    + rows.map(r => r.cells[0].textContent.trim()+' : '+r.cells[1].textContent.trim()).join('\n')
    + '\n(참고용 · 월급노트)';
  navigator.clipboard.writeText(text)
    .then(()=>alert('계산 결과가 복사되었습니다. 메모장이나 메신저에 붙여넣어 보세요.'))
    .catch(()=>alert('복사에 실패했습니다. 결과를 화면 캡처로 저장해 주세요.'));
}

/* 결과 영역 표시 */
function showResult(id){
  const el = document.getElementById(id);
  el.classList.add('show');
  el.scrollIntoView({behavior:'smooth', block:'nearest'});
}

/* ── 세후 실수령액 추정 (근로소득) — 4대보험 요율 + 소득세 한계세율 근사 ──
   pensionCap/Floor: 국민연금 기준소득월액 상한 659만 / 하한 41만
     ★ 이 상·하한은 연도가 아니라 **매년 7/1~다음해 6/30 주기**로 바뀐다.
       현재 값의 적용기간: 2026-07-01 ~ 2027-06-30 (보건복지부 고시)
       변수명이 RATES_2026 이라고 해서 12월까지 유효한 값이 아니다.
       매년 3월 말 고시 → 7월 적용이므로 그때 갱신해야 한다.
   pension: 국민연금 근로자 부담분 = 전체 요율의 절반.
     국민연금법 개정으로 2026년 9.5%(근로자 4.75%) → 2033년 13%까지 매년 0.5%p 인상.
   empEmployerExtra: 고용안정·직업능력개발 사업 보험료(사업주만, 150인 미만 0.25%) */
const RATES_2026 = { pension:.0475, health:.03595, care:.004724, emp:.009,
  pensionCap:6590000, pensionFloor:410000, empEmployerExtra:.0025 };

/* 2027년 요율 — 국민연금(전체 10.0% → 근로자 5.00%, 국민연금법 개정),
   건강보험(전체 7.19% → 근로자 3.595%, 2026-09-08 건강보험정책심의위원회 의결로 동결),
   장기요양(전체 0.9994% → 근로자 0.4997%, 2026-10-30 제5차 장기요양위원회 의결)이 확정.
   ★ health·care 는 확정치이므로 상속하지 않고 여기에 명시한다 — 상속해 두면
     2026년 요율이 바뀔 때 확정된 2027년 값까지 조용히 따라 움직인다.
   고용보험은 2027년 미발표라 2026년 값을 그대로 쓴다
   (YEAR_DATA[2027].unconfirmed 의 empRate 가 그 사실을 표시).
   기준소득월액 상·하한은 2027-06-30 까지 같은 값이 적용되므로 그대로 상속한다. */
const RATES_2027 = Object.assign({}, RATES_2026, { pension:.05, health:.03595,
  care:.004997 /* 2026-10-30 제5차 장기요양위원회 의결 */ });

/* 선택 연도의 요율 묶음. 연도 전환 시 국민연금 요율이 함께 바뀌어야 한다. */
function ratesOf(y){ return y === 2027 ? RATES_2027 : RATES_2026; }
function ratesData(){ return ratesOf(getYear()); }
function laborIncomeDeduction(g){            // 근로소득공제(연)
  if(g <= 5e6)  return g*.7;
  if(g <= 15e6) return 3.5e6 + (g-5e6)*.4;
  if(g <= 45e6) return 7.5e6 + (g-15e6)*.15;
  if(g <= 1e8)  return 12e6 + (g-45e6)*.05;
  return Math.min(14.75e6 + (g-1e8)*.02, 20e6);
}
function marginalRate(base){                 // 과세표준별 한계세율
  if(base <= 14e6) return .06;
  if(base <= 50e6) return .15;
  if(base <= 88e6) return .24;
  if(base <= 15e7) return .35;
  if(base <= 3e8)  return .38;
  if(base <= 5e8)  return .40;
  if(base <= 1e9)  return .42;
  return .45;
}

/* ── 종합소득세 기본세율 산출세액 (누진공제 방식, 이 수치는 변경 금지) ──
   연봉 실수령액 계산기와 퇴직금 계산기(퇴직소득세)가 함께 사용 */
function basicIncomeTax(base){
  if(base <= 14000000)   return base * 0.06;
  if(base <= 50000000)   return base * 0.15 - 1260000;
  if(base <= 88000000)   return base * 0.24 - 5760000;
  if(base <= 150000000)  return base * 0.35 - 15440000;
  if(base <= 300000000)  return base * 0.38 - 19940000;
  if(base <= 500000000)  return base * 0.40 - 25940000;
  if(base <= 1000000000) return base * 0.42 - 35940000;
  return base * 0.45 - 65940000;
}
/* ── 근로소득세액공제 (소득세법 제59조, 국세청 안내 2026-12-10 확인) ──
   산출세액 130만 이하 55%, 초과분 30% (71만 5천 + …). 총급여별 한도:
   3,300만 이하 74만 · 7,000만 이하 74만−(총급여−3,300만)×0.008(최소 66만) ·
   1.2억 이하 66만−(총급여−7,000만)×1/2(최소 50만) · 초과 50만−(총급여−1.2억)×1/2(최소 20만)
   ★ 2026-12-10 이전에는 이 공제가 빠져 있어 연봉·연차수당 세후 금액의 소득세가
     실제보다 크게(저소득일수록 2배 가까이) 계산됐다. */
function laborTaxCredit(calcTax, gross){
  const c = calcTax <= 1300000 ? calcTax * 0.55 : 715000 + (calcTax - 1300000) * 0.30;
  let lim;
  if(gross <= 33e6) lim = 740000;
  else if(gross <= 70e6) lim = Math.max(740000 - (gross - 33e6) * 0.008, 660000);
  else if(gross <= 120e6) lim = Math.max(660000 - (gross - 70e6) / 2, 500000);
  else lim = Math.max(500000 - (gross - 120e6) / 2, 200000);
  return Math.min(c, lim);
}
/* 근로소득 연간 결정세액 추정 (지방소득세 제외). 연봉·연차수당·공무원 월급 계산기가 함께 쓴다.
   gross: 연간 과세 급여, deps: 인적공제 인원(본인 포함, 1인 150만),
   insurance: 연간 공제 보험료(국민연금·공무원연금 기여금 + 건강·장기요양·고용보험료 — 연금보험료공제·특별소득공제)
   근로소득공제 → 과세표준 → 기본세율 → 근로소득세액공제(각 원 미만 절사). 자녀·카드·의료비 등 연말정산 공제는 넣지 않는다 */
function earnedIncomeTax(gross, deps, insurance){
  const base = Math.max(gross - laborIncomeDeduction(gross) - Math.max(deps, 1) * 1500000 - insurance, 0);
  const calc = Math.floor(Math.max(basicIncomeTax(base), 0));           // 원 미만 절사
  return Math.max(calc - Math.floor(laborTaxCredit(calc, gross)), 0);
}

/* 연차수당 등 일시금의 세후 추정. 4대보험은 일시금에 요율을 곱하고,
   소득세는 "일시금을 더한 연간 세액 − 더하지 않은 연간 세액"(본인 1인 기준)에 지방소득세 10% */
function estimateNet(bonus, monthly){
  const R = ratesData();
  const pension = monthly >= R.pensionCap ? 0 : Math.round(bonus*R.pension);
  const health  = Math.round(bonus*R.health);
  const care    = Math.round(bonus*R.care);
  const emp     = Math.round(bonus*R.emp);
  const annual  = monthly*12;
  const ins0    = (Math.min(monthly, R.pensionCap)*R.pension + monthly*(R.health + R.care + R.emp)) * 12;
  const t0      = earnedIncomeTax(annual, 1, ins0);
  const t1      = earnedIncomeTax(annual + bonus, 1, ins0 + pension + health + care + emp);
  const tax     = Math.round((t1 - t0) * 1.1);                     // 지방소득세 10% 포함
  const deduct  = pension + health + care + emp + tax;
  return { pension, health, care, emp, tax, deduct, net: bonus - deduct };
}

/* ── 연봉 실수령액 (salary 페이지) — 검증 가능한 순수 함수 ──
   비과세는 월 금액. 4대보험은 (월급 − 비과세) 기준, 국민연금만 기준소득월액 상한 적용.
   소득세 = earnedIncomeTax(연간 과세급여, 부양가족 수, 4대보험 근로자 부담 연액) ÷ 12 */
function salaryNet(annualSalary, taxfree, deps){
  const R = ratesData();
  const monthly = annualSalary / 12;
  const insBase = Math.max(monthly - taxfree, 0);
  const pension = Math.round(Math.min(insBase, R.pensionCap) * R.pension);
  const health  = Math.round(insBase * R.health);
  const care    = Math.round(insBase * R.care);
  const emp     = Math.round(insBase * R.emp);
  const annualTaxable = Math.max(annualSalary - taxfree * 12, 0);
  const yearTax = earnedIncomeTax(annualTaxable, deps, (pension + health + care + emp) * 12);
  const tax   = Math.round(yearTax / 12);
  const local = Math.round(yearTax * 0.1 / 12);
  const deduct = pension + health + care + emp + tax + local;
  return { monthly, pension, health, care, emp, tax, local, deduct, net: monthly - deduct };
}

/* ── 4대보험 근로자·사업주 부담 계산 (선택 연도 요율) ─────────────────
   보험료는 비과세를 제외한 보수월액(base) 기준으로 부과.
   국민연금만 기준소득월액 상·하한(41만~659만, 2026-07-01~2027-06-30)을 적용.
   (건강보험도 상한이 있으나 매우 높아 이번 계산에서는 제외)
   반환: 항목별 {w:근로자, e:사업주} + 합계 + 국민연금 캡 적용 표시 */
function insurancePremiums(base){
  const R = ratesData();
  let pBase = base, pCap = '';
  if(pBase > R.pensionCap){ pBase = R.pensionCap; pCap = '상한'; }
  else if(pBase < R.pensionFloor){ pBase = R.pensionFloor; pCap = '하한'; }
  const p  = { w: Math.round(pBase * R.pension), e: Math.round(pBase * R.pension) };
  const h  = { w: Math.round(base * R.health),   e: Math.round(base * R.health) };
  const c  = { w: Math.round(base * R.care),     e: Math.round(base * R.care) };
  const em = { w: Math.round(base * R.emp),      e: Math.round(base * (R.emp + R.empEmployerExtra)) };
  return {
    p, h, c, em,
    sumW: p.w + h.w + c.w + em.w,
    sumE: p.e + h.e + c.e + em.e,
    pensionBase: pBase,
    pensionCapApplied: pCap        // '' | '상한' | '하한'
  };
}

/* ── 최저임금 역산 (월급·주급 → 시급) ─────────────────────────────
   가장 흔한 오해가 '월급 ÷ 실근로시간'인데, 법정 월 근로시간에는
   유급 주휴시간이 포함돼야 정확합니다. 아래 함수들은 그 주휴시간을
   더한 유급 시간으로 나눠 시급을 역산합니다. (검증 가능한 순수 함수) */
const WEEKS_PER_MONTH = 4.345;                 // 365 ÷ 12 ÷ 7 ≈ 4.345주

/* 주 소정근로시간에 대한 유급 주휴시간
   · 주 15시간 미만이면 주휴수당이 발생하지 않아 0
   · 그 이상이면 (주 소정근로시간 ÷ 5), 최대 8시간 */
function weeklyHolidayHours(weekHours){
  if(weekHours < 15) return 0;
  return Math.min(weekHours / 5, 8);
}

/* 월 환산 유급 근로시간 = (주 소정근로시간 + 주휴시간) × 4.345, 정수로 반올림
   검증: 주 40시간 → 주휴 8시간 → (40+8)×4.345 = 208.56 → 209시간 */
function monthlyPaidHours(weekHours){
  return Math.round((weekHours + weeklyHolidayHours(weekHours)) * WEEKS_PER_MONTH);
}

/* 월급 → 시급 역산. 검증: 2,156,880 ÷ 209 = 10,320원 */
function hourlyFromMonthly(monthly, weekHours){
  const h = monthlyPaidHours(weekHours);
  return h > 0 ? monthly / h : 0;
}

/* 주급 → 시급 역산
   · includesHoliday=false: 순수 근로시간분만 지급 → 주급 ÷ 주 근로시간
   · includesHoliday=true : 주급에 주휴수당 포함 → 주급 ÷ (근로시간 + 주휴시간) */
function hourlyFromWeekly(weekly, weekHours, includesHoliday){
  const paid = includesHoliday ? weekHours + weeklyHolidayHours(weekHours) : weekHours;
  return paid > 0 ? weekly / paid : 0;
}

/* ── 불규칙 근무(알바·시프트) 평균 주 근무시간 ────────────────────
   주마다 근로시간이 다를 때, 주휴수당·최저임금 판단은 보통
   '4주 평균' 또는 '해당 기간 총합'으로 봅니다. (검증 가능한 순수 함수) */
/* 주별 근무시간 배열 → 평균 주 근무시간 (빈 칸은 호출부에서 걸러 넣음) */
function avgWeeklyHours(weeks){
  const vals = weeks.map(Number).filter(v => !isNaN(v));
  if(!vals.length) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}
/* 기간 총 근무시간 ÷ 주 수 → 평균 주 근무시간 */
function avgWeeklyFromTotal(totalHours, weeks){
  return weeks > 0 ? totalHours / weeks : 0;
}
/* 주휴수당 = (1주 소정근로시간 ÷ 40, 최대 1) × 8시간 × 시급 */
function juhyuPay(weekHours, hourly){
  return Math.min(weekHours, 40) / 40 * 8 * hourly;
}

/* ── 연장·야간·휴일근로 수당 (근로기준법 제56조) ─────────────────
   통상시급 × 시간 × 배율. 검증 가능한 순수 함수.
   · 연장근로(1일 8시간·1주 40시간 초과): 1.5배 — 일한 시간분 1.0 + 가산 0.5
   · 휴일근로 8시간 이내 1.5배, 8시간 초과분 2.0배 (제56조 제2항)
     휴일근로는 연장근로 가산을 또 얹지 않는다 (2018-03-20 개정으로 정리)
   · 야간근로(22시~06시): 가산 0.5배만. 그 시간의 기본 임금은 소정근로라면
     월급에, 연장·휴일이라면 위 1.5배에 이미 들어 있다. 그래서 야간 시간은
     연장·휴일 시간과 겹쳐도 따로 입력받아 0.5배를 더한다
   · 상시 5인 미만 사업장(small=true)은 제56조가 적용되지 않는다
     (근로기준법 시행령 별표 1) → 가산 없이 일한 시간분 1.0배, 야간 가산 0
   반환: { ot, holiday, night, total } — 각각 원 단위 반올림, total 은 반올림한 값의 합 */
function overtimePay(hourly, h, small){
  const ot = Number(h.ot) || 0, night = Number(h.night) || 0, hol = Number(h.holiday) || 0;
  const holIn = Math.min(hol, 8), holOver = Math.max(hol - 8, 0);
  const r = small
    ? { ot: hourly * ot, holiday: hourly * hol, night: 0 }
    : { ot: hourly * ot * 1.5, holiday: hourly * (holIn * 1.5 + holOver * 2), night: hourly * night * 0.5 };
  r.ot = Math.round(r.ot); r.holiday = Math.round(r.holiday); r.night = Math.round(r.night);
  r.total = r.ot + r.holiday + r.night;
  return r;
}

/* ── 육아휴직 급여 (고용보험법 시행령 제95조·제95조의3) ─────────────
   월 통상임금 × 지급률, 월별 상한·하한 적용. 검증 가능한 순수 함수.
   · normal(일반, 제95조 제1항): 1~3개월 100%·상한 250만 / 4~6개월 100%·상한 200만
   · sixsix(6+6 부모육아휴직제, 제95조의3 제1항): 생후 18개월 이내 부모 모두 휴직 시
     각자 1~6개월 100%, 상한 250·250·300·350·400·450만
   · single(한부모, 제95조의3 제3항): 1~3개월 100%·상한 300만 / 4~6개월 100%·상한 200만
   · 7개월째부터는 모두 80%·상한 160만. 하한은 모두 월 70만
   2025-01-01 개정(대통령령, 2024-12-24)으로 사후지급금이 없어져 휴직 중 전액 지급.
   ★ 이 값은 연도별 YEAR_DATA 가 아니라 시행령 고정값이다. 시행령이 바뀌면 여기를 고친다.
   1개월 미만 기간의 일할 계산(제95조 제3항)은 다루지 않는다 — 개월 단위만.
   반환: { rows:[{ month, rate, cap, pay, limited }], total }  (원 단위) */
const PARENTAL_CAPS = {                         // 1~6개월째 월 상한(원)
  normal: [2500000, 2500000, 2500000, 2000000, 2000000, 2000000],
  sixsix: [2500000, 2500000, 3000000, 3500000, 4000000, 4500000],
  single: [3000000, 3000000, 3000000, 2000000, 2000000, 2000000]
};
const PARENTAL_LATER = { rate: 0.8, cap: 1600000 };   // 7개월째부터
const PARENTAL_FLOOR = 700000;
function parentalLeavePay(monthlyWage, months, type){
  const caps = PARENTAL_CAPS[type] || PARENTAL_CAPS.normal;
  const rows = [];
  let total = 0;
  for(let m = 1; m <= months; m++){
    const early = m <= 6;
    const rate = early ? 1 : PARENTAL_LATER.rate;
    const cap = early ? caps[m - 1] : PARENTAL_LATER.cap;
    const raw = monthlyWage * rate;
    let pay = Math.min(raw, cap), limited = raw > cap ? '상한' : '';
    if(pay < PARENTAL_FLOOR){ pay = PARENTAL_FLOOR; limited = '하한'; }
    pay = Math.round(pay);
    rows.push({ month: m, rate, cap, pay, limited });
    total += pay;
  }
  return { rows, total };
}

/* ── 실업급여(구직급여) 계산 ─────────────────────────────────────
   상·하한액과 소정급여일수는 2026년 기준(변경 금지). 검증 가능한 순수 함수 */
/* 1일 상·하한액은 YEAR_DATA[연도].uiMax / uiMin 에만 둔다 (사본 금지) */
const BENEFIT_DAYS = { u50:[120,150,180,210,240], o50:[120,180,210,240,270] };
const PERIOD_LABELS = ['1년 미만','1년 이상 ~ 3년 미만','3년 이상 ~ 5년 미만','5년 이상 ~ 10년 미만','10년 이상'];

/* 퇴직 전 3개월 임금 총액 → 1일 평균임금·구직급여(평균임금 60%, 상·하한 적용)
   반환: { avg, daily, capped }
   capped: ''|'상한액 적용'|'하한액 적용'|'상한 미발표 · 하한액 적용'

   ★ 상·하한 역전 방어
   하한액은 최저임금에 연동돼 매년 자동으로 오르지만(최저시급 × 80% × 8시간),
   상한액은 별도 정책 결정이라 발표가 늦다. 그래서 상한액이 미발표라 전년 값을
   빌려온 해에는 **확정 하한액이 빌려온 상한액을 넘어서는 역전**이 생긴다.

     2027년: 하한 68,480원(확정) > 상한 68,100원(2026년 값 차용)

   이때 상한을 그대로 적용하면 법정 하한보다 낮은 금액이 나온다. 상한액이
   하한액보다 낮게 고시되는 일은 없으므로, 빌려온 상한이 하한 아래로 내려가면
   그 상한은 쓰지 않는다. 하한을 바닥으로 삼는 것이 항상 안전한 쪽이다. */
/* 실업급여 상·하한액의 적용 연도 = 이직일(마지막 근무일)이 속한 해.
   고용보험법 제45조: 최저기초일액은 "이직일 당시 적용되던" 최저임금 기준이다 — 신청일이나
   화면의 연도 버튼이 아니다. 2026-12-31 이직자는 2027년에 신청해도 2026년 하한액을 받는다.
   YEAR_DATA 에 없는 해(2025년 이전)는 2026년으로 계산하고 호출 쪽에서 안내한다. */
function uiYearOf(quit){
  return quit.getFullYear() >= 2027 ? 2027 : 2026;
}

function jobseekerDaily(threeMonthWage, year){
  const Y = YEAR_DATA[year] || yearData();          // 지정 연도(이직일 기준) 또는 선택 연도의 상·하한액
  const avg = threeMonthWage / 91;                  // 3개월 ≈ 91일
  let daily = avg * 0.6, capped = '';
  const inverted = Y.uiMin > Y.uiMax;               // 상한 미발표로 인한 역전
  const cap = inverted ? Y.uiMin : Y.uiMax;
  if(daily > cap){
    daily = cap;
    capped = inverted ? '상한 미발표 · 하한액 적용' : '상한액 적용';
  }
  else if(daily < Y.uiMin){ daily = Y.uiMin; capped = '하한액 적용'; }
  return { avg, daily, capped };
}

/* 나이 그룹·가입기간 구간 → 소정급여일수 */
function benefitDays(ageGroup, periodIdx){
  return BENEFIT_DAYS[ageGroup][periodIdx];
}

/* 두 날짜 기준 만 나이 (기준일에 생일이 지났는지 반영) */
function ageAt(birth, base){
  let age = base.getFullYear() - birth.getFullYear();
  const m = base.getMonth() - birth.getMonth();
  if(m < 0 || (m === 0 && base.getDate() < birth.getDate())) age--;
  return age;
}

/* 만 나이 → 나이 그룹 (50세 이상이면 o50) */
function ageGroupOf(age){ return age >= 50 ? 'o50' : 'u50'; }

/* 입사일·퇴사일 → 고용보험 가입기간 구간 인덱스
   구간: [0]1년 미만 [1]1~3년 [2]3~5년 [3]5~10년 [4]10년 이상 (소정급여일수표와 동일) */
/* 고용보험 가입기간 구간 (0: 1년 미만 · 1: 1~3년 · 2: 3~5년 · 3: 5~10년 · 4: 10년 이상)
   quit 은 이직일(마지막 근무일)이다. 가입기간은 입사일부터 이직일까지 양끝을 포함해 센다.
   ★ 예전에는 (quit − hire) ÷ 365.25일 로 판정했는데, 끝날을 빼고 평균 연 길이로 나누다 보니
     2026-01-05 입사 · 2027-01-05 이직(1년 + 1일)이 "1년 미만"으로 나왔다 — 소정급여일수가
     150일이 아니라 120일로 30일 적게 계산되던 버그. 기념일 달력 비교로 바꿨다. */
function coveragePeriodIndex(hire, quit){
  const end = new Date(quit.getFullYear(), quit.getMonth(), quit.getDate() + 1);   // 이직일 다음 날
  const full = n => end >= new Date(hire.getFullYear() + n, hire.getMonth(), hire.getDate());
  if(!full(1))  return 0;
  if(!full(3))  return 1;
  if(!full(5))  return 2;
  if(!full(10)) return 3;
  return 4;
}

/* ── 계산 결과 URL 공유 ── */
/* 계산 실행 시 입력값을 쿼리스트링에 기록: setShareParams({salary:2500000, week:40}) */
function setShareParams(obj){
  const p = new URLSearchParams();
  Object.keys(obj).forEach(k => {
    const v = obj[k];
    if(v !== '' && v !== null && v !== undefined) p.set(k, v);
  });
  history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p.toString() : ''));
}

/* 쿼리스트링 값으로 입력창 채우기 (money 입력은 콤마 포맷, 체크박스는 1/0) */
function fillInput(id, val){
  const el = document.getElementById(id);
  if(!el || val === null || val === '') return;
  if(el.type === 'checkbox'){ el.checked = val === '1'; return; }
  if(el.classList.contains('money')){
    const raw = String(val).replace(/[^0-9]/g,'');
    el.value = raw ? Number(raw).toLocaleString('ko-KR') : '';
    return;
  }
  el.value = val;
}

/* 현재 URL(계산 결과 링크) 복사 */
function copyLink(){
  navigator.clipboard.writeText(location.href)
    .then(()=>alert('결과 링크가 복사되었습니다. 이 주소를 열면 같은 계산 결과가 바로 표시됩니다.'))
    .catch(()=>alert('복사에 실패했습니다. 주소창의 URL을 직접 복사해 주세요.'));
}

/* ── 연도 선택 (계산기 제목 옆, 2026 / 2027 전환) ─────────────────────────────
   메뉴 마크업은 페이지마다 조금씩 다르므로, 로드 시 common.js가
   .yrmenu 내용을 다시 그려 두 개의 선택 버튼과 핸들러를 붙입니다.
   연도 선택 → sessionStorage 저장 → 라벨·안내바 갱신 → 페이지의
   window.onYearChange(year) 호출(있으면)로 정적 문구·재계산 반영. */
function toggleYearMenu(e){
  e.stopPropagation();
  const btn = e.currentTarget;
  const menu = btn.parentElement.querySelector('.yrmenu');
  if(!menu) return;
  const willOpen = menu.hidden;
  /* 헤더·제목 옆 버튼이 함께 있을 수 있으므로, 열기 전에 다른 열린 메뉴는 닫음 */
  document.querySelectorAll('.yrmenu:not([hidden])').forEach(m => {
    if(m === menu) return;
    m.hidden = true;
    const b = m.parentElement.querySelector('button.yr');
    if(b) b.setAttribute('aria-expanded', 'false');
  });
  menu.hidden = !willOpen;
  btn.setAttribute('aria-expanded', String(willOpen));
}
document.addEventListener('click', () => {
  document.querySelectorAll('.yrmenu:not([hidden])').forEach(m => {
    m.hidden = true;
    const btn = m.parentElement.querySelector('button.yr');
    if(btn) btn.setAttribute('aria-expanded', 'false');
  });
});

/* 드롭다운 메뉴를 [2026년][2027년] 두 버튼으로 재구성 */
function buildYearMenu(sel){
  const menu = sel.querySelector('.yrmenu');
  if(!menu) return;
  menu.textContent = '';
  [2026, 2027].forEach(yr => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.year = String(yr);
    const now = new Date().getFullYear();
    b.textContent = yr + '년' + (yr === now ? ' (현재)' : yr > now ? ' (예정)' : '');
    b.addEventListener('click', e => { e.stopPropagation(); applyYear(yr); });
    menu.appendChild(b);
  });
}

/* 라벨·선택표시·상단 안내바를 현재 연도에 맞게 갱신 */
function updateYearUI(){
  const y = getYear();
  document.querySelectorAll('.yrsel').forEach(sel => {
    const btn = sel.querySelector('button.yr');
    if(btn){
      /* 제목 옆 버튼은 .yr-label 스팬 + SVG 화살표 구조 → 라벨 텍스트만 갱신해
         화살표를 보존. 헤더 배지는 스팬이 없어 기존처럼 통째로 갱신(▾ 텍스트) */
      const label = btn.querySelector('.yr-label');
      if(label) label.textContent = y + '년 기준';
      else btn.textContent = y + '년 기준 ▾';
    }
    sel.querySelectorAll('.yrmenu button').forEach(b => {
      b.classList.toggle('on', Number(b.dataset.year) === y);
    });
  });
  /* 2027년 선택 시에만 헤더 아래 안내바 표시 (미발표 항목 안내 겸용) */
  let bar = document.getElementById('year-bar');
  if(y === 2027){
    if(!bar){
      bar = document.createElement('div');
      bar.id = 'year-bar';
      bar.style.cssText = 'background:#FBF1EF;color:#213A5C;font-size:12.5px;line-height:1.55;'
        + 'text-align:center;padding:8px 16px;border-bottom:1px solid #E7D9D6;word-break:keep-all';
      const hdr = document.querySelector('header');
      if(hdr && hdr.parentNode) hdr.parentNode.insertBefore(bar, hdr.nextSibling);
    }
    bar.textContent = '2027년 기준으로 계산 중입니다(2027년 1월 1일 시행). '
      + '최저임금·실업급여 하한액·국민연금 요율(10.0%)·건강보험 요율(7.19% 동결)·장기요양 요율(0.9994%)은 확정치이고, '
      + '고용보험 요율과 소득세율·실업급여 상한액은 '
      + '2027년 미발표로 2026년 값이 적용됩니다.';
    bar.hidden = false;
  } else if(bar){
    bar.hidden = true;
  }
}

/* ── 입력창 예시값(placeholder) 연도 동기화 ─────────────────────────
   최저임금에서 도출되는 예시만 대상. value가 아니라 placeholder 속성만
   바꾸므로 사용자가 입력한 실제 값은 건드리지 않습니다.
   data-minph 값 → 계산식 매핑(아래 MINPH_FORMULAS). 새 파생 예시가 생기면
   여기 한 줄만 추가하면 됩니다.
   · wage    → 최저시급          (10,320 / 10,700)
   · monthly → 최저월급          (2,156,880 / 2,236,300)
   · weekly  → 주휴 포함 주급(주40h) = 최저시급 × 48 (495,360 / 513,600)
   최저임금과 무관한 예시(부양가족·근무시간·연봉 등)에는 이 속성을 붙이지
   않으므로 그대로 유지됩니다. */
const MINPH_FORMULAS = {
  wage:    Y => Y.minWage,
  monthly: Y => Y.minMonthly,
  weekly:  Y => Y.minWage * 48   // 주 40시간(40) + 유급 주휴(8) = 48시간
};
function updatePlaceholders(){
  const Y = yearData();
  Object.keys(MINPH_FORMULAS).forEach(key => {
    const val = fmt(MINPH_FORMULAS[key](Y));
    document.querySelectorAll('input[data-minph="' + key + '"]').forEach(el => { el.placeholder = val; });
  });
  /* 라벨 힌트 연동: <span class="hint" data-minhint="wage">를
     "{연도}년 최저시급 {금액}원"으로 갱신 (예: 주휴수당 계산기의 시급 라벨).
     placeholder와 같은 두 시점(DOMContentLoaded·applyYear)에 함께 실행됩니다. */
  document.querySelectorAll('[data-minhint="wage"]').forEach(el => {
    el.textContent = getYear() + '년 최저시급 ' + fmt(Y.minWage) + '원';
  });
  /* 결과표 라벨의 근로자 부담 요율: <span data-rate="care">0.4724</span> 를
     선택 연도의 ratesData() 값으로 갱신. 라벨을 상수로 두면 금액은 2027년 요율로
     계산되는데 라벨만 2026년 요율을 말하게 된다. */
  const RATE_DIGITS = { pension:2, health:3, care:4, emp:1 };
  document.querySelectorAll('[data-rate]').forEach(el => {
    const k = el.dataset.rate;
    el.textContent = (ratesData()[k] * 100).toFixed(RATE_DIGITS[k]);
  });
}

/* 연도 적용: 저장 → 메뉴 닫기 → UI·예시값 갱신 → 페이지 훅 호출 */
function applyYear(yr){
  setYear(yr);
  document.querySelectorAll('.yrmenu:not([hidden])').forEach(m => {
    m.hidden = true;
    const btn = m.parentElement.querySelector('button.yr');
    if(btn) btn.setAttribute('aria-expanded', 'false');
  });
  updateYearUI();
  updatePlaceholders();
  if(typeof window.onYearChange === 'function') window.onYearChange(getYear());
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.yrsel').forEach(buildYearMenu);
  updateYearUI();
  updatePlaceholders();
  /* 저장된 연도가 2027이면 로드 시점에도 정적 문구를 맞춰 둠(결과 없으면 재계산은 생략) */
  if(typeof window.onYearChange === 'function') window.onYearChange(getYear());
});

/* ── 계산 결과 이미지 저장 ──
   html2canvas는 버튼을 처음 누를 때 동적으로 로드 (초기 로딩에 영향 없음) */
let h2cLoading = null;
function loadHtml2Canvas(){
  if(window.html2canvas) return Promise.resolve();
  if(!h2cLoading){
    h2cLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      s.onload = resolve;
      s.onerror = () => { h2cLoading = null; reject(new Error('html2canvas 로드 실패')); };
      document.head.appendChild(s);
    });
  }
  return h2cLoading;
}

/* ── 가이드 목록: 키워드 모아 보기 + 검색 + 페이지네이션 (guides/index.html에서만 동작) ──
   · 카드는 HTML에 전부 출력돼 있고(JS 없이도 전체 노출), 여기서 화면 표시만 제어
   · 키워드(?kw=실업급여)를 고르면 그 키워드 카드만 모아서 페이지를 나눈다.
     주소에 남으므로 가이드 본문의 키워드 링크·공유 링크로 바로 들어올 수 있다
   · 검색 중에는 페이지네이션을 숨기고, 선택한 키워드 안에서 일치 카드 전부 표시
   · 페이지 상태는 URL 해시(#page=2)로 남겨 뒤로가기가 동작 */
document.addEventListener('DOMContentLoaded', () => {
  const list = document.getElementById('guide-list');
  if(!list) return;
  const input = document.getElementById('guide-search');
  const pager = document.getElementById('guide-pager');
  const empty = document.getElementById('guide-empty');
  const reset = document.getElementById('guide-empty-reset');
  const clearBtn = document.getElementById('guide-search-clear');
  const goBtn = document.getElementById('guide-search-go');
  const kwBar = document.getElementById('guide-kw');
  const kwBtns = kwBar ? [...kwBar.querySelectorAll('button[data-kw]')] : [];
  const cards = [...list.querySelectorAll('.cardlink')];
  const PER = 8;
  let page = 1;
  let kw = '';

  const pool = () => kw ? cards.filter(c => c.dataset.kw === kw) : cards;
  const pageCount = () => Math.max(1, Math.ceil(pool().length / PER));
  const query = () => (input ? input.value.trim().toLowerCase() : '');

  function readState(){
    const k = new URLSearchParams(location.search).get('kw') || '';
    kw = kwBtns.some(b => b.dataset.kw === k) ? k : '';
    const m = location.hash.match(/page=(\d+)/);
    const p = m ? parseInt(m[1], 10) : 1;
    page = Math.min(Math.max(1, p), pageCount());
  }
  function syncKwButtons(){
    kwBtns.forEach(b => {
      const on = b.dataset.kw === kw;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function scrollTop(){
    const anchor = kwBar || (input && input.closest('.guide-search')) || list;
    anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* 검색 모드: 페이저 숨기고, 선택한 키워드 안에서 검색어가 포함된 카드만 표시 */
  function showSearch(q){
    pager.hidden = true;
    const inPool = new Set(pool());
    let matched = 0;
    cards.forEach(c => {
      const hit = inPool.has(c) && c.textContent.toLowerCase().includes(q);
      c.style.display = hit ? '' : 'none';
      if(hit) matched++;
    });
    empty.hidden = matched > 0;
  }

  /* 페이지네이션 모드: 선택한 키워드 카드 중 현재 페이지의 8개만 표시 */
  function showPage(){
    empty.hidden = true;
    const items = pool();
    const pc = pageCount();
    if(page > pc) page = pc;
    const start = (page - 1) * PER;
    const shown = new Set(items.slice(start, start + PER));
    cards.forEach(c => { c.style.display = shown.has(c) ? '' : 'none'; });
    if(pc <= 1){ pager.hidden = true; return; }
    pager.hidden = false;
    buildPager(pc);
  }
  function render(){
    syncKwButtons();
    const q = query();
    if(q) showSearch(q); else showPage();
  }

  function buildPager(pc){
    pager.textContent = '';
    const mk = (label, target, current, disabled) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if(disabled) b.disabled = true;
      if(current){ b.className = 'on'; b.setAttribute('aria-current', 'page'); }
      if(!disabled) b.addEventListener('click', () => goTo(target));
      return b;
    };
    pager.appendChild(mk('« 이전', page - 1, false, page <= 1));
    for(let i = 1; i <= pc; i++) pager.appendChild(mk(String(i), i, i === page, false));
    pager.appendChild(mk('다음 »', page + 1, false, page >= pc));
  }

  function pushUrl(){
    const qs = kw ? '?kw=' + encodeURIComponent(kw) : '';
    history.pushState(null, '', location.pathname + qs + (page > 1 ? '#page=' + page : ''));
  }
  function goTo(p){
    page = Math.min(Math.max(1, p), pageCount());
    pushUrl();
    showPage();
    scrollTop();
  }
  kwBtns.forEach(b => b.addEventListener('click', () => {
    kw = b.dataset.kw;
    page = 1;
    pushUrl();
    render();
  }));

  /* 입력값 유무에 따라 지우기(X) 버튼 표시/숨김 */
  function syncClear(){
    if(clearBtn) clearBtn.hidden = !(input && input.value.length);
  }
  /* 검색어를 비우고 목록으로 복귀 (선택한 키워드는 유지) */
  function clearSearch(focus){
    if(input){ input.value = ''; if(focus) input.focus(); }
    syncClear();
    render();
  }

  if(input){
    input.addEventListener('input', () => { render(); syncClear(); });
    /* 모바일 키보드의 '검색/완료'(Enter)로 키보드 내림 (form이 아니므로 직접 blur) */
    input.addEventListener('keydown', e => {
      if(e.key === 'Enter'){ e.preventDefault(); input.blur(); }
    });
    syncClear();
  }
  if(clearBtn){
    clearBtn.addEventListener('click', () => clearSearch(true));
  }
  if(goBtn){
    /* 검색은 입력 즉시 실시간 반영되므로, 이 버튼은 모바일 키보드 내림 용도 */
    goBtn.addEventListener('click', () => { if(input) input.blur(); });
  }
  if(reset){
    /* 결과 없음 → 검색어와 키워드를 모두 풀고 전체 목록으로 */
    reset.addEventListener('click', () => { kw = ''; page = 1; pushUrl(); clearSearch(true); });
  }
  window.addEventListener('popstate', () => {   // 뒤로/앞으로 가기
    if(input) input.value = '';
    syncClear();
    readState();
    render();
    scrollTop();
  });

  readState();
  render();
  /* 가이드 본문의 키워드 링크로 들어온 경우 목록 위치로 이동 */
  if(kw && kwBar) kwBar.scrollIntoView({ block: 'start' });
});

/* 결과 명세서(.slip)를 2배 해상도 PNG로 저장: saveSlipImage('#res-pay .slip', '월급노트-연차수당.png') */
function saveSlipImage(slipSelector, filename){
  const slip = document.querySelector(slipSelector);
  if(!slip) return;
  loadHtml2Canvas().then(() => {
    // 캡처 직전 출처 워터마크를 붙였다가 캡처 후 제거
    const mark = document.createElement('div');
    mark.textContent = 'walgeupnote.com';
    mark.style.cssText = 'margin-top:10px;text-align:right;font-size:11px;color:#9AA3B0;letter-spacing:.08em';
    slip.appendChild(mark);
    return html2canvas(slip, { scale: 2, backgroundColor: '#FDFDFB' })
      .then(canvas => {
        mark.remove();
        const a = document.createElement('a');
        a.download = filename;
        a.href = canvas.toDataURL('image/png');
        a.click();
      })
      .catch(err => { mark.remove(); throw err; });
  }).catch(() => alert('이미지 저장에 실패했습니다. 화면 캡처를 이용해 주세요.'));
}

/* ── 가로 슬라이드(홈 '자주 찾는 가이드') ─────────────────────────
   - 5초마다 한 장씩 자동으로 넘기고, 끝에 닿으면 처음으로 돌아간다.
   - 마우스를 올리거나, 손가락으로 넘기거나, 버튼을 누르면 그동안 멈춘다
     (직접 보는 중에 카드가 움직이면 읽기 어렵다). 탭이 숨겨져도 멈춘다.
   - 움직임 줄이기 설정(prefers-reduced-motion)이면 자동 넘김을 하지 않는다. */
function initCarousel(root){
  const track = root.querySelector('.gc-track');
  const slides = [...track.children];
  const dots = root.querySelector('.gc-dots');
  if(!slides.length) return;
  const step = () => slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth;
  const maxLeft = () => track.scrollWidth - track.clientWidth;
  const pages = () => Math.max(1, Math.round(maxLeft() / step()) + 1);
  const current = () => Math.round(track.scrollLeft / step());

  function drawDots(){
    if(!dots) return;
    const n = pages();
    if(dots.children.length !== n){
      dots.textContent = '';
      for(let i = 0; i < n; i++) dots.appendChild(document.createElement('i'));
    }
    const c = Math.min(current(), n - 1);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === c));
  }
  function go(dir){
    const atEnd = track.scrollLeft >= maxLeft() - 4;
    const atStart = track.scrollLeft <= 4;
    if(dir > 0 && atEnd) track.scrollTo({ left: 0 });
    else if(dir < 0 && atStart) track.scrollTo({ left: maxLeft() });
    else track.scrollBy({ left: dir * step() });
  }

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = null, holdUntil = 0, hovering = false;
  function tick(){
    if(hovering || document.hidden || Date.now() < holdUntil) return;
    go(1);
  }
  function hold(ms){ holdUntil = Date.now() + (ms || 8000); }
  if(!reduce) timer = setInterval(tick, 5000);

  root.querySelector('.gc-prev').addEventListener('click', () => { hold(); go(-1); });
  root.querySelector('.gc-next').addEventListener('click', () => { hold(); go(1); });
  root.addEventListener('mouseenter', () => { hovering = true; });
  root.addEventListener('mouseleave', () => { hovering = false; });
  root.addEventListener('focusin', () => { hovering = true; });
  root.addEventListener('focusout', () => { hovering = false; });
  track.addEventListener('pointerdown', () => hold(10000));
  track.addEventListener('wheel', () => hold(10000), { passive: true });
  track.addEventListener('keydown', e => {
    if(e.key === 'ArrowRight'){ e.preventDefault(); hold(); go(1); }
    if(e.key === 'ArrowLeft'){ e.preventDefault(); hold(); go(-1); }
  });
  let raf = 0;
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(drawDots); }, { passive: true });
  window.addEventListener('resize', drawDots);
  drawDots();
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.gcarousel').forEach(initCarousel);
});

/* ── 푸터 저작권 연도: 해가 바뀌면 "© 2026–2027"처럼 자동으로 늘린다 (HTML은 2026 고정) ── */
document.addEventListener('DOMContentLoaded', () => {
  const now = new Date().getFullYear();
  if(now <= 2026) return;
  document.querySelectorAll('footer').forEach(f => {
    const w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
    for(let n = w.nextNode(); n; n = w.nextNode()){
      if(n.nodeValue.includes('© 2026')){ n.nodeValue = n.nodeValue.replace('© 2026', '© 2026–' + now); break; }
    }
  });
});

/* ── 입력 범위 검사 (모든 계산기 공통) ────────────────────────────────
   계산 버튼(onclick="calc…")을 누르면, 계산 함수보다 먼저(capture 단계) 같은 카드 안의
   보이는 입력칸을 검사한다. 범위를 벗어나면 계산을 막고 안내만 띄운다.
   - number 칸: HTML 의 min/max 속성 (예: 1일 소정근로시간 1~8, 주 근무시간 1~52)
   - 금액 칸: 시급은 100만 원, 그 밖의 금액은 100억 원까지
   ★ 상한이 없을 때 시급 9,999억 원 같은 값이 그대로 계산돼 "7,991,999,999,992,008원" 같은
     결과가 나왔다. 계산이 틀린 건 아니지만 입력 실수를 그대로 결과로 보여 주는 셈이었다. */
function inputLabel(el){
  const lab = el.id && document.querySelector('label[for="' + el.id + '"]');
  if(!lab) return '입력값';
  const c = lab.cloneNode(true);
  c.querySelectorAll('.hint').forEach(h => h.remove());
  return c.textContent.trim().replace(/\s+/g, ' ');
}
/* 받침에 맞는 조사: josa('시급','이','가') → '시급이', josa('연봉','은','는') → '연봉은' */
function josa(word, withFinal, withoutFinal){
  const hangul = [...word].reverse().find(ch => ch >= '가' && ch <= '힣');
  const hasFinal = hangul ? (hangul.charCodeAt(0) - 0xAC00) % 28 !== 0 : false;
  return word + (hasFinal ? withFinal : withoutFinal);
}
function rangeError(scope){
  const visible = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  for(const el of scope.querySelectorAll('input')){
    if(!visible(el) || el.value === '') continue;
    const name = inputLabel(el);
    if(el.type === 'number'){
      const v = Number(el.value);
      if(Number.isNaN(v)) return name + '에 숫자를 입력해 주세요.';
      const min = el.min !== '' ? Number(el.min) : null, max = el.max !== '' ? Number(el.max) : null;
      if((min !== null && v < min) || (max !== null && v > max)){
        const topic = josa(name, '은', '는');
        if(min !== null && max !== null) return topic + ' ' + min + '~' + max + ' 사이로 입력해 주세요.';
        return min !== null ? topic + ' ' + min + ' 이상으로 입력해 주세요.' : topic + ' ' + max + ' 이하로 입력해 주세요.';
      }
    } else if(el.classList.contains('money')){
      const v = Number(el.value.replace(/[^0-9]/g, '')) || 0;
      const cap = /시급/.test(name) ? 1000000 : 10000000000;
      if(v > cap) return josa(name, '이', '가') + ' 너무 큽니다. ' + fmt(cap) + '원 이하로 입력해 주세요.';
    }
  }
  return '';
}
document.addEventListener('click', e => {
  const btn = e.target.closest && e.target.closest('button[onclick^="calc"]');
  if(!btn) return;
  const msg = rangeError(btn.closest('.card') || document);
  if(msg){ e.stopImmediatePropagation(); e.preventDefault(); alert(msg); }
}, true);
