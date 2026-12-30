/* 상태와 이벤트. */
const DEMO_NOW = 13 * 60;
const storage = () => window.localStorage;
const BASE_A = Data.STORES[0];

const fresh = () => ({
  step: 'intro', deadline: 17 * 60, travel: 20, shift: 0, q: 0,
  cond: Planner.emptyCond(), visited: [], plan: null, notice: null
});
let S = fresh(), tab = 'T';

// --- 가게 정보 ---
let saved = Merchant.load(storage, BASE_A);
const newDraft = () => ({ draft: Merchant.pick(saved), errors: {}, msg: '' });
let M = newDraft();
const stores = () => Data.STORES.map(s => s.id === BASE_A.id ? { ...s, ...saved } : s);
const storeOf = id => id === Data.REFUND.id ? Data.REFUND : stores().find(s => s.id === id);

// --- 시간과 코스 ---
const now = () => DEMO_NOW + S.shift;
const pos = () => S.visited.length ? storeOf(S.visited[S.visited.length - 1].id) : Data.HOME;
const leaveAt = () => Planner.leaveAt(S.deadline, S.travel, S.cond);
const planned = () => S.plan ? S.plan.stops.map(s => s.id) : [];
const ctx = (more = {}) => ({ now: now(), pos: pos(), leaveAt: leaveAt(), stores: stores(), visited: S.visited.map(v => v.id), cond: S.cond, ...more });
const statusNow = () => S.plan ? Planner.status({ now: now(), leaveAt: leaveAt(), pos: pos(), next: S.plan.stops[0] && storeOf(S.plan.stops[0].id) }) : 'return';

// 남은 코스만 다시 짠다. keep이면 지금 코스에 있던 가게를 우선한다. 빠진 가게 id를 돌려준다.
function replan(keep) {
  const before = planned();
  S.plan = Planner.plan(ctx({ prefer: keep ? before : [] }));
  const after = planned();
  return before.filter(id => !after.includes(id) && !S.visited.some(v => v.id === id));
}
const droppedNote = ids => ids.length ? [['dropped', () => ({ x: ids.map(nameOf).join(' · ') })]] : [];

function visit(id) {
  const s = storeOf(id), arrive = now() + Planner.walk(pos(), s), depart = arrive + s.stay;
  S.shift += depart - now();
  S.visited.push({ id, arrive, depart });
  if (s.cat === S.cond.must) S.cond.must = null;
  S.notice = null;
  replan(true);
}
function delay() {
  S.shift += 20;
  S.notice = [['delayed'], ...droppedNote(replan(true))];
}

// --- 화면 ---
function render() {
  document.querySelector('#demo').innerHTML = `
    <button data-tab="T" class="${tab === 'T' ? 'on' : ''}">${t('tabTourist')}</button>
    <button data-tab="M" class="${tab === 'M' ? 'on' : ''}">${t('tabMerchant')}</button>
    <button data-act="delay" ${tab === 'T' && S.step === 'result' ? '' : 'disabled'}>${t('delayBtn')}</button>
    <p class="muted">${t('sample')}</p>`;
  document.querySelector('#app').innerHTML = tab === 'T' ? touristView() : merchantView();
}

const acts = {
  intro() { S.step = 'intro'; },
  time() { S.step = 'time'; },
  chat() { S.step = 'chat'; S.q = 0; },
  next() { S.q++; },
  redo() { S.step = 'chat'; S.q = 0; S.notice = null; },
  reset() { S = fresh(); },
  delay
};

const merchantActs = {
  closed() { M.draft.closed = !M.draft.closed; },
  confirm() {
    const { errors, value } = Merchant.validate(M.draft);
    M.errors = errors;
    if (!value) { M.msg = '저장하지 않았어요. 빨간 항목을 고쳐 주세요.'; return; }
    saved = value;
    const ok = Merchant.save(storage, value);
    M = newDraft();
    M.msg = ok ? '저장했어요.' : '반영했지만 이 브라우저에 저장하지 못했어요. 새로고침하면 사라져요.';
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
  if (S.step !== 'result') return;
  S.notice = droppedNote(replan(true));
  if (!S.notice.length) S.notice = null;
}

function choose(key, opt) {
  if (key === 'refund') {
    S.cond.refund = opt === 'yes';
    S.step = 'result'; S.notice = null;
    replan(false);
  } else {
    const l = S.cond[key];
    S.cond[key] = l.includes(opt) ? l.filter(x => x !== opt) : [...l, opt];
  }
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset, before = S.step + tab;
  if (d.tab) tab = d.tab;
  else if (d.travel) S.travel = +d.travel;
  else if (d.opt) choose(d.q, d.opt);
  else if (d.visit) visit(d.visit);
  else if (d.relax) { S.cond = d.relax.split(',').reduce(Planner.relax, S.cond); S.notice = null; replan(true); }
  else if (d.m) merchantActs[d.m]();
  else if (d.act) acts[d.act]();
  else return;
  render();
  if (before !== S.step + tab || d.act === 'delay' || d.visit) scrollTo(0, 0);
  if (S.step === 'chat' && tab === 'T') scrollTo(0, document.body.scrollHeight);
  if (d.m === 'confirm') document.querySelector('[aria-invalid=true]')?.focus();
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'dl') {
    const m = Planner.toMin(el.value);
    if (m !== null) { S.deadline = m; document.querySelector('#usable').innerHTML = usableBox(); }
  }
  if (el.dataset.field) M.draft.menu[+el.dataset.i][el.dataset.field] = el.value;
});
render();
