import { mapFor } from './catalog.js'
export const isBoost = (g,t) => t % 12 === mapFor(g.map).boost
export const isSafe = (g,t) => t % 12 === mapFor(g.map).safe
// Đường chạy 48 ô (vị trí 0–47 tính từ ô xuất quân của mỗi nhà), chuồng 6 bậc (48–53), đích = 54.
export const N = 48, GOAL = 54, TURN = 25, MAXI = 2
export const BOOST = [3, 15, 27, 39], SAFE = [9, 21, 33, 45]
export const START = s => s * 12
export const tileOf = (s, p) => p < 0 || p > 47 ? -1 : (START(s) + p) % N
export const rnd = n => Math.floor(Math.random() * n)

export const SEAT = [
  { n: 'Chôm Chôm', c: '#ff4f79', m: '#b8124a' },
  { n: 'Việt Quất', c: '#4b7bff', m: '#2335a8' },
  { n: 'Bé Ổi', c: '#35c46a', m: '#ff7fa0' },
  { n: 'Xoài Non', c: '#ffbe1a', m: '#ff7a00' }
]
export const ITEMS = {
  banana: { n: 'Vỏ chuối', d: 'Thả vỏ chuối ngay sau ngựa đi đầu của bạn. Ngựa nào chạy qua cũng trượt chân, dừng luôn tại đó.' },
  rocket: { n: 'Tên lửa', d: 'Nhân đôi số bước. Không nhân khi xuất quân hoặc khi chọn bậc trong luật xếp chuồng.' },
  bubble: { n: 'Bong bóng', d: 'Bọc bong bóng cả nhà: không ai đá được ngựa của bạn cho tới lượt sau.' },
  hammer: { n: 'Búa bông', d: 'Gõ con ngựa địch đi xa nhất đứng trong 6 ô phía trước ngựa bạn. Nó lùi 4 ô.' },
  ice: { n: 'Đóng băng', d: 'Nhà chơi kế tiếp bị đóng băng, mất một lượt.' },
  dice2: { n: 'Xúc xắc đôi', d: 'Đổ hai viên một lúc, chọn viên bạn thích.' }
}
export const IK = Object.keys(ITEMS)

// Ván lưu trước khi có tuỳ chọn vẫn dùng luật nhảy qua quân.
export const defaults = { block: 1, stack: 0, sixOnly: 0, fast: 0 }
export function options(o = {}) {
  return Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, [0, 1].includes(o[k]) ? o[k] : v]))
}
// Máy cầm thay: ghế máy, người đã rời, hoặc hết giờ hai lần liền.
export const auto = p => !!(p.b || p.off || p.idle >= 2)
export const canStart = (g, d) => d === 6 || d === 1 && !g.opts?.sixOnly
export function home(g, s) {
  if (!g.opts?.stack) return g.x[s].filter(p => p === GOAL).length
  let n = 0
  while (n < g.H && g.x[s].includes(53 - n)) n++
  return n
}
export const parked = (g, s, p) => p === GOAL || !!g.opts?.stack && p >= GOAL - home(g, s)
export const seated = g => g.P.map((p, s) => p ? s : -1).filter(s => s >= 0)
export const progress = (g, s) => g.x[s].reduce((a, p) => a + (p < 0 ? 0 : p + 1), 0)

export function who(g, t) {
  for (let s = 0; s < 4; s++) {
    const x = g.x[s] || []
    for (let h = 0; h < x.length; h++) if (x[h] >= 0 && x[h] <= 47 && tileOf(s, x[h]) === t) return [s, h]
  }
  return null
}
const at = (g, s, r) => { if (r <= 47) return who(g, tileOf(s, r)); const h = g.x[s].indexOf(r); return h < 0 ? null : [s, h] }
// không đá được: đang có bong bóng, hoặc đứng trên ô nấm (chế độ Vui nhộn)
export const prot = (g, o, t) => g.sh[o[0]] > 0 || !!g.m && isSafe(g,t)
const banAt = (g, t) => !!g.m && g.ban.includes(t)
const freeTile = (g, t) => t % 12 !== 0 && !(g.opts?.stack && t % 12 === 11) && !isBoost(g,t) && !isSafe(g,t) && !who(g, t) && !g.box.includes(t) && !g.ban.includes(t)
function spawnBox(g) { for (let i = 0; i < 80; i++) { const t = rnd(N); if (freeTile(g, t)) { g.box.push(t); return } } }

