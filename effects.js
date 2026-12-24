// Dấu trên bàn và vệt chuyển động. Dùng lại hình học, vật liệu và bộ đệm giữa các lượt.
import * as THREE from 'three'
import { SEAT } from './rules.js'

const ink = '#2d1f45', gold = '#ffda32', tau = Math.PI * 2
const rainbow = ['#ff426d', '#ffad1f', '#fff566', '#41e9a6', '#36bfff', '#ad75ff']
const ground = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const texture = draw => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.translate(128, 128)
  ctx.lineJoin = ctx.lineCap = 'round'
  draw(ctx)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function circle(ctx, radius, width, color) {
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, tau)
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke()
}
function chevron(color) {
  return texture(ctx => {
    ctx.beginPath()
    ctx.moveTo(-72, 33); ctx.lineTo(0, -38); ctx.lineTo(72, 33)
    for (const [width, stroke] of [[78, '#fff'], [64, ink], [32, color]]) {
      ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke()
    }
  })
}
function aim(color) {
  return texture(ctx => {
    circle(ctx, 76, 38, ink); circle(ctx, 76, 21, color); circle(ctx, 68, 5, 'white')
    for (let i = 0; i < 4; i++) {
      ctx.rotate(tau / 4)
      ctx.beginPath(); ctx.moveTo(-20, 118); ctx.lineTo(0, 94); ctx.lineTo(20, 118); ctx.closePath()
      ctx.lineWidth = 12; ctx.strokeStyle = ink; ctx.stroke(); ctx.fillStyle = gold; ctx.fill()
    }
  })
}
const yard = texture(ctx => {
  circle(ctx, 111, 10, '#fff')
  ctx.setLineDash([11, 11]); circle(ctx, 100, 4, '#fff')
})
const wave = texture(ctx => {
  circle(ctx, 110, 12, 'white')
  ctx.setLineDash([15, 18]); circle(ctx, 94, 6, 'white')
})
const maps = SEAT.map(({ c }) => ({ arrow: chevron(c), aim: aim(c) }))
const kick = aim('#ff345d'), slip = aim(gold), extra = chevron('#35e4ff')

export function boardFX(scene, reduced) {
  function plane(map, order = 4) {
    const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
    const o = new THREE.Mesh(ground, mat)
    o.renderOrder = order; o.visible = false; scene.add(o)
    return o
  }
  const arrows = Array.from({ length: 14 }, () => plane(extra))
  const target = plane(kick), active = plane(yard, 1)
  const waves = Array.from({ length: 10 }, () => plane(wave, 5))
  let head = 0
  function pulse(p, color, size = 2.6, duration = .38) {
    if (reduced || document.hidden) return
    const o = waves[head++ % waves.length]
    o.position.copy(p); o.position.y += .09
    o.visible = true; o.material.color.set(color)
    Object.assign(o.userData, { size, duration, age: 0 })
  }
  function focus(p, color) {
    active.visible = !!p
    if (!p) return
    active.position.copy(p); active.material.color.set(color); active.scale.setScalar(5.08)
  }
  function route(s, pts, mv) {
    arrows.forEach((o, i) => {
      o.visible = i < pts.length - 1
      if (!o.visible) return
      const a = pts[i], b = pts[i + 1]
      o.position.copy(a); o.position.y += .04
      o.rotation.y = Math.atan2(a.x - b.x, a.z - b.z)
      o.material.map = i >= mv.b ? extra : maps[s].arrow
      if (i === mv.b - 1) o.visible = false // Giữ nguyên mũi tên đôi trên ô cầu vồng.
    })
    target.visible = !!pts.length
    if (!target.visible) return
    target.position.copy(pts.at(-1)); target.position.y += .055
    target.material.map = mv.kick ? kick : mv.slip ? slip : maps[s].aim
  }
  function reached(i, last) {
    if (last) target.visible = false
    else arrows[i].visible = false
  }
  function update(dt, t) {
    if (active.visible && !reduced) active.rotation.y -= dt * .36
    arrows.forEach((o, i) => {
      if (o.visible) o.scale.setScalar(reduced ? .92 : .86 + Math.max(0, Math.sin(t * 8 - i * 1.2)) * .24)
    })
    if (target.visible) {
      target.scale.setScalar(reduced ? 1.85 : 1.85 + Math.sin(t * 6) * .1)
      if (!reduced) target.rotation.y = t * 1.5
    }
    for (const o of waves) {
      if (!o.visible) continue
      const u = o.userData, k = Math.min(1, (u.age += dt) / u.duration)
      o.scale.setScalar(u.size * (1 - .68 * (1 - k) ** 2))
      o.material.opacity = 1 - k * k; o.visible = k < 1
    }
  }
  function clear() {
    for (const o of [...arrows, ...waves, active, target]) o.visible = false
  }
  return { route, reached, focus, pulse, update, clear }
}

