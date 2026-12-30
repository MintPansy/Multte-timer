/* 사장님 화면 (한국어). 확인을 누르기 전까지는 draft에만 담긴다. */
const M_ERR = {
  errName: '메뉴 이름을 1~30자로 입력해 주세요.',
  err_zh: '중국어(한자)로 40자 안에서 입력하거나 비워 두세요.',
  err_en: '영어로 40자 안에서 입력하거나 비워 두세요.',
  err_ja: '일본어로 40자 안에서 입력하거나 비워 두세요.',
  errPrice: '가격을 1~1,000,000 사이 숫자로 입력해 주세요.',
  errPay: '결제수단을 하나 이상 골라 주세요.'
};
const mErr = k => M.errors[k] ? `<p class="err" id="e-${k}">${M_ERR[M.errors[k]]}</p>` : '';

const isDirty = () => JSON.stringify({ ...M.draft, menu: M.draft.menu.map(m => ({ ...m, price: String(m.price) })) })
  !== JSON.stringify({ ...saved, menu: saved.menu.map(m => ({ ...m, price: String(m.price) })) });
const needsCheck = () => saved.menu.some(m => !m.ok);
const TR_NAME = { zh: ['중국어', 'zh-CN'], en: ['영어', 'en'], ja: ['일본어', 'ja'] };
const merchantStatus = () => M.msg || (isDirty() ? '아직 반영되지 않은 변경이 있어요.'
  : needsCheck() ? '확인하지 않은 번역이 있어요. 맞으면 확인 완료를 눌러 주세요.' : '관광객 화면과 같은 내용이에요.');

function trNote(l, i) {
  const m = M.draft.menu[i], old = saved.menu[i];
  if (!m[l].trim()) return '비워 두면 이 언어로는 번역을 표시하지 않아요.';
  return old.ok && old[l] === m[l] && old.name === m.name ? '확인한 번역이에요.' : '확인 전이라 관광객에게 보이지 않아요.';
}
// 조건 이름은 관광객 화면과 같은 문구를 쓴다. 피할 조건은 '피하기'를 붙인다.
const condName = k => I18n.dict.ko[k] + (QS.find(q => q.key === 'avoid').opts.includes(k) ? ' 피하기' : '');
function reportView() {
  const top = Data.REPORT[0];
  return `<section class="card stack" id="report"><h2>우리 가게 리포트 (최근 7일 · 예시 데이터)</h2>
    <p><b>'${condName(top.cond)}'를 고른 손님에게 ${top.shown}번 추천됐어요.</b></p>
    <table><thead><tr><th scope="col">고른 조건</th><th scope="col">코스에 나온 횟수</th><th scope="col">방문 완료</th></tr></thead>
      <tbody>${Data.REPORT.map(r => `<tr><th scope="row">${condName(r.cond)}</th><td>${r.shown}번</td><td>${r.visited}번</td></tr>`).join('')}</tbody></table>
    <p class="muted">숫자는 모두 예시예요. 한 손님이 조건을 여러 개 고를 수 있어 줄끼리 겹쳐요.</p>
    <p>노출은 방문과 달라요. 다른 가게 순위는 보여주지 않아요.</p></section>`;
}

function merchantView() {
  const d = M.draft;
  const field = (i, key, label, attrs = '') => `<div><label for="m-${key}${i}"><b>${label}</b></label>
    <input id="m-${key}${i}" data-field="${key}" data-i="${i}" value="${esc(d.menu[i][key])}" ${attrs} ${M.errors[key + i] ? `aria-invalid="true" aria-describedby="e-${key}${i}"` : ''}>${mErr(key + i)}</div>`;
  const big = (attr, on, label) => `<button class="wide ${on ? 'on' : ''}" ${attr} aria-pressed="${on}">${on ? '✓ ' : ''}${label}</button>`;
  return `<div lang="ko" class="merchant"><header><h1>${esc(BASE_A.name.ko)} 사장님</h1><p>확인 완료를 누르면 관광객 화면에 반영돼요</p></header>
    <button data-act="home" style="margin-bottom:12px">← 처음 화면</button>
    <section class="card stack"><h2>오늘 영업</h2>${big('data-m="closed"', d.closed, '오늘 휴무')}
      <p class="muted">${d.closed ? '휴무로 표시하고 추천 코스에서 빼요.' : '영업 중으로 표시해요.'}</p></section>
    <section class="card stack" id="ai-note"><h2>✨ AI 메뉴 번역 <span class="tag">준비 중</span></h2>
      <p><b>한국어로 메뉴를 쓰면 AI가 중국어·영어·일본어로 자동 번역해 드려요.</b></p>
      <p>AI가 먼저 번역하고, 어색한 부분은 사장님이 직접 고칠 수 있어요.</p>
      <p>한국어 입력 → AI 번역 → 사장님 수정·확인 → 관광객 화면</p>
      <p class="muted">아직 AI가 연결되지 않아 지금은 번역을 직접 입력해요. 연결한 뒤에도 사장님이 확인한 번역만 보여요.</p></section>
    ${d.menu.map((m, i) => `<section class="card stack"><h2>메뉴 ${i + 1}</h2>
      ${field(i, 'name', '메뉴 이름', 'maxlength="30" autocomplete="off"')}
      ${Object.keys(Merchant.TR).map(l => field(i, l, TR_NAME[l][0] + ' 번역', `lang="${TR_NAME[l][1]}" maxlength="40" autocomplete="off"`) + `<p class="muted" data-note="${l}${i}">${trNote(l, i)}</p>`).join('')}
      ${field(i, 'price', '가격(원)', 'inputmode="numeric" autocomplete="off"')}</section>`).join('')}
    <section class="card stack"><h2>결제수단</h2><div class="grid">${Merchant.PAYS.map(p => big(`data-mpay="${p}"`, d.pay.includes(p), I18n.dict.ko[p])).join('')}</div>${mErr('pay')}</section>
    ${reportView()}
    <button class="wide" data-m="reset">예시 값으로 초기화</button>
    <div class="confirm"><p role="status" id="mstatus">${merchantStatus()}</p><button class="primary wide" data-m="confirm">확인 완료</button></div></div>`;
}
