/* 자유 입력을 정해진 낱말로 해석한다 (AI 아님). 못 알아들으면 빈 배열. */
(function (root) {
  const CATS = [
    ['cafe', /카페|커피|咖啡|\bcaf[eé]s?|coffee|カフェ|コーヒー|喫茶/i],
    ['souvenir', /기념품|선물|소품|纪念品|礼物|souvenir|\bgifts?\b|土産|ギフト|雑貨/i],
    ['snack', /간식|분식|먹을|小吃|零食|snack|street food|something to eat|おやつ|軽食|食べ物/i],
    ['craft', /공방|체험|만들기|手工|体验|craft|workshop|hands-on|工房|体験|手作り/i],
    ['refund', /환급|택스|텍스|退税|refund|免税|払い戻し|還付/i]
  ];
  // 빼 달라는 말은 한국어·일본어에서는 대상 뒤, 중국어·영어에서는 대상 앞에 온다.
  const NO_AFTER = /빼|말고|싫|제외|안 ?가|필요 ?없|됐어|外し|抜い|除い|なし|いらな|いりませ|行かな|行きませ|やめ|は不要/;
  const NO_BEFORE = /不|别|去掉|取消|删|\bno\b|\bnot\b|n[’']t\b|without|remove|skip|avoid|drop/i;
  const RULES = [
    ['lesswalk', /(덜|적게|조금만|그만) ?걷|걷기.{0,4}(싫|힘)|걷는.{0,6}(줄|싫|힘)|다리.{0,3}아|가까운|少走|走不动|近一点|近的|不想走|太累|walk(ing)? less|less walk|shorter walk|closer|nearby|tired|歩.{0,6}(少|減|短|たくな)|あまり歩|疲れ|近い|近く/i],
    ['crowd', /붐비|사람.{0,3}많|혼잡|줄 ?(서|이 ?길|긴)|웨이팅|대기|人多|人少|拥挤|热闹|排队|crowd|busy|queue|long lines?|waiting|混ん|混雑|行列|人が多|並び/i],
    ['early', /일찍|빨리 ?(복귀|돌아)|早点|提前|早.{0,4}(回|返|戻|帰)|\bearl(y|ier)\b|sooner/i],
    ['spicy', /매운|매워|맵|辣|spicy|辛い|辛く/i], ['seafood', /해산물|생선|海鲜|seafood|\bfish\b|海鮮|魚介|シーフード/i],
    ['other', /다른 ?(코스|거|것|데|곳)|换.{0,3}(路线|一条|一个)|其他路线|别的路线|(another|other|different) (course|route|one|option)|(他|別|ほか)の(コース|ルート|もの|所)/i]
  ];

  // → [{ type: 'add'|'remove', cat } | { type }]
  function parse(text) {
    const s = String(text).trim();
    const found = CATS.map(([cat, re]) => { const m = re.exec(s); return m && { cat, from: m.index, to: m.index + m[0].length }; })
      .filter(Boolean).sort((a, b) => a.from - b.from);
    const out = found.map((f, i) => {
      const after = s.slice(f.to, found[i + 1]?.from ?? s.length), before = s.slice(found[i - 1]?.to ?? 0, f.from);
      return { type: NO_AFTER.test(after) || NO_BEFORE.test(before) ? 'remove' : 'add', cat: f.cat };
    });
    RULES.forEach(([type, re]) => { if (re.test(s)) out.push({ type }); });
    return out;
  }
  const api = { parse };
  if (typeof module !== 'undefined') module.exports = api; else root.Chat = api;
})(this);
