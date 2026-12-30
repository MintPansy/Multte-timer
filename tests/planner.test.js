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

test('고르지 않은 종류는 자동으로 넣지 않는다', () => {
  for (const cat of ['cafe', 'souvenir', 'snack', 'craft'])
    assert.ok(P.plan(ctx({ cond: cond({ interest: [cat] }) })).stops.every(s => store(s.id).cat === cat && !s.extra));
  assert.ok(P.plan(ctx()).stops.every(s => !s.extra), '관심사를 안 골랐으면 표시 없음');
});

test('한 곳 더 추가: 지금 코스를 지키고 고르지 않은 종류 한 곳만, 여유 30분 안에서', () => {
  const c = ctx({ cond: cond({ interest: ['cafe'] }) });
  const before = ids(P.plan(c)), add = P.addOne(c, before);
  const p = P.plan({ ...c, cond: add.cond, prefer: before });
  assert.deepEqual(ids(p).sort(), [...before, add.id].sort());
  assert.deepEqual(p.stops.filter(s => s.extra).map(s => s.id), [add.id]);
  assert.ok(p.end <= c.leaveAt - P.SPARE);
  assert.equal(P.addOne({ ...c, cond: add.cond }, ids(p)), null, '최대 3곳');
  const tight = ctx({ deadline: 885, cond: cond({ interest: ['cafe'] }) });
  assert.equal(P.addOne(tight, ids(P.plan(tight))), null, '시간이 없으면 제안하지 않음');
});

test('빠듯한 일정(15:00, 20분): 20분 지연이면 어느 단계든 안 간 가게가 빠지고 이유는 시간', () => {
  const cats = ['cafe', 'souvenir', 'snack', 'craft'];
  for (let m = 0; m < 16; m++) for (const pay of [[], ['alipay'], ['wechat'], ['card'], ['cash']]) for (const refund of [false, true]) {
    let c = ctx({ deadline: 900, cond: cond({ interest: cats.filter((_, i) => m >> i & 1), pay, refund }) });
    let p = P.plan(c);
    assert.ok(p.storeCount);
    while (p && p.storeCount) {
      const before = ids(p), late = { ...c, now: c.now + 20 }, q = P.plan({ ...late, prefer: before }), kept = q ? ids(q) : [];
      const gone = before.filter(id => id !== 'r' && !kept.includes(id));
      assert.ok(gone.length, JSON.stringify([c.cond, c.visited]));
      for (const id of gone) assert.equal(P.whyDropped(late, id, kept).why, 'time');
      const s = p.stops[0];
      c = { ...c, now: s.depart, pos: store(s.id), visited: [...c.visited, s.id] };
      p = P.plan({ ...c, prefer: before });
    }
  }
});

test('빠진 이유: 휴무와 조건', () => {
  const closed = STORES.map(s => s.id === 'a' ? { ...s, closed: true } : s);
  assert.equal(P.whyDropped(ctx({ stores: closed }), 'a', []).why, 'closed');
  assert.equal(P.whyDropped(ctx({ cond: cond({ pay: ['cash'] }) }), 'f', []).why, 'cond');
});

test('휴무: 닫은 가게는 빠진다', () => {
  const only = cond({ interest: ['cafe'], avoid: ['crowd'] });
  assert.ok(ids(P.plan(ctx({ cond: only }))).includes('a'));
  const closed = STORES.map(s => s.id === 'a' ? { ...s, closed: true } : s);
  assert.equal(P.plan(ctx({ cond: only, stores: closed })), null, '맞는 가게가 그곳뿐이면 다른 종류로 채우지 않는다');
  assert.ok(!ids(P.plan(ctx({ cond: cond(), stores: closed }))).includes('a'));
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

test('교통수단별 예시 시간: 가까우면 도보만, 멀면 버스·택시도', () => {
  assert.deepEqual(P.modes(HOME, { x: 1, y: 2 }), { meters: 210, walk: 3 });
  assert.deepEqual(P.modes(HOME, { x: 8, y: 6 }), { meters: 980, walk: 14, bus: 12, taxi: 7 });
});

test('방문이 적은 가게: 같은 조건이면 먼저, 고른 조건을 넘어서지는 않는다', () => {
  const twin = (id, visits, cat = 'cafe') => ({ ...store('a'), id, visits, cat });
  const pick = (stores, interest) => ids(P.plan(ctx({ deadline: 890, stores, cond: cond({ interest }) })));   // 한 곳만 들를 수 있는 시간
  assert.deepEqual(pick([twin('x', 100), twin('y', 10)], ['cafe']), ['y']);
  assert.deepEqual(pick([twin('y', 10), twin('x', 100)], ['cafe']), ['y']);
  assert.deepEqual(pick([twin('x', 100), twin('y', 10, 'craft'), twin('z', 90, 'craft')], ['cafe']), ['x']);
});

test('카페 요청(must)과 다른 코스(exclude)', () => {
  const base = P.plan(ctx({ cond: cond({ interest: ['craft'] }) }));
  const p = P.plan(ctx({ cond: cond({ interest: ['craft', 'cafe'], must: 'cafe' }), visited: ['b', 'c', 'd'], pos: store('b') }));
  assert.equal(store(ids(p)[0]).cat, 'cafe');
  assert.notEqual(P.plan(ctx({ cond: cond({ interest: ['craft'] }), exclude: [base.key] })).key, base.key);
});