// Cả đường thường, tên lửa và đoạn cầu vồng đều phải xét từng ô từ gần đến xa.
function trace(g, s, h, from, to) {
  const path = []
  for (let r = from + 1; r <= to; r++) {
    path.push(r)
    if (r <= 47 && banAt(g, tileOf(s, r))) return { h, path, to: r, kick: null, slip: 1 }
    if (r === GOAL || (r < to && !g.opts?.block)) continue
    const o = at(g, s, r)
    if (!o) continue
    if (r < to) return { reason: 'block', by: o }
    if (o[0] === s) return { reason: 'own', by: o }
    if (prot(g, o, tileOf(s, r))) return { reason: 'safe', by: o }
    return { h, path, to, kick: o }
  }
  return { h, path, to, kick: null }
}
export function inspectMove(g, s, h, d) {
  const p = g.x[s][h]
  if (p == null || !d || parked(g, s, p)) return { reason: 'done' }
  if (p < 0) return canStart(g, d) ? trace(g, s, h, -1, 0) : { reason: 'start' }
  if (g.opts?.stack && p >= 47) {
    // Tại cửa chuồng, vào thẳng bậc đúng mặt xúc xắc. Sau đó chỉ leo từng bậc.
    if (p > 47 && d !== p - 46) return { reason: 'rank', need: p - 46 }
    return trace(g, s, h, p, 47 + d)
  }
  const to = p + (g.x2 ? d * 2 : d)
  if (g.opts?.stack && to > 47) return { reason: 'gate', need: 47 - p }
  if (to > GOAL) return { reason: 'over', need: GOAL - p }
  return trace(g, s, h, p, to)
}
export function moveFor(g, s, h, d) {
  const mv = inspectMove(g, s, h, d)
  return mv.reason ? null : mv
}
export function whyBlocked(g, s, d) {
  const reasons = g.x[s].map((_, h) => inspectMove(g, s, h, d))
  return reasons.find(m => m.by) || reasons.find(m => m.need) || { reason: 'start' }
}
export const legal = (g, s, d) => g.x[s].map((_, h) => moveFor(g, s, h, d)).filter(Boolean)

// Dùng chung cho đường xem trước và nước đi thật. Cầu vồng chỉ đẩy một lần.
function rainbowMove(g, s, h, p) {
  if (!g.m || !isBoost(g,tileOf(s, p))) return null
  const mv = trace(g, s, h, p, Math.min(47, p + 3))
  return mv.reason ? null : mv
}
export function previewFor(g, s, h) {
  const mv = moveFor(g, s, h, g.dv)
  if (!mv) return null
  const extra = rainbowMove(g, s, h, mv.to)
  if (!extra) return mv
  return { ...extra, path: mv.path.concat(extra.path), b: mv.path.length, firstKick: mv.kick }
}

function emitE(g, e) { e.k = ++g.ek; g.E.push(e); if (g.E.length > 6) g.E.shift() }
function startTurn(g, bonus) {
  if (!bonus) { if (g.sh[g.tu] > 0) g.sh[g.tu]--; g.six = 0 }
  g.ph = 'roll'; g.cu = 0; g.bn = 0; g.x2 = 0; g.d = []; g.dv = 0; g.lg = []; g.ts++
}
function finish(g, s) { g.s = 'end'; g.w = s; g.ph = ''; emitE(g, { t: 'win', s }) }
function nextTurn(g) {
  let s = g.tu
  for (let i = 0; i < 8; i++) {
    s = (s + 1) % 4
    if (!g.P[s]) continue
    if (s === g.st) g.rd++
    if (g.fz === s) { g.fz = -1; emitE(g, { t: 'fz', s }); continue }
    break
  }
  g.tu = s; startTurn(g, 0)
}
function doRoll(g) {
  const n = g.dd ? 2 : 1
  g.dd = 0
  g.d = Array.from({ length: n }, () => 1 + rnd(6))
  emitE(g, { t: 'rl', s: g.tu, d: g.d.slice(), x2: g.x2 })
  if (n === 1) useDie(g, g.d[0]); else g.ph = 'pick'
}
function useDie(g, v) {
  g.dv = v
  g.six = v === 6 ? g.six + 1 : 0
  if (g.m && g.six >= 3) { emitE(g, { t: 's3', s: g.tu }); nextTurn(g); return }
  const L = legal(g, g.tu, v)
  g.lg = L.map(m => m.h)
  if (L.length) { g.ph = 'move'; return }
  emitE(g, { t: 'no', s: g.tu, die: v, ...whyBlocked(g, g.tu, v) }); endMove(g)
}
function endMove(g) { if (g.dv === 6 || g.bn) startTurn(g, 1); else nextTurn(g) }
function gift(g, s, e, why, k = s) { let c = ''; if (g.it[s].length < MAXI) { c = IK[rnd(IK.length)]; g.it[s].push(c) } e.fx.push([why, k, c]) }
function kick(g, [s2, h2], e) {
  g.x[s2][h2] = -1; e.kk.push([s2, h2]); (e.ki ||= []).push(e.p.length - 1)
  if (g.m) { g.bn = 1; gift(g, s2, e, 'gift') }
}
function place(g, s, h, mv, e) {
  g.x[s][h] = mv.to
  if (mv.kick) kick(g, mv.kick, e)
  if (mv.to > 47 || !g.m) return
  const t = tileOf(s, mv.to)
  if (mv.slip) { g.ban.splice(g.ban.indexOf(t), 1); e.sl = 1; return }
  const bi = g.box.indexOf(t)
  if (bi >= 0) { g.box.splice(bi, 1); gift(g, s, e, 'box', t); spawnBox(g) }
  const extra = e.b == null && rainbowMove(g, s, h, mv.to)
  if (extra) {
    e.b = e.p.length; e.p.push(...extra.path)
    place(g, s, h, extra, e)
  }
}
function doMove(g, h) {
  const s = g.tu, mv = moveFor(g, s, h, g.dv)
  if (!mv) return false
  const e = { t: 'mv', s, h, f: g.x[s][h], p: mv.path.slice(), kk: [], fx: [] }
  if (g.x2 && e.f >= 0 && !(g.opts?.stack && e.f >= 47)) e.x2 = 1
  const before = home(g, s)
  place(g, s, h, mv, e)
  const count = home(g, s)
  if (count === g.H) e.win = 1
  if (count > before) { e.g = 1; if (g.m) g.bn = 1 }
  if (g.bn && g.dv !== 6) e.bn = 1
  emitE(g, e)
  if (count === g.H) { finish(g, s); return true }
  endMove(g); return true
}

