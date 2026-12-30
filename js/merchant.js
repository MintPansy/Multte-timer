/* 사장님이 바꾼 가게 정보: 검증, 저장, 불러오기. */
(function (root) {
  const KEY = 'multte.merchant.v1';
  const PAYS = ['alipay', 'wechat', 'card', 'cash'];
  // 번역 언어와 그 언어로 볼 수 있는 최소 조건
  const TR = { zh: /\p{Script=Han}/u, en: /[A-Za-z]/, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u };
  const MAX_PRICE = 1000000;

  const parsePrice = v => {
    const s = String(v).trim().replace(/,/g, '');
    if (!/^\d+$/.test(s)) return null;
    const n = Number(s);
    return n >= 1 && n <= MAX_PRICE ? n : null;
  };

  // draft: { closed, pay, menu:[{ name, zh, en, ja, price }] } → { errors, value }
  function validate(draft) {
    const errors = {};
    const menu = draft.menu.map((m, i) => {
      const name = String(m.name).trim(), tr = {}, price = parsePrice(m.price);
      if (!name || name.length > 30) errors['name' + i] = 'errName';
      for (const l in TR) {
        tr[l] = String(m[l] ?? '').trim();
        if (tr[l] && (tr[l].length > 40 || !TR[l].test(tr[l]) || /[가-힣]/.test(tr[l]))) errors[l + i] = 'err_' + l;
      }
      if (price === null) errors['price' + i] = 'errPrice';
      return { name, ...tr, price, ok: true };
    });
    const pay = PAYS.filter(p => draft.pay.includes(p));
    if (!pay.length) errors.pay = 'errPay';
    return { errors, value: Object.keys(errors).length ? null : { closed: !!draft.closed, pay, menu } };
  }

  const pick = s => ({ closed: !!s.closed, pay: [...s.pay], menu: s.menu.map(m => ({ ...m })) });

  // 저장소가 막혀 있거나 값이 깨졌으면 기본값을 쓴다.
  function load(storage, base) {
    try {
      const saved = JSON.parse(storage().getItem(KEY));
      if (!saved || !Array.isArray(saved.menu) || !Array.isArray(saved.pay) || saved.menu.length !== base.menu.length) return pick(base);
      return validate(saved).value || pick(base);
    } catch { return pick(base); }
  }
  function save(storage, value) {
    try { storage().setItem(KEY, JSON.stringify(value)); return true; } catch { return false; }
  }
  function clear(storage) {
    try { storage().removeItem(KEY); return true; } catch { return false; }
  }

  const api = { KEY, PAYS, TR, parsePrice, validate, pick, load, save, clear };
  if (typeof module !== 'undefined') module.exports = api; else root.Merchant = api;
})(this);
