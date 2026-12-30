/* 화면 문구. {이름} 자리는 t()의 두 번째 인자로 채운다. */
(function (root) {
  const ko = {
    title: '물때타이머', tagline: '배 시간에서 거꾸로 짜는 골목 코스',
    tabTourist: '관광객 화면', tabMerchant: '사장님 화면', delayBtn: '시연: 20분 지연',
    sample: '예시 데이터 · 가상 상호 · 현재 시각 13:00 고정 시연',
    intro1: '남은 시간에 맞는 코스', intro1d: '탑승 마감에서 거꾸로 계산해요.',
    intro2: '결제·가격 미리 확인', intro2d: '가게에 가기 전에 볼 수 있어요.',
    intro3: '늦으면 남은 코스만 다시', intro3d: '복귀 여유 30분을 남기고 짜요.',
    start: '시작하기', back: '← 뒤로', next: '다음', restart: '처음으로', redo: '조건 바꾸기',
    deadline: '탑승 마감 시각', travel: '셔틀 정류장에서 배까지 이동 시간', min: '{n}분',
    usable: '골목에서 쓸 수 있는 시간',
    tooShort: '지금은 코스를 추천하기 어려워요. 바로 복귀하세요.',
    chatHello: '쓸 수 있는 시간은 {n}분이에요. 몇 가지만 여쭤볼게요.',
    q_interest: '어떤 곳이 궁금하세요?', q_pay: '쓸 결제수단을 골라 주세요.',
    q_avoid: '피하고 싶은 것이 있나요? 없으면 바로 다음을 누르세요.', q_refund: '면세 환급 창구에 들를까요?',
    none: '없음', yes: '들를게요', no: '괜찮아요',
    cafe: '카페', souvenir: '기념품', snack: '간식', craft: '공방 체험', refund: '환급',
    alipay: '알리페이', wechat: '위챗페이', card: '카드', cash: '현금',
    seafood: '해산물', spicy: '매운 음식', longwalk: '긴 도보', crowd: '붐비는 곳',
    leaveBy: '셔틀 정류장에서 늦어도 출발', nextStore: '다음: {name} · {time} 도착', goBack: '다음: 셔틀 정류장으로 복귀',
    st_ok: '여유', st_hurry: '서두르기', st_return: '바로 복귀',
    walkMin: '도보 {n}분', visited: '방문 완료', extra: '추가 추천',
    backStop: '셔틀 정류장 {time} 도착', spareLeft: '출발 마감까지 여유 {n}분',
    quiet: '주택가에서는 조용히 걸어주세요.', noGuarantee: '예상 시간이며 탑승을 보장하지 않아요.',
    payPrice: '결제·가격', won: '{n}원',
    r_interest: '고른 관심사 {x}에 맞아요', r_pay: '{x} 결제 가능', r_refund: '환급 창구 방문을 고르셨어요', r_time: '남은 시간 안에 들를 수 있어요',
    delayed: '20분 늦어졌어요. 방문한 곳은 그대로 두고 남은 코스만 다시 짰어요.', dropped: '빠진 곳: {x}',
    onlyExtra: '고른 관심사에 맞는 가게는 지금 조건으로 들를 수 없어서, 추가 추천만 담았어요.',
    noCourse: '들를 수 있는 가게가 없어요.', noMore: '남은 시간에는 더 들르지 않는 편이 좋아요. 정류장으로 복귀하세요.', allDone: '코스를 모두 마쳤어요. 정류장으로 복귀하세요.',
    why_filter: '고른 조건을 모두 만족하는 영업 중인 가게가 없어요.',
    why_time: '여유 30분을 빼면 코스에 쓸 시간은 {budget}분인데, 가장 가까운 코스도 {need}분이 걸려요.',
    why_walk: '조건에 맞는 가게는 있지만 도보 제한을 넘어요.',
    relaxAsk: '아래 조건을 풀면 코스를 만들 수 있어요.', relaxBtn: '{x} 조건 풀기', relaxNone: '조건을 풀어도 시간 안에 다녀올 가게가 없어요. 바로 복귀하세요.',
    k_pay: '결제수단', k_refund: '환급 창구', k_early: '일찍 복귀'
  };
  const dict = { ko };
  let lang = 'ko';
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const api = {
    dict,
    t: (key, vars = {}) => fill(dict[lang][key] ?? key, vars),
    get lang() { return lang; },
    set lang(v) { if (dict[v]) lang = v; }
  };
  if (typeof module !== 'undefined') module.exports = api; else root.I18n = api;
})(this);
