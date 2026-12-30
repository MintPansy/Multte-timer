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

test('확인을 마치면 번역이 확인됨으로 바뀌고, 빈 번역은 확인되지 않는다', () => {
  const d = draft(); d.menu[0].zh = '';
  assert.deepEqual(M.validate(d).value.menu.map(m => m.ok), [false, true]);
});
