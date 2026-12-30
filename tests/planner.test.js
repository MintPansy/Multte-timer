const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/planner.js');
const { STORES, HOME, REFUND } = require('../js/data.js');

const cond = (o = {}) => ({ ...P.emptyCond(), ...o });
const ctx = (o = {}) => {
  const c = o.cond || cond();
  return { now: 780, pos: HOME, leaveAt: P.leaveAt(o.deadline ?? 1020, 20, c), stores: STORES, visited: [], cond: c, ...o };
};
const store = id => id === 'r' ? REFUND : STORES.find(s => s.id === id);
const ids = p => p.stops.map(s => s.id);

test('시간: 마감 - 현재 - 이동, 파싱과 표시', () => {
  assert.equal(P.usable(P.toMin('17:00'), P.toMin('13:00'), 20), 220);
  assert.equal(P.leaveAt(1020, 20, cond({ early: 30 })), 970);
  assert.equal(P.toMin(''), null);
  assert.equal(P.toMin('25:00'), null);
  assert.equal(P.hm(1000), '16:40');
});

test('시간: 어떤 마감이든 코스는 30분 여유를 남기고 시각이 이어진다', () => {
  for (let deadline = 860; deadline <= 1080; deadline += 7) for (const refund of [false, true]) {
    const c = ctx({ deadline, cond: cond({ interest: ['cafe', 'craft'], refund }) });
    const p = P.plan(c);
    if (!p) continue;
    assert.ok(p.end <= c.leaveAt - P.SPARE);
    let time = c.now, prev = c.pos;
    for (const s of p.stops) {
      assert.equal(s.arrive, time + P.walk(prev, store(s.id)));
      time = s.depart; prev = store(s.id);
    }
    assert.equal(p.end, time + P.walk(prev, HOME));
    assert.equal(ids(p).includes('r'), refund);
  }
});

test('상태: 여유 / 서두르기 / 바로 복귀 경계', () => {
  const at = now => P.status({ now, leaveAt: 1000, pos: HOME, next: null });
  assert.equal(at(939), 'ok');
  assert.equal(at(940), 'hurry');
  assert.equal(at(969), 'hurry');
  assert.equal(at(970), 'return');
});

test('조건: 결제·피할 것·붐비는 곳을 어긴 가게는 넣지 않는다', () => {
  for (const pay of ['alipay', 'wechat', 'card', 'cash']) {
    const p = P.plan(ctx({ cond: cond({ interest: ['snack', 'cafe'], pay: [pay], avoid: ['spicy', 'crowd'] }) }));
    for (const s of p.stops.map(x => store(x.id))) {
      assert.ok(s.pay.includes(pay));
      assert.ok(!s.tags.includes('spicy') && !s.wait);
    }
  }
});

test('조건: 긴 도보를 피하면 도보 합계가 상한 이하', () => {
  assert.ok(P.plan(ctx({ cond: cond({ avoid: ['longwalk'] }) })).walking <= P.MAX_WALK);
});

test('관심사를 먼저 채우고, 고르지 않은 종류만 extra로 표시', () => {
  const p = P.plan(ctx({ cond: cond({ interest: ['cafe'] }) }));
  const cats = p.stops.map(s => store(s.id).cat);
  assert.equal(cats.filter(c => c === 'cafe').length, 2);
  p.stops.forEach(s => assert.equal(s.extra, store(s.id).cat !== 'cafe'));
  assert.ok(P.plan(ctx()).stops.every(s => !s.extra), '관심사를 안 골랐으면 표시 없음');
});

test('휴무: 닫은 가게는 빠진다', () => {
  const only = cond({ interest: ['cafe'], avoid: ['crowd'] });
  assert.ok(ids(P.plan(ctx({ cond: only }))).includes('a'));
  const closed = STORES.map(s => s.id === 'a' ? { ...s, closed: true } : s);
  assert.ok(!ids(P.plan(ctx({ cond: only, stores: closed }))).includes('a'));
});

test('지연: 방문한 곳은 빼고 현재 위치에서 나머지만 다시 짠다', () => {
  const c = cond({ interest: ['cafe', 'souvenir', 'snack'] });
  const first = P.plan(ctx({ cond: c }));
  const [done, ...rest] = ids(first);
  const after = ctx({ cond: c, now: first.stops[0].depart + 20, pos: store(done), visited: [done], prefer: rest });
  const p = P.plan(after);
  assert.ok(!ids(p).includes(done));
  assert.ok(p.storeCount <= P.MAX_STORES - 1);
  assert.deepEqual([...ids(p)].sort(), [...rest].sort(), '시간이 충분하면 남은 가게를 유지');
  assert.equal(p.stops[0].arrive, after.now + P.walk(store(done), store(p.stops[0].id)));
  const late = P.plan({ ...after, now: after.leaveAt - P.SPARE - 5 });
  assert.equal(late, null);
});

test('지연: 이미 들른 환급 창구는 다시 넣지 않는다', () => {
  assert.ok(!ids(P.plan(ctx({ cond: cond({ refund: true }), pos: REFUND, visited: ['r'] }))).includes('r'));
});

test('60분 이상인데 가게가 없으면 이유와 풀 조건을 알려 준다', () => {
  const c = ctx({ deadline: 860, cond: cond({ avoid: ['crowd'] }) });   // 쓸 수 있는 시간 60분
  assert.equal(P.plan(c), null);
  const d = P.diagnose(c);
  assert.equal(d.why, 'time');
  assert.equal(d.budget, 30);
  assert.ok(d.need > 30);
  assert.deepEqual(d.options, [['avoid:crowd']]);
});

test('조건 풀기: 제안한 조건을 풀면 항상 가게가 있는 코스가 나온다', () => {
  let none = 0;
  for (let deadline = 860; deadline <= 900; deadline += 5)
    for (const pay of [[], ['cash'], ['wechat']]) for (const avoid of [[], ['crowd'], ['crowd', 'spicy', 'longwalk']])
      for (const refund of [false, true]) for (const early of [0, 30]) {
        const c = ctx({ deadline, cond: cond({ pay, avoid, refund, early }) });
        if (P.plan(c)?.storeCount) continue;
        none++;
        const d = P.diagnose(c);
        assert.ok(d.options.length, '60분 이상이면 풀 조건이 있다');
        for (const keys of d.options) {
          const r = keys.reduce(P.relax, c.cond);
          assert.ok(P.plan(ctx({ deadline, cond: r })).storeCount > 0);
        }
      }
  assert.ok(none > 0);
});

test('카페 요청(must)과 다른 코스(exclude)', () => {
  const base = P.plan(ctx({ cond: cond({ interest: ['craft'] }) }));
  const p = P.plan(ctx({ cond: cond({ interest: ['craft', 'cafe'], must: 'cafe' }), visited: ['b', 'c', 'd'], pos: store('b') }));
  assert.equal(store(ids(p)[0]).cat, 'cafe');
  assert.notEqual(P.plan(ctx({ cond: cond({ interest: ['craft'] }), exclude: [base.key] })).key, base.key);
});