// ---------- đồ chơi ----------
function lead(g, s) { let b = -1, bh = -1; g.x[s].forEach((p, h) => { if (p >= 0 && p <= 47 && p > b) { b = p; bh = h } }); return bh }
export function bananaTile(g, s) {
  const h = lead(g, s); if (h < 0) return -1
  const p = g.x[s][h]
  for (let k = 1; k <= 3 && p - k >= 0; k++) { const t = tileOf(s, p - k); if (freeTile(g, t)) return t }
  return -1
}
// lùi tối đa n ô, dừng trước ô có ngựa; giẫm vỏ chuối thì dừng ở đó
function backTo(g, o, h, n) {
  const p = g.x[o][h]
  let q = p, sl = 0
  for (let k = 1; k <= n && p - k >= 0; k++) { const t = tileOf(o, p - k); if (who(g, t)) break; q = p - k; if (banAt(g, t)) { sl = 1; break } }
  return [q, sl]
}
export function hammerTarget(g, s) {
  let b = null
  g.x[s].forEach(p => {
    if (p < 0 || p > 47) return
    const t0 = tileOf(s, p)
    for (let k = 1; k <= 6; k++) {
      const t = (t0 + k) % N, o = who(g, t)
      if (!o || o[0] === s || prot(g, o, t) || backTo(g, o[0], o[1], 4)[0] === g.x[o[0]][o[1]]) continue
      if (!b || g.x[o[0]][o[1]] > g.x[b[0]][b[1]]) b = o
    }
  })
  return b
}
export function canUse(g, s, c) {
  if (!g.m || g.s !== 'play' || g.tu !== s || g.ph !== 'roll' || g.cu) return false
  if (c === 'banana') return bananaTile(g, s) >= 0
  if (c === 'hammer') return !!hammerTarget(g, s)
  if (c === 'bubble') return g.x[s].some(p => p >= 0 && p <= 47)
  if (c === 'rocket') return g.x[s].some(p => p >= 0 && p < (g.opts?.stack ? 47 : GOAL))
  return !!ITEMS[c]
}
function useItem(g, i) {
  const s = g.tu, c = g.it[s][i]
  if (!c || !canUse(g, s, c)) return false
  g.it[s].splice(i, 1); g.cu = 1
  const e = { t: 'it', s, c }
  if (c === 'dice2') g.dd = 1
  if (c === 'rocket') g.x2 = 1
  if (c === 'bubble') g.sh[s] = 1
  if (c === 'ice') { let n = s; do n = (n + 1) % 4; while (!g.P[n] || n === s); g.fz = n; e.o = n }
  if (c === 'banana') { const t = bananaTile(g, s); g.ban.push(t); if (g.ban.length > 4) g.ban.shift(); e.tl = t; e.h = lead(g, s) }
  if (c === 'hammer') {
    const [o, h] = hammerTarget(g, s), p = g.x[o][h], [q, sl] = backTo(g, o, h, 4)
    g.x[o][h] = q
    if (sl) g.ban.splice(g.ban.indexOf(tileOf(o, q)), 1)
    e.o = [o, h, p, q, sl]
  }
  emitE(g, e); return true
}

