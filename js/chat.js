/* 자유 입력을 정해진 낱말로 해석한다 (AI 아님). 못 알아들으면 빈 배열. */
(function (root) {
  const CATS = [
    ['cafe', /카페|커피|咖啡/], ['souvenir', /기념품|선물|소품|纪念品|礼物/],
    ['snack', /간식|분식|먹을|小吃|零食/], ['craft', /공방|체험|만들기|手工|体验/], ['refund', /환급|택스|텍스|退税/]
  ];
  const NO_KO = /빼|말고|싫|제외|안 ?가|필요 ?없|됐어/;   // 한국어는 대상 뒤에
  const NO_ZH = /不|别|去掉|取消|删/;                       // 중국어는 대상 앞에
  const RULES = [
    ['lesswalk', /(덜|적게|조금만|그만) ?걷|걷기.{0,4}(싫|힘)|걷는.{0,6}(줄|싫|힘)|다리.{0,3}아|가까운|少走|走不动|近一点|近的|不想走|太累/],
    ['crowd', /붐비|사람.{0,3}많|혼잡|줄 ?(서|이 ?길|긴)|웨이팅|대기|人多|人少|拥挤|热闹|排队/],
    ['early', /일찍|빨리 ?(복귀|돌아)|早点|提前|早.{0,4}(回|返)/],
    ['spicy', /매운|매워|맵|辣/], ['seafood', /해산물|생선|海鲜/],
    ['other', /다른 ?(코스|거|것|데|곳)|换.{0,3}(路线|一条|一个)|其他路线|别的路线/]
  ];

  // → [{ type: 'add'|'remove', cat } | { type }]
  function parse(text) {
    const s = String(text).trim();
    const found = CATS.map(([cat, re]) => { const m = re.exec(s); return m && { cat, from: m.index, to: m.index + m[0].length }; })
      .filter(Boolean).sort((a, b) => a.from - b.from);
    const out = found.map((f, i) => {
      const after = s.slice(f.to, found[i + 1]?.from ?? s.length), before = s.slice(found[i - 1]?.to ?? 0, f.from);
      return { type: NO_KO.test(after) || NO_ZH.test(before) ? 'remove' : 'add', cat: f.cat };
    });
    RULES.forEach(([type, re]) => { if (re.test(s)) out.push({ type }); });
    return out;
  }
  const api = { parse };
  if (typeof module !== 'undefined') module.exports = api; else root.Chat = api;
})(this);
