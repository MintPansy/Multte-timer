const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/merchant.js');
const base = require('../js/data.js').STORES[0];

const mem = () => { const d = {}; return () => ({ getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: k => { delete d[k]; } }); };
const blocked = () => { throw new Error('SecurityError'); };
const draft = o => ({ ...M.pick(base), ...o });

test('가격: 빈칸·0·음수·소수·문자는 거절, 쉼표는 허용', () => {
  for (const v of ['', ' ', '0', '-5', '4.5', 'abc', '1000001']) assert.equal(M.parsePrice(v), null, v);
  assert.equal(M.parsePrice('4,500'), 4500);
});

test('검증: 틀린 항목이 있으면 저장할 값이 없다', () => {
  const d = draft({ pay: [] });
  d.menu[0].price = ''; d.menu[1].zh = 'latte'; d.menu[1].name = ' ';
  const r = M.validate(d);
  assert.equal(r.value, null);
  assert.deepEqual(Object.keys(r.errors).sort(), ['name1', 'pay', 'price0', 'zh1']);
});

test('저장 후 다시 불러오고, 초기화하면 예시 값으로 돌아간다', () => {
  const s = mem(), { value } = M.validate(draft({ closed: true, pay: ['cash'] }));
  assert.ok(M.save(s, value));
  assert.deepEqual(M.load(s, base), value);
  assert.ok(M.clear(s));
  assert.deepEqual(M.load(s, base), M.pick(base));
});

test('저장소가 막히거나 값이 깨져도 기본값으로 동작', () => {
  assert.equal(M.save(blocked, {}), false);
  assert.deepEqual(M.load(blocked, base), M.pick(base));
  for (const bad of ['{', 'null', '[]', '{"menu":[],"pay":[]}', '{"menu":[null,null],"pay":["card"]}', '{"menu":[{"name":"a","zh":"","price":0},{"name":"b","zh":"","price":1}],"pay":["card"]}']) {
    const s = mem(); s().setItem(M.KEY, bad);
    assert.deepEqual(M.load(s, base), M.pick(base), bad);
  }
});

test('번역: 언어마다 확인하고, 다른 언어로 적으면 거절', () => {
  const d = draft(); d.menu[0].en = '아메리카노'; d.menu[0].ja = 'coffee'; d.menu[1].zh = '';
  assert.deepEqual(Object.keys(M.validate(d).errors).sort(), ['en0', 'ja0']);
  d.menu[0].en = ' Americano '; d.menu[0].ja = 'アメリカーノ';
  const { menu } = M.validate(d).value;
  assert.ok(menu.every(m => m.ok)); assert.equal(menu[0].en, 'Americano'); assert.equal(menu[1].zh, '');
});

test('영어·일본어가 없던 예전 저장 값도 읽고 빈 번역으로 둔다', () => {
  const s = mem();
  s().setItem(M.KEY, JSON.stringify({ closed: true, pay: ['card'], menu: [{ name: '가', zh: '咖啡', price: 100, ok: true }, { name: '나', zh: '茶', price: 200, ok: true }] }));
  const v = M.load(s, base);
  assert.equal(v.closed, true); assert.equal(v.menu[0].en, ''); assert.equal(v.menu[0].price, 100);
});

test('리포트 예시: 방문은 노출보다 많지 않다', () => {
  const { REPORT } = require('../js/data.js');
  assert.ok(REPORT.length);
  for (const r of REPORT) assert.ok(r.visited <= r.shown, r.cond);
});
