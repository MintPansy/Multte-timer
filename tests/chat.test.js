const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('../js/chat.js');
const p = s => parse(s).map(i => i.cat ? `${i.type}:${i.cat}` : i.type).join(' ');

test('자유 입력 해석', () => {
  const cases = {
    '덜 걷고 싶어요': 'lesswalk', '카페 넣어줘': 'add:cafe', '붐비는 곳 빼줘': 'crowd', '30분 일찍 복귀할래': 'early',
    '카페 빼고 간식 넣어줘': 'remove:cafe add:snack', '걷는 거 좀 줄여줘': 'lesswalk', '다른 코스 보여줘': 'other',
    '환급은 필요 없어요': 'remove:refund', '매운 건 못 먹어요': 'spicy', '가까운 카페': 'add:cafe lesswalk',
    '想少走一点': 'lesswalk', '加一家咖啡店': 'add:cafe', '不要咖啡，想买纪念品': 'remove:cafe add:souvenir',
    '避开人多的地方': 'crowd', '提前30分钟回去': 'early', '换一条路线': 'other', '不去退税': 'remove:refund',
    'Can we walk less?': 'lesswalk', 'add a coffee shop': 'add:cafe', 'Remove the cafe and add snacks': 'remove:cafe add:snack', "I don't want souvenirs": 'remove:souvenir',
    'no spicy food please': 'spicy', 'show me a different route': 'other', 'skip the tax refund': 'remove:refund', 'How is the weather?': '',
    'カフェは外して、お土産を入れて': 'remove:cafe add:souvenir', '混んでいる所は避けたい': 'crowd', '早めに戻りたい': 'early', '免税カウンターは行かない': 'remove:refund',
    '疲れたので近い所がいい': 'lesswalk', '辛いものは苦手': 'spicy', '今日の天気は？': '',
    '오늘 날씨 어때?': '', '': ''
  };
  for (const [text, want] of Object.entries(cases)) assert.equal(p(text), want, text);
});
