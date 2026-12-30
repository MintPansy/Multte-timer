/* 예시 데이터. 상호는 모두 가상이고 위치·가격·대기·쿠폰은 실제 정보가 아니다.
   x, y: 셔틀 정류장(0,0)에서의 도보 분 / stay: 머무는 시간(분)
   menu.ok: 가게가 중국어 번역을 확인했는지 여부 */
(function (root) {
  const HOME = { x: 0, y: 0 };
  const STORES = [
    { id: 'a', cat: 'cafe', name: { ko: '카페 A', zh: '咖啡店 A' }, x: 5, y: 3, stay: 35, wait: false, tags: [], pay: ['alipay', 'card', 'cash'],
      menu: [{ name: '아메리카노', zh: '美式咖啡', price: 4500, ok: true }, { name: '감귤 라떼', zh: '柑橘拿铁', price: 5500, ok: false }],
      coupon: { ko: '음료 2잔 주문 시 500원 할인', zh: '点2杯饮料减500韩元' } },
    { id: 'b', cat: 'craft', name: { ko: '공방 B', zh: '手工坊 B' }, x: 7, y: 5, stay: 30, wait: false, tags: [], pay: ['alipay', 'wechat', 'card'],
      menu: [{ name: '귤 비누 만들기', zh: '橘子香皂体验', price: 12000, ok: true }],
      coupon: { ko: '체험하면 포장 무료', zh: '参加体验免费包装' } },
    { id: 'c', cat: 'snack', name: { ko: '간식 가게 C', zh: '小吃店 C' }, x: 4, y: 7, stay: 10, wait: false, tags: [], pay: ['alipay', 'wechat', 'card', 'cash'],
      menu: [{ name: '감귤 찹쌀떡', zh: '柑橘糯米糕', price: 3000, ok: true }], coupon: null },
    { id: 'd', cat: 'souvenir', name: { ko: '기념품 D', zh: '纪念品店 D' }, x: 5, y: 2, stay: 15, wait: true, tags: [], pay: ['alipay', 'wechat', 'card', 'cash'],
      menu: [{ name: '귤 키링', zh: '橘子钥匙扣', price: 7000, ok: true }],
      coupon: { ko: '2개 사면 10% 할인', zh: '买2件享9折' } },
    { id: 'e', cat: 'snack', name: { ko: '분식 E', zh: '小食店 E' }, x: 3, y: 4, stay: 20, wait: false, tags: ['spicy', 'seafood'], pay: ['alipay', 'wechat', 'card', 'cash'],
      menu: [{ name: '떡볶이', zh: '辣炒年糕', price: 5000, ok: true }], coupon: null },
    { id: 'f', cat: 'souvenir', name: { ko: '소품점 F', zh: '杂货店 F' }, x: 10, y: 6, stay: 15, wait: false, tags: [], pay: ['wechat', 'card'],
      menu: [{ name: '엽서 세트', zh: '明信片套装', price: 6000, ok: true }], coupon: null },
    { id: 'g', cat: 'cafe', name: { ko: '카페 G', zh: '咖啡店 G' }, x: 2, y: 6, stay: 35, wait: true, tags: [], pay: ['wechat', 'card'],
      menu: [{ name: '한라봉 차', zh: '汉拿峰茶', price: 6000, ok: false }], coupon: null },
    { id: 'h', cat: 'craft', name: { ko: '공방 H', zh: '手工坊 H' }, x: 8, y: 3, stay: 30, wait: false, tags: [], pay: ['card', 'cash'],
      menu: [{ name: '미니 돌하르방 색칠', zh: '迷你石头爷爷彩绘', price: 10000, ok: true }], coupon: null },
    { id: 'i', cat: 'souvenir', name: { ko: '선물 가게 I', zh: '礼品店 I' }, x: 6, y: 2, stay: 20, wait: false, tags: [], pay: ['alipay', 'wechat', 'card', 'cash'],
      menu: [{ name: '감귤 향초', zh: '柑橘香薰蜡烛', price: 9000, ok: true }], coupon: null }
  ];
  const REFUND = { id: 'r', cat: 'refund', name: { ko: '환급 창구 (위치 예시)', zh: '退税柜台（位置为示例）' }, x: 6, y: 4, stay: 10 };
  const api = { HOME, STORES, REFUND };
  if (typeof module !== 'undefined') module.exports = api; else root.Data = api;
})(this);
