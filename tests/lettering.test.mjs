import assert from 'node:assert/strict'
import { lettering } from '../lettering.js'

// Tên người chơi online đi thẳng vào HTML nên không được lọt thẻ nào.
const evil = lettering('<img src=x onerror="a">')
assert.ok(!evil.includes('<img') && !evil.includes('onerror="'))

// Dấu tổ hợp gộp lại, mỗi chữ cái một ô, hai hàng khớp nhau.
const html = lettering('Đổ BỐP!'.normalize('NFD'))
const row = k => [...html.split(`class="${k}"`)[1].split('</span></span>')[0].matchAll(/--i:(\d+)">(.+?)<\/i>/g)].map(m => m[1] + m[2])
assert.deepEqual(row('ink'), ['0Đ', '1ổ', '2B', '3Ố', '4P', '5!'])
assert.deepEqual(row('ink'), row('glaze'))
console.log('OK · chữ vẽ: tách chữ, gộp dấu, chặn thẻ HTML')
