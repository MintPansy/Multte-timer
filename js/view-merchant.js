/* 사장님 화면 (한국어). 확인을 누르기 전까지는 draft에만 담긴다. */
const M_ERR = {
  errName: '메뉴 이름을 1~30자로 입력해 주세요.',
  errZh: '중국어(한자)로 30자 안에서 입력하거나 비워 두세요.',
  errPrice: '가격을 1~1,000,000 사이 숫자로 입력해 주세요.',
  errPay: '결제수단을 하나 이상 골라 주세요.'
};
const mErr = k => M.errors[k] ? `<p class="err" id="e-${k}">${M_ERR[M.errors[k]]}</p>` : '';

function merchantView() {
  const d = M.draft;
  const field = (i, key, label, attrs = '') => `<div><label for="m-${key}${i}"><b>${label}</b></label>
    <input id="m-${key}${i}" data-field="${key}" data-i="${i}" value="${esc(d.menu[i][key])}" ${attrs} ${M.errors[key + i] ? `aria-invalid="true" aria-describedby="e-${key}${i}"` : ''}>${mErr(key + i)}</div>`;
  return `<div lang="ko"><header><h1>카페 A 사장님</h1><p>저장하면 관광객 화면에 반영돼요</p></header>
    <section class="card"><button data-m="closed" aria-pressed="${d.closed}" class="${d.closed ? 'on' : ''}">오늘 휴무${d.closed ? ' ✓' : ''}</button></section>
    ${d.menu.map((m, i) => `<section class="card stack">${field(i, 'price', esc(m.name) + ' 가격(원)', 'inputmode="numeric" autocomplete="off"')}</section>`).join('')}
    <p role="status" id="mstatus">${M.msg}</p>
    <button class="primary" data-m="confirm">저장</button>
    <button data-m="reset" style="margin-top:12px">예시 값으로 초기화</button></div>`;
}
