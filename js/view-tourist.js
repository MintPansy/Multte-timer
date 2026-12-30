/* 관광객 화면. 상태를 받아 HTML 문자열을 돌려준다. */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { t } = I18n;
const nameOf = id => esc(storeOf(id).name[I18n.lang]);
const list = keys => keys.map(k => t(k)).join(' · ');

const QS = [
  { key: 'interest', opts: ['cafe', 'souvenir', 'snack', 'craft'] },
  { key: 'pay', opts: ['alipay', 'wechat', 'card', 'cash'] },
  { key: 'avoid', opts: ['seafood', 'spicy', 'longwalk', 'crowd'] },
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
  if (S.deadline === null) return `<p class="err" role="alert">${t('badTime')}</p>`;
  const n = Planner.usable(S.deadline, now(), S.travel);
  return `<p>${t('usable')}</p><p class="big">${t('min', { n: Math.max(0, n) })}</p>
    <p class="muted">${t('usableHow', { d: Planner.hm(S.deadline), n: Planner.hm(now()), t: S.travel })}</p>
    ${n < 60 ? `<p role="alert"><b>${t(S.deadline <= now() ? 'past' : 'tooShort')}</b></p>` : ''}
    ${n >= 60 || S.answered ? `<button class="primary" data-act="chat">${t(S.answered ? 'toCourse' : 'next')}</button>` : ''}`;
}
const toggle = (attr, on, label) => `<button ${attr} aria-pressed="${on}" class="${on ? 'on' : ''}">${label}</button>`;
function timeView() {
  return header() + `<section class="card stack">
    <button data-act="intro">${t('back')}</button>
    <div><label for="dl"><b>${t('deadline')}</b></label><input id="dl" type="time" value="${S.deadline === null ? '' : Planner.hm(S.deadline)}"><p class="muted">${t('deadlineHint')}</p></div>
    <p><b>${t('travel')}</b></p>
    <div class="chips">${[10, 20, 30, 40, 60].map(n => toggle(`data-travel="${n}"`, S.travel === n, t('min', { n }))).join('')}</div>
    ${S.visited.length ? '' : `<p><b>${t('clock')}</b></p>
    <div class="chips">${toggle('data-clock="demo"', S.clock === 'demo', t('clockDemo'))}${toggle('data-clock="live"', S.clock === 'live', t('clockLive'))}</div>`}
    <div id="usable" class="stack">${usableBox()}</div></section>`;
}

function questionView({ key, opts }, editing) {
  const on = o => key === 'refund' ? !!editing && S.cond.refund === (o === 'yes') : S.cond[key].includes(o);
  const all = key === 'refund' ? opts : [...new Set([...opts, ...S.cond[key]])];
  return `<p class="bot">${t('q_' + key)}</p>
    <div class="chips">${all.map(o => toggle(`data-opt="${o}" data-q="${key}"`, on(o), t(o))).join('')}</div>
    ${key === 'refund' ? '' : `<button class="primary gap" data-act="${editing ? 'edited' : 'next'}">${t(editing ? 'done' : 'next')}</button>`}`;
}
// 답한 질문은 하나씩 바꿀 수 있고, 바꾸는 동안에는 다음 질문을 숨긴다.
function chatView() {
  return header() + `<button data-act="time">${t('back')}</button>
    <p class="bot">${t('chatHello', { n: Planner.usable(S.deadline, now(), S.travel) })}</p>
    ${QS.slice(0, S.q).map(q => S.edit === q.key ? questionView(q, true)
      : `<p class="bot">${t('q_' + q.key)}</p><div class="answer"><p class="me">${answerOf(q.key)}</p>${changeBtn(q.key, `data-edit="${q.key}"`)}</div>`).join('')}
    ${S.edit ? '' : S.q < QS.length ? questionView(QS[S.q]) : `<button class="primary gap" data-act="edited">${t('toCourse')}</button>`}`;
}
const changeBtn = (key, attr) => `<button ${attr} aria-label="${t('c_' + key)} ${t('change')}">${t('change')}</button>`;

function condView() {
  const row = (key, value, attr) => `<div class="row"><p><b>${t('c_' + key)}</b><br>${value}</p>${changeBtn(key, attr)}</div>`;
  return `<section class="card stack" id="cond"><h2>${t('myCond')}</h2>
    ${row('time', t('timeSum', { d: Planner.hm(S.deadline), t: S.travel }) + (S.cond.early ? t('earlySum', { n: S.cond.early }) : ''), 'data-act="time"')}
    ${QS.map(q => row(q.key, answerOf(q.key), `data-edit="${q.key}"`)).join('')}</section>`;
}

// 대화는 문구 키로 저장해 언어를 바꾸면 함께 바뀐다.
const say = m => m.raw !== undefined ? esc(m.raw) : t(m.key, m.vars ? m.vars() : {});
function afterChat() {
  return `<section id="chat"><h2>${t('chatTitle')}</h2>
    <div role="log"><p class="bot">${t('chatOpen')}</p>${S.log.map(m => `<p class="${m.me ? 'me' : 'bot'}">${say(m)}</p>`).join('')}</div>
    <div class="chips">${['lesswalk', 'cafe', 'crowd', 'early', 'other'].map(k => `<button data-quick="${k}">${t('qr_' + k)}</button>`).join('')}</div>
    <form id="ask" class="row gap"><input id="msg" maxlength="100" autocomplete="off" enterkeyhint="send" aria-label="${t('inputLabel')}" placeholder="${t('inputLabel')}"><button>${t('send')}</button></form></section>`;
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
  return `<section class="card sticky" id="sticky"><p>${t('leaveBy')}</p><p class="big">${Planner.hm(leaveAt())}</p>
    <p>${next ? t('nextStore', { name: nameOf(next.id), time: Planner.hm(next.arrive) }) : t('goBack')}</p>
    <p><b>${t('st_' + statusNow())}</b></p>${S.clock === 'live' && next && now() > next.depart ? `<p>${t('late')}</p><button data-act="recalc">${t('recalc')}</button>` : ''}</section>`;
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
const visitedCards = () => S.visited.map(v => `<section class="card done" data-done="${v.id}">✓ <b>${nameOf(v.id)}</b> ${t('visited')} ${Planner.hm(v.depart)}</section>`).join('');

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
  return h + afterChat() + condView() + `<button data-act="reset">${t('restart')}</button>`;
}

const touristView = () => ({ intro: introView, time: timeView, chat: chatView, result: resultView })[S.step]();
