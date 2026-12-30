/* 상태와 이벤트. */
const DEMO_NOW = 13 * 60;
const storage = () => window.localStorage;
const BASE_A = Data.STORES[0];

const fresh = () => ({
  step: 'intro', deadline: 17 * 60, travel: 20, clock: 'demo', shift: 0, delay: 0, base: undefined,
  q: 0, edit: null, answered: false,
  cond: Planner.emptyCond(), visited: [], plan: null, shown: [], notice: null, nav: null, log: []
});
let S = fresh(), tab = 'W';   // W 시작 화면, T 관광객, M 사장님

// --- 가게 정보 ---
let saved = Merchant.load(storage, BASE_A);
const newDraft = () => ({ draft: Merchant.pick(saved), errors: {}, msg: '' });
let M = newDraft();
const stores = () => Data.STORES.map(s => s.id === BASE_A.id ? { ...s, ...saved } : s);
const storeOf = id => id === Data.REFUND.id ? Data.REFUND : stores().find(s => s.id === id);

// --- 시간과 코스 ---
// 실제 시각은 휴대폰 시간대와 상관없이 한국 시각을 쓴다.
const seoulNow = () => {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = type => Number(p.find(x => x.type === type).value);
  return get('hour') * 60 + get('minute');
};
const now = () => (S.clock === 'live' ? seoulNow() : DEMO_NOW) + S.shift + S.delay;
const pos = () => S.visited.length ? storeOf(S.visited[S.visited.length - 1].id) : Data.HOME;
const leaveAt = () => Planner.leaveAt(S.deadline, S.travel, S.cond);
const planned = () => S.plan ? S.plan.stops.map(s => s.id) : [];
const ctx = (more = {}) => ({ now: now(), pos: pos(), leaveAt: leaveAt(), stores: stores(), visited: S.visited.map(v => v.id), cond: S.cond, ...more });
const storesDone = () => S.visited.filter(v => v.id !== Data.REFUND.id).length;
function statusNow() {
  // 코스를 다 돌지 않았는데 시간이 모자라 갈 곳이 없으면 바로 복귀.
  if (!S.plan && storesDone() < Planner.MAX_STORES && !Planner.diagnose(ctx()).options.length) return 'return';
  return Planner.status({ now: now(), leaveAt: leaveAt(), pos: pos(), next: S.plan && storeOf(S.plan.stops[0].id) });
}

// 남은 코스만 다시 짠다. keep이면 지금 코스에 있던 가게를 우선한다. 빠진 가게 id를 돌려준다.
function replan(keep) {
  const before = planned();
  S.shown = []; S.base = undefined;
  S.plan = Planner.plan(ctx({ prefer: keep ? before : [] }));
  const after = planned();
  return before.filter(id => !after.includes(id) && !S.visited.some(v => v.id === id));
}
const droppedNote = ids => ids.map(id => {
  const { why, over } = Planner.whyDropped(ctx(), id, planned());
  return ['dropped', () => ({ x: nameOf(id), why: t('drop_' + why, { n: over }) })];
});
const extraStop = () => Planner.addOne(ctx(), planned());

function visit(id) {
  const s = storeOf(id);
  // 방문하면 그때까지의 지연은 지나간 시간이 된다. 다음 지연은 0부터 새로 쓴다.
  S.shift += S.delay; S.delay = 0;
  // 시연 시각은 그 가게를 다녀온 만큼 앞으로 간다. 실제 시각은 그대로 쓴다.
  if (S.clock === 'demo') S.shift += Planner.walk(pos(), s) + s.stay;
  S.visited.push({ id, depart: now() });
  if (s.cat === S.cond.must) S.cond.must = null;
  S.notice = null;
  replan(true);
}
/* 지연은 '모두 몇 분'으로 다룬다. 다시 쓰면 더하지 않고, 지연 전 코스(S.base)에서 새로 계산한다.
   0이면 지연 전 코스로 돌아간다. */
function setDelay(n) {
  let base = S.delay ? S.base : S.plan;
  if (base === undefined) {   // 지연 중에 조건이 바뀌었으면 지연이 없는 코스를 다시 구한다.
    S.delay = 0;
    base = Planner.plan(ctx({ prefer: planned() }));
  }
  S.delay = n; S.plan = base;
  const gone = n || S.clock === 'live' ? replan(true) : [];
  S.base = base;
  S.notice = [n ? ['delayed', { n }] : ['delayOff'], ...droppedNote(gone)];
}
function showResult(note) {
  S.answered = true; S.edit = null; S.step = 'result';
  S.notice = note ? [[note]] : null;
  replan(false);
}

