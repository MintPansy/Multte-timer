/* 화면 문구. {이름} 자리는 t()의 두 번째 인자로 채운다. */
(function (root) {
  const ko = {
    title: '물때타이머', tagline: '배 시간에서 거꾸로 짜는 골목 코스',
    tabTourist: '관광객 화면', tabMerchant: '사장님 화면', delayBtn: '시연: 20분 지연',
    sample: '예시 데이터 · 가상 상호 · 시연 시각 13:00부터 시작',
    sampleLive: '예시 데이터 · 가상 상호 · 실제 한국 시각 사용 중',
    intro1: '남은 시간에 맞는 코스', intro1d: '탑승 마감에서 거꾸로 계산해요.',
    intro2: '결제·가격 미리 확인', intro2d: '가게에 가기 전에 볼 수 있어요.',
    intro3: '늦으면 남은 코스만 다시', intro3d: '복귀 여유 30분을 남기고 짜요.',
    start: '시작하기', back: '← 뒤로', next: '다음', restart: '처음으로', change: '바꾸기', done: '완료', toCourse: '이 조건으로 코스 보기',
    deadline: '탑승 마감 시각 (한국 시각)', deadlineHint: '배 안내문의 시각이 한국 시각인지 확인하세요. 출항 시각이 아니라 탑승 마감 시각이에요.',
    clock: '현재 시각', clockDemo: '시연용 13:00', clockLive: '실제 시각', travel: '셔틀 정류장에서 배까지 이동 시간', min: '{n}분',
    usable: '골목에서 쓸 수 있는 시간', usableHow: '마감 {d} − 현재 {n} − 배까지 {t}분. 이 중 30분은 여유로 남겨요.',
    past: '탑승 마감이 이미 지났어요. 시각을 확인하고 선사나 터미널에 바로 문의하세요.', badTime: '탑승 마감 시각을 입력해 주세요.',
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
    payPrice: '결제·가격·주문 문장', won: '{n}원', payable: '결제: {x}', zhPending: '중국어 이름은 가게 확인 전이라 표시하지 않아요', showStaff: '큰따옴표 안 문장을 직원에게 보여 주세요.',
    minLeft: '출발까지 {n}분', overdue: '출발 시각이 지났어요. 바로 이동하고 선사에 연락하세요.',
    wait: '대기 있음 (예시)', coupon: '쿠폰(예시): {x}', refundNote: '실제 창구 위치와 환급 가능 여부는 매장이나 터미널에서 확인하세요.',
    routeTitle: '코스 그림', routeNote: '위치는 예시이고 실제 지도가 아니에요.', station: '정류장',
    nav: '길찾기', navMock: '시연용 안내예요. 실제 길안내는 연결되지 않았어요. {from} → {name}, 도보 약 {n}분',
    r_interest: '고른 관심사 {x}에 맞아요', r_pay: '{x} 결제 가능', r_refund: '환급 창구 방문을 고르셨어요', r_time: '남은 시간 안에 들를 수 있어요',
    delayed: '20분 늦어졌어요. 방문한 곳은 그대로 두고 남은 코스만 다시 짰어요.', dropped: '빠진 곳: {x}',
    onlyExtra: '고른 관심사에 맞는 가게는 지금 조건으로 들를 수 없어서, 추가 추천만 담았어요.',
    noCourse: '들를 수 있는 가게가 없어요.', noMore: '남은 시간에는 더 들르지 않는 편이 좋아요. 정류장으로 복귀하세요.', allDone: '코스를 모두 마쳤어요. 정류장으로 복귀하세요.',
    why_filter: '고른 조건을 모두 만족하는 영업 중인 가게가 없어요.',
    why_time: '여유 30분을 빼면 코스에 쓸 시간은 {budget}분인데, 가장 가까운 코스도 {need}분이 걸려요.',
    why_walk: '조건에 맞는 가게는 있지만 도보 제한을 넘어요.',
    relaxAsk: '아래 조건을 풀면 코스를 만들 수 있어요.', relaxBtn: '{x} 조건 풀기', relaxNone: '조건을 풀어도 시간 안에 다녀올 가게가 없어요. 바로 복귀하세요.',
    myCond: '내 조건', c_time: '시간', c_interest: '관심사', c_pay: '결제수단', c_avoid: '피할 것', c_refund: '환급 창구',
    timeSum: '마감 {d} · 배까지 {t}분', earlySum: ' · {n}분 일찍 복귀',
    changed: '바뀐 조건으로 코스를 다시 짰어요.', recalced: '지금 시각으로 남은 코스를 다시 짰어요.',
    late: '예정보다 늦어지고 있어요.', recalc: '지금 시각으로 다시 계산',
    chatTitle: '코스 바꾸기', chatOpen: '코스를 바꾸고 싶으면 아래에서 고르거나 적어 주세요. 정해진 낱말만 알아들어요.',
    qr_lesswalk: '덜 걷고 싶어요', qr_cafe: '카페 넣어줘', qr_crowd: '붐비는 곳 빼줘', qr_early: '30분 일찍 복귀할래', qr_other: '다른 코스 보기',
    inputLabel: '원하는 점 입력', send: '보내기',
    a_unknown: '잘 알아듣지 못했어요. "덜 걷고 싶어요", "카페 넣어줘", "붐비는 곳 빼줘", "일찍 복귀할래", "다른 코스"처럼 적어 주세요.',
    a_walk: '남은 도보를 {from}분에서 {to}분으로 줄였어요.', a_walkMin: '지금 조건에서는 도보 {n}분보다 줄일 수 없어서 그대로 뒀어요.',
    a_noPlan: '지금은 바꿀 코스가 없어요.', a_has: '남은 코스에 이미 있어요. {x}: {name}', a_added: '코스에 넣었어요: {name}',
    a_cantAdd: '시간이나 다른 조건 때문에 넣을 수 없어서 코스를 그대로 뒀어요: {x}', a_removed: '코스에서 뺐어요: {x}',
    a_avoid: '이제 빼고 고를게요: {x}', a_already: '이미 빼고 있어요: {x}', a_early: '복귀를 {n}분 앞당겼어요. 정류장에서 늦어도 {time}에 출발하세요.',
    a_earlyMax: '이미 {n}분 앞당겼어요. 더 당기려면 지금 정류장으로 복귀하세요.',
    a_refundOn: '환급 창구를 조건에 넣었어요.', a_refundDone: '환급 창구는 이미 들렀어요.', a_other: '다른 코스를 골랐어요.', a_otherNone: '더 보여드릴 코스가 없어서 처음 추천으로 돌아왔어요.',
    a_course: '남은 코스: {x}', a_none: '이 조건으로는 들를 가게가 없어요. 위의 안내를 확인해 주세요.',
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