// Một dải ruy băng theo quỹ đạo 3D. Độ dài tính theo thời gian, độc lập tần số vẽ.
import {trails} from './catalog.js'
export function ribbon(scene, camera, reduced) {
  const count = 32, points = Array.from({ length: count }, () => new THREE.Vector3())
  const times = new Float64Array(count)
  const geo = new THREE.PlaneGeometry(1, 1, 1, count - 1)
  const { position, uv } = geo.attributes
  position.setUsage(THREE.DynamicDrawUsage)
  const stripes = colors => texture(ctx => {
    colors.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(i * 256 / colors.length - 128, -128, 256 / colors.length + 1, 256)
    })
    ctx.globalCompositeOperation = 'destination-in'
    const fade = ctx.createLinearGradient(0, -128, 0, 128)
    fade.addColorStop(0, 'transparent'); fade.addColorStop(1, 'white')
    ctx.fillStyle = fade; ctx.fillRect(-128, -128, 256, 256)
  })
  const palettes = [...SEAT.map(({ c }) => [c, c, 'white', c, c]), rainbow, ['#ff4638', '#ffac14', '#fff8ae', '#ffac14', '#ff4638'], ...trails.map(i=>i.colors)].map(stripes)
  const mat = new THREE.MeshBasicMaterial({ map: palettes[0], side: THREE.DoubleSide, transparent: true, depthWrite: false })
  const strip = new THREE.Mesh(geo, mat)
  strip.frustumCulled = false; strip.visible = false; strip.renderOrder = 6
  scene.add(strip)
  let len = 0, lifetime = 0, width = 0
  const along = new THREE.Vector3(), side = new THREE.Vector3()
  function add(p, style, height = .44) {
    if (reduced || document.hidden) return
    const map = palettes[style]
    if (mat.map !== map) { len = 0; mat.map = map }
    lifetime = style >= 4 ? 425 : 265
    width = style >= 4 ? .49 : .23
    const end = points[count - 1]
    for (let i = count - 1; i > 0; i--) { points[i] = points[i - 1]; times[i] = times[i - 1] }
    points[0] = end.copy(p); end.y += height
    times[0] = performance.now()
    len = Math.min(count, len + 1)
  }
  function update(now) {
    while (len && now - times[len - 1] > lifetime) len--
    strip.visible = len > 1
    if (!strip.visible) return
    for (let i = 0; i < len; i++) {
      const p = points[i], fade = Math.max(0, (now - times[i]) / lifetime)
      along.subVectors(points[Math.max(i - 1, 0)], points[Math.min(i + 1, len - 1)])
      side.subVectors(camera.position, p).cross(along).normalize().multiplyScalar(width * (1 - fade))
      position.setXYZ(i * 2, p.x - side.x, p.y - side.y, p.z - side.z)
      position.setXYZ(i * 2 + 1, p.x + side.x, p.y + side.y, p.z + side.z)
      uv.setY(i * 2, 1 - fade); uv.setY(i * 2 + 1, 1 - fade)
    }
    geo.setDrawRange(0, (len - 1) * 6)
    position.needsUpdate = uv.needsUpdate = true
  }
  return { add, update, clear: () => { len = 0 } }
}