// --- 조건 선택 ---
const without = (l, x) => l.filter(y => y !== x);
function choose(key, opt) {
  if (key === 'refund') {
    S.cond.refund = opt === 'yes';
    const answered = S.answered;
    S.edit = null;
    if (S.q < QS.length - 1) return;
    S.q = QS.length;
    return showResult(answered ? 'changed' : null);
  }
  const l = S.cond[key];
  S.cond[key] = l.includes(opt) ? without(l, opt) : [...l, opt];
  if (key === 'interest') { S.cond.must = null; S.cond.extra = []; S.cond.avoid = without(S.cond.avoid, opt); }
  if (opt === 'longwalk') S.cond.maxWalk = Planner.MAX_WALK;
}

// --- 코스가 나온 뒤의 대화 ---
const bot = (key, vars) => S.log.push({ key, vars });
const catStop = cat => S.plan && S.plan.stops.find(s => storeOf(s.id).cat === cat);
// 바꾼 조건으로 짜 본다. ok(plan)이 거짓이면 아무것도 바꾸지 않는다.
function tryCond(cond, ok = () => true) {
  const p = Planner.plan(ctx({ prefer: planned(), cond, leaveAt: Planner.leaveAt(S.deadline, S.travel, cond) }));
  if (!ok(p)) return false;
  S.cond = cond; S.plan = p; S.shown = []; S.base = undefined; S.notice = null;
  return true;
}
const intents = {
  lesswalk() {
    if (!S.plan?.storeCount) return bot('a_noPlan');
    const from = S.plan.walking;
    const cond = { ...S.cond, avoid: [...without(S.cond.avoid, 'longwalk'), 'longwalk'], maxWalk: from - 1 };
    if (!tryCond(cond, p => p?.storeCount)) return bot('a_walkMin', () => ({ n: from }));
    const to = S.plan.walking;
    bot('a_walk', () => ({ from, to }));
  },
  add(cat) {
    if (cat === 'refund') {
      if (S.visited.some(v => v.id === Data.REFUND.id)) return bot('a_refundDone');
      tryCond({ ...S.cond, refund: true });
      return bot('a_refundOn');
    }
    const had = catStop(cat);
    if (had) return bot('a_has', () => ({ x: t(cat), name: nameOf(had.id) }));
    const { interest, avoid } = S.cond;
    const cond = { ...S.cond, must: cat, avoid: without(avoid, cat), interest: interest.length ? [...without(interest, cat), cat] : [] };
    if (!tryCond(cond, p => p?.stops.some(s => storeOf(s.id).cat === cat))) return bot('a_cantAdd', () => ({ x: t(cat) }));
    const { id } = catStop(cat);
    bot('a_added', () => ({ name: nameOf(id) }));
  },
  remove(cat) {
    const { interest, avoid, must } = S.cond;
    // 마지막 관심사를 빼도 비우지 않는다. 비우면 고르지 않은 종류가 자동으로 들어온다.
    const left = without(interest, cat);
    tryCond(cat === 'refund' ? { ...S.cond, refund: false }
      : { ...S.cond, must: must === cat ? null : must, interest: left.length ? left : interest, avoid: [...without(avoid, cat), cat] });
    bot('a_removed', () => ({ x: t(cat) }));
  },
  avoid(what) {
    if (S.cond.avoid.includes(what)) return bot('a_already', () => ({ x: t(what) }));
    tryCond({ ...S.cond, avoid: [...S.cond.avoid, what] });
    bot('a_avoid', () => ({ x: t(what) }));
  },
  early() {
    const old = S.cond.early;
    if (old >= 90) return bot('a_earlyMax', () => ({ n: old }));
    tryCond({ ...S.cond, early: old + 30 });
    const time = Planner.hm(leaveAt());
    bot('a_early', () => ({ n: old + 30, time }));
  },
  other() {
    if (!S.plan?.storeCount) return bot('a_noPlan');
    const shown = [...S.shown, S.plan.key];
    const p = Planner.plan(ctx({ exclude: shown }));
    S.notice = null;
    if (p?.storeCount && (p.hits || !S.plan.hits)) { S.plan = p; S.shown = shown; S.base = undefined; bot('a_other'); }
    else { replan(false); bot('a_otherNone'); }
  }
};
function handle(found) {
  if (!found.length) return bot('a_unknown');
  for (const i of found) ['crowd', 'spicy', 'seafood'].includes(i.type) ? intents.avoid(i.type) : intents[i.type](i.cat);
  const ids = planned();
  if (ids.length) bot('a_course', () => ({ x: ids.map(nameOf).join(' → ') }));
  if (!S.plan?.storeCount && !S.visited.length) bot('a_none');
}
const QUICK = { lesswalk: { type: 'lesswalk' }, cafe: { type: 'add', cat: 'cafe' }, crowd: { type: 'crowd' }, early: { type: 'early' }, other: { type: 'other' } };

