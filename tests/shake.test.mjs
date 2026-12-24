import assert from 'node:assert/strict'
import { motionDetector } from '../shake.js'

const sample = x => ({ acceleration: { x, y: 0, z: 0 } })
const detect = motionDetector()
assert.equal(detect({}, 0), null)
assert.equal(detect(sample(null), 10), null)
assert.equal(detect(sample(3), 50), 0)
assert.equal(detect(sample(12), 100), 0)
assert.equal(detect(sample(-12), 110), 0)
assert.equal(detect(sample(12), 180), 0)
assert.equal(detect(sample(-10), 240), 0)
assert.equal(detect(sample(11), 800), 0) // Quá lâu, bắt đầu lại
assert.equal(detect(sample(-11), 880), 0)
assert.ok(detect(sample(11), 960) > 0)
assert.equal(detect(sample(-40), 1050), 1)
assert.equal(detect(sample(0), 1100), 0)

const withGravity = motionDetector()
const tilt = z => ({ accelerationIncludingGravity: { x: 0, y: 0, z } })
for (let t = 0; t < 300; t += 30) assert.equal(withGravity(tilt(9.81), t), 0)
assert.equal(withGravity(tilt(20), 300), 0)
assert.equal(withGravity(tilt(0), 380), 0)
assert.ok(withGravity(tilt(20), 460) > 0)
console.log('ổn: nhận diện lắc điện thoại, lọc nhiễu và trọng lực')
