const test = require('node:test');
const assert = require('node:assert/strict');
const { dict, } = require('../js/i18n.js');
const { STORES, REFUND } = require('../js/data.js');
const { parse } = require('../js/chat.js');
const vars = s => (s.match(/\{\w+\}/g) || []).sort().join();

test('한국어와 중국어 문구의 키와 자리표시가 같다', () => {
  assert.deepEqual(Object.keys(dict.zh).sort(), Object.keys(dict.ko).sort());
  assert.equal(dict.zh.title, '물때타이머');
  for (const k in dict.ko) {
    assert.equal(vars(dict.zh[k]), vars(dict.ko[k]), k);
    if (k !== 'title') assert.ok(!/[가-힣]/.test(dict.zh[k]), k + '에 한글이 남음');
  }
});
test('가게 이름과 쿠폰도 두 언어가 있다', () => {
  for (const s of [...STORES, REFUND]) for (const x of [s.name, s.coupon].filter(Boolean)) assert.ok(x.ko && x.zh && !/[가-힣]/.test(x.zh));
});
test('빠른 답장 문구를 직접 입력해도 같은 요청으로 알아듣는다', () => {
  const want = { lesswalk: 'lesswalk', cafe: 'add', crowd: 'crowd', early: 'early', other: 'other' };
  for (const l of ['ko', 'zh']) for (const k in want) assert.deepEqual(parse(dict[l]['qr_' + k]).map(i => i.type), [want[k]], l + k);
});