// --- 화면 ---
const LANG_KEY = 'multte.lang';
try { I18n.lang = localStorage.getItem(LANG_KEY); } catch { /* 저장소가 막혀 있으면 한국어로 시작 */ }
function setLang(v) {
  I18n.lang = v;
  try { localStorage.setItem(LANG_KEY, v); } catch { /* 이번 화면에서만 적용 */ }
}
const langBar = () => `<div class="lang" role="group" aria-label="언어 / 语言 / Language / 言語">
  ${[['ko', 'ko', '한국어'], ['zh', 'zh-CN', '简体中文'], ['en', 'en', 'English'], ['ja', 'ja', '日本語']].map(([v, code, label]) => toggle(`data-lang="${v}" lang="${code}"`, I18n.lang === v, label)).join('')}</div>`;
const $ = s => document.querySelector(s);
// 시연 설정: 늦은 시간을 숫자로 쓰면 바로 반영한다.
const demo = { open: false };
const MAX_DELAY = 300;
const parseDelay = v => { const s = v.trim(); return s === '' ? 0 : /^\d{1,3}$/.test(s) && +s <= MAX_DELAY ? +s : null; };
const demoView = () => `<section class="card stack demo-tool" id="demo-tool">
  <button data-act="demo" aria-expanded="${demo.open}">${t('delaySet')} ${demo.open ? '▴' : '▾'}</button>
  ${demo.open ? `<p><label for="late"><b>${t('demoAsk')}</b></label></p>
    <div class="row"><input id="late" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="${t('demoEx')}" value="${S.delay || ''}" aria-describedby="late-note"><button data-late="130">${t('delayEx', { n: 130 })}</button></div>
    <p id="late-note" class="muted" role="status">${t('demoNote')}</p>` : ''}</section>`;
// 입력 중인 칸의 초점과 키보드를 지키려고 시연 도구는 두고 그 앞뒤만 다시 그린다.
function renderAroundTool() {
  const tool = $('#demo-tool'), next = document.createElement('div');
  next.innerHTML = touristView() + langBar();
  const nodes = [...next.children], at = nodes.findIndex(n => n.id === 'demo-tool');
  [...tool.parentElement.children].forEach(n => { if (n !== tool) n.remove(); });
  tool.before(...nodes.slice(0, at));
  tool.after(...nodes.slice(at + 1));
}
function render() {
  document.documentElement.lang = I18n.code;
  document.title = t('title');
  document.body.classList.toggle('start', tab === 'W');
  $('#hero').innerHTML = heroView();
  $('#demo').innerHTML = tab === 'W' ? '' : `<p class="muted">${t(S.clock === 'live' ? 'sampleLive' : 'sample')}</p>`;
  $('#app').innerHTML = tab === 'W' ? welcomeView() : tab === 'T' ? touristView() + langBar() : merchantView();
}
const showLastMessage = () => $('[role=log]').lastElementChild.scrollIntoView({ block: 'center' });

const acts = {
  intro() { S.step = 'intro'; },
  time() { S.step = 'time'; },
  chat() { if (S.answered) showResult('changed'); else S.step = 'chat'; },
  next() { S.q++; },
  edited() { S.edit = null; if (S.answered) showResult('changed'); },
  recalc() { S.notice = [['recalced'], ...droppedNote(replan(true))]; },
  home() { tab = 'W'; M.msg = ''; },
  reset() { S = fresh(); tab = 'W'; demo.open = false; },
  demo() { demo.open = !demo.open; },
  more() {
    const add = extraStop();
    if (!add) return;
    S.cond = add.cond;
    replan(true);
    S.notice = [['moreAdded', () => ({ name: nameOf(add.id) })]];
  }
};

