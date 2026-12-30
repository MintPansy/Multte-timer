/* 설치된 Chrome(또는 E2E_CHANNEL=msedge)으로 전체 흐름을 확인한다. 시나리오는 서로 독립이라 4개씩 동시에 돈다. */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, q.url === '/' ? 'index.html' : q.url);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }).end(fs.readFileSync(f));
});

// 가로 넘침, 16px 미만 글자, 44px 미만 버튼, 잘린 버튼
const audit = () => {
  const bad = [];
  if (document.documentElement.scrollWidth > innerWidth) bad.push('가로 넘침 ' + document.documentElement.scrollWidth);
  for (const e of document.querySelectorAll('button, input, summary')) {
    const r = e.getBoundingClientRect();
    if (!r.width) continue;
    if (r.height < 44 || r.width < 44) bad.push(`작은 터치 영역 ${e.outerHTML.slice(0, 60)}`);
    if (r.left < 0 || r.right > innerWidth || e.scrollWidth > e.clientWidth + 1 && e.tagName === 'BUTTON') bad.push(`잘림 ${e.outerHTML.slice(0, 60)}`);
  }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const p = w.currentNode.parentElement;
    if (w.currentNode.data.trim() && !p.closest('script,style') && parseFloat(getComputedStyle(p).fontSize) < 16) bad.push('작은 글자 ' + w.currentNode.data);
  }
  return bad;
};

