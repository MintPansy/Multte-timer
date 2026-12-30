/* 예시 데이터. 상호는 모두 가상이고 위치·가격·대기·쿠폰은 실제 정보가 아니다.
   x, y: 셔틀 정류장(0,0)에서의 도보 분 / stay: 머무는 시간(분)
   area: 가까운 동네 / pick: 'old' 오래된 가게, 'hidden' 숨은 가게 / note: 소개 한 줄
   visits: 가상의 최근 방문 수. 추천 순서에만 쓰고 화면에는 숫자를 보여 주지 않는다.
   menu.ok: 가게가 번역(zh, en, ja)을 확인했는지 여부 */
(function (root) {
  const HOME = { x: 0, y: 0 };
  const STORES = [
    { id: 'a', area: 'chilseong', visits: 60, pick: 'old', note: { ko: '주인이 직접 볶은 원두를 써요', zh: '店主亲自烘焙咖啡豆', en: 'The owner roasts the beans', ja: '店主が自分で豆を焙煎' },
      cat: 'cafe', name: { ko: '카페 A', zh: '咖啡店 A', en: 'Cafe A', ja: 'カフェ A' }, x: 5, y: 3, stay: 35, wait: false, tags: [], pay: ['alipay', 'card', 'cash'],
      menu: [{ name: '아메리카노', zh: '美式咖啡', en: 'Americano', ja: 'アメリカーノ', price: 4500, ok: true }, { name: '감귤 라떼', zh: '柑橘拿铁', en: 'Tangerine latte', ja: 'みかんラテ', price: 5500, ok: false }],
      coupon: { ko: '음료 2잔 주문 시 500원 할인', zh: '点2杯饮料减500韩元', en: '500 won off when you order 2 drinks', ja: 'ドリンク2杯の注文で500ウォン割引' } },
    { id: 'b', area: 'sanji', visits: 90, pick: 'hidden', note: { ko: '골목 안쪽의 작은 작업실이에요', zh: '藏在小巷里的小工作室', en: 'A small studio down an alley', ja: '路地の奥にある小さな工房' },
      cat: 'craft', name: { ko: '공방 B', zh: '手工坊 B', en: 'Craft Studio B', ja: '工房 B' }, x: 7, y: 5, stay: 30, wait: false, tags: [], pay: ['alipay', 'wechat', 'card'],
      menu: [{ name: '귤 비누 만들기', zh: '橘子香皂体验', en: 'Tangerine soap making', ja: 'みかん石けん作り', price: 12000, ok: true }],
      coupon: { ko: '체험하면 포장 무료', zh: '参加体验免费包装', en: 'Free wrapping with any workshop', ja: '体験すると包装無料' } },
    { id: 'c', area: 'tapdong', visits: 40, pick: 'old', note: { ko: '찹쌀떡을 매일 아침 빚어요', zh: '每天早上手工制作糯米糕', en: 'Rice cakes shaped by hand each morning', ja: '毎朝手作りするお餅' },
      cat: 'snack', name: { ko: '간식 가게 C', zh: '小吃店 C', en: 'Snack Shop C', ja: 'おやつ店 C' }, x: 4, y: 7, stay: 10, wait: false, tags: [], pay: ['alipay', 'wechat', 'card', 'cash'],
      menu: [{ name: '감귤 찹쌀떡', zh: '柑橘糯米糕', en: 'Tangerine rice cake', ja: 'みかん餅', price: 3000, ok: true }], coupon: null },
    { id: 'd', area: 'chilseong', visits: 150, pick: null, note: { ko: '제주 감귤 소품이 많아요', zh: '有很多济州柑橘主题小物', en: 'Lots of tangerine-themed goods', ja: 'みかんモチーフの小物が豊富' },
      cat: 'souvenir', name: { ko: '기념품 D', zh: '纪念品店 D', en: 'Souvenir Shop D', ja: 'お土産店 D' }, x: 5, y: 2, stay: 15, wait: true, tags: [], pay: ['alipay', 'wechat', 'card', 'cash'],
      menu: [{ name: '귤 키링', zh: '橘子钥匙扣', en: 'Tangerine keyring', ja: 'みかんキーホルダー', price: 7000, ok: true }],
      coupon: { ko: '2개 사면 10% 할인', zh: '买2件享9折', en: '10% off when you buy 2', ja: '2点購入で10%割引' } },
    { id: 'e', area: 'gwandeok', visits: 120, pick: 'old', note: { ko: '동네 사람들이 자주 찾는 분식집이에요', zh: '附近居民常去的小食店', en: 'A snack bar locals often visit', ja: '地元の人がよく通う軽食店' },
      cat: 'snack', name: { ko: '분식 E', zh: '小食店 E', en: 'Korean Snack Bar E', ja: '軽食店 E' }, x: 3, y: 4, stay: 20, wait: false, tags: ['spicy', 'seafood'], pay: ['alipay', 'wechat', 'card', 'cash'],
      menu: [{ name: '떡볶이', zh: '辣炒年糕', en: 'Tteokbokki (spicy rice cakes)', ja: 'トッポッキ', price: 5000, ok: true }], coupon: null },
    { id: 'f', area: 'sanji', visits: 45, pick: 'hidden', note: { ko: '동네 작가의 엽서를 팔아요', zh: '出售本地创作者的明信片', en: 'Postcards by neighborhood artists', ja: '地元作家のポストカードを販売' },
      cat: 'souvenir', name: { ko: '소품점 F', zh: '杂货店 F', en: 'Gift & Goods F', ja: '雑貨店 F' }, x: 10, y: 6, stay: 15, wait: false, tags: [], pay: ['wechat', 'card'],
      menu: [{ name: '엽서 세트', zh: '明信片套装', en: 'Postcard set', ja: 'ポストカードセット', price: 6000, ok: true }], coupon: null },
    { id: 'g', area: 'tapdong', visits: 130, pick: null, note: { ko: '제철 과일차를 내려요', zh: '提供当季水果茶', en: 'Teas made with seasonal fruit', ja: '旬の果物のお茶を提供' },
      cat: 'cafe', name: { ko: '카페 G', zh: '咖啡店 G', en: 'Cafe G', ja: 'カフェ G' }, x: 2, y: 6, stay: 35, wait: true, tags: [], pay: ['wechat', 'card'],
      menu: [{ name: '한라봉 차', zh: '汉拿峰茶', en: 'Hallabong citrus tea', ja: 'ハルラボン茶', price: 6000, ok: false }], coupon: null },
    { id: 'h', area: 'dongmun', visits: 50, pick: 'hidden', note: { ko: '한 번에 네 명까지 체험해요', zh: '每次最多4人体验', en: 'Up to four people per session', ja: '1回4人までの体験' },
      cat: 'craft', name: { ko: '공방 H', zh: '手工坊 H', en: 'Craft Studio H', ja: '工房 H' }, x: 8, y: 3, stay: 30, wait: false, tags: [], pay: ['card', 'cash'],
      menu: [{ name: '미니 돌하르방 색칠', zh: '迷你石头爷爷彩绘', en: 'Mini stone statue painting', ja: 'ミニ石像の色塗り', price: 10000, ok: true }], coupon: null },
    { id: 'i', area: 'chilseong', visits: 70, pick: null, note: { ko: '감귤 향 제품을 직접 만들어요', zh: '自制柑橘香味产品', en: 'Makes its own tangerine-scented goods', ja: 'みかんの香りの商品を手作り' },
      cat: 'souvenir', name: { ko: '선물 가게 I', zh: '礼品店 I', en: 'Gift Shop I', ja: 'ギフト店 I' }, x: 6, y: 2, stay: 20, wait: false, tags: [], pay: ['alipay', 'wechat', 'card', 'cash'],
      menu: [{ name: '감귤 향초', zh: '柑橘香薰蜡烛', en: 'Tangerine scented candle', ja: 'みかんアロマキャンドル', price: 9000, ok: true }], coupon: null }
  ];
  const REFUND = { id: 'r', area: 'chilseong', cat: 'refund', name: { ko: '환급 창구 (위치 예시)', zh: '退税柜台（位置为示例）', en: 'Tax refund counter (sample location)', ja: '免税払い戻しカウンター（位置は例）' }, x: 6, y: 4, stay: 10 };
  // 카페 A 사장님 리포트의 예시 숫자 (최근 7일). 실제 집계가 아니고 추천 계산에도 쓰지 않는다.
  // cond: 손님이 고른 조건 / shown: 코스에 나온 횟수 / visited: 방문 완료 횟수. 첫 줄을 요약 문장에 쓴다.
  const REPORT = [
    { cond: 'cafe', shown: 42, visited: 9 },
    { cond: 'alipay', shown: 31, visited: 7 },
    { cond: 'card', shown: 18, visited: 4 },
    { cond: 'longwalk', shown: 12, visited: 3 }
  ];
  const api = { HOME, STORES, REFUND, REPORT };
  if (typeof module !== 'undefined') module.exports = api; else root.Data = api;
})(this);
