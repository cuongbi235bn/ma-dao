// node tests/rules.test.mjs [số ván] — máy đấu máy, báo lỗi nếu kẹt, đi sai, hai ngựa chồng ô hoặc ngựa đứng trên vỏ chuối
import { newGame, act, bot, tileOf, GOAL, ITEMS, previewFor, moveFor, inspectMove, home } from '../rules.js'
import assert from 'node:assert/strict'

// Các nước cản, qua góc bàn, vào chuồng và hiệu ứng nối tiếp.
const fixture = newGame([{}, {}, null, null], 1, 2, 0, '')
Object.assign(fixture, { tu: 0, box: [], x: [[0, 2], [40, -1], [], []] })
const move = d => moveFor(fixture, 0, 0, d)
assert.equal(move(3), null)
assert.equal(move(2), null)
fixture.x[0][1] = -1
assert.deepEqual(move(4).kick, [1, 0])
assert.equal(move(5), null)
fixture.dv = 3
assert.deepEqual(previewFor(fixture, 0, 0).path, [1, 2, 3])
fixture.opts.block = 0
assert.equal(move(5).to, 5)
assert.equal(previewFor(fixture, 0, 0).to, 6)
fixture.opts.block = 1
fixture.x2 = 1
assert.equal(move(3), null)
fixture.ban = [2]
assert.equal(move(3).to, 2)
fixture.x2 = 0; fixture.ban = []
fixture.sh[1] = 1
assert.equal(move(4), null)
fixture.sh[1] = 0
fixture.x[0] = [6, -1]
fixture.x[1] = [45, -1] // ngựa đối thủ đứng trên nấm ở ô số 9
assert.equal(inspectMove(fixture, 0, 0, 3).reason, 'safe')
assert.equal(inspectMove(fixture, 0, 0, 4).reason, 'block')
fixture.m = 0
assert.deepEqual(move(3).kick, [1, 0])
assert.equal(move(4), null)
fixture.x[0] = [0, -1]
fixture.m = 1
fixture.opts.sixOnly = 1
assert.equal(moveFor(fixture, 0, 1, 1), null)
assert.equal(moveFor(fixture, 0, 1, 6), null) // ngựa nhà đang giữ cửa
fixture.opts.stack = 1
fixture.x[0] = [46, -1]
assert.equal(moveFor(fixture, 0, 1, 6).to, 0)
assert.equal(inspectMove(fixture, 0, 0, 2).reason, 'gate')
assert.equal(move(1).to, 47)
fixture.x[0] = [47, 50]
assert.equal(move(6), null)
fixture.x[0] = [47, -1]
fixture.x2 = 1
assert.equal(move(3).to, 50) // tên lửa không nhân đôi bậc vào chuồng
fixture.x2 = 0
fixture.x[0] = [50, 53]
assert.equal(move(3), null)
assert.equal(move(4).to, 51)
fixture.x[0] = [51, 53]
Object.assign(fixture, { ph: 'move', lg: [0], dv: 5 })
assert(act(fixture, { t: 'move', i: 0 }))
assert.equal(fixture.s, 'end')
assert.equal(home(fixture, 0), 2)
fixture.x[1] = [34, -1]; fixture.x[0] = [0, -1]
assert.deepEqual(moveFor(fixture, 1, 0, 2).kick, [0, 0])
assert.equal(moveFor(fixture, 1, 0, 3), null)

function checkBoard(g) {
  if (g.opts.stack) {
    for (const t of [...g.box, ...g.ban]) assert.notEqual(t % 12, 11, 'đồ chơi che cổng')
  }
  const seen = new Set()
  g.x.forEach((x, s) => x.forEach(p => {
    if (p < 0 || p >= GOAL) return
    const k = p <= 47 ? 't' + tileOf(s, p) : 'l' + s + '-' + p
    assert(!seen.has(k), 'chồng ô ' + k)
    seen.add(k)
    if (p <= 47) assert(!g.ban.includes(tileOf(s, p)), 'ngựa đứng trên vỏ chuối')
  }))
  g.it.forEach(h => assert(h.length <= 2, 'quá 2 món'))
}

const n = +process.argv[2] || 400, seen = {}
let most = 0, rolls = 0
for (let i = 0; i < n; i++) {
  const P = [0, 1, 2, 3].map(s => s < 2 || Math.random() < .6 ? { id: 'bot', n: 'b' + s, b: 1 } : null)
  let g = newGame(P, i & 1, i & 2 ? 4 : 2, 1, '', { block: i >> 2 & 1, stack: i >> 3 & 1, sixOnly: i >> 4 & 1 })
  let a = 0
  while (g.s === 'play') {
    assert(++a < 20000, 'ván không kết thúc')
    const x = bot(g)
    if (x.t === 'roll') rolls++
    const preview = x.t === 'move' && previewFor(g, g.tu, x.i)
    if (preview && g.opts.block) {
      const s = g.tu, occupied = new Set()
      g.x.forEach((row, team) => row.forEach(p => {
        if (p >= 0 && p < 48) occupied.add(tileOf(team, p))
        if (team === s && p >= 48 && p < GOAL) occupied.add(p)
      }))
      preview.path.slice(0, -1).forEach((p, j) => {
        if (preview.firstKick && j === preview.b - 1) return
        assert(!occupied.has(p < 48 ? tileOf(s, p) : p), 'nhảy qua ngựa')
      })
    }
    assert(act(g, x), 'máy đi sai ' + JSON.stringify(x) + ' ' + g.ph)
    if (x.t === 'move') {
      const mv = g.E.findLast(e => e.t === 'mv')
      assert.deepEqual(preview.path, mv.p)
      assert.equal(preview.b, mv.b)
      assert.equal(preview.slip, mv.sl)
      assert.equal(preview.to, g.x[mv.s][mv.h])
      assert.deepEqual([preview.firstKick, preview.kick].filter(Boolean), mv.kk)
    }
    for (const e of g.E) seen[e.t + (e.c ? ':' + e.c : '') + (e.sl ? ':trượt' : '') + (e.b != null ? ':cầu vồng' : '') + (e.kk?.length ? ':đá' : '')] = 1
    checkBoard(g)
    if (i % 7 === 0) g = JSON.parse(JSON.stringify(g))
  }
  assert(g.w >= 0 && g.P[g.w] && home(g, g.w) === g.H, 'người thắng sai')
  if (g.opts.stack) assert.deepEqual(g.x[g.w].sort(), [50,51,52,53].slice(-g.H))
  most = Math.max(most, a)
}
for (const c of Object.keys(ITEMS)) assert(seen['it:' + c], 'chưa thấy dùng ' + c)
for (const k of ['mv:trượt', 'mv:cầu vồng', 'mv:đá', 'fz', 'win']) assert(Object.keys(seen).some(x => x.startsWith(k)), 'chưa thấy ' + k)
console.log(`ổn: ${n} ván, dài nhất ${most} thao tác, trung bình ${(rolls / n).toFixed(0)} lần đổ mỗi ván`)
console.log('sự kiện:', Object.keys(seen).sort().join(' '))
