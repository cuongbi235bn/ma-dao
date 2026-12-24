import assert from 'node:assert/strict'
import { PerspectiveCamera, Object3D, Vector3 } from 'three'
import { drawShot, frameCamera, kickShot, finishShot, toyShot } from '../shots.js'
import { animTime, trackDash } from '../timing.js'

const horse = (x, z) => {
  const o = new Object3D()
  o.position.set(x, .22, z)
  return o
}

for (const [w, h] of [[1280, 800], [390, 844], [740, 360]]) {
  const camera = new PerspectiveCamera(36, w / h, .5, 400)
  for (let side = 0; side < 4; side++) {
    const board = Object.freeze({ az: side * Math.PI / 2 + .27, el: .92, x: -15, y: 34, d: 39, shake: 0 })
    const render = shot => {
      const yaw = frameCamera(camera, board, shot, w, h)
      camera.updateMatrixWorld()
      assert(camera.matrixWorld.elements.every(Number.isFinite))
      return yaw
    }
    const visible = pony => {
      const p = pony.position.clone()
      p.y += 1.16 * pony.scale.x
      p.project(camera)
      assert(Math.abs(p.x) < .92 && Math.abs(p.y) < .92 && Math.abs(p.z) < 1, 'mặt ngựa ở ngoài khung')
    }
    render(null)
    const original = camera.matrixWorld.clone(), projection = camera.projectionMatrix.clone()
    const a = horse(1.38, 6.9), b = horse(1.38, 5.52), yard = new Vector3(6.35, .35, -6.35)
    for (const kind of ['hammer','rocket','slip','banana','bubble','dash','dice2','ice']) {
      const atYard = kind === 'dice2' || kind === 'ice'
      const point = atYard ? yard : kind === 'banana' ? b.position : a.position
      const toy = toyShot(board,kind,atYard ? null : a,point)
      toy.mix = 1
      for (const punch of [0, .5, 1]) {
        toy.punch = punch
        const yaw = render(toy)
        if (atYard) visible(horse(yard.x,yard.z))
        else {
          visible(a)
          const prop = horse(0,0)
          prop.position.copy(a.position).lerp(camera.position,.18)
          toy.prop = prop
          drawShot({ render() { assert.equal(prop.visible,true) } },{},camera,toy,yaw,[[a]], [prop],horse(0,0))
          assert.equal(a.rotation.y,0)
        }
      }
      toy.mix = 0
      render(toy)
      assert(camera.matrixWorld.equals(original) && camera.projectionMatrix.equals(projection))
    }
    const shot = kickShot(board, a.position, b.position, a, b, yard)
    shot.mix = 1
    render(shot)
    visible(a); visible(b)
    const hit = b.position.clone()
    for (let i = 0; i <= 60; i++) {
      const t = i / 60
      shot.flight = t
      b.position.lerpVectors(hit, yard, t)
      b.position.y += 22.4 * t * (1-t)
      render(shot)
      visible(b)
    }
    for (const podium of [true, false]) {
      const winner = horse(0, podium ? 1.5 : 4.14)
      winner.scale.setScalar(podium ? .66 : 1)
      const end = finishShot(board, winner, winner.position, podium)
      end.arrived = true; end.mix = 1
      const yaw = render(end)
      visible(winner)
      const blocker = horse(0, 0)
      blocker.position.copy(winner.position).lerp(camera.position, .28)
      const renderer = { render() {
        assert.equal(blocker.visible, false)
        assert.equal(winner.visible, true)
      } }
      drawShot(renderer, {}, camera, end, yaw, [[winner, blocker]], [], horse(10, 10))
      assert.equal(blocker.visible, true)
      assert.equal(winner.rotation.y, 0)
      for (const close of [end, shot]) {
        close.mix = 0
        render(close)
        assert(camera.matrixWorld.equals(original) && camera.projectionMatrix.equals(projection))
      }
    }
  }
}
const move = {t:'mv',s:0,h:0,p:[1,2,3,4],kk:[],x2:1}
assert(trackDash(move))
for (const ending of [{sl:1},{g:1},{kk:[[1,0]]}]) assert(!trackDash({...move,...ending}))
const hammer = {t:'it',c:'hammer',o:[1,0,7,6,0]}
const chain = {...hammer,o:[1,0,7,6,1]}
assert.equal(animTime(chain,true) - animTime(hammer,true),1190)
assert.equal(animTime(chain,false) - animTime(hammer,false),800)
console.log('ổn: cận cảnh đồ chơi, đá ngựa, về đích và trả góc bàn ở 4 hướng và 3 cỡ màn hình')
