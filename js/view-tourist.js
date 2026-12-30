/* 관광객 화면. 상태를 받아 HTML 문자열을 돌려준다. */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { t } = I18n;
const nameOf = id => esc(storeOf(id).name[I18n.lang]);
const list = keys => keys.map(k => t(k)).join(' · ');

const QS = [
  { key: 'interest', opts: ['cafe', 'souvenir', 'snack', 'craft'] },
  { key: 'pay', opts: ['alipay', 'wechat', 'card', 'cash'] },
  { key: 'avoid', opts: ['seafood', 'spicy', 'longwalk'] },
  { key: 'refund', opts: ['yes', 'no'] }
];
const answerOf = key => key === 'refund' ? t(S.cond.refund ? 'yes' : 'no') : list(S.cond[key]) || t('none');

const header = () => `<header><h1>${t('title')}</h1><p>${t('tagline')}</p></header>`;

function introView() {
  return header() + `<section class="card stack">
    ${[1, 2, 3].map(i => `<p><b>${t('intro' + i)}</b><br>${t(`intro${i}d`)}</p>`).join('')}
    <button class="primary" data-act="time">${t('start')}</button></section>`;
}

function usableBox() {
  const n = Planner.usable(S.deadline, now(), S.travel);
  return `<p>${t('usable')}</p><p class="big">${t('min', { n: Math.max(0, n) })}</p>
    ${n < 60 ? `<p role="alert"><b>${t('tooShort')}</b></p>` : `<button class="primary" data-act="chat">${t('next')}</button>`}`;
}
function timeView() {
  return header() + `<section class="card stack">
    <button data-act="intro">${t('back')}</button>
    <p><label for="dl"><b>${t('deadline')}</b></label><input id="dl" type="time" value="${Planner.hm(S.deadline)}"></p>
    <p><b>${t('travel')}</b></p>
    <div class="chips">${[10, 20, 30, 40].map(n => `<button data-travel="${n}" aria-pressed="${S.travel === n}" class="${S.travel === n ? 'on' : ''}">${t('min', { n })}</button>`).join('')}</div>
    <div id="usable" class="stack">${usableBox()}</div></section>`;
}

function questionView({ key, opts }) {
  const on = o => key === 'refund' ? false : S.cond[key].includes(o);
  return `<p class="bot">${t('q_' + key)}</p>
    <div class="chips">${opts.map(o => `<button data-opt="${o}" data-q="${key}" aria-pressed="${on(o)}" class="${on(o) ? 'on' : ''}">${t(o)}</button>`).join('')}</div>
    ${key === 'refund' ? '' : `<button class="primary" data-act="next" style="margin-top:12px">${t('next')}</button>`}`;
}
function chatView() {
  return header() + `<button data-act="time">${t('back')}</button>
    <p class="bot">${t('chatHello', { n: Planner.usable(S.deadline, now(), S.travel) })}</p>
    ${QS.slice(0, S.q).map(q => `<p class="bot">${t('q_' + q.key)}</p><p class="me">${answerOf(q.key)}</p>`).join('')}
    ${questionView(QS[S.q])}`;
}

function reason(s, extra) {
  if (s.id === 'r') return t('r_refund');
  const r = [];
  if (S.cond.interest.includes(s.cat)) r.push(t('r_interest', { x: t(s.cat) }));
  const p = s.pay.filter(x => S.cond.pay.includes(x));
  if (p.length) r.push(t('r_pay', { x: list(p) }));
  if (extra || !r.length) r.unshift(t('r_time'));
  return r.join(' · ');
}

const relaxName = k => t(k.startsWith('avoid:') ? k.slice(6) : 'k_' + k);
function noCourseBox() {
  const d = Planner.diagnose(ctx());
  return `<section class="card notice stack" id="why"><p><b>${t('noCourse')}</b></p>
    <p>${t('why_' + d.why, d)}</p>
    <p>${t(d.options.length ? 'relaxAsk' : 'relaxNone')}</p>
    <div class="chips">${d.options.map(ks => `<button data-relax="${ks.join(',')}">${t('relaxBtn', { x: ks.map(relaxName).join(' · ') })}</button>`).join('')}</div></section>`;
}

function stickyCard() {
  const next = S.plan && S.plan.stops[0];
  return `<section class="card sticky"><p>${t('leaveBy')}</p><p class="big">${Planner.hm(leaveAt())}</p>
    <p>${next ? t('nextStore', { name: nameOf(next.id), time: Planner.hm(next.arrive) }) : t('goBack')}</p>
    <p><b>${t('st_' + statusNow())}</b></p></section>`;
}

function storeCard(stop, i) {
  const s = storeOf(stop.id);
  return `<section class="card stack" data-stop="${s.id}">
    <p class="muted">${t('walkMin', { n: stop.walk })}</p>
    <p><b>${i + 1}. ${nameOf(s.id)}</b> ${stop.extra ? `<span class="tag">${t('extra')}</span>` : ''}<br>${Planner.hm(stop.arrive)}–${Planner.hm(stop.depart)}</p>
    <p class="muted">${reason(s, stop.extra)}</p>
    ${s.menu ? `<details><summary>${t('payPrice')}</summary><p>${list(s.pay)}</p>${s.menu.map(m => `<p>${esc(m.name)}${m.ok ? ` (${esc(m.zh)})` : ''} ${t('won', { n: m.price.toLocaleString() })}</p>`).join('')}</details>` : ''}
    <button data-visit="${s.id}">${t('visited')}</button></section>`;
}
const visitedCards = () => S.visited.map(v => `<section class="card done" data-done="${v.id}">✓ <b>${nameOf(v.id)}</b> ${t('visited')}<br>${Planner.hm(v.arrive)}–${Planner.hm(v.depart)}</section>`).join('');

function resultView() {
  const p = S.plan, stores = S.visited.filter(v => v.id !== 'r').length;
  let h = stickyCard();
  if (S.notice) h += `<section class="card notice" role="status">${S.notice.map(([k, v]) => `<p>${t(k, typeof v === 'function' ? v() : v)}</p>`).join('')}</section>`;
  if (!stores && (!p || !p.storeCount)) h += noCourseBox();
  else if (!p) h += `<section class="card notice">${t(stores >= Planner.MAX_STORES ? 'allDone' : 'noMore')}</section>`;
  else if (S.cond.interest.length && !p.hits && p.storeCount && !S.visited.some(v => S.cond.interest.includes(storeOf(v.id).cat))) h += `<section class="card notice">${t('onlyExtra')}</section>`;
  h += visitedCards();
  if (p) h += p.stops.map(storeCard).join('') + `<section class="card"><p class="muted">${t('walkMin', { n: p.back })}</p>
    <p><b>${t('backStop', { time: Planner.hm(p.end) })}</b><br>${t('spareLeft', { n: leaveAt() - p.end })}</p>
    <p class="muted">${t('quiet')} ${t('noGuarantee')}</p></section>`;
  return h + `<div class="chips"><button data-act="redo">${t('redo')}</button><button data-act="reset">${t('restart')}</button></div>`;
}

const touristView = () => ({ intro: introView, time: timeView, chat: chatView, result: resultView })[S.step]();