export function act(g, a) {
  if (!g || g.s !== 'play' || !a) return false
  const i = a.i | 0
  if (a.t === 'roll' && g.ph === 'roll') { doRoll(g); return true }
  if (a.t === 'pick' && g.ph === 'pick' && g.d[i]) { useDie(g, g.d[i]); return true }
  if (a.t === 'move' && g.ph === 'move' && g.lg.includes(i)) return doMove(g, i)
  if (a.t === 'item') return useItem(g, i)
  return false
}

// ---------- máy chơi ----------
function danger(g, s, t) {
  if (g.m && isSafe(g,t)) return false
  if (t % 12 === 0) { const o = t / 12; if (o !== s && g.P[o] && g.x[o].includes(-1)) return true }
  for (let o = 0; o < 4; o++) {
    if (o === s || !g.P[o]) continue
    for (const p of g.x[o]) {
      if (p < 0 || p > 47) continue
      for (let k = 1; k <= 6 && p + k <= 47; k++) {
        const tl = tileOf(o, p + k)
        if (tl === t) return true
        if (banAt(g, tl) || g.opts?.block && who(g, tl)) break
      }
    }
  }
  return false
}
function score(g, s, mv) {
  const f = g.x[s][mv.h]
  let sc = f < 0 ? 30 : mv.to - f
  if (mv.kick) sc += 50
  if (mv.slip) sc -= 8
  if (mv.to === GOAL || g.opts?.stack && mv.to === 53 - home(g, s)) sc += 45
  else if (mv.to > 47) sc += 22
  if (g.opts?.block && f >= 0 && g.x[s].some(p => p >= 0 && p < f && f - p <= 3)) sc += 6
  if (mv.to <= 47) {
    const t = tileOf(s, mv.to)
    if (g.m) { if (g.box.includes(t)) sc += 14; if (isBoost(g,t)) sc += 6; if (isSafe(g,t)) sc += 5 }
    if (!(g.sh[s] > 0) && danger(g, s, t)) sc -= 14
  }
  if (f >= 0 && f <= 47 && danger(g, s, tileOf(s, f))) sc += 10
  return sc + Math.random()
}
const best = (g, s, L) => L.map(m => [score(g, s, m), m]).sort((a, b) => b[0] - a[0])[0]
export function bot(g) {
  const s = g.tu
  if (g.ph === 'roll') {
    if (g.m && !g.cu) {
      const risk = g.x[s].some(p => p >= 0 && p <= 47 && danger(g, s, tileOf(s, p)))
      for (const [i, c] of g.it[s].entries()) {
        if (!canUse(g, s, c)) continue
        const w = { banana: .5, rocket: .45, bubble: risk ? .8 : .05, hammer: .85, ice: .4, dice2: .5 }[c]
        if (Math.random() < w) return { t: 'item', i }
      }
    }
    return { t: 'roll' }
  }
  if (g.ph === 'pick') {
    let b = 0, bs = -1e9
    g.d.forEach((v, i) => { const L = legal(g, s, v), sc = g.m && v === 6 && g.six >= 2 ? -100 : L.length ? best(g, s, L)[0] : -50; if (sc > bs) { bs = sc; b = i } })
    return { t: 'pick', i: b }
  }
  if (g.ph === 'move') return { t: 'move', i: best(g, s, legal(g, s, g.dv))[1].h }
  return null
}

export function newGame(P, m, H, v, code, opts, map) {
  const g = {
    id: 1 + rnd(1e9), v, code, map:mapFor(map).id, s: 'play', m, H, opts: options(opts), rd: 1, st: 0, P, x: P.map(p => p ? Array(H).fill(-1) : []),
    tu: 0, ph: 'roll', d: [], dv: 0, lg: [], cu: 0, bn: 0, x2: 0, dd: 0, six: 0, sh: [0, 0, 0, 0], fz: -1,
    box: [], ban: [], it: [[], [], [], []], E: [], ek: 0, ts: 0, w: -1
  }
  const st = seated(g)
  g.tu = g.st = st[rnd(st.length)]
  if (m) for (let i = 0; i < 4; i++) spawnBox(g)
  return g
}
