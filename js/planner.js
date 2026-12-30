/* 시간 계산과 코스 추천. 화면과 무관한 순수 함수만 둔다. 시각은 모두 0시부터의 분. */
(function (root) {
  const { HOME, REFUND } = typeof module !== 'undefined' ? require('./data.js') : root.Data;
  const SPARE = 30;      // 코스가 끝난 뒤 반드시 남기는 여유
  const MAX_STORES = 3;
  const MAX_WALK = 25;   // '긴 도보'를 피할 때 남은 코스의 도보 합계 상한

  const toMin = t => {
    const m = /^(\d{2}):(\d{2})$/.exec(t || '');
    return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
  };
  const hm = m => {
    const d = ((m % 1440) + 1440) % 1440;
    return String(Math.floor(d / 60)).padStart(2, '0') + ':' + String(d % 60).padStart(2, '0');
  };
  const walk = (p, q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  const METERS = 70;     // 도보 1분에 가는 거리(m), 예시
  // 두 지점 사이의 교통수단별 예시 시간. 기다리는 시간을 포함하고, 가까우면 도보만 돌려준다.
  function modes(from, to) {
    const min = walk(from, to), meters = min * METERS;
    return { meters, walk: min, ...(min >= 5 ? { bus: 8 + Math.ceil(meters / 250), taxi: 4 + Math.ceil(meters / 350) } : {}) };
  }
  // 같은 업종 평균보다 방문이 적은 가게
  function quiet(s, stores) {
    const same = stores.filter(x => x.cat === s.cat);
    return s.visits < same.reduce((n, x) => n + x.visits, 0) / same.length;
  }
  const usable = (deadline, now, travel) => deadline - now - travel;

  const emptyCond = () => ({ interest: [], extra: [], pay: [], avoid: [], refund: false, early: 0, maxWalk: MAX_WALK, must: null });
  // 셔틀 정류장에서 늦어도 출발해야 하는 시각
  const leaveAt = (deadline, travel, cond) => deadline - travel - cond.early;

  // 관심사를 골랐으면 그 종류와, 사용자가 '한 곳 더 추가'로 넣은 가게(extra)만 쓴다.
  const eligible = (s, cond) => !s.closed
    && (!cond.interest.length || cond.interest.includes(s.cat) || cond.extra.includes(s.id))
    && (!cond.pay.length || s.pay.some(p => cond.pay.includes(p)))
    && !cond.avoid.includes(s.cat)
    && !s.tags.some(x => cond.avoid.includes(x))
    && !(s.wait && cond.avoid.includes('crowd'));

  const keyOf = route => route.filter(s => s !== REFUND).map(s => s.id).sort().join('');

  /* ctx: { now, pos, leaveAt, stores, visited:[id], cond, prefer:[id], exclude:[key] }
     방문한 곳은 다시 넣지 않고 pos에서 이어지는 나머지만 계획한다. */
  function plan(ctx) {
    const { cond } = ctx;
    if (cond.must) {
      const withMust = search(ctx, cond.must);
      if (withMust) return withMust;
    }
    return search(ctx, null);
  }

  function search(ctx, must) {
    const { now, pos, stores, visited, cond, prefer = [], exclude = [] } = ctx;
    const budget = ctx.leaveAt - SPARE - now;
    const pool = stores.filter(s => !visited.includes(s.id) && eligible(s, cond));
    const seen = visited.filter(id => id !== REFUND.id);
    const seenCats = stores.filter(s => seen.includes(s.id)).map(s => s.cat);
    const slots = Math.max(must ? 1 : 0, MAX_STORES - seen.length);
    const needRefund = cond.refund && !visited.includes(REFUND.id);
    const avoidWalk = cond.avoid.includes('longwalk');
    const calm = new Set(pool.filter(s => quiet(s, stores)));
    let best = null;

    const consider = (route, count, walking, spent, last) => {
      const back = walk(last, HOME), total = spent + back, allWalk = walking + back;
      if (needRefund && !route.includes(REFUND)) return;
      if (avoidWalk && allWalk > cond.maxWalk) return;
      const picked = route.filter(s => s !== REFUND);
      if (must && !picked.some(s => s.cat === must)) return;
      if (exclude.includes(keyOf(route))) return;
      const hits = picked.filter(s => cond.interest.includes(s.cat));
      const newCats = new Set(hits.map(s => s.cat).filter(c => !seenCats.includes(c))).size;
      const score = newCats * 100 + hits.length * 20 + count * 5
        + picked.filter(s => prefer.includes(s.id)).length * 30
        // 조건이 비슷할 때만 방문이 적은 가게를 조금 앞세운다. 관심사 점수보다 훨씬 작다.
        + picked.filter(s => calm.has(s)).length * 3
        - allWalk * (avoidWalk ? 3 : 0.2) - (count ? 0 : 1000);
      if (!best || score > best.score) best = { route, score, total, walking: allWalk, back, hits: hits.length };
    };
    const grow = (route, count, walking, spent, last) => {
      if (route.length) consider(route, count, walking, spent, last);
      const next = count < slots ? pool.filter(s => !route.includes(s)) : [];
      if (needRefund && !route.includes(REFUND)) next.push(REFUND);
      for (const s of next) {
        const w = walk(last, s);
        if (spent + w + s.stay + walk(s, HOME) > budget) continue;
        grow([...route, s], count + (s === REFUND ? 0 : 1), walking + w, spent + w + s.stay, s);
      }
    };
    grow([], 0, 0, 0, pos);
    if (!best) return null;

    let t = now, prev = pos;
    const stops = best.route.map(s => {
      const w = walk(prev, s), arrive = t + w, depart = arrive + s.stay;
      t = depart; prev = s;
      return { id: s.id, walk: w, arrive, depart, extra: s !== REFUND && cond.interest.length > 0 && !cond.interest.includes(s.cat) };
    });
    return {
      stops, back: best.back, end: t + best.back, walking: best.walking, hits: best.hits,
      storeCount: stops.filter(s => s.id !== REFUND.id).length, key: keyOf(best.route)
    };
  }

  // 조건 하나를 푼 새 조건. key: 'interest' | 'pay' | 'refund' | 'early' | 'avoid:<항목>'
  function relax(cond, key) {
    const c = { ...cond };
    if (key === 'interest') c.interest = c.extra = [];
    else if (key === 'pay') c.pay = [];
    else if (key === 'refund') c.refund = false;
    else if (key === 'early') c.early = 0;
    else {
      c.avoid = cond.avoid.filter(a => a !== key.slice(6));
      if (key === 'avoid:longwalk') c.maxWalk = MAX_WALK;
    }
    return c;
  }

  /* 들를 가게가 없는 이유와, 풀면 코스가 생기는 조건 묶음 목록.
     why: 'filter' 조건에 맞는 가게 없음 / 'time' 시간 부족 / 'walk' 도보 제한 */
  function diagnose(ctx) {
    const { cond, pos } = ctx;
    const works = c => {
      const p = plan({ ...ctx, cond: c, leaveAt: ctx.leaveAt + cond.early - c.early, prefer: [], exclude: [] });
      return !!p && p.storeCount > 0;
    };
    const keys = cond.interest.length ? ['interest'] : [];
    if (cond.pay.length) keys.push('pay');
    cond.avoid.forEach(a => keys.push('avoid:' + a));
    if (cond.refund && !ctx.visited.includes(REFUND.id)) keys.push('refund');
    if (cond.early) keys.push('early');
    let options = keys.filter(k => works(relax(cond, k))).map(k => [k]);
    if (!options.length && keys.length > 1 && works(keys.reduce(relax, cond))) {
      // 하나로는 부족하면 꼭 필요한 조건만 남긴 묶음을 제안한다.
      options = [keys.reduce((need, k) => {
        const rest = need.filter(x => x !== k);
        return works(rest.reduce(relax, cond)) ? rest : need;
      }, keys)];
    }

    const budget = Math.max(0, ctx.leaveAt - SPARE - ctx.now);
    const pool = ctx.stores.filter(s => !ctx.visited.includes(s.id) && eligible(s, cond));
    const needRefund = cond.refund && !ctx.visited.includes(REFUND.id);
    const need = Math.min(...pool.map(s => s.stay + (needRefund
      ? REFUND.stay + walk(s, REFUND) + Math.min(walk(pos, s) + walk(REFUND, HOME), walk(pos, REFUND) + walk(s, HOME))
      : walk(pos, s) + walk(s, HOME))));
    const why = !pool.length ? 'filter' : need > budget ? 'time' : 'walk';
    return { why, need: pool.length ? need : null, budget, options };
  }

  // 고르지 않은 종류에서, 지금 코스(keep)를 그대로 두고 더 넣을 수 있는 가게 중 가장 빨리 끝나는 곳. 없으면 null.
  function addOne(ctx, keep) {
    const { cond, visited } = ctx;
    if (!cond.interest.length) return null;
    const stay = keep.filter(id => id !== REFUND.id);
    let best = null;
    for (const s of ctx.stores) {
      if (cond.interest.includes(s.cat) || visited.includes(s.id) || stay.includes(s.id)) continue;
      const c = { ...cond, extra: [...cond.extra, s.id] };
      const p = plan({ ...ctx, cond: c, stores: ctx.stores.filter(x => x === s || stay.includes(x.id) || visited.includes(x.id)), prefer: [...stay, s.id], exclude: [] });
      if (p && [...stay, s.id].every(id => p.stops.some(x => x.id === id)) && (!best || p.end < best.end)) best = { id: s.id, cond: c, end: p.end };
    }
    return best;
  }

  // ids를 모두 들러 정류장까지 가는 데 걸리는 최소 시간
  function minTime(from, list) {
    if (!list.length) return walk(from, HOME);
    return Math.min(...list.map(s => walk(from, s) + s.stay + minTime(s, list.filter(x => x !== s))));
  }
  // 다시 짠 뒤 빠진 가게의 이유. kept: 남은 코스의 id / over: 넣으면 모자라는 분
  function whyDropped(ctx, id, kept) {
    const s = ctx.stores.find(x => x.id === id);
    if (s && s.closed) return { why: 'closed' };
    if (s && !eligible(s, ctx.cond)) return { why: 'cond' };
    const ids = new Set([...kept, id]);
    if (ctx.cond.refund && !ctx.visited.includes(REFUND.id)) ids.add(REFUND.id);
    const over = minTime(ctx.pos, [...ctx.stores, REFUND].filter(x => ids.has(x.id))) - (ctx.leaveAt - SPARE - ctx.now);
    return over > 0 ? { why: 'time', over } : { why: 'swap' };
  }

  /* 여유 'ok' / 서두르기 'hurry' / 바로 복귀 'return'
     지금 자리와 다음 가게 중 정류장에서 더 먼 쪽을 기준으로 보수적으로 본다. */
  function status({ now, leaveAt, pos, next }) {
    const home = Math.max(walk(pos, HOME), next ? walk(next, HOME) : 0);
    const margin = leaveAt - SPARE - now - home;
    return margin <= 0 ? 'return' : margin <= 30 ? 'hurry' : 'ok';
  }

  const api = { SPARE, MAX_STORES, MAX_WALK, toMin, hm, walk, modes, quiet, usable, leaveAt, emptyCond, eligible, plan, relax, diagnose, addOne, whyDropped, status };
  if (typeof module !== 'undefined') module.exports = api; else root.Planner = api;
})(this);