const scenarios = {
  async '첫 화면부터 결과까지, 방문·지연·대화'(p) {
    await p.click('[data-act=time]'); await p.ok();
    await p.fill('#dl', ''); assert.equal(await p.locator('[data-act=chat]').count(), 0);
    await p.fill('#dl', '17:00'); assert.match(await p.textContent('#usable'), /220분/);
    await p.click('[data-act=chat]');
    await p.click('[data-opt=cafe]'); await p.click('[data-act=next]'); await p.ok();
    await p.click('[data-opt=card]'); await p.click('[data-act=next]');
    await p.click('[data-edit=interest]'); await p.click('[data-opt=craft]'); await p.click('[data-act=edited]');
    assert.match(await p.textContent('#app'), /카페 · 공방 체험/);
    await p.click('[data-act=next]'); await p.click('[data-opt=yes]'); await p.ok();
    assert.match(await p.textContent('#sticky'), /16:40.*출발까지 220분/s);
    assert.ok((await p.stops()).includes('r'));
    const reasons = await p.locator('.store').allTextContents();
    assert.ok(reasons.every(x => !/알리페이 결제 가능|현금 결제 가능/.test(x)));
    assert.deepEqual(await p.$$eval('#app > *', l => l.slice(0, 3).map(e => e.id || e.className)), ['sticky', 'demo-tool', 'timeline'].map((x, i) => i === 2 ? 'card stack' : x), '출발 카드, 시연 도구, 지도 순서');
    assert.equal(await p.locator('#late').count(), 0, '기본은 접힘');

    const [first, ...rest] = await p.stops();
    await p.click(`[data-visit=${first}]`);
    assert.deepEqual(await p.stops(), rest);
    await p.delay(20);
    assert.deepEqual(await p.stops(), rest);
    assert.equal(await p.locator(`[data-done=${first}]`).count(), 1);
    await p.delay(200); await p.oneLine();
    assert.equal((await p.stops()).length, 0);
    assert.match(await p.textContent('#sticky'), /바로 복귀/);
    assert.equal(await p.locator(`[data-done=${first}]`).count(), 1);
    await p.ok();
    await p.click('#cond [data-act=time]');
    assert.equal(await p.locator('[data-act=chat]').count(), 1, '여행 중에는 결과로 돌아갈 수 있다');
  },
  async '시작 화면: 고객·점장 입장과 맨 아래 언어 선택'(p) {
    await p.click('[data-act=home]');
    assert.equal(await p.locator('#sample-note').count(), 0);
    for (const l of ['zh', 'en', 'ja', 'ko']) {
      await p.click(`[data-lang=${l}]`); await p.ok();
      assert.ok(await p.evaluate(l => { const e = document.querySelector('#ai-status'); return e.textContent === I18n.dict[l].aiNote && e.previousElementSibling.textContent === I18n.dict[l].welcomeNote; }, l), l + ': AI 안내가 예시 데이터 안내 바로 아래');
      const [lang, last] = await p.evaluate(() => [document.querySelector('.lang').getBoundingClientRect(), document.querySelector('#ai-status').getBoundingClientRect()].map(r => [r.top, r.bottom]));
      assert.ok(lang[0] >= last[1] && lang[1] <= 740, l + ': 스크롤 없이 화면 맨 아래에 보인다');
    }
    assert.equal(new Set(await p.$$eval('.lang button', l => l.map(b => b.getBoundingClientRect().top))).size, 1, '언어 버튼이 한 줄');
    await p.click('text=점장으로 시작하기'); assert.match(await p.textContent('h1'), /카페 A 사장님/); await p.ok();
    await p.click('[data-act=home]'); await p.click('text=고객으로 시작하기');
    assert.equal(await p.locator('[data-act=time]').count(), 1);
    assert.deepEqual(await p.$$eval('#app > *', l => l.slice(-2).map(e => e.id || e.className)), ['lang', 'sample-note']);
    assert.equal(await p.textContent('#sample-note'), '예시 데이터 · 가상 상호');
    await p.click('[data-act=time]'); assert.equal(await p.locator('#sample-note').count(), 0, '첫 화면에 한 번만');
    assert.ok(await p.evaluate(() => document.querySelector('.lang') === document.querySelector('#app').lastElementChild));
    await p.click('[data-act=intro]');
    await p.setViewportSize({ width: 1280, height: 800 }); await p.click('[data-act=home]'); await p.ok();
    assert.ok(await p.locator('#hero').isVisible());
  },
  async '빠른 답장과 자유 입력'(p) {
    await p.toResult(['craft']);
    const walk = async () => (await p.locator('.phone').innerText()).match(/도보 (\d+)분/g).reduce((n, x) => n + +x.match(/\d+/)[0], 0);
    const before = await walk();
    await p.click('[data-quick=lesswalk]'); assert.ok(await p.evaluate(() => S.plan.walking) < before);
    await p.click('[data-quick=crowd]'); assert.equal(await p.locator('.wait').count(), 0);
    await p.click('[data-quick=cafe]'); assert.ok((await p.stops()).includes('a'));
    await p.click('[data-quick=early]'); assert.match(await p.textContent('#sticky'), /16:10/);
    const set = (await p.stops()).sort().join();
    await p.click('[data-quick=other]'); assert.notEqual((await p.stops()).sort().join(), set);
    const say = async m => { await p.fill('#msg', m); await p.press('#msg', 'Enter'); return (await p.locator('[role=log] .bot').allTextContents()).join('\n'); };
    const stops = await p.stops();
    assert.match(await say('<img src=x onerror=alert(1)>'), /잘 알아듣지 못했어요/);
    assert.equal(await p.locator('[role=log] img').count(), 0);
    assert.deepEqual(await p.stops(), stops);
    await say('카페 빼고 간식 넣어줘');
    assert.ok(!(await p.stops()).some(s => 'ag'.includes(s)) && (await p.stops()).some(s => 'ce'.includes(s)));
    await p.ok();
  },
  async '빠듯한 일정: 지연으로 빠진 가게와 이유'(p) {
    await p.click('[data-act=time]'); await p.fill('#dl', '15:00');
    assert.match(await p.textContent('#usable'), /100분/);
    await p.click('[data-act=chat]'); await p.click('[data-opt=cafe]'); await p.click('[data-opt=souvenir]');
    for (let i = 0; i < 3; i++) await p.click('[data-act=next]');
    await p.click('[data-opt=no]');
    const [first, ...rest] = await p.stops();
    assert.ok(rest.length);
    await p.click(`[data-visit=${first}]`); await p.delay(20);
    const now = await p.stops(), gone = rest.filter(s => !now.includes(s));
    assert.ok(gone.length); assert.equal(await p.locator(`[data-done=${first}]`).count(), 1);
    const note = await p.locator('.notice').first().innerText();
    for (const id of gone) assert.ok(note.includes(await p.evaluate(i => nameOf(i), id)));
    assert.match(note, /복귀 여유 30분에서 \d+분이 모자라요/);
    await p.click('[data-lang=zh]'); assert.match(await p.locator('.notice').first().innerText(), /已移除.*会少\d+分钟/); await p.ok();
  },
  async '한 곳 더 추가와 타임라인'(p) {
    await p.toResult(['craft']);
    const before = await p.stops();
    assert.equal(await p.locator('.tag', { hasText: '추가 추천' }).count(), 0);
    await p.click('[data-act=more]');
    const after = await p.stops();
    assert.equal(after.length, before.length + 1); assert.ok(before.every(s => after.includes(s)));
    assert.equal(await p.locator('.tag', { hasText: '추가 추천' }).count(), 1);
    assert.equal(await p.locator('[data-act=more]').count(), 0);
    const line = await p.locator('.timeline').innerText();
    for (const id of after) assert.ok(line.includes(await p.evaluate(i => nameOf(i), id)));
    assert.equal(line.match(/도보 \d+분 · \d+m/g).length, after.length + 1);
    assert.match(line, /버스 \d+분[\s\S]*택시 \d+분[\s\S]*셔틀 20분[\s\S]*탑승 마감 17:00/);
    assert.match(line, /(오래된|숨은) 가게 \(예시\)/);
    assert.equal(await p.locator('.map circle.rest').count(), after.length);
    assert.ok(!/visits|평점|순위/.test(await p.locator('.phone').innerHTML())); await p.ok();
    await p.reload(); await p.click('[data-tab=T]'); await p.toResult(['cafe']);
    await p.fill('#msg', '카페 빼줘'); await p.press('#msg', 'Enter');
    assert.deepEqual(await p.stops(), [], '마지막 관심사를 빼도 다른 종류가 자동으로 들어오지 않는다');
    await p.click('#why [data-act=more]'); assert.equal((await p.stops()).length, 1);
  },
  async '60분인데 코스가 없으면 이유와 풀 조건'(p) {
    await p.click('[data-act=time]'); await p.fill('#dl', '14:20'); await p.click('[data-act=chat]');
    await p.click('[data-act=next]'); await p.click('[data-act=next]');
    await p.click('[data-opt=crowd]'); await p.click('[data-act=next]'); await p.click('[data-opt=no]');
    assert.match(await p.textContent('#why'), /30분/); await p.ok();
    await p.click('[data-relax="avoid:crowd"]');
    assert.equal((await p.stops()).length, 1);
  },
  async '사장님: 검증, 저장, 휴무, 번역 확인, 초기화 (다른 탭의 관광객 화면에 반영)'(p) {
    await p.toResult(['cafe']);
    assert.ok((await p.stops()).includes('a'));
    const card = () => p.locator('[data-stop=a]').innerHTML();
    const seen = text => p.waitForFunction(x => document.querySelector('[data-stop=a]')?.innerHTML.includes(x), text);
    assert.ok(!(await card()).includes('柑橘拿铁'), '확인 전 번역은 숨김');
    const m = await p.context().newPage();
    m.setDefaultTimeout(8000); m.on('dialog', d => d.accept());
    await m.route(u => !u.href.startsWith(new URL(p.url()).origin), r => r.abort());
    const enter = async () => { await m.goto(p.url()); await m.click('[data-tab=M]'); };
    const ok = async () => assert.deepEqual(await m.evaluate(audit), []);
    await enter(); await ok();
    assert.match(await m.innerText('#ai-note'), /준비 중[\s\S]*자동 번역[\s\S]*사장님이 직접 고칠 수 있어요[\s\S]*아직 AI가 연결되지 않아/);
    const report = await m.innerText('#report');
    for (const x of ['우리 가게 리포트 (최근 7일 · 예시 데이터)', "'카페'를 고른 손님에게 42번 추천됐어요.", '노출은 방문과 달라요. 다른 가게 순위는 보여주지 않아요.']) assert.ok(report.includes(x), x);
    assert.deepEqual(await m.locator('#report tbody tr').first().locator('th, td').allInnerTexts(), ['카페', '42번', '9번']);
    assert.equal(await m.locator('#sample-note').count(), 0);
    await m.fill('#m-price0', ''); await m.click('[data-m=confirm]');
    assert.match(await m.textContent('#e-price0'), /숫자/);
    assert.equal(await m.evaluate(() => localStorage.getItem(Merchant.KEY)), null);
    await m.fill('#m-price0', '4,900'); await m.fill('#m-name0', '<b>콜드브루</b>');
    await m.fill('#m-zh0', '冷萃咖啡'); await m.fill('#m-en0', 'Cold brew'); await m.fill('#m-ja0', 'コールドブリュー');
    await m.click('[data-mpay=cash]'); await m.click('[data-mpay=wechat]'); await ok();
    assert.ok(!(await card()).includes('冷萃咖啡'), '확인 완료 전에는 반영 안 됨');
    await m.click('[data-m=confirm]'); await seen('冷萃咖啡');
    const c = await card();
    for (const x of ['4,900', '柑橘拿铁', '위챗페이', '&lt;b&gt;']) assert.ok(c.includes(x), x);
    for (const [l, x] of [['en', 'Cold brew'], ['ja', 'コールドブリュー'], ['ko', '冷萃咖啡']]) { await p.click(`[data-lang=${l}]`); assert.ok((await card()).includes(x), x); }
    await m.click('[data-m=closed]'); await m.click('[data-m=confirm]');
    await p.waitForFunction(() => !document.querySelector('[data-stop=a]'));
    assert.match(await p.locator('.notice').first().textContent(), /빠진 곳: 카페 A/);
    await enter();
    assert.equal(await m.inputValue('#m-price0'), '4900');
    assert.equal(await m.getAttribute('[data-m=closed]', 'aria-pressed'), 'true');
    await m.click('[data-m=reset]'); await enter();
    assert.equal(await m.inputValue('#m-price0'), '4500');
  },
  async '시연 설정: 지연 시간을 숫자로 쓰고 고치기'(p) {
    const hidden = async () => assert.equal(await p.locator('[data-act=demo]').count(), 0, '결과 화면에만 보인다');
    await hidden();
    await p.click('[data-act=time]'); await p.fill('#dl', '15:00'); await hidden(); await p.click('[data-act=chat]'); await hidden();
    await p.click('[data-opt=cafe]'); await p.click('[data-opt=souvenir]');
    for (let i = 0; i < 3; i++) await p.click('[data-act=next]');
    await p.click('[data-opt=no]');
    assert.match(await p.textContent('[data-act=demo]'), /시연용: 지연 시간 입력/);
    const left = async () => +(await p.textContent('#sticky')).match(/출발까지 (\d+)분/)[1];
    const original = await p.innerText('.timeline');
    // 20을 10으로 고치면 30분이 아니라 10분 지연이고, 처음부터 10을 쓴 결과와 같다.
    await p.delay(10); const ten = await p.innerText('.phone'); assert.equal(await left(), 90);
    await p.delay(20); assert.equal(await left(), 80);
    assert.match(await p.locator('.notice').first().textContent(), /20분 늦어졌어요.*빠진 곳/s);
    await p.delay(10); assert.equal(await left(), 90); assert.equal(await p.innerText('.phone'), ten);
    // 한 글자씩 써도 마지막 숫자만 남고 입력 칸이 유지된다.
    await p.fill('#late', ''); await p.type('#late', '20'); assert.equal(await left(), 80);
    assert.equal(await p.evaluate(() => document.activeElement.id), 'late');
    for (const bad of ['-5', 'abc', '999']) {
      await p.fill('#late', bad); assert.equal(await left(), 80); assert.match(await p.textContent('#late-note'), /0~300/);
    }
    await p.ok();
    await p.fill('#late', ''); assert.equal(await left(), 100); assert.equal(await p.innerText('.timeline'), original, '지우면 원래 코스');
    // 지연 중에 조건을 바꾼 뒤 고쳐도 더해지지 않는다.
    await p.delay(20); await p.click('[data-quick=crowd]'); await p.delay(10); assert.equal(await left(), 90);
    assert.equal(await p.locator('.wait').count(), 0);
    await p.delay('');
    // 방문하면 그때까지의 지연은 확정되고 다음 지연은 새로 센다.
    await p.delay(10); await p.locator('[data-visit]').first().click(); const after = await left();
    assert.equal(await p.inputValue('#late'), ''); await p.delay(10); assert.equal(await left(), after - 10);
    await p.delay('');
    const before = await left();
    await p.click('[data-late]'); await p.click('[data-late]'); assert.equal(await p.inputValue('#late'), '130');
    assert.match(await p.locator('#demo-tool + .notice').textContent(), /130분 늦어졌어요/); assert.ok(before > 0);
    assert.ok(/출발 시각이 지났어요|출발까지/.test(await p.textContent('#sticky'))); await p.ok();
    await p.evaluate(() => scrollTo(0, 600));
    const top = s => p.$eval(s, e => e.getBoundingClientRect().top);
    assert.ok(await top('#sticky') >= 0 && await top('#demo-tool') < 0, '출발 카드만 고정된다');
    await p.click('[data-act=demo]'); assert.equal(await p.locator('#late').count(), 0);
    for (const width of [1000, 1280, 1920]) {
      await p.setViewportSize({ width, height: 900 }); await p.ok();
      assert.ok(await p.locator('#hero').isVisible(), '서비스 화면에서도 왼쪽 소개 유지');
      const gap = await p.evaluate(() => innerWidth - document.querySelector('#app').getBoundingClientRect().right);
      assert.ok(gap >= width * .175, '오른쪽 여백');
      assert.ok(await p.evaluate(() => { const h = document.querySelector('#hero'); return h.scrollWidth <= h.clientWidth && document.querySelector('.brand span').getClientRects().length === 1; }), width + ': 왼쪽 소개가 잘리거나 줄바꿈되지 않는다');
    }
  },
  async '실제 시각과 저장소 차단'(p) {
    await p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
    await p.clock.install({ time: new Date('2026-05-01T05:00:00Z') });   // 한국 14:00
    await p.reload(); await p.click('[data-tab=T]');
    await p.click('[data-act=time]'); await p.click('[data-clock=live]');
    assert.match(await p.textContent('#usable'), /160분/);
    await p.click('[data-act=chat]');
    for (let i = 0; i < 3; i++) await p.click('[data-act=next]');
    await p.click('[data-opt=no]');
    await p.clock.runFor(60 * 60000);
    assert.match(await p.textContent('#sticky'), /출발까지 100분.*늦어지고/s);
    await p.click('[data-act=recalc]'); assert.ok(!/늦어지고/.test(await p.textContent('#sticky')));
    await p.click('[data-act=reset]'); await p.click('[data-tab=M]'); await p.click('[data-m=closed]'); await p.click('[data-m=confirm]');
    assert.match(await p.textContent('#mstatus'), /저장하지 못했어요/);
  }
};

