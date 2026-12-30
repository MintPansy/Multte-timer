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

const header = () => `<header><h1 class="brand-name" lang="ko">${I18n.brandName}</h1><p>${t('tagline')}</p></header>`;

function introView() {
  return header() + `<section class="card stack">
    <button data-act="home">${t('back')}</button>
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

const moreBtn = () => `<button data-act="more">${t('more')}</button>`;
const relaxName = k => t(k.startsWith('avoid:') ? k.slice(6) : 'k_' + k);
function noCourseBox() {
  const d = Planner.diagnose(ctx());
  return `<section class="card notice stack" id="why"><p><b>${t('noCourse')}</b></p>
    <p>${t('why_' + d.why, d)}</p>
    <p>${t(d.options.length ? 'relaxAsk' : 'relaxNone')}</p>
    <div class="chips">${d.options.map(ks => ks.join() === 'interest' ? moreBtn() : `<button data-relax="${ks.join(',')}">${t('relaxBtn', { x: ks.map(relaxName).join(' · ') })}</button>`).join('')}</div></section>`;
}

function stickyCard() {
  const next = S.plan && S.plan.stops[0], left = leaveAt() - now(), st = statusNow();
  return `<section class="card sticky" id="sticky">
    <div class="row"><p>${t('leaveBy')}</p><b class="status ${st}">${t('st_' + st)}</b></div>
    <div class="row"><p class="big">${Planner.hm(leaveAt())}</p>${left > 0 ? `<p><b>${t('minLeft', { n: left })}</b></p>` : ''}</div>
    ${left > 0 ? '' : `<p><b>${t('overdue')}</b></p>`}
    <p>${next ? t('nextStore', { name: nameOf(next.id), time: Planner.hm(next.arrive) }) : t('goBack')}</p>
    ${S.clock === 'live' && next && now() > next.depart ? `<p>${t('late')}</p><button data-act="recalc">${t('recalc')}</button>` : ''}</section>`;
}

const distance = m => m >= 1000 ? (m / 1000).toFixed(1) + 'km' : m + 'm';

// 원도심을 단순하게 그린 예시 지도. 동네 이름만 실제이고 가게와 정류장 위치는 가상이다.
function mapView() {
  const X = p => 30 + p.x * 26, Y = p => 216 - p.y * 24, pt = p => `${X(p)},${Y(p)}`;
  const past = S.visited.map(v => storeOf(v.id)), rest = S.plan ? S.plan.stops.map(s => storeOf(s.id)) : [];
  const line = (pts, cls) => `<polyline class="${cls}" points="${pts.map(pt).join(' ')}"/>`;
  const pin = (s, label, cls) => `<circle class="${cls}" cx="${X(s)}" cy="${Y(s)}" r="13"/><text class="pin" x="${X(s)}" y="${Y(s) + 6}">${label}</text>`;
  const place = (key, x, y, anchor) => `<text class="place" x="${x}" y="${y}" text-anchor="${anchor}">${t(key)}</text>`;
  const label = [t('station'), ...[...past, ...rest].map(s => nameOf(s.id)), t('station')].join(' → ');
  return `<svg class="map" viewBox="0 0 316 236" role="img" aria-label="${label}">
    <rect class="land" width="316" height="236"/><path class="sea" d="M0 0H316V44L270 34L200 30L120 26L60 38L0 34Z"/>
    <path class="stream" d="M262 34Q256 90 266 140T260 236"/>
    ${place('port', 310, 20, 'end')}${place('tapdong', 4, 58, 'start')}${place('gwandeok', 4, 172, 'start')}${place('chilseong', 116, 208, 'middle')}${place('dongmun', 312, 208, 'end')}
    ${line([Data.HOME, ...past], 'past')}${line([pos(), ...rest, Data.HOME], 'rest')}
    <circle class="home" cx="30" cy="216" r="15"/><text class="pin" x="30" y="222">🚏</text>
    ${past.map(s => pin(s, '✓', 'past')).join('')}${rest.map((s, i) => pin(s, i + 1, 'rest')).join('')}</svg>`;
}

// 가게 사이 이동: 도보·버스·택시를 한 줄에서 비교한다.
function legRow(from, to, past) {
  const m = Planner.modes(from, to), fast = Math.min(...['walk', 'bus', 'taxi'].map(k => m[k] ?? Infinity));
  const mode = (k, icon) => m[k] === undefined || past && k !== 'walk' ? '' : `<span class="mode ${m[k] === fast ? 'fast' : ''}">${k === 'walk' ? '' : icon + ' '}${t(k + 'Min', { n: m[k] })}${k === 'walk' ? ` · ${distance(m.meters)}` : ''}</span>`;
  return `<li class="leg ${past ? 'past' : ''}"><span class="dot">🚶</span><div class="modes">${mode('walk')}${mode('bus', '🚌')}${mode('taxi', '🚕')}</div></li>`;
}

// 정류장에서 출발해 가게를 들르고 배로 돌아갈 때까지를 한 번에 보여 준다.
function itinerary(more) {
  const p = S.plan;
  let prev = Data.HOME;
  const leg = (to, past) => { const row = legRow(prev, to, past); prev = to; return row; };
  const done = S.visited.map(v => leg(storeOf(v.id), true) + `<li class="past" data-done="${v.id}"><span class="dot">✓</span><p class="card done"><b>${nameOf(v.id)}</b> ${t('visited')} ${Planner.hm(v.depart)}</p></li>`).join('');
  const rest = p ? p.stops.map((stop, i) => leg(storeOf(stop.id)) + `<li><span class="dot">${i + 1}</span>${storeCard(stop, i)}</li>`).join('') : '';
  const n = Planner.walk(prev, Data.HOME), from = prev === Data.HOME ? t('station') : nameOf(prev.id), end = p ? p.end : now() + n;
  const total = [...S.visited.map(v => storeOf(v.id)), ...(p ? p.stops.map(s => storeOf(s.id)) : []), Data.HOME].reduce(([sum, at], s) => [sum + Planner.walk(at, s), s], [0, Data.HOME])[0];
  return `<section class="card stack"><h2>${t('routeTitle')}</h2>${mapView()}
      <p><b>${t('totalWalk', { n: total, d: distance(Planner.modes({ x: 0, y: 0 }, { x: total, y: 0 }).meters) })}</b></p>
      <p class="muted">${t('routeNote')}</p><p><b>${t('quiet')}</b></p></section>
    <ol class="timeline"><li><span class="dot home">🚏</span><p class="node"><b>${t('station')}</b></p></li>${done}${rest}${more ? `<li><span class="dot home">+</span>${more}</li>` : ''}
      ${leg(Data.HOME)}<li><span class="dot home">🚏</span>${homeCard(n, end, from)}</li>
      <li class="leg"><span class="dot">🚌</span><div class="modes"><span class="mode">${t('shuttleMin', { n: S.travel })}</span></div></li>
      <li><span class="dot home">🚢</span><p class="node"><b>${t('ship', { time: Planner.hm(end + S.travel) })}</b><br>${t('shipNote', { d: Planner.hm(S.deadline) })}</p></li></ol>`;
}

const navBtn = id => `<button data-nav="${id}" aria-expanded="${S.nav === id}">${t('nav')}</button>`;
const navPanel = (id, name, from, n) => S.nav === id ? `<p class="mock" role="status">${t('navMock', { from, name, n })}</p>` : '';

// 직원에게 보여 줄 문장은 화면 언어와 상관없이 한국어다.
const PAY_KO = { alipay: '알리페이로', wechat: '위챗페이로', card: '카드로', cash: '현금으로' };
// 한국어 화면에서는 중국어 번역을 함께 보여 준다.
const trLang = () => I18n.lang === 'ko' ? 'zh' : I18n.lang;
function menuDetails(s) {
  const pay = s.pay.find(p => S.cond.pay.includes(p));
  return `<details><summary>${t('payPrice')}</summary><div class="stack">
    <p>${t('payable', { x: list(s.pay) })}</p>
    ${s.menu.map(m => `<div class="menu"><p><b>${esc(m.name)}</b> ${t('won', { n: m.price.toLocaleString('en-US') })}<br>${m.ok && m[trLang()] ? `<span lang="${I18n.codes[trLang()]}">${esc(m[trLang()])}</span>` : `<span class="muted">${t('zhPending')}</span>`}</p>
      <p class="say" lang="ko">“${esc(m.name)} ${s.cat === 'craft' ? '체험하고 싶어요' : '하나 주세요'}.${pay ? ` ${PAY_KO[pay]} 결제할게요.` : ''}”</p></div>`).join('')}
    <p class="muted">${t('showStaff')}</p></div></details>`;
}

// 실제 사진 대신 쓰는 그림
const THUMB = { cafe: '☕', souvenir: '🎁', snack: '🍡', craft: '🎨', refund: '🧾' };
function storeCard(stop, i) {
  const s = storeOf(stop.id), before = i ? nameOf(S.plan.stops[i - 1].id) : S.visited.length ? nameOf(S.visited.at(-1).id) : t('station');
  return `<section class="card stack store" data-stop="${s.id}">
    <div class="head"><div><h3>${nameOf(s.id)}</h3><p class="muted">${t('near', { x: t(s.area) })}</p></div><span class="thumb ${s.cat}" aria-hidden="true">${THUMB[s.cat]}</span></div>
    <div>${s.pick ? `<span class="tag pick">${t('pick_' + s.pick)}</span>` : ''}${s.menu && Planner.quiet(s, stores()) ? `<span class="tag pick">${t('quietShop')}</span>` : ''}${stop.extra ? `<span class="tag">${t('extra')}</span>` : ''}${s.wait ? `<span class="tag wait">${t('wait')}</span>` : ''}</div>
    <p><b>${Planner.hm(stop.arrive)}–${Planner.hm(stop.depart)}</b> · ${t('stay', { n: s.stay })}</p>
    ${s.note ? `<p class="story">${t('story', { x: esc(s.note[I18n.lang]) })}</p>` : ''}
    <p class="muted">${reason(s, stop.extra)}</p>
    ${s.coupon ? `<p class="coupon">${t('coupon', { x: esc(s.coupon[I18n.lang]) })}</p>` : ''}
    ${s.menu ? menuDetails(s) : `<p class="muted">${t('refundNote')}</p>`}
    <div class="chips two"><button data-visit="${s.id}" aria-label="${nameOf(s.id)} ${t('visited')}">${t('visited')}</button>${navBtn(s.id)}</div>
    ${navPanel(s.id, nameOf(s.id), before, stop.walk)}</section>`;
}

function homeCard(n, time, from) {
  return `<section class="card stack"><div><h3>${t('backStop', { time: Planner.hm(time) })}</h3>
    <p>${t('spareLeft', { n: Math.max(0, leaveAt() - time) })}</p></div>
    <p class="muted">${t('noGuarantee')}</p>${navBtn('home')}${navPanel('home', t('station'), from, n)}</section>`;
}
function resultView() {
  const p = S.plan, stores = storesDone();
  let h = stickyCard() + demoView();
  if (S.notice) h += `<section class="card notice" role="status">${S.notice.map(([k, v]) => `<p>${t(k, typeof v === 'function' ? v() : v)}</p>`).join('')}</section>`;
  if (!stores && (!p || !p.storeCount)) h += noCourseBox();
  else if (!p) h += `<section class="card notice">${t(stores >= Planner.MAX_STORES ? 'allDone' : Planner.diagnose(ctx()).options.length ? 'condDone' : 'noMore')}</section>`;
  const more = (stores || p?.storeCount) && extraStop() ? `<section class="card stack"><p>${t('moreHint')}</p>${moreBtn()}</section>` : '';
  if (p || S.visited.length) h += itinerary(more);
  return h + afterChat() + condView() + `<button data-act="reset">${t('restart')}</button>`;
}

const touristView = () => ({ intro: introView, time: timeView, chat: chatView, result: resultView })[S.step]();
