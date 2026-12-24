import { tuner } from '../quality.js'
import assert from 'node:assert/strict'
const run = (cost, frames = 1500) => { let calls = 0; const t = tuner(() => calls++); for (let i = 0; i < frames; i++) t.tick(cost(t.q)); return [+t.q.toFixed(1), calls] }
assert.deepEqual(run(() => 16.7), [1, 0])                    // máy khỏe: giữ nguyên
assert.deepEqual(run(q => 30 * q * q), [.8, 1])              // nghẽn do hình: hạ vừa đủ
assert.deepEqual(run(q => 80 * q * q), [.6, 2])              // rất yếu: dừng ở nấc thấp nhất
assert.deepEqual(run(() => 33.3), [1, 2])                    // trình duyệt khóa 30 hình/giây: trả lại độ nét
assert.deepEqual(run(() => 400), [1, 0])                     // tab ẩn: bỏ qua
let i = 0
assert.deepEqual(run(() => ++i % 30 ? 16.7 : 200), [1, 0])     // khựng lẻ: không hạ
console.log('ổn: tự chỉnh độ phân giải')