for (const [lang, code] of [['zh', 'zh-CN'], ['en', 'en'], ['ja', 'ja']]) scenarios[`${lang}: 모든 관광객 화면`] = async p => {
  await p.click(`[data-lang=${lang}]`);
  // 메뉴 원래 이름과 직원에게 보여 줄 문장, 언어 버튼만 한글을 허용한다.
  const clean = async () => {
    const left = await p.evaluate(() => {
      const c = document.body.cloneNode(true);
      c.querySelectorAll('script, [lang=ko], .menu b').forEach(e => e.remove());
      return (c.textContent + [...c.querySelectorAll('[aria-label]:not(.lang),[placeholder]')].map(e => e.getAttribute('aria-label') + e.getAttribute('placeholder')).join()).match(/[가-힣]+/g);
    });
    assert.equal(left, null); await p.ok();
  };
  await clean(); await p.click('[data-act=time]'); await clean(); await p.click('[data-act=chat]');
  for (const o of ['cafe', 'alipay', 'spicy']) { await clean(); await p.click(`[data-opt=${o}]`); await p.click('[data-act=next]'); }
  await clean(); await p.click('[data-opt=yes]');
  for (const s of await p.locator('summary').all()) await s.click();
  assert.ok((await p.locator('.menu').first().innerHTML()).includes(await p.evaluate(l => esc(storeOf(S.plan.stops.find(s => s.id !== 'r').id).menu[0][l]), lang)));
  for (const q of ['lesswalk', 'cafe', 'crowd', 'early', 'other']) await p.click(`[data-quick=${q}]`);
  await p.fill('#msg', '??'); await p.press('#msg', 'Enter');
  await p.locator('[data-nav]').first().click(); await clean();
  await p.locator('[data-visit]').first().click(); await clean();
  await p.delay(200); await p.oneLine();
  await clean();
  assert.equal(await p.getAttribute('html', 'lang'), code);
  await p.reload(); await p.click('[data-tab=T]'); assert.equal(await p.getAttribute('html', 'lang'), code);
  await p.click('[data-lang=ko]'); assert.match(await p.textContent('h1'), /물때타이머/);
  };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL || 'chrome' });
  const queue = Object.entries(scenarios), results = [];
  const runOne = async ([name, run]) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Shanghai' });
    const p = await context.newPage(), errors = [];
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errors.push(e.message));
    p.on('dialog', d => d.accept());
    await p.route(u => !u.href.startsWith(base), r => r.abort());   // 글꼴 CDN 없이도 동작해야 한다
    p.stops = () => p.$$eval('[data-stop]', l => l.map(e => e.dataset.stop));
    p.ok = async () => assert.deepEqual(await p.evaluate(audit), []);
    // 출발 시각이 지나도 시각은 한 줄이고, 안내는 그 아래에 온다.
    p.oneLine = async () => {
      const r = await p.$eval('#sticky', e => { const b = e.querySelector('.big'), n = b.closest('.row').nextElementSibling; return { h: b.offsetHeight, below: n.getBoundingClientRect().top >= b.getBoundingClientRect().bottom - 1, clip: b.scrollWidth > b.clientWidth }; });
      assert.ok(r.h <= 40 && r.below && !r.clip, '시각이 깨짐 ' + JSON.stringify(r));
    };
    p.delay = async n => {
      if (!await p.locator('#late').count()) await p.click('[data-act=demo]');
      await p.fill('#late', String(n));
    };
    p.toResult = async interests => {
      await p.click('[data-act=time]'); await p.click('[data-act=chat]');
      for (const i of interests) await p.click(`[data-opt=${i}]`);
      for (let i = 0; i < 3; i++) await p.click('[data-act=next]');
      await p.click('[data-opt=no]');
    };
    try {
      await p.goto(base); await p.ok(); await p.click('[data-tab=T]'); await p.ok(); await run(p); assert.deepEqual(errors, []);
      console.log('✔', name); return true;
    } catch (e) {
      console.log('✖', name, '\n', e.stack.split('\n').slice(0, 14).join('\n'), errors); return false;
    } finally { await context.close(); }
  };
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) results.push(await runOne(queue.shift())); }));
  await browser.close(); server.close();
  process.exitCode = results.every(Boolean) ? 0 : 1;
})();