const merchantActs = {
  closed() { M.draft.closed = !M.draft.closed; M.msg = ''; },
  confirm() {
    const { errors, value } = Merchant.validate(M.draft);
    M.errors = errors;
    if (!value) { M.msg = '저장하지 않았어요. 빨간 항목을 고쳐 주세요.'; return; }
    saved = value;
    const ok = Merchant.save(storage, value);
    M = newDraft();
    M.msg = ok ? '확인 완료! 관광객 화면에 반영했어요.' : '반영했지만 이 브라우저에 저장하지 못했어요. 새로고침하면 사라져요.';
    storesChanged();
  },
  reset() {
    if (!confirm('바꾼 내용을 모두 지우고 예시 값으로 되돌릴까요?')) return;
    const ok = Merchant.clear(storage);
    saved = Merchant.pick(BASE_A);
    M = newDraft();
    M.msg = ok ? '예시 값으로 되돌렸어요.' : '되돌렸지만 저장된 내용을 지우지 못했어요.';
    storesChanged();
  }
};
function storesChanged() {
  if (!S.answered) return;
  const note = droppedNote(replan(true));
  S.notice = note.length ? note : null;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset, before = S.step + tab;
  if (d.tab) { tab = d.tab; M.msg = ''; }
  else if (d.lang) setLang(d.lang);
  else if (d.late) setDelay(+d.late);
  else if (d.travel) S.travel = +d.travel;
  else if (d.clock) S.clock = d.clock;
  else if (d.opt) choose(d.q, d.opt);
  else if (d.edit) { S.edit = d.edit; S.step = 'chat'; }
  else if (d.quick) { S.log.push({ me: true, key: 'qr_' + d.quick }); handle([QUICK[d.quick]]); }
  else if (d.nav) S.nav = S.nav === d.nav ? null : d.nav;
  else if (d.visit) visit(d.visit);
  else if (d.relax) { S.cond = d.relax.split(',').reduce(Planner.relax, S.cond); S.notice = [['changed']]; replan(true); }
  else if (d.mpay) { const { pay } = M.draft; M.draft.pay = Merchant.PAYS.filter(p => (p === d.mpay) !== pay.includes(p)); M.msg = ''; }
  else if (d.m) merchantActs[d.m]();
  else if (d.act) acts[d.act]();
  else return;
  render();
  if (d.late) return $('[data-late]').focus();
  if (d.act === 'demo') return ($('#late') || $('[data-act=demo]')).focus();
  if (d.lang) return $(`[data-lang=${d.lang}]`).focus();
  if (d.quick) return showLastMessage();
  if (d.edit) return $(`[data-q=${d.edit}]`).scrollIntoView({ block: 'center' });
  if (d.mpay || d.m === 'closed') $(d.mpay ? `[data-mpay=${d.mpay}]` : '[data-m=closed]').focus();
  if (d.m === 'confirm') $('[aria-invalid=true]')?.focus();
  if (before !== S.step + tab || ['recalc', 'more'].includes(d.act) || d.visit || d.relax) scrollTo(0, 0);
  if (S.step === 'chat' && tab === 'T' && !S.edit && !d.opt) scrollTo(0, document.body.scrollHeight);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'dl') {
    S.deadline = Planner.toMin(el.value);
    $('#usable').innerHTML = usableBox();
  }
  if (el.id === 'late') {
    const n = parseDelay(el.value), note = $('#late-note');
    el.setAttribute('aria-invalid', n === null);
    note.className = n === null ? 'err' : 'muted';
    note.textContent = t(n === null ? 'demoBad' : 'demoNote', { n: MAX_DELAY });
    if (n === null || n === S.delay) return;
    setDelay(n);
    renderAroundTool();
  }
  if (el.dataset.field) M.draft.menu[+el.dataset.i][el.dataset.field] = el.value;
  if (el.dataset.field) { M.msg = ''; $('#mstatus').textContent = merchantStatus(); document.querySelectorAll(`[data-note$="${el.dataset.i}"]`).forEach(n => { n.textContent = trNote(n.dataset.note.slice(0, 2), +el.dataset.i); }); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const raw = $('#msg').value.trim();
  if (!raw) return;
  S.log.push({ me: true, raw });
  handle(Chat.parse(raw));
  render();
  showLastMessage();
});
// 다른 탭에서 사장님이 바꾼 내용도 반영한다.
window.addEventListener('storage', e => {
  if (e.key !== Merchant.KEY && e.key !== null) return;
  saved = Merchant.load(storage, BASE_A);
  storesChanged();
  if (tab === 'T') render();
});
// 실제 시각을 쓸 때는 시간 표시만 새로 고친다.
setInterval(() => {
  if (S.clock !== 'live' || tab !== 'T') return;
  if (S.step === 'time') $('#usable').innerHTML = usableBox();
  if (S.step === 'result') $('#sticky').outerHTML = stickyCard();
}, 15000);
render();
