// Máy quay cận cảnh chỉ trộn vào khung hình đang vẽ, giữ nguyên góc bàn do người chơi đặt.
import { Vector3 } from 'three'

const turn = a => Math.atan2(Math.sin(a), Math.cos(a))
const smooth = t => t * t * (3 - 2 * t)
const limit = (x, max) => Math.max(-max, Math.min(max, x))

export function kickShot(board, from, to, attacker, victim, yard) {
  const heading = Math.atan2(to.x - from.x, to.z - from.z)
  // Chọn bên dễ thấy mặt và tránh nhìn xuyên mái chuồng lúc đáp đất.
  const inward = Math.atan2(-yard.x, -yard.z)
  const score = a => Math.abs(a) + .55 * Math.abs(turn(inward - board.az - a))
  const left = turn(heading - 2 - board.az), right = turn(heading + 2 - board.az)
  const yaw = score(left) < score(right) ? left : right
  const pan = limit(yaw + limit(turn(inward - board.az - yaw), 1.67), Math.PI) - yaw
  const hit = to.clone().lerp(from, Math.min(.5, .62 / from.distanceTo(to)))
  hit.y += .94
  return {
    mix: 0, flight: 0, attacker, victim,
    frame(aim, aspect) {
      const t = this.flight
      const follow = smooth(Math.min(1, t * 4.5))
      aim.copy(victim.position)
      aim.y += 1.03
      aim.lerp(hit, 1 - follow)
      const arc = Math.sin(Math.PI * smooth(t))
      return {
        yaw: yaw + pan * smooth(t),
        elevation: .42 + .19 * arc + .12 * smooth(t),
        distance: Math.max(6.3, (5.7 - 1.45 * follow) / aspect) + arc * 8
      }
    }
  }
}

export function finishShot(board, horse, goal, podium) {
  // Hướng ra mép bục hoặc nhìn nghiêng vào làn đích để tránh ngôi sao giữa bàn.
  const outward = Math.atan2(goal.x, goal.z)
  const side = turn(board.az - outward)
  const angle = podium ? limit(side, .34) : (side < 0 ? -1.36 : 1.36)
  const yaw = turn(outward + angle - board.az)
  const scale = podium ? .66 : 1
  return {
    mix: 0, horse, arrived: false,
    frame(aim, aspect) {
      aim.copy(goal)
      aim.y += .97 * scale
      return { yaw, elevation: .46, distance: scale * Math.max(6.1, 4.15 / aspect) }
    }
  }
}

// Máy theo chân ngựa trên mặt bàn. Bỏ độ nảy của mỗi bước để giữ đường chân trời ổn định.
export function toyShot(board, kind, horse, point) {
  const yard = kind === 'ice' || kind === 'dice2'
  let yaw = yard ? turn(Math.atan2(-point.x, -point.z) - board.az) : 0
  if (kind === 'dash') {
    // Lấy hướng cả đoạn đường để máy không quật theo mỗi khúc cua.
    const heading = Math.atan2(point.x-horse.position.x,point.z-horse.position.z)
    const delta = turn(heading-board.az)
    yaw = delta - limit(delta,.86)
  }
  const height = horse?.position.y ?? point.y
  return {
    mix: 0, kind, horse, arrived: !!horse && kind !== 'dash',
    subjects: horse ? [horse] : [], yaw: board.az + yaw, punch: 0, rate: 1,
    frame(aim, aspect) {
      if (yard) {
        aim.copy(point)
        return { yaw, elevation: .59, distance: Math.max(8.4, 7.7 / aspect) }
      }
      const dash = kind === 'dash', toss = kind === 'banana'
      aim.copy(horse.position)
      if (toss) aim.lerp(point, .5)
      const lift = kind === 'hammer' ? 1.76 : toss ? 1.64 : kind === 'rocket' ? 1.45 : 1.18
      const offset = kind === 'hammer' ? -.36 : kind === 'rocket' ? .29 : .16
      aim.y = (this.floor ?? height) + lift + this.punch * offset
      const span = toss ? point.distanceTo(horse.position) : 0
      const d = dash ? 10 : toss ? 8.5 + span : kind === 'hammer' ? 7.8 : 6.65
      return { yaw, elevation: dash ? .58 : toss ? .55 : .34,
        distance: Math.max(d - this.punch * (kind === 'hammer' ? 1.34 : .63), (4.6 + span * 1.65) / aspect) }
    }
  }
}

const aim = new Vector3()
export function frameCamera(cam, board, shot, width, height) {
  let { az, el, d, x, y } = board
  const k = shot?.mix || 0
  if (k > 0) {
    const focus = shot.frame(aim, width / height)
    // Trộn khoảng cách theo tỉ lệ để đoạn cuối không đột ngột phóng lớn.
    d *= (focus.distance / d) ** k
    az += focus.yaw * k
    el += (focus.elevation - el) * k
    x *= 1 - k
    y += (Math.min(25, height * .024) - y) * k
    aim.multiplyScalar(k)
  } else aim.set(0, 0, 0)
  const shake = board.shake * (1 - .86 * k)
  const jitter = () => shake ? (Math.random() - .5) * shake : 0
  cam.position.set(d * Math.cos(el) * Math.sin(az) + jitter(), d * Math.sin(el) + jitter(), d * Math.cos(el) * Math.cos(az)).add(aim)
  cam.lookAt(aim)
  cam.setViewOffset(width, height, x, y, width, height)
  return az
}

// Chỉ bỏ qua vật nằm giữa máy quay và nhân vật trong lượt vẽ này.
const center = new Vector3(), offset = new Vector3()
export function drawShot(renderer, scene, camera, shot, yaw, horses, props, star) {
  if (!shot || shot.mix < .01) return renderer.render(scene, camera)
  const portrait = shot.arrived ? shot.horse : shot.flight === 1 ? shot.victim : null
  const hidden = []
  const original = portrait?.rotation.y
  if (portrait) {
    shot.look ??= turn(yaw - original)
    portrait.rotation.y += shot.look * shot.mix
  }
  if (shot.mix > .6) {
    camera.updateMatrixWorld()
    const subjects = shot.subjects || (shot.horse ? [shot.horse] : shot.flight > .15 ? [shot.victim] : [shot.attacker, shot.victim])
    for (const pony of subjects) {
      center.copy(pony.position)
      center.y += 1.12 * pony.scale.x
      center.applyMatrix4(camera.matrixWorldInverse)
      function check(item, radius, height) {
        if (!item.visible || item === shot.prop || subjects.includes(item)) return
        offset.copy(item.position)
        offset.y += height
        offset.applyMatrix4(camera.matrixWorldInverse)
        if (offset.z <= center.z + .12 || offset.z >= 0) return
        const k = offset.z / center.z
        if (Math.abs(offset.x - center.x * k) > radius + .32 * k ||
            Math.abs(offset.y - center.y * k) > radius + height * .6 + .24 * k) return
        item.visible = false
        hidden.push(item)
      }
      for (const team of horses) for (const o of team) check(o, .5 * o.scale.x, o.scale.x)
      for (const o of props) check(o, .62, 0)
      check(star, 1.08, 0)
    }
  }
  try { renderer.render(scene, camera) }
  finally {
    for (const item of hidden) item.visible = true
    if (portrait) portrait.rotation.y = original
  }
}

