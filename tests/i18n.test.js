const test = require('node:test');
const assert = require('node:assert/strict');
const { dict, brandName } = require('../js/i18n.js');
const { STORES, REFUND } = require('../js/data.js');
const { parse } = require('../js/chat.js');
const vars = s => (s.match(/\{\w+\}/g) || []).sort().join();

test('서비스명은 모든 언어에서 동일하다', () => {
  assert.equal(brandName, '물때타이머');
  for (const l of ['ko', 'zh', 'en', 'ja']) assert.equal(dict[l].title, '물때타이머');
});

for (const l of ['zh', 'en', 'ja']) test(`${l} 문구의 키와 자리표시가 한국어와 같다`, () => {
  assert.deepEqual(Object.keys(dict[l]).sort(), Object.keys(dict.ko).sort());
  assert.equal(dict[l].title, '물때타이머');
  for (const k in dict.ko) {
    assert.equal(vars(dict[l][k]), vars(dict.ko[k]), k);
    if (k !== 'title') assert.ok(!/[가-힣]/.test(dict[l][k]), k + '에 한글이 남음');
  }
});
test('가게 이름, 쿠폰, 메뉴도 모든 언어가 있다', () => {
  for (const s of [...STORES, REFUND]) for (const x of [s.name, s.coupon, s.note].filter(Boolean)) for (const l of ['zh', 'en', 'ja']) assert.ok(x.ko && x[l] && !/[가-힣]/.test(x[l]));
  for (const m of STORES.flatMap(s => s.menu)) for (const l of ['zh', 'en', 'ja']) assert.ok(m[l] && !/[가-힣]/.test(m[l]), m.name + l);
});
test('빠른 답장 문구를 직접 입력해도 같은 요청으로 알아듣는다', () => {
  const want = { lesswalk: 'lesswalk', cafe: 'add', crowd: 'crowd', early: 'early', other: 'other' };
  for (const l in dict) for (const k in want) assert.deepEqual(parse(dict[l]['qr_' + k]).map(i => i.type), [want[k]], l + k);
});
