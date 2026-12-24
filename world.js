// Thế giới 3D: bàn cờ đồ chơi, ngựa chibi, xúc xắc, hạt hiệu ứng và chữ nổ.
import { lettering } from './lettering.js'
import {trails,mapFor} from './catalog.js'
import * as THREE from 'three'
import { pony, actPony, posePony } from './ponies.js'
import { drawShot, frameCamera, kickShot, finishShot, toyShot } from './shots.js'
import { boardPrint, paddock, tilePaint } from './paint.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GOAL, BOOST, SAFE, START, tileOf, SEAT, ITEMS } from './rules.js'
import { sfx } from './sound.js'
import { boardFX, ribbon } from './effects.js'
import { tuner } from './quality.js'
import { animTime as eventTime, trackDash } from './timing.js'

const Q = Math.PI / 2, UP = new THREE.Vector3(0, 1, 0), D = 1.38
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches
export const pace = g => g.opts?.fast ? .58 : RM ? .65 : 1
let SP = 1
const INK = 0x2d1f45
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const rand = (a, b) => a + Math.random() * (b - a)
let quiet = false
export const setQuiet = v => { quiet = v }
const snd = (n, k) => { if (!quiet) sfx(n, k) }

// ---------- hình học bàn chữ thập ----------
// Mỗi tay 3 hàng: hai hàng ngoài là đường chạy, hàng giữa là chuồng 6 bậc. Nhà s xuất quân ở đầu tay s (hàng phải).
const armPoint = (a, x, k, y = 0) => V3(x, y, k * D).applyAxisAngle(UP, a * Q)
const TH = .22
const tilePoint = (t, y = TH) => { const r = t % 12; return r < 6 ? armPoint(t / 12 | 0, D, 7 - r, y) : armPoint((t / 12 | 0) + 1, -D, r - 4, y) }
const laneH = j => TH + j * .08
const lanePoint = (s, j) => armPoint(s, 0, 7 - j, laneH(j))
const yardA = s => s * Q + Q / 2
const yardC = s => V3(6.35, 0, 6.35).applyAxisAngle(UP, s * Q)
const local = (s, x, z, y = 0) => yardC(s).add(V3(x, 0, z).applyAxisAngle(UP, yardA(s))).setY(y)
const YARD = .35, PODIUM = .62
let H = 2
export function posOf(s, h, p) {
  if (p < 0) { const o = H === 2 ? [[-.8, -.5], [.8, -.5]][h] : [[-.8, -1.1], [.8, -1.1], [-.8, .4], [.8, .4]][h]; return local(s, o[0], o[1], YARD) }
  if (p <= 47) return tilePoint(tileOf(s, p))
  if (p < GOAL) return lanePoint(s, p - 48)
  const a = s * Q + (h - (H - 1) / 2) * .4
  return V3(1.5 * Math.sin(a), PODIUM, 1.5 * Math.cos(a))
}
export const yardPos = s => local(s, 0, -.3, 1.6)

// ---------- dựng cảnh ----------
export const scene = new THREE.Scene()
const cam = new THREE.PerspectiveCamera(36, 1, .5, 400)
const fx = boardFX(scene, RM), trail = ribbon(scene, cam, RM)
let R = null, cv = null
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const MC = new Map()
const toon = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...o })); return MC.get(k) }
const inkM = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
const lighten = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k).getHexString()
function mesh(geo, m, p = V3(), parent = scene) { const o = new THREE.Mesh(geo, m); o.position.copy(p); o.castShadow = o.receiveShadow = true; parent.add(o); return o }
function outline(o, k = 1.04) { const l = new THREE.Mesh(o.geometry, inkM); l.scale.setScalar(k); o.add(l); return o }
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }

// gộp các khối nhỏ thành một lưới tô màu theo đỉnh, kèm một lớp viền mực quay mặt sau
const SPH = new THREE.SphereGeometry(1, 22, 16), BEAD = new THREE.SphereGeometry(1, 12, 8), CYL = new THREE.CylinderGeometry(1, 1, 1, 16), CONE = new THREE.ConeGeometry(1, 1, 18)
function bake(parts) {
  const fill = [], ol = [], g = new THREE.Group(), col = new THREE.Color()
  for (const q of parts) {
    const pos = V3(...q.p), rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(q.r || [0, 0, 0]))), sc = V3(...q.s)
    const f = q.g.clone().applyMatrix4(new THREE.Matrix4().compose(pos, rot, sc)), n = f.attributes.position.count, rgb = new Float32Array(n * 3)
    col.set(q.c); for (let i = 0; i < n; i++) col.toArray(rgb, i * 3)
    fill.push(f.setAttribute('color', new THREE.BufferAttribute(rgb, 3)))
    // viền dày đều: cộng thêm theo từng trục thay vì nhân, để khối mỏng (vành nón) không phình to
    if (q.o !== 0) { const t = .04, ty = q.g === BEAD ? t : 2 * t; ol.push(q.g.clone().applyMatrix4(new THREE.Matrix4().compose(pos, rot, V3(sc.x + t, sc.y + ty, sc.z + t)))) }
  }
  const m = new THREE.Mesh(mergeGeometries(fill), toon('#ffffff', { vertexColors: true })); m.castShadow = true; g.add(m)
  if (ol.length) g.add(new THREE.Mesh(mergeGeometries(ol), inkM))
  return g
}

const ringG = new THREE.TorusGeometry(.62, .07, 10, 40).rotateX(Q)
// Màng bong bóng trong ở giữa, viền đổi màu và hai đốm phản quang.
const bubM = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `varying vec3 n;
    void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 n;
    void main(){
      vec3 v=normalize(n);
      float rim=pow(1.-abs(v.z),1.7);
      float shine=1.-smoothstep(.08,.14,length((v.xy-vec2(-.42,.55))*vec2(.8,1.5)));
      shine+=1.-smoothstep(.04,.08,length(v.xy-vec2(-.62,.33)));
      vec3 tint=mix(vec3(.02,.66,1.),vec3(.92,.36,1.),smoothstep(.38,.8,-v.y));
      gl_FragColor=vec4(mix(tint,vec3(1.),min(1.,shine+rim*.52)),min(1.,.13+1.5*rim+shine));
      #include <colorspace_fragment>
    }`
})
const starG = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .42 : 1, a = i * Math.PI / 5; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r) } const g = new THREE.ExtrudeGeometry(sh, { depth: .32, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 2 }); g.center(); return g })()
const hitGeometry = new THREE.CylinderGeometry(.55, .55, 1.9, 8).translate(0, .95, 0)
const hitMaterial = new THREE.MeshBasicMaterial({ visible: false })
function makePony(s, h, gear) {
  const out = new THREE.Group(), inn = new THREE.Group(), rig = pony(s,h,gear)
  inn.add(rig.body); out.add(inn)
  const ring = outline(new THREE.Mesh(ringG, toon(SEAT[s].c, { emissive: SEAT[s].c, emissiveIntensity: .35 })), 1.08); ring.position.y = .1; ring.visible = false; out.add(ring)
  const bub = new THREE.Mesh(SPH, bubM); bub.scale.setScalar(.95); bub.position.y = .82; bub.visible = false; out.add(bub)
  const dz = new THREE.Group(); dz.position.y = 2.29; dz.visible = false; out.add(dz)
  for (let i = 0; i < 3; i++) { const st = mesh(starG, toon('#ffd23f'), V3(Math.sin(i * 2.1) * .4, 0, Math.cos(i * 2.1) * .4), dz); st.scale.setScalar(.13) }
  const hit = new THREE.Mesh(hitGeometry, hitMaterial); out.add(hit)
  out.userData = { effect:trails.findIndex(i=>i.id===gear?.trail), inn, rig, ring, bub, dz, hit, dizzy: 0 }
  out.scale.setScalar(1)
  return out
}

// ---------- bàn cờ ----------
const painted = map => new THREE.MeshToonMaterial({map,gradientMap:grad})
function decalTex(draw) { return ctex(256, 256, (x, w) => { x.lineJoin = x.lineCap = 'round'; draw(x, w) }) }
const arrowTex = decalTex(x => { x.translate(128, 128); x.strokeStyle = '#2d1f45'; x.lineWidth = 34; const p = () => { x.beginPath(); x.moveTo(-62, 30); x.lineTo(0, -40); x.lineTo(62, 30) }; p(); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 18; p(); x.stroke() })
// Cổng cùng màu đánh dấu điểm phải dừng trước khi xếp chuồng.
function gateTex(color) {
  return decalTex(x => {
    x.lineWidth = 15
    x.strokeStyle = '#402037'
    for (const a of [56, 166]) {
      x.fillStyle = '#ffce67'
      x.fillRect(a, 97, 34, 110); x.strokeRect(a, 97, 34, 110)
    }
    x.beginPath()
    x.moveTo(21, 105); x.lineTo(55, 88); x.lineTo(83, 42)
    x.lineTo(173, 42); x.lineTo(201, 88); x.lineTo(235, 105)
    x.lineTo(210, 121); x.lineTo(46, 121); x.closePath()
    x.fillStyle = color; x.fill(); x.stroke()
    x.fillStyle = '#fff4c0'; x.fillRect(92, 60, 72, 11)
    x.beginPath(); x.moveTo(35, 211); x.lineTo(221, 211); x.stroke()
  })
}
const rainbowTex = decalTex(x => {
  const gradient = x.createLinearGradient(36, 0, 220, 0)
  ;['#ff326b', '#ff9d00', '#fff23e', '#16e2a6', '#3582ff'].forEach((c, i) => gradient.addColorStop(i / 4, c))
  for (const y of [82, 174]) {
    x.beginPath(); x.moveTo(48, y + 30); x.lineTo(128, y - 32); x.lineTo(208, y + 30)
    x.strokeStyle = '#2d1f45'; x.lineWidth = 76; x.stroke()
    x.strokeStyle = gradient; x.lineWidth = 44; x.stroke()
  }
})
const shroomTex = decalTex(x => { x.translate(128, 140); x.lineWidth = 10; x.strokeStyle = '#2d1f45'; x.fillStyle = '#fff6e8'; x.beginPath(); x.roundRect(-30, -10, 60, 74, 22); x.fill(); x.stroke(); x.fillStyle = '#ff4f6a'; x.beginPath(); x.ellipse(0, -12, 92, 70, 0, Math.PI, 0); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; for (const [a, b, r] of [[-44, -40, 16], [10, -58, 14], [50, -30, 12], [-8, -26, 10]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill() } })
const numTex = [1, 2, 3, 4, 5, 6].map(n => decalTex((x, w) => { x.font = '800 150px "Baloo 2", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 22; x.strokeStyle = '#2d1f45'; x.strokeText(n, w / 2, w / 2 + 10); x.fillStyle = '#fff'; x.fillText(n, w / 2, w / 2 + 10) }))
const qTex = ['#ff6fae', '#a77bff', '#3cc8e8'].map(c => ctex(128, 128, (x, w) => { x.fillStyle = c; x.fillRect(0, 0, w, w); x.fillStyle = '#ffe14d'; x.strokeStyle = '#2d1f45'; x.lineWidth = 4; for (const r of [[52, -4, 24, w + 8], [-4, 52, w + 8, 24]]) { x.fillRect(...r); x.strokeRect(...r) } x.font = '800 80px "Baloo 2", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeText('?', 64, 70); x.fillStyle = '#fff'; x.fillText('?', 64, 70) }))
const decalG = new THREE.PlaneGeometry(1, 1).rotateX(-Q)
function decal(tex, p, dir, s = .9) { const o = new THREE.Mesh(decalG, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); o.position.copy(p).setY(p.y + .005); o.rotation.y = Math.atan2(-dir.x, -dir.z); o.scale.setScalar(s); o.renderOrder = 2; scene.add(o); return o }
const funOnly = [], yards = [], ices = [], boxes = [], bananas = [], ranks = [], gates = []
let tiles, star, hammer, rocket, flame, shade, dice = []

// Chuồng mái ngói, hàng rào ôm sân và cờ đuôi nheo. Gộp chi tiết tĩnh theo màu sơn.
function stable(s, g) {
  const c = SEAT[s].c, wood = '#83422c', dark = '#552e26', straw = '#ffdc8c'
  const block = new THREE.BoxGeometry(), parts = []
  const add = (geo, color, pos, scale, rotation, o = 0) => parts.push({g:geo, c:color, p:pos, s:scale, r:rotation, o})
  const plank = (color, pos, scale, rot, o) => add(block,color,pos,scale,rot,o)
  const z = 2.12
  plank('#ffdea0',[0,.86,z],[1.93,1.08,1.15],null,1)
  for (const side of [-1,1]) {
    for (const edge of [-1,1]) {
      plank(wood,[side*.87,.84,z+edge*.57],[.17,1.13,.17])
      plank(c,[side*.605,.87,z+edge*.585],[.25,.59,.04])
    }
    plank(dark,[0,.72,z+side*.582],[.73,.84,.04])
    plank(wood,[0,.65,z+side*.61],[.6,.56,.04])
    for (const diag of [-1,1]) plank(straw,[0,.65,z+side*.652],[.76,.063,.035],[0,0,diag*.71])
    const pitch = side*.51
    plank(dark,[0,1.51,z+side*.46],[2.48,.13,1.12],[pitch,0,0],1)
    plank(c,[0,1.62,z+side*.46],[2.4,.13,1.14],[pitch,0,0])
    for (let i=-5;i<=5;i++) add(CYL, i%2 ? lighten(c,.17) : c, [i*.222,1.688,z+side*.48],[.067,1.1,.067],[Q+pitch,0,0])
    plank(straw,[0,1.39,z+side*.982],[2.48,.073,.09])
    for (let i=0;i<6;i++) {
      const a = side*(.54+i*.265)
      const loc = y => [Math.sin(a)*2.94,y,Math.cos(a)*2.94]
      plank(wood,loc(.62),[.12,.62,.12],[0,a,0])
      add(BEAD,straw,loc(.93),[.087,.086,.087])
      if (i<5) for (const y of [.52,.74]) plank('#ffedb8',[Math.sin(a+side*.1325)*2.94,y,Math.cos(a+side*.1325)*2.94],[.8,.1,.074],[0,a+side*.1325,0])
    }
    for (let j=0;j<4;j++) {
      const x=side*(1.51+j*.24), y=.51+j%2*.065, d=2.12-.3*j
      add(BEAD,j%2?'#609147':'#417756',[x,y,d],[.32,.29,.36])
      add(BEAD,'#aed864',[x+.03,y+.15,d-.07],[.25,.18,.24])
      add(BEAD,j%2?straw:'#fff1d7',[x-.07,y+.31,d],[.106,.092,.11])
    }
  }
  add(CYL,wood,[0,1.94,z],[.115,2.66,.115],[0,0,Q],1)
  for(const x of [-1.28,1.28]) add(BEAD,straw,[x,1.96,z],[.132,.15,.132])
  add(CYL,dark,[0,2.37,z],[.044,1.03,.044])
  add(BEAD,straw,[0,2.94,z],[.105,.105,.105])
  const flag = new THREE.Shape()
  flag.moveTo(0,0); flag.lineTo(1,.16); flag.lineTo(.77,-.13); flag.lineTo(1,-.38); flag.lineTo(0,-.54)
  const pennant = mesh(new THREE.ExtrudeGeometry(flag,{depth:.035,bevelEnabled:false}),toon(c),V3(0,2.77,z),g)
  outline(pennant,1.04)
  add(BEAD,'#ffedb8',[.32,2.56,z],[.128,.133,.053])
  g.add(bake(parts))
}

import {landmark} from './scenery.js'
import {prepareMaps} from './landscapes.js'
const rim=[], structures=new Map()
let surface, currentMap
export function setMap(id){
  id=mapFor(id).id
  if(currentMap===id)return
  currentMap=document.body.dataset.map=id
  if(!structures.has(id)){
    const group=new THREE.Group()
    for(let s=0;s<4;s++){
      const g=landmark(id,s,bake)
      g.position.copy(yardC(s));g.rotation.y=yardA(s);group.add(g)
    }
    scene.add(group);structures.set(id,group)
  }
  for(const [map,group] of structures)group.visible=id===map
  const palette={
    valley:['#9a502b','#ffc259','#743b28','#512d29'],
    bloom:['#b2294c','#ffcc6d','#7c273d','#542139'],
    reef:['#1474a8','#fff59f','#1acdbb','#134267'],
    nova:['#694bd1','#46fbff','#493280','#231849']
  }[id]
  rim.forEach((o,i)=>o.material=toon(palette[i]))
  if(surface.userData.theme!==id){
    surface.material.map.dispose()
    surface.material.map=ctex(2048,2048,(c,w)=>boardPrint(c,w,id))
    surface.userData.theme=id
  }
}
function buildBoard() {
  prepareMaps()
  const original=new THREE.Group()
  structures.set('valley',original);scene.add(original)
  for (const [w,h,y,c] of [[24.04,.48,-.24,'#9a502b'],[23.9,.095,-.53,'#ffc259'],[23.88,.41,-.78,'#743b28'],[24.12,.28,-1.12,'#512d29']]) {
    rim.push(outline(mesh(new RoundedBoxGeometry(w,h,w,3,.13),toon(c),V3(0,y,0)),1.004))
  }
  const board = mesh(new THREE.PlaneGeometry(24,24).rotateX(-Q),painted(ctex(2048,2048,(c,w)=>boardPrint(c,w))),V3(0,.008,0))
  surface=board;surface.userData.theme='valley'
  board.castShadow = false; board.material.alphaTest = .5 // bỏ bốn góc trống ngoài đường bo
  // Bóng bàn là một tấm mờ dưới đáy, thay cho bộ lọc CSS phải tính lại cả màn hình mỗi khung.
  const soft = ctex(256, 256, x => { x.shadowColor = '#fff'; x.shadowBlur = 20; x.shadowOffsetX = 256; x.fillRect(-227, 29, 198, 198) })
  shade = new THREE.Mesh(new THREE.PlaneGeometry(31, 31).rotateX(-Q), new THREE.MeshBasicMaterial({ map: soft, color: '#2e211e', transparent: true, opacity: .36, depthWrite: false }))
  scene.add(shade)
  // ô: 48 ô đường chạy và 24 bậc chuồng
  const tg = new RoundedBoxGeometry(1.2, TH, 1.2, 2, .09).translate(0, TH / 2, 0)
  tiles = new THREE.InstancedMesh(tg, painted(ctex(128,128,tilePaint)), 72); tiles.receiveShadow = true; tiles.castShadow = true; scene.add(tiles)
  const tilesO = new THREE.InstancedMesh(tg, inkM, 72); scene.add(tilesO)
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V3(1, 1, 1), big = V3(1.045, 1.06, 1.045)
  const set = (i, p, a, c, sy = 1) => { q.setFromAxisAngle(UP, a); p = p.clone().setY(0); one.y = sy; big.y = sy * 1.06; M.compose(p, q, one); tiles.setMatrixAt(i, M); tiles.setColorAt(i, new THREE.Color(c)); M.compose(p.setY(-.004), q, big); tilesO.setMatrixAt(i, M) }
  for (let t = 0; t < 48; t++) {
    const r = t % 12, arm = r < 6 ? t / 12 | 0 : ((t / 12 | 0) + 1) % 4
    let c = lighten(SEAT[arm].c, t % 2 ? .94 : .84)
    if (r === 0) c = SEAT[t / 12].c
    set(t, tilePoint(t), 0, c)
  }
  for (let s = 0; s < 4; s++) for (let j = 0; j < 6; j++) set(48 + s * 6 + j, lanePoint(s, j), s * Q, lighten(SEAT[s].c, .32 - j * .06), laneH(j) / TH)
  tiles.instanceMatrix.needsUpdate = tilesO.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true
  const dir = t => tilePoint((t + 1) % 48).sub(tilePoint(t))
  for (let s = 0; s < 4; s++) {
    decal(arrowTex, tilePoint(START(s)), dir(START(s)), .8)
    gates.push(decal(gateTex(SEAT[s].c), tilePoint(tileOf(s, 47)), V3(0, 0, -1), 1.1))
    for (let j = 0; j < 6; j++) ranks.push(decal(numTex[j], lanePoint(s, j), armPoint(s, 0, -1), 1.09))
  }
  for (const t of BOOST) funOnly.push(decal(rainbowTex, tilePoint(t), dir(t), 1.13))
  for (const t of SAFE) { const d = decal(shroomTex, tilePoint(t), V3(0, 0, -1), 1.18); funOnly.push(d) }
  // bục đích ở giữa
  const pod = new THREE.Group(); scene.add(pod)
  outline(mesh(new THREE.CylinderGeometry(2.05, 2.15, .36, 40), toon('#e49935'), V3(0, .18, 0), pod), 1.03)
  for (let s = 0; s < 4; s++) mesh(new THREE.CylinderGeometry(1.95, 1.95, .26, 40, 1, false, s * Q - Q / 2 + .04, Q - .08), toon(lighten(SEAT[s].c, .35)), V3(0, .49, 0), pod)
  outline(mesh(new THREE.CylinderGeometry(.62, .78, .7, 24), toon('#ffd23f'), V3(0, .9, 0), pod), 1.05)
  star = new THREE.Group(); star.position.set(0, 2.35, 0); scene.add(star)
  const st = outline(mesh(starG, toon('#ffd23f', { emissive: '#ff9d00', emissiveIntensity: .25 }), V3(), star), 1.07); st.scale.setScalar(.92)
  const smile = ctex(256, 128, x => {
    for (const a of [-1, 1]) {
      x.fillStyle = '#2d1f45'; x.beginPath(); x.ellipse(128 + a * 49, 48, 13, 24, 0, 0, 7); x.fill()
      x.fillStyle = '#fff'; x.beginPath(); x.arc(125 + a * 49, 38, 6, 0, 7); x.fill()
      x.fillStyle = '#ff8565'; x.beginPath(); x.ellipse(128 + a * 79, 79, 21, 11, 0, 0, 7); x.fill()
    }
    x.strokeStyle = '#2d1f45'; x.lineWidth = 10; x.lineCap = 'round'
    x.beginPath(); x.arc(128, 65, 19, .24, Math.PI - .24); x.stroke()
  })
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.06, .53), new THREE.MeshBasicMaterial({ map: smile, transparent: true, depthWrite: false }))
  face.position.set(0, -.03, .25); st.add(face)
  // chuồng ở bốn góc
  for (let s = 0; s < 4; s++) {
    const g = new THREE.Group(); g.position.copy(yardC(s)); g.rotation.y = yardA(s); scene.add(g)
    outline(mesh(new THREE.CylinderGeometry(3.56,3.62,.33,64),toon('#794028'),V3(0,.165,0),g),1.012)
    const print=painted(ctex(512,512,(x,w)=>paddock(x,w,s)))
    mesh(new THREE.CircleGeometry(3.55,64).rotateX(-Q),print,V3(0,.34,0),g).castShadow=false
    const house=new THREE.Group()
    house.position.copy(g.position);house.rotation.y=g.rotation.y
    stable(s,house);original.add(house)
    const ice = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.8, 3.4, 3, .3), new THREE.MeshToonMaterial({ color: '#b5f1ff', gradientMap: grad, transparent: true, opacity: .55, depthWrite: false }))
    ice.position.set(0, 1.2, -.5); ice.visible = false; g.add(ice); ices.push(ice)
    yards.push(g)
  }
  // hộp quà, vỏ chuối, chấm đường đi
  const boxG = new RoundedBoxGeometry(.82, .82, .82, 2, .1), loopG = new THREE.TorusGeometry(.14, .055, 8, 16)
  for (let i = 0; i < 6; i++) {
    const b = outline(mesh(boxG, new THREE.MeshToonMaterial({ map: qTex[i % 3], gradientMap: grad }), V3()), 1.06)
    for (const a of [-.7, .7]) { const l = mesh(loopG, toon('#ffe14d'), V3(a * .2, .5, 0), b); l.rotation.set(0, Q, a) }
    b.visible = false; boxes.push(b)
  }
  const curve = new THREE.QuadraticBezierCurve3(V3(0, .23, 0), V3(.13, -.13, 0), V3(.4, .02, 0))
  const banG = new THREE.TubeGeometry(curve, 8, .09, 8, false)
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group()
    for (let j = 0; j < 3; j++) {
      const peel = outline(mesh(banG, toon('#ffcc18'), V3(), b), 1.2)
      peel.rotation.y = j * Math.PI * 2 / 3
      mesh(SPH, toon('#744229'), V3(.42, .02, 0), peel).scale.setScalar(.055)
    }
    outline(mesh(CYL, toon('#ffdf32'), V3(0, .3, 0), b), 1.14).scale.set(.105, .27, .105)
    mesh(CYL, toon('#744229'), V3(0, .45, 0), b).scale.set(.09, .06, .09)
    b.visible = false; scene.add(b); bananas.push(b)
  }
  hammer = new THREE.Group()
  const hh = new THREE.Group(); hammer.add(hh)
  outline(mesh(CYL, toon('#ff80b3'), V3(), hh), 1.06).scale.set(.43,.8,.43)
  for (const side of [-1,1]) {
    outline(mesh(CYL, toon('#fb3864'), V3(0,side*.4,0), hh), 1.06).scale.set(.51,.23,.51)
    mesh(CYL, toon('#fff1ba'), V3(0,side*.24,0), hh).scale.set(.44,.07,.44)
    mesh(starG, toon('#ffdf32'), V3(0,0,side*.43), hh).scale.set(.22,.22,.14)
  }
  const handle = new THREE.Group(); hh.add(handle); handle.rotation.z = Q
  outline(mesh(CYL, toon('#ffcc32'), V3(0,1,0), handle), 1.1).scale.set(.095,1.55,.095)
  outline(mesh(CYL, toon('#21a8af'), V3(0,1.72,0), handle), 1.09).scale.set(.15,.59,.15)
  hammer.visible = false; scene.add(hammer)
  rocket = new THREE.Group()
  outline(mesh(SPH, toon('#fff6dc'), V3(), rocket),1.07).scale.set(.27,.64,.27)
  outline(mesh(CONE, toon('#ff3948'), V3(0,.52,0), rocket),1.07).scale.set(.26,.45,.26)
  for (const side of [-1,1]) {
    outline(mesh(SPH, toon('#ff3948'), V3(.24*side,-.31,0), rocket),1.09).scale.set(.12,.29,.11)
    outline(mesh(SPH, toon('#50e7ff'), V3(0,.065,.245*side), rocket),1.23).scale.set(.13,.13,.05)
  }
  outline(mesh(CYL, toon('#48537b'), V3(0,-.51,0), rocket),1.1).scale.set(.22,.18,.22)
  flame = new THREE.Group(); flame.position.y = -.59; rocket.add(flame)
  for (const [color,r,h] of [[0xff7620,.19,.86],[0xffef48,.15,.52]]) {
    const fire = mesh(CONE,new THREE.MeshBasicMaterial({color}), V3(0,-h*.5,.28-h*.33),flame)
    fire.rotation.z = Math.PI; fire.scale.set(r,h,r); fire.castShadow = false
  }
  rocket.visible = false; scene.add(rocket)
  // xúc xắc: mặt 1 và 4 chấm đỏ như xúc xắc bầu cua
  const pip = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.26, .26], [.74, .26], [.5, .5], [.26, .74], [.74, .74]], 6: [[.28, .24], [.72, .24], [.28, .5], [.72, .5], [.28, .76], [.72, .76]] }
  const dieFace = v => ctex(256, 256, (x, w) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, w); x.fillStyle = v === 1 || v === 4 ? '#ff3b5c' : '#2d1f45'; for (const [a, b] of pip[v]) { x.beginPath(); x.arc(a * w, b * w, v === 1 ? 46 : 26, 0, 7); x.fill() } })
  const mats = [3, 4, 1, 6, 2, 5].map(v => new THREE.MeshToonMaterial({ map: dieFace(v), gradientMap: grad }))
  for (let i = 0; i < 2; i++) { const d = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 4, .2), mats); d.castShadow = true; outline(d, 1.05); d.scale.setScalar(1.25); d.visible = false; scene.add(d); dice.push(d) }
}
const FACE = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Q, 0, 0], 5: [Q, 0, 0], 3: [0, 0, Q], 4: [0, 0, -Q] }

// ---------- hạt hiệu ứng: tròn, sao, giấy màu ----------
const PN = 1800
const pg = new THREE.BufferGeometry()
const A = n => new Float32Array(PN * n)
const pPos = A(3), pCol = A(3), pSize = A(1), pAlpha = A(1), pShape = A(1), pRot = A(1), pVel = A(3), pLife = A(1), pMax = A(1), pGrav = A(1), pSpin = A(1), pS0 = A(1)
for (const [k, a, n] of [['position', pPos, 3], ['color', pCol, 3], ['size', pSize, 1], ['alpha', pAlpha, 1], ['shape', pShape, 1], ['rot', pRot, 1]]) pg.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage))
const pMat = new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 400 } }, transparent: true, depthWrite: false, vertexColors: true,
  vertexShader: `attribute float size;attribute float alpha;attribute float shape;attribute float rot;uniform float uScale;varying vec3 vC;varying float vA;varying float vS;varying float vR;
void main(){vC=color;vA=alpha;vS=shape;vR=rot;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*uScale/-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `varying vec3 vC;varying float vA;varying float vS;varying float vR;
void main(){vec2 p=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);float a;
vec3 col=vC;
if(vS<.5)a=1.-smoothstep(.34,.5,length(p));
else if(vS<1.5){
  float r=length(p),an=atan(p.y,p.x);
  float e=.19+.27*pow(abs(cos(an*2.5)),3.);
  a=1.-smoothstep(e-.01,e+.03,r);
  col=mix(col,vec3(.13,.035,.09),smoothstep(e-.09,e-.035,r)*.82);
}
else if(vS<2.5)a=step(abs(p.x),.42)*step(abs(p.y),.2);
else if(vS>3.5){a=1.-smoothstep(.33,.39,length(vec2(p.x*1.7,p.y)));}
else {vec2 q=sqrt(abs(p));a=1.-smoothstep(.62,.72,q.x+q.y);}
if(a*vA<.02)discard;gl_FragColor=vec4(col,a*vA);
#include <colorspace_fragment>
}`
})
const points = new THREE.Points(pg, pMat); points.frustumCulled = false; scene.add(points)
let pHead = 0, pCount = 0
const PAL = ['#ff4f79', '#ffbe1a', '#35c46a', '#4b7bff', '#b06bff', '#ffffff', '#ff8a00'].map(c => new THREE.Color(c))
const tc = new THREE.Color()
function emit({ p, n = 10, sp = 3, up = 2, l = 1, s = .3, g = -7, c = null, shape = 0, r = 0, spin = 0 }) {
  if (document.hidden || RM) return
  pCount = Math.min(PN, Math.max(pCount, pHead + n))
  for (let i = 0; i < n; i++) {
    const j = pHead; pHead = (pHead + 1) % PN
    const a = Math.random() * 6.283, sp2 = sp * Math.sqrt(Math.random())
    pPos[j * 3] = p.x + (Math.random() - .5) * r; pPos[j * 3 + 1] = p.y + (Math.random() - .5) * r * .5; pPos[j * 3 + 2] = p.z + (Math.random() - .5) * r
    pVel[j * 3] = Math.cos(a) * sp2; pVel[j * 3 + 1] = up * (.5 + Math.random()); pVel[j * 3 + 2] = Math.sin(a) * sp2
    const col = c == null ? PAL[Math.random() * PAL.length | 0] : Array.isArray(c) ? tc.set(c[Math.random() * c.length | 0]) : tc.set(c)
    pCol[j * 3] = col.r; pCol[j * 3 + 1] = col.g; pCol[j * 3 + 2] = col.b
    pS0[j] = s * (.6 + Math.random() * .8); pLife[j] = 0; pMax[j] = l * (.6 + Math.random() * .7); pGrav[j] = g
    pShape[j] = shape === 'mix' ? Math.random() * 3 | 0 : shape; pRot[j] = Math.random() * 6.28; pSpin[j] = (Math.random() - .5) * (spin || 6)
  }
}
function stepParts(dt) {
  points.visible = pCount > 0
  if (!points.visible) return
  let end = 0
  for (let j = 0; j < pCount; j++) {
    if (pLife[j] >= pMax[j]) { if (pAlpha[j]) { pAlpha[j] = 0; pSize[j] = 0 } continue }
    end = j + 1
    pLife[j] += dt
    const k = Math.min(1, pLife[j] / pMax[j]), drag = 1 - Math.min(.9, dt * 1.8)
    pVel[j * 3] *= drag; pVel[j * 3 + 2] *= drag; pVel[j * 3 + 1] = pVel[j * 3 + 1] * drag + pGrav[j] * dt
    pPos[j * 3] += pVel[j * 3] * dt; pPos[j * 3 + 1] += pVel[j * 3 + 1] * dt; pPos[j * 3 + 2] += pVel[j * 3 + 2] * dt
    pRot[j] += pSpin[j] * dt
    pAlpha[j] = k < .8 ? 1 : (1 - k) * 5
    pSize[j] = pS0[j] * (pShape[j] === 2 ? 1 : Math.min(1, k * 8) * (1 - k * .5))
  }
  pCount = end; if (!end) pHead = 0
  pg.setDrawRange(0, end)
  for (const attr of Object.values(pg.attributes)) {
    attr.clearUpdateRanges()
    if (end) attr.addUpdateRange(0, end * attr.itemSize)
    attr.needsUpdate = true
  }
}
const puff = (p, n = 10, s = .45) => emit({ p, n, sp: 2, up: .8, l: .6, s, g: 1, c: '#ffffff', r: .4 })
const stars = (p, n = 16, c = ['#ffd23f', '#ffffff', '#ff9d00']) => emit({ p, n, sp: 6, up: 4, l: .85, s: .78, g: -9, c, shape: 1, spin: 8 })
const sparkle = (p, n, c) => emit({ p, n, sp: 2.5, up: 1.3, l: .66, s: .65, g: -.6, c, shape: 3, r: 1.2, spin: 1 })
const confetti = (p, n = 60, sp = 6, up = 7) => emit({ p, n, sp, up, l: 2.2, s: .32, g: -6, shape: 2, r: .5, spin: 14 })

// ---------- chữ nổ, nhãn số ----------
const pv = V3()
export function project(v) { pv.copy(v).project(cam); return { x: (pv.x + 1) / 2 * innerWidth, y: (1 - pv.y) / 2 * innerHeight, ok: pv.z < 1 } }
export function pop(text, p, cls = '', color) {
  if (quiet || document.hidden) return
  const el = document.createElement('div'), s = project(p), box = document.getElementById('pops')
  el.className = 'pop lt ' + cls; el.innerHTML = lettering(text)
  if (color) el.style.setProperty('--c', color)
  el.style.setProperty('--r', rand(-7, 7) + 'deg')
  box.append(el)
  const framed = ['zoom','gift','ice','home','ow'].includes(cls)
  const max = innerWidth * (framed ? .68 : .8)
  if (el.offsetWidth > max) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * max / el.offsetWidth + 'px'
  const half = Math.min(innerWidth / 2, el.offsetWidth * .6 + (framed ? parseFloat(getComputedStyle(el).fontSize) * .85 : 6))
  const close = shot && !shot.cancel
  const x = close ? innerWidth / 2 : Math.max(half, Math.min(innerWidth - half, s.x))
  const y = close ? Math.max(78, innerHeight * (innerWidth < 640 ? .23 : .155))
    : Math.max(innerWidth <= 640 ? 190 : 114, Math.min(innerHeight - 142, s.y - el.offsetHeight * .65))
  for (const old of [...box.children]) {
    if (old !== el && Math.abs(old.offsetLeft - x) < (old.offsetWidth + el.offsetWidth) * .55 && Math.abs(old.offsetTop - y) < 84) old.remove()
  }
  el.style.left = x + 'px'; el.style.top = y + 'px'
  setTimeout(() => el.remove(), 1300)
}
let badgeList = [], badgeTargets = []
export function setBadges(list) {
  badgeList = list
  badgeTargets = list.map(([s, h, , to]) => posOf(s, h, to))
  const box = document.getElementById('badges')
  box.innerHTML = list.map(([s, h, t]) => `<button data-s="${s}" data-h="${h}" style="--c:${SEAT[s].c}" aria-label="Ngựa số ${t}">${t}</button>`).join('')
}

// ---------- ngựa ----------
export const HS = [[], [], [], []], disp = [[], [], [], []]
const face = (o, dx, dz) => { if (dx || dz) o.rotation.y = Math.atan2(dx, dz) }
function yardHeading(v, h) {
  // Các bạn đứng ở sân gần nhìn chếch ra ngoài để vẫn thấy mặt.
  const inward = Math.atan2(-v.x,-v.z)
  const front = C.mode === 'home' ? 1.31 : C.front
  return front + Math.max(-1.25, Math.min(1.25,wrap(inward-front))) + (h%2 ? -.13 : .13)
}
function rest(s, h, p) {
  const o = HS[s][h]; if (!o) return
  const v = posOf(s, h, p); o.position.copy(v); o.scale.setScalar(p === GOAL ? .66 : 1)
  const u = o.userData; actPony(u.rig, 'idle'); u.inn.rotation.set(0, 0, 0); u.inn.scale.set(1, 1, 1); u.inn.position.set(0, 0, 0)
  if (p >= 0 && p <= 47) { const n = posOf(s, h, p + 1); face(o, n.x - v.x, n.z - v.z) }
  else if (p > 47 && p < GOAL) face(o, -v.x, -v.z)
  else if (p === GOAL) face(o, v.x, v.z)
  else o.rotation.y = yardHeading(v,h)
}
export function buildHorses(g, fromStart) {
  shot = null
  H = g.H; SP = pace(g)
  // Khi rời bàn giữa một pha, dừng cả các đoạn hoạt ảnh đang chờ.
  for (const a of anims) a.cancel()
  anims.clear(); fx.clear(); trail.clear(); hideDice()
  for (const id of timers) clearTimeout(id)
  timers.clear()
  pMax.fill(0); pAlpha.fill(0); pHead = pCount = 0; starSpin = 0; hammer.visible = rocket.visible = false
  boxes.forEach(b => { b.userData.opening = false })
  ices.forEach(ice => { ice.position.x = 0 })
  HS.flat().forEach(o => scene.remove(o))
  for (let s = 0; s < 4; s++) { HS[s] = []; disp[s] = [] }
  g.P.forEach((P, s) => {
    yards[s].visible = true
    if (!P) return
    for (let h = 0; h < g.H; h++) { const o = makePony(s, h, P.gear); o.userData.sh = [s, h]; scene.add(o); HS[s][h] = o; disp[s][h] = fromStart ? -1 : g.x[s][h]; rest(s, h, disp[s][h]) }
  })
  winner = -1
}
export function settle(g) {
  if (!g?.x) return
  g.P.forEach((P, s) => { if (!P) return; g.x[s].forEach((p, h) => { if (!HS[s][h]) return; disp[s][h] = p; rest(s, h, p) }) })
  syncProps(g)
}
export function syncProps(g) {
  const live = !!g?.x, m = !!g?.m
  const map=mapFor(g?.map)
  funOnly.forEach((o,i) => {
    o.visible=m
    const t=(i%4)*12+(i<4?map.boost:map.safe)
    o.position.copy(tilePoint(t,TH+.005))
    if(i<4){
      const dir=tilePoint(t+1).sub(tilePoint(t))
      o.rotation.y=Math.atan2(-dir.x,-dir.z)
    }
  })
  gates.forEach((gate, s) => gate.visible = !!g?.opts?.stack && !!g.P[s])
  boxes.forEach((b, i) => { const t = live && m ? g.box[i] : undefined; b.visible = t != null; if (t != null) { b.position.copy(tilePoint(t)).setY(1.05); b.userData.t = t; b.scale.setScalar(1) } })
  bananas.forEach((b, i) => { const t = live && m ? g.ban[i] : undefined; b.visible = t != null; if (t != null) { b.position.copy(tilePoint(t)).setY(TH + .1); b.rotation.set(0, t * 1.7, 0); b.scale.setScalar(1.5) } })
  ices.forEach((o, s) => { o.visible = live && g.fz === s; o.scale.setScalar(1) })
  HS.forEach((row, s) => row.forEach((o, h) => { const p = disp[s][h]; o.userData.bub.visible = live && g.sh?.[s] > 0 && p >= 0 && p < GOAL; o.userData.bub.scale.setScalar(.95) }))
}

// ---------- hoạt ảnh ----------
const anims = new Set(), timers = new Set()
const interrupted = Symbol('đổi bàn')
function later(ms, f) {
  const id = setTimeout(() => { timers.delete(id); f() }, ms)
  timers.add(id)
}
// tab ẩn thì requestAnimationFrame dừng: cho hoạt ảnh xong ngay để ván không bị treo
const tween = (dur, f = () => {}) => new Promise((r, reject) => {
  if (document.hidden) { f(1); r(); return }
  anims.add({ t0: performance.now(), dur: Math.max(1, dur * SP), f, r, cancel: () => reject(interrupted) })
})
const sleep = ms => tween(ms)
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const a of anims) { anims.delete(a); a.f(1); a.r() } })
const ease = k => k * k * (3 - 2 * k)
function squash(o, k) { const sy = 1 - .28 * k, sx = 1 / Math.sqrt(Math.max(.4, sy)); o.userData.inn.scale.set(sx, sy, sx) }
// Mỗi đội có phách chân, độ nảy, nghiêng thân và kiểu ngã riêng.
const gait = [
  { step:238, lift:.46, sway:.094, spin:1, roll:0 },
  { step:194, lift:.25, sway:.036, spin:0, roll:-1 },
  { step:248, lift:.58, sway:.068, spin:-1, roll:1 },
  { step:256, lift:.31, sway:.113, spin:0, roll:1 }
]
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
async function hop(o, a, b, { dur = 230, ht = .4, note = 0, fx = null, quick = false, hurt = false } = {}) {
  const { inn, rig } = o.userData, { s, h } = rig
  const start = o.rotation.y, turn = wrap(Math.atan2(b.x-a.x,b.z-a.z)-start)
  const side = (h%2 ? -1 : 1) * gait[s].sway
  await tween(dur, k => {
    const air = 4*k*(1-k), beat = Math.sin(2*Math.PI*k)
    const u = quick ? k : .64*k+.36*ease(k)
    if (!hurt) o.rotation.y = start + turn * ease(Math.min(1,k*2))
    o.position.lerpVectors(a,b,u)
    o.position.y += air * ht * (RM ? .38 : 1)
    actPony(rig, hurt ? 'bonked' : 'run', k)
    inn.position.x = RM ? 0 : side * beat
    inn.rotation.x = RM ? 0 : -.085 * beat * (s===1 ? .5 : 1)
    squash(o, RM ? 0 : -.21*air + .31*Math.sin(Math.PI*Math.max(0,(k-.76)/.24)))
    fx?.(k)
  })
  inn.rotation.x = inn.position.x = 0
  inn.scale.setScalar(1)
  if (note != null) snd('hop', note)
}

// Xoay lưng, chùng chân rồi duỗi hai vó sau. Chừa khoảng trống đến lúc đối thủ bay đi.
async function windup(o,a,b,target,close) {
  const { rig } = o.userData, victim = target.userData.rig
  const start = o.rotation.y, angle = Math.atan2(b.x-a.x,b.z-a.z)
  const end = angle + Math.PI
  const spin = wrap(angle-start)+(rig.h%2 ? -1 : 1)*Math.PI
  const nervous = target.rotation.y, look = wrap(end-nervous)
  const stop = b.clone().lerp(a,Math.min(1,1.24/a.distanceTo(b)))
  snd('windup', SP)
  actPony(victim,'panic')
  await tween(430,k=>{
    if (close) close.mix = ease(Math.min(1, .5 + k * .88))
    const pivot = ease(Math.min(1,k/.64))
    o.position.lerpVectors(a,stop,pivot)
    o.position.y += RM ? 0 : Math.sin(Math.PI*pivot)*.45
    o.rotation.y = RM ? end : start + spin*pivot
    target.rotation.y = nervous + look * ease(Math.min(1,k*2.2))
    actPony(rig,'kick',k)
    squash(o,RM ? 0 : Math.sin(Math.PI*k)*.76)
    if (!RM) target.position.y = b.y+.19*Math.sin(Math.PI*k)
    trail.add(o.position,rig.s,.23)
  })
  actPony(victim,'hit')
  squash(target,RM ? 0 : .97)
}
async function recover(o,b) {
  const {rig} = o.userData, a = o.position.clone(), start = o.rotation.y
  const sign = rig.h%2 ? 1 : -1
  await tween(445,k=>{
    const u = ease(k)
    o.position.lerpVectors(a,b,u)
    if(!RM) o.position.y += .57*4*k*(1-k)
    o.rotation.y = start + sign*Math.PI*u
    actPony(rig,k<.32 ? 'kick' : 'happy',Math.max(0,1-3*k))
    squash(o,RM ? 0 : .58*Math.sin(Math.PI*Math.max(0,(k-.7)/.3)))
  })
}
async function launch(s, h, close) {
  const o = HS[s][h]; if (!o) return
  const a = o.position.clone(), b = posOf(s,h,-1), {inn,rig} = o.userData
  const {spin,roll} = gait[s], sign = h%2 ? -1 : 1
  const yaw = o.rotation.y, turn = wrap(yardHeading(b,h)-yaw)
  snd('flight', SP)
  await tween(960, t => {
    if (close) close.flight = t
    const arc = 4*t*(1-t), e = .38*t+.62*ease(t)
    actPony(rig,'hit',t)
    squash(o,RM ? 0 : Math.max(0,1-t*6))
    o.position.lerpVectors(a,b,e)
    o.position.y += arc*(RM ? .85 : 5.6)
    if (!RM) {
      o.position.x -= Math.sin(yaw)*arc*1.22
      o.position.z -= Math.cos(yaw)*arc*1.22
      const rotation = Math.PI*2*ease(t)
      inn.rotation.set(spin*rotation,0,sign*roll*rotation)
      // Giữ tâm lộn nhào ở bụng.
      inn.position.set(0,-.85,0).applyEuler(inn.rotation)
      inn.position.y += .85
      trail.add(o.position,s,.28)
    }
    o.rotation.y = yaw + turn*e
    if (!RM && Math.random()<.5) emit({p:o.position,n:1,sp:.3,up:0,l:.6,s:.54,g:0,shape:1,c:['#ffd23f','#ffffff']})
  })
  disp[s][h] = -1; rest(s,h,-1); puff(b,12); fx.pulse(b,SEAT[s].c,3.2); snd('land')
  dizzy(o,2200)
  if(!RM) await tween(290,k=>{
    squash(o, k<.35 ? Math.sin(Math.PI*k/.35) : 0)
    const u = Math.max(0,(k-.35)/.65)
    inn.position.y = .34*4*u*(1-u)
    inn.rotation.z = sign*.36*Math.sin(2*Math.PI*k)*(1-k)
  })
}
function dizzy(o, ms) { const u = o.userData; u.dz.visible = true; u.dizzy = performance.now() + ms * SP }
// Sau tiếp xúc, thời gian cục bộ chạy chậm rồi bắt kịp nhịp thường.
// Đạo hàm của đường cong cũng điều khiển tốc độ hạt và vòng xung kích.
async function impactBeat(close, ms, extra, animate) {
  const film = close && shot === close && !close.cancel && !RM
  await tween(ms + (film ? extra : 0), t => {
    if (!film) return animate(t)
    const u = Math.max(0, (t - .36) / .64)
    close.rate = Math.min(1, .16 + .84/.64*u*(4-3*u))
    close.punch = ease(Math.min(1, t * 5)) * (1 - ease(u))
    animate(.16*t + .84*u*u*(2-u))
  })
}
async function slipFx(o, s, close) {
  const {inn,rig} = o.userData
  const b = bananas.find(b => b.visible && b.position.distanceTo(o.position) < .8)
  const start = o.position.clone(), side = rig.h%2 ? -1 : 1
  const across = V3(side,0,0).applyAxisAngle(UP,close?.yaw ?? C.az)
  if (close) { close.prop = b; close.look = wrap(close.yaw - o.rotation.y) }
  actPony(rig,'skid')
  accent('banana',s,start)
  snd('slip'); pop('TRƯỢT!', start.clone().setY(2.6), 'ow')
  fx.pulse(start, '#ffaf0a', 3.4, .55); puff(start, 5)
  await impactBeat(close, 485, 390, k => {
    const arc = Math.sin(Math.PI * Math.sqrt(k)) * (RM ? .25 : 1)
    actPony(rig,'skid', Math.sqrt(k))
    inn.rotation.z = side * arc * .98
    inn.rotation.x = -.42 * arc
    inn.position.y = .85 * arc
    if (b) {
      const u = Math.sqrt(k)
      b.position.copy(start).addScaledVector(across, 2.2*u)
      b.position.y += .1 + 1.35*arc
      b.rotation.z = side * u * 9
      b.scale.setScalar(1.5 * (1 - u**4))
    }
  })
  if (b) b.visible = false
  inn.rotation.set(0,0,0); inn.position.y = 0
  snd('plop'); shake(.18); puff(start, 8)
  emit({p:start,n:9,sp:4,up:2.8,l:.62,s:.32,c:['#ffcf17','#ff7933'],shape:1})
  actPony(rig,'idle'); dizzy(o, 1500)
  await tween(215, t => squash(o, RM ? 0 : 1.1*Math.sin(t*Math.PI*1.5)*(1-t)))
}

// path animation: e.p là các vị trí lần lượt, e.b là chỉ số bắt đầu cầu vồng
async function playMove(e) {
  const s = e.s, o = HS[s][e.h]; if (!o) return
  const color = SEAT[s].c
  if (!quiet) showPath(s, e.h, { path: e.p, b: e.b, slip: e.sl, kick: e.ki?.includes(e.p.length - 1) })
  if (e.f < 0) { puff(o.position, 8); fx.pulse(o.position, color, 3) }
  let p = e.f
  // Chỉ biết ngựa nào chạy ×2 sau khi người chơi chọn quân.
  const dash = canFilm() && trackDash(e)
    ? toyShot(C,'dash',o,posOf(s,e.h,e.p.at(-1))) : null
  if (dash) shot = dash
  let slip = null
  for (let i = 0; i < e.p.length; i++) {
    const q = e.p[i], a = posOf(s, e.h, p), b = posOf(s, e.h, q)
    const boost = e.b != null && i >= e.b
    if (i === e.b) { snd('whoosh'); pop('VÈO! +' + (e.p.length - e.b), a.clone().setY(2.4), 'zoom'); fx.pulse(a, '#19cfff', 3); emit({ p: a, n: 20, sp: 3, up: 2, l: .8, s: .4, shape: 'mix' }) }
    const kk = e.kk.filter((_, j) => (e.ki?.[j] ?? e.p.length - 1) === i)
    const last = i === e.p.length - 1, style = o.userData.effect>=0 ? 6+o.userData.effect : boost ? 4 : e.x2 ? 5 : s
    const target = kk.length && HS[kk[0][0]][kk[0][1]]
    let close = null
    if (canFilm()) {
      if (target) close = kickShot(C, a, b, o, target, posOf(...kk[0], -1))
      else if (last && e.g) close = finishShot(C, o, b, q === GOAL)
      else if (last && e.sl) {
        close = slip = toyShot(C, 'slip', o, b)
        close.look = wrap(close.yaw - o.rotation.y)
        close.prop = bananas.find(item => item.visible && item.position.distanceTo(b) < .8)
      }
    }
    if (close) {
      shot = close
      await tween(275, t => { close.mix = ease(t * .5) })
    }
    if (target) await windup(o,a,b,target,close)
    else await hop(o, a, b, {
      dur: boost ? 155 : p < 0 ? 380 : e.x2 ? 175 : gait[s].step,
      ht: boost ? .26 : p < 0 ? 1.4 : e.x2 ? .38 : gait[s].lift,
      note: last && e.g ? null : i, quick: boost || e.x2,
      fx: k => {
        if (close) close.mix = ease(.5 + k * .5)
        if (dash) {
          dash.mix = ease(Math.min(1,(i+k)/2.6))
          dash.floor = a.y + (b.y-a.y)*k
          actPony(o.userData.rig,'blast',k)
        }
        trail.add(o.position, style)
      }
    })
    if(style>=6){
      const effect=trails[style-6]
      emit({p:b,n:last?14:7,sp:2.1,up:2,l:.85,s:.57,g:-3,shape:effect.shape,c:effect.colors,r:.64})
    }
    fx.reached(i, last)
    hooks.step?.(i + 1, e.p.length)
    fx.pulse(b, kk.length ? '#ff375b' : boost ? '#16d4ff' : e.x2 ? '#ff8b10' : color, kk.length ? 4.4 : last ? 2.9 : 1.85, last ? .42 : .28)
    if (kk.length) {
      accent('kick', s, b, kk[0][0])
      snd('kick'); pop(['BỐP!', 'BỊCH!', 'ĐÁ!'][Math.random() * 3 | 0], b.clone().setY(2.4), 'bam')
      stars(b.clone().setY(.8), 18); puff(b, 12, .5); shake(.48)
      await sleep(95)
      await Promise.all([recover(o,b),launch(...kk[0],close)])
      if (close && shot === close) {
        await sleep(155)
        await pullBack(close)
      }
    } else {
      if (boost || e.x2) sparkle(b, 5, boost ? ['#0deeff', '#ffffff', '#ff4f79'] : ['#ff8a00', '#ffe235'])
      else if (p >= 0) puff(b, last ? 6 : 3, .27)
      if (last && !e.sl) sparkle(b, 6, [color, '#ffffff'])
      if (p < 0) { puff(b, 10); pop(['XUẤT CHUỒNG!', 'LÊN ĐƯỜNG!', 'ĐI NÀO!'][Math.random() * 3 | 0], b.clone().setY(2.5), 'go team', SEAT[s].c) }
    }
    p = q; disp[s][e.h] = q
  }
  rest(s, e.h, p)
  if (dash) await pullBack(dash)
  if (e.sl) {
    await slipFx(o, s, slip)
    if (slip) await pullBack(slip)
  }
  for (const f of e.fx || []) {
    if (f[0] === 'box') {
      const bx = boxes.find(b => b.visible && b.userData.t === f[1])
      snd('box', SP)
      if (bx) {
        const rot = bx.rotation.y
        bx.userData.opening = true
        await tween(260, k => { bx.position.y = 1.05 + ease(k) * 1.5; bx.scale.setScalar(1 + k * .6); bx.rotation.y = rot + k * 4 })
        bx.userData.opening = false; bx.visible = false
        fx.pulse(o.position, '#ffba15', 3.4); confetti(bx.position, 40, 4, 5); stars(bx.position, 10)
      }
      pop(f[2] ? ITEMS[f[2]].n + '!' : 'Túi đầy rồi!', o.position.clone().setY(2.8), 'gift')
      if (f[2]) hooks.item?.(s, f[2], project(o.position.clone().setY(1.5)))
      await sleep(350)
    }
    if (f[0] === 'gift' && f[2]) { pop('Quà an ủi!', yardPos(f[1]).setY(2.6), 'gift'); hooks.item?.(f[1], f[2], project(yardPos(f[1]))); snd('item') }
  }
  if (e.g) {
    const center = p === GOAL ? V3(0, PODIUM, 0) : o.position.clone()
    if (shot?.horse === o) shot.arrived = true
    actPony(o.userData.rig,'happy')
    accent('home', s, shot ? o.position : center)
    snd(e.win ? 'finish' : 'home', SP)
    pop('VỀ ĐÍCH!', center.clone().setY(3.4), 'home')
    fx.pulse(center, '#ffb51e', 7, .75)
    confetti(center.clone().setY(2), shot ? 42 : 80, 6, 8); stars(center.clone().setY(2.4), shot ? 9 : 20); starSpin = RM ? 0 : 3
    await sleep(700)
    if (shot?.horse === o) await pullBack(shot)
    actPony(o.userData.rig,'idle')
  }
}
// Lắc tại chỗ, chưa chọn mặt. Khi có kết quả, tiếp đất từ đúng tư thế đang thấy.
let shaking = null
export function shakeDice(s, count, strength) {
  if (!shaking) {
    hideDice()
    shaking = { mid: yardPos(s).multiplyScalar(.45), side: V3(1,0,0).applyAxisAngle(UP, yardA(s)), count, phase: 0 }
    for (const d of dice.slice(0, count)) {
      d.visible = true
      d.scale.setScalar(1.25)
    }
  }
  shaking.power = strength
  updateShake(0)
}
function updateShake(dt) {
  const q = shaking
  q.phase += dt * (10 + q.power * 12)
  q.power *= Math.exp(-6 * dt)
  for (let i = 0; i < q.count; i++) {
    const d = dice[i], a = q.phase + i * 1.3, sway = RM ? 0 : .55 * Math.sin(q.phase)
    d.position.copy(q.mid).addScaledVector(q.side, (i - (q.count - 1) / 2) * 1.85 + sway)
    d.position.y = 1.65 + (RM ? 0 : (.45 + q.power * .5) * Math.abs(Math.sin(a)))
    if (!RM) d.rotation.set(a, .7 * a, a * (i ? -.5 : .5))
    else d.rotation.set(.5, .4, .6)
  }
}
export function releaseDice() {
  if (!shaking) return
  const pose = dice.slice(0, shaking.count).map(d => ({ p: d.position.clone(), r: d.quaternion.clone() }))
  hideDice()
  return pose
}
async function rollDice(s, vals, pose) {
  hideDice()
  const from = yardPos(s).setY(3.2), mid = yardPos(s).multiplyScalar(.45), n = vals.length
  const side = V3(1, 0, 0).applyAxisAngle(UP, yardA(s))
  const fin = vals.map(v => new THREE.Quaternion().setFromAxisAngle(UP, rand(0, 6.28)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...FACE[v]))))
  const ax = vals.map(() => V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize()), spin = new THREE.Quaternion()
  const ends = vals.map((_, i) => mid.clone().addScaledVector(side, (i - (n - 1) / 2) * 1.7).setY(.63))
  vals.forEach((_, i) => { dice[i].visible = true; dice[i].scale.setScalar(1.25) })
  snd('dice', SP * (pose ? .46 : 1))
  await tween(pose ? 420 : 900, k => {
    vals.forEach((v, i) => {
      const d = dice[i], b = Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k) ** 2
      if (pose) {
        d.position.lerpVectors(pose[i].p, ends[i], ease(k))
        d.position.y = ends[i].y + (pose[i].p.y - ends[i].y) * b
        d.quaternion.slerpQuaternions(pose[i].r, fin[i], 1 - (1 - k) ** 3)
      } else {
        d.position.lerpVectors(from, ends[i], 1 - (1 - k) ** 2); d.position.y = ends[i].y + 3 * b
        spin.setFromAxisAngle(ax[i], (1 - k) ** 2 * 18); d.quaternion.multiplyQuaternions(spin, fin[i])
      }
    })
  })
  vals.forEach((v, i) => {
    const p = ends[i].clone().setY(.04)
    fx.pulse(p, v === 6 ? '#ffae00' : SEAT[s].c, v === 6 ? 4 : 2.8)
    puff(p, 6, .35)
    if (v === 6) stars(ends[i].clone().setY(1.2), 14)
  })
  if (vals.includes(6)) pop(vals.every(v => v === 6) && n === 2 ? 'ĐÔI 6!' : '6 NÈ!', mid.clone().setY(2.2), 'six')
  if (vals.includes(6)) snd('six')
  const tok = ++diceTok
  later(1100 * SP, () => {
    if (tok !== diceTok) return
    tween(260, k => { if (tok === diceTok) dice.forEach(d => d.scale.setScalar(1.25 * (1 - k * k))) })
      .then(() => { if (tok === diceTok) hideDice() }, () => {})
  })
}
let diceTok = 0
export function hideDice() { shaking = null; diceTok++; dice.forEach(d => d.visible = false) }

async function ignite(s, on, close) {
  const hero = on[0], base = hero.position.clone(), y0 = on.map(o => o.position.y)
  const yaw = close?.yaw ?? C.az
  const side = V3(1,0,0).applyAxisAngle(UP,yaw)
  rocket.visible = true; flame.visible = false
  rocket.rotation.set(0,yaw,-.32,'YXZ')
  rocket.position.copy(base).addScaledVector(side,.87)
  rocket.position.y += .93
  rocket.scale.setScalar(0)
  await tween(close ? 270 : 120, t => {
    rocket.scale.setScalar(ease(t) + .18*Math.sin(Math.PI*t))
    squash(hero, RM ? 0 : .73*ease(t))
    actPony(hero.userData.rig, 'panic')
  })
  accent('rocket', s, base)
  snd('rocket'); pop('TÊN LỬA ×2!', base.clone().setY(2.6), 'zoom')
  flame.visible = true
  fx.pulse(base, '#ff9814', 3.2)
  let sparks = 0
  await impactBeat(close, 480, 420, k => {
    const lift = Math.sin(Math.PI*Math.sqrt(k))
    const fly = k*k
    rocket.position.copy(base).addScaledVector(side,.87 + 1.45*fly)
    rocket.position.y += .93 + .7*lift + 4*fly
    rocket.scale.setScalar(1-fly*fly)
    flame.scale.y = .97 + .28*Math.sin(k*53)
    on.forEach((o,i) => {
      const {inn,rig} = o.userData
      actPony(rig, 'blast', k)
      o.position.y = y0[i] + (RM ? .23 : .94)*lift
      inn.rotation.z = RM ? 0 : .24*lift
      squash(o, RM ? 0 : .73*Math.max(0,1-k*16)-.57*lift)
      if (k >= sparks) emit({ p: o.position, n: 5, sp: 1.1, up: -1, l: .52, s: .32, g: 1, c: ['#ff8a00','#ffd23f','#ff4f2a'] })
    })
    if (k >= sparks) sparks += .115
  })
  rocket.visible = false
  for (const o of on) {
    o.userData.inn.rotation.z = 0
    actPony(o.userData.rig,'happy')
    puff(o.position,5)
  }
  if (close) await tween(185, t => squash(hero, .66*Math.sin(Math.PI*t)))
  for (const o of on) actPony(o.userData.rig,'idle')
}

async function bonk(e, close) {
  const [s,h,p,q,sl] = e.o, horse = HS[s][h], {rig} = horse.userData
  const base = horse.position.clone(), yaw = close?.yaw ?? C.az
  const side = V3(1,0,0).applyAxisAngle(UP,yaw)
  const head = hammer.children[0]
  hammer.visible = true; hammer.scale.setScalar(0); hammer.rotation.y = yaw
  actPony(rig,'panic')
  snd('windup', SP)
  await tween(300, t => {
    hammer.position.copy(base).addScaledVector(side, -.54)
    hammer.position.y += 3.25
    head.rotation.z = .96
    hammer.scale.setScalar(ease(t))
  })
  await tween(140, t => {
    const u = t*t
    hammer.position.copy(base).addScaledVector(side, -.54*(1-u)**2)
    hammer.position.y += 3.25 - 1.04*u
    head.rotation.z = .96*(1-u)
  })
  accent('hammer', e.s, base)
  snd('bonk'); pop('CỐC!', base.clone().setY(2.6), 'bam')
  for (const sign of [-1,1]) {
    const p = base.clone().addScaledVector(side,sign*.62)
    p.y += 1.68
    emit({p,n:6,sp:4,up:3.1,l:.66,s:.33,c:['#ffd23f','#ffffff','#ff9542'],shape:1,spin:8})
  }
  fx.pulse(base, '#ff4f79', 4); shake(.35)
  await impactBeat(close, 460, 335, k => {
    const press = Math.sin(Math.PI * Math.min(1, Math.sqrt(k/.42)))
    const recoil = Math.max(0,(k-.16)/.84)
    actPony(rig,'bonked',k)
    squash(horse, press*(RM ? .65 : 1.34))
    hammer.position.y = base.y + 2.21 - press*(RM ? .3 : .61) + 1.42*Math.sin(recoil*2.3)
    head.rotation.z = -.13*press + recoil*1.6
    hammer.scale.setScalar(1 - ease(recoil))
  })
  hammer.visible = false
  for (let r = p-1; r >= q; r--) {
    await hop(horse, posOf(s,h,r+1), posOf(s,h,r), { dur:170, ht:.35, hurt:true, note:6-(p-r) })
    disp[s][h] = r
  }
  rest(s,h,q)
  if (close) close.look = wrap(yaw - horse.rotation.y)
  if (sl) await slipFx(horse,s,close)
  else dizzy(horse,1600)
}

async function itemFx(e, g) {
  const s = e.s, yp = yardPos(s)
  const limit = e.c === 'bubble' ? 48 : g.opts?.stack ? 47 : GOAL
  const on = HS[s].filter((o,h) => disp[s][h] >= 0 && disp[s][h] < limit)
  const hero = e.c === 'hammer' ? HS[e.o[0]][e.o[1]] : e.c === 'banana' ? HS[s][e.h]
    : e.c === 'bubble' || e.c === 'rocket' ? on[0] : null
  const point = e.c === 'banana' ? tilePoint(e.tl) : e.c === 'ice' ? yardPos(e.o) : hero?.position ?? yp
  const close = canFilm() ? toyShot(C,e.c,hero,point) : null
  if (close) {
    shot = close
    await tween(460,t => { close.mix = ease(t) })
  }
  if (e.c === 'ice' || e.c === 'bubble' || e.c === 'dice2') accent(e.c,s,point)
  if (e.c === 'dice2') {
    snd('double'); stars(yp, 12); pop('XÚC XẮC ĐÔI!', yp.clone().setY(2.6), 'gift')
    hideDice()
    await tween(600, t => dice.forEach((d,i) => {
      const side = i ? 1 : -1
      d.visible = true
      d.position.copy(local(s,side*.83,-1.44,2.13+.44*Math.sin(Math.PI*t)))
      d.rotation.set(.3+side*ease(t)*Math.PI, yardA(s), side*.25,'YXZ')
      d.scale.setScalar(1.12*Math.min(1,t*5,(1-t)*6))
    }))
    hideDice()
  }
  if (e.c === 'rocket' && hero) await ignite(s,on,close)
  if (e.c === 'bubble') {
    snd('bubble'); pop('BONG BÓNG!', yp.clone().setY(2.6), 'gift')
    await Promise.all(HS[s].map(async (o, h) => {
      const p = disp[s][h]
      if (p < 0 || p >= GOAL) return
      const b = o.userData.bub
      b.visible = true; b.userData.growing = true; b.scale.setScalar(.05)
      emit({ p: o.position.clone().setY(1), n: 10, sp: 1.5, up: 1, l: 1, s: .35, g: 1, c: ['#bff3ff', '#ffffff'] })
      await tween(450, k => b.scale.setScalar(.05 + Math.sin(k * 2.2) / Math.sin(2.2) * .9))
      b.userData.growing = false
    }))
  }
  if (e.c === 'ice') {
    const ice = ices[e.o], ip = yardPos(e.o)
    snd('ice'); pop('ĐÓNG BĂNG!', ip.clone().setY(2.8), 'ice'); ice.visible = true
    emit({ p: ip.clone().setY(3), n: 50, sp: 3, up: 1, l: 1.6, s: .3, g: -2, c: ['#ffffff', '#c9f6ff', '#8fe3ff'], shape: 1, r: 3 })
    fx.pulse(ip.clone().setY(.36), '#31c2ff', 5.6, .5)
    await tween(500, k => ice.scale.set(1, ease(k), 1))
    sparkle(ip, 14, ['#fff', '#66eeff'])
  }
  if (e.c === 'banana') {
    const o = HS[s][e.h], b = bananas.find(b => !b.visible) || bananas[0], a = o.position.clone().setY(1.4), to = tilePoint(e.tl).setY(TH + .1)
    if (close) close.prop = b
    b.visible = true; b.rotation.z = 0; b.scale.setScalar(1.5); snd('toss'); pop('VỎ CHUỐI!', a.clone().setY(2.6), 'gift')
    await tween(550, k => { b.position.lerpVectors(a, to, k); b.position.y = a.y + (to.y - a.y) * k + Math.sin(Math.PI * k) * 2.4; b.rotation.y = k * 9 })
    accent('banana', s, to)
    b.rotation.y = e.tl * 1.7; fx.pulse(to, '#ffad00'); puff(to, 6, .3); snd('pop')
  }
  if (e.c === 'hammer' && hero) await bonk(e,close)
  if (close) await pullBack(close)
}

export async function playEvent(e, g, pose) {
  const board = HS[0]
  try { await animate(e, g, pose) }
  catch (err) { if (err !== interrupted) throw err }
  finally { if (board === HS[0]) shot = null }
}
async function animate(e, g, pose) {
  if (e.t === 'rl') { await rollDice(e.s, e.d, pose); return }
  if (e.t === 'mv') { await playMove(e); return }
  if (e.t === 'it') { await itemFx(e, g); return }
  if (e.t === 'no') {
    snd('no')
    if (e.by) markBlock(e.by)
    else pop(e.reason === 'start' ? 'Chưa ra được!' : 'Chưa vừa bước!', yardPos(e.s).setY(2.6), 'sad')
    await sleep(830); return
  }
  if (e.t === 'fz') {
    const ice = ices[e.s], p = yardPos(e.s)
    pop('Lạnh cóng, mất lượt!', p.clone().setY(2.8), 'ice'); ice.visible = true
    await tween(700, k => ice.position.x = RM ? 0 : Math.sin(k * 40) * .06 * (1 - k))
    snd('crack')
    emit({ p, n: 30, sp: 5, up: 2.6, s: .42, l: .72, c: ['#8fe3ff', '#ffffff', '#39bfff'], shape: 2, spin: 12, r: 3 })
    await tween(300, k => ice.scale.set(1, 1 - k, 1))
    ice.visible = false; ice.scale.setScalar(1); return
  }
  if (e.t === 's3') { snd('dizzy'); pop('BA LẦN 6, CHÓNG MẶT!', yardPos(e.s).setY(2.8), 'sad'); HS[e.s].forEach(o => dizzy(o, 1800)); await sleep(1000); return }
  if (e.t === 'win') { winner = e.s; if (!quiet) { snd('win'); confettiRain() }; await sleep(900) }
}
export const animTime = e => eventTime(e, canFilm())
export function confettiRain() { for (let i = 0; i < 8; i++) later(i * 250, () => { confetti(V3(rand(-9, 9), 11, rand(-9, 9)), 60, 3, 1); stars(V3(rand(-6, 6), 4, rand(-6, 6)), 10) }) }
let winner = -1, starSpin = 0
export function teamPose(s) {
  const team = HS[s]
  for (const o of team) {
    const action = o.userData.rig.action
    if (action !== 'idle') return action
  }
  if (winner === s) return 'happy'
  if (team.some(o => o.userData.dz.visible)) return 'dizzy'
  return 'idle'
}
const hooks = {}
export const onItemFly = fn => { hooks.item = fn }
export const onStep = fn => { hooks.step = fn }
export const onAccent = fn => { hooks.accent = fn }
function accent(kind, s, p, other) { if (!quiet) hooks.accent?.(kind, s, project(p), other) }

// ---------- gợi ý nước đi ----------
export function markBlock(by) {
  if (quiet || !by) return
  const o = HS[by[0]]?.[by[1]]
  if (!o) return
  fx.pulse(o.position, '#c22735', 2.9, .74)
  pop('Bị chặn!', o.position.clone().setY(2.6), 'ow')
}
export function setMovable(list) {
  const on = new Set((list || []).map(([s, h]) => s * 10 + h))
  HS.forEach((row, s) => row.forEach((o, h) => { o.userData.ring.visible = on.has(s * 10 + h) }))
}
export function showPath(s, h, mv) { fx.route(s, mv ? mv.path.map(p => posOf(s, h, p)) : [], mv) }
export function setActive(s) { fx.focus(s >= 0 && local(s, 0, -.4, .365), SEAT[s]?.c) }

// ---------- máy quay ----------
const C = { az: .3, el: 1, d: 44, taz: .3, tel: 1, td: 44, zoom: 1, shake: 0, mode: 'home', rate: 6, x: 0, y: 0 }
let closeups = false, shot = null
const canFilm = () => closeups && !quiet && C.mode === 'game' && !document.hidden && !drag
export function setCloseups(enabled) {
  closeups = enabled
  if (!enabled) cancelShot()
}
function cancelShot() {
  if (shot && !shot.cancel) shot.cancel = { at: performance.now(), mix: shot.mix }
}
async function pullBack(close) {
  if (shot !== close || close.cancel) return
  await tween(580, t => { close.mix = 1 - ease(t) })
  if (shot === close) shot = null
}
let M = { t: 70, b: 150, l: 16, r: 16 }
export const setMargins = m => { M = m; fit() }
const FIT = []
for (const x of [-12, 12]) for (const z of [-12, 12]) for (const y of [-1.5, .5]) FIT.push(V3(x, y, z))
for (let s = 0; s < 4; s++) FIT.push(local(s, 0, 2, 2.6))
const fc = new THREE.PerspectiveCamera(36, 1, .5, 400)
function box(el, az, d) {
  fc.aspect = innerWidth / innerHeight; fc.updateProjectionMatrix()
  fc.position.set(d * Math.cos(el) * Math.sin(az), d * Math.sin(el), d * Math.cos(el) * Math.cos(az)); fc.lookAt(0, 0, 0); fc.updateMatrixWorld()
  const b = [9, -9, 9, -9]
  for (const p of FIT) { pv.copy(p).project(fc); if (pv.z > 1) return [-9, 9, -9, 9]; b[0] = Math.min(b[0], pv.x); b[1] = Math.max(b[1], pv.x); b[2] = Math.min(b[2], pv.y); b[3] = Math.max(b[3], pv.y) }
  return b
}
function fit() {
  const w = innerWidth, h = innerHeight
  let lo = 8, hi = 400
  for (let i = 0; i < 18; i++) {
    const d = (lo + hi) / 2, b = box(C.tel, C.taz, d)
    if (b[1] - b[0] <= 2 * (w - M.l - M.r) / w && b[3] - b[2] <= 2 * Math.max(160, h - M.t - M.b) / h) hi = d; else lo = d
  }
  const bounds = box(C.tel, C.taz, hi)
  C.td = hi; C.oy = (M.b - M.t) / 2 - (bounds[2] + bounds[3]) * h / 4
  C.ox = (M.r - M.l) / 2 + (bounds[0] + bounds[1]) * w / 4
}
// nhìn từ phía nhà s: tay chữ thập thẳng theo màn hình, chuồng nhà mình ở góc dưới
const seatAz = s => s * Q + Q
let placed = false
export function setView(mode, s = 0) {
  if (mode === 'home') shot = null
  else cancelShot()
  C.mode = mode; C.zoom = 1; C.rate = 0
  if (mode === 'game') { C.front = C.taz = seatAz(s); C.tel = innerWidth / innerHeight < .8 ? 1.12 : 1.0 }
  else { C.tel = .82; C.taz = 1.31 }
  fit(); C.az = C.taz + wrap(C.az - C.taz) // lướt theo chiều gần hơn
  if (!placed || RM) { placed = true; Object.assign(C, { az: C.taz, el: C.tel, d: C.td, x: C.ox, y: C.oy }) }
}
export const shake = k => { if (!RM) C.shake = Math.max(C.shake, k) }
// Tính theo góc máy đích để thẻ người chơi không nhảy chỗ khi máy quay còn đang lướt.
export function seatScreen(s) {
  box(C.tel, C.taz, C.td); pv.copy(yardC(s)).project(fc)
  return { x: (pv.x + 1) / 2 * innerWidth, y: (1 - pv.y) / 2 * innerHeight }
}

// ---------- chạm và kéo ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
const ptrs = new Map()
let drag = null, onPickFn = null, onHoverFn = null, pinch = 0
export const onPick = fn => { onPickFn = fn }
export const onHover = fn => { onHoverFn = fn }
function pick(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam)
  const hits = ray.intersectObjects(HS.flat().map(o => o.userData.hit), false)
  return hits[0]?.object.parent.userData.sh || null
}
function bindInput() {
  cv.addEventListener('wheel', cancelShot, { passive: true })
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, moved: 0 }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) } })
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse') { const sh = pick(e.clientX, e.clientY); onHoverFn?.(sh); cv.style.cursor = sh && HS[sh[0]][sh[1]].userData.ring.visible ? 'pointer' : 'grab' } return }
    const last = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY])
    if (ptrs.size === 2) cancelShot()
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) C.zoom = Math.max(.6, Math.min(1.35, C.zoom * pinch / d)); pinch = d; drag.moved = 99; return }
    const dx = e.clientX - last[0], dy = e.clientY - last[1]
    drag.moved += Math.abs(dx) + Math.abs(dy)
    if (drag.moved > 6) { cancelShot(); C.taz -= dx * .006; C.tel = Math.max(.45, Math.min(1.4, C.tel + dy * .004)) }
  })
  const up = e => {
    ptrs.delete(e.pointerId)
    if (drag && drag.moved <= 6 && ptrs.size === 0) { const sh = pick(e.clientX, e.clientY); if (sh) onPickFn?.(sh[0], sh[1]) }
    if (!ptrs.size) { drag = null; pinch = 0 }
  }
  cv.addEventListener('pointerup', up)
  cv.addEventListener('pointercancel', e => { if (drag) drag.moved = 99; up(e) })
  cv.addEventListener('wheel', e => { e.preventDefault(); C.zoom = Math.max(.6, Math.min(1.35, C.zoom * (1 + Math.sign(e.deltaY) * .08))) }, { passive: false })
}

// Đặt nhãn quanh cụm ngựa, ưu tiên phía trên và chừa chỗ cho đầu ngựa bên cạnh.
function positionBadges() {
  const box = document.getElementById('badges'), gap = innerWidth <= 640 ? 36 : 39
  const targets = badgeTargets.map(project)
  const labels = badgeList.map(([s, h], i) => {
    const v = HS[s][h].position, p = project(V3(v.x, v.y + 1, v.z))
    const top = project(V3(v.x, v.y + 2.1, v.z))
    return { ...p, distance: Math.max(gap, p.y - top.y + gap * .65), el: box.children[i] }
  })
  const placed = []
  const near = (p, x, y, r) => (p.x - x) ** 2 + (p.y - y) ** 2 < r * r
  for (const a of labels) {
    let best, cost = Infinity
    for (const dir of [0, -1, 1, -2, 2, -3, 3, 4]) {
      const angle = dir * Math.PI / 4
      const x = a.x + Math.sin(angle) * a.distance, y = a.y - Math.cos(angle) * a.distance
      let score = Math.abs(dir)
      if (targets.some(p => near(p, x, y, gap * .95))) score += 8
      if (x < gap / 2 || x > innerWidth - gap / 2 || y < 60 || y > innerHeight - 130) score += 20
      if (labels.some(b => b !== a && near(b, x, y, gap * .92))) score += 10
      if (placed.some(b => near(b, x, y, gap))) score += 30
      if (score < cost) { cost = score; best = { x, y, angle } }
      if (!cost) break
    }
    placed.push(best)
    a.el.style.setProperty('--angle', best.angle + 'rad')
    a.el.style.transform = `translate(${best.x}px,${best.y}px) translate(-50%,-50%)`
  }
}

// ---------- vòng vẽ ----------
let lastT = performance.now(), odd = false
const phone = matchMedia('(pointer:coarse)').matches
const quality = tuner(() => resize())
function stepAnims(now) { for (const a of anims) { const k = Math.max(0, Math.min(1, (now - a.t0) / a.dur)); a.f(k); if (k >= 1) { anims.delete(a); a.r() } } }
// khung hình bị trình duyệt hãm thì hoạt ảnh vẫn chạy theo đồng hồ
setInterval(() => { const now = performance.now(); if (now - lastT > 300) stepAnims(now) }, 120)
function frame(now) {
  requestAnimationFrame(frame)
  if (phone && now - lastT < 10) return // màn 120Hz vẽ 60 hình cho mát máy và đỡ tốn pin
  if(quiet && (document.getElementById('shop').open || document.getElementById('auth').open)) return
  if((document.body.dataset.screen==='lobby'||!document.getElementById('online').hidden) && now-lastT<180)return
  quality.tick(now - lastT)
  const dt = Math.min(.05, Math.max(0, now - lastT) / 1000), t = now / 1000; lastT = now
  stepAnims(now)
  const fxDt = dt * (shot && !shot.cancel ? shot.rate ?? 1 : 1)
  stepParts(fxDt)
  if (shaking) updateShake(dt)
  // ngựa: thở, chớp mắt, nhún khi được chọn, nhảy múa khi thắng
  HS.forEach((row, s) => row.forEach((o, h) => {
    const u = o.userData
    const portrait = shot?.victim === o || (shot?.arrived && shot.horse === o)
    const gaze = portrait ? (C.az-o.rotation.y)*(1-shot.mix) : C.az-o.rotation.y
    posePony(u.rig,t,dt,gaze,u.ring.visible,s===winner,u.dz.visible,RM)
    if (u.ring.visible && !RM) u.ring.scale.setScalar(1 + Math.sin(t * 7) * .08)
    if (u.dz.visible) { u.dz.rotation.y += dt * 5; if (now > u.dizzy) u.dz.visible = false }
    if (u.bub.visible && !u.bub.userData.growing) u.bub.scale.setScalar(.95 + Math.sin(t * 3 + h) * .03)
  }))
  boxes.forEach((b, i) => {
    if (!b.visible || b.userData.opening || RM) return
    b.rotation.y += dt * 1.4; b.position.y = 1.05 + Math.sin(t * 2.4 + i) * .14
    if (Math.random() < dt * 1.25) sparkle(b.position, 1, ['#ffb212', '#ffffff'])
  })
  starSpin = Math.max(0, starSpin - dt * 1.2)
  if (!RM) {
    star.position.y = 2.35 + Math.sin(t * 2) * .15 + starSpin * .35
  }
  star.scale.setScalar(1 + starSpin * .09)
  if (Math.random() < dt * 3) emit({ p: star.position, n: 1, sp: 1.5, up: 1, l: 1, s: .3, g: -1, shape: 1, c: ['#ffd23f', '#ffffff'], r: 1.5 })
  if(currentMap!=='valley' && !RM && Math.random()<dt*9){
    const bloom=currentMap==='bloom',reef=currentMap==='reef'
    const k=Math.floor(Math.random()*4),a=(k+.5)*Q
    emit({p:V3(13*Math.sin(a),bloom?4.2:.8,13*Math.cos(a)),r:5,n:1,s:reef?.32:.5,l:2.9,sp:1.6,
      up:bloom?-.8:1.6,g:bloom?-1.6:.42,shape:bloom?4:reef?0:3,c:bloom?['#ff729f','#fff1ed']:['#fffacf','#82efff']})
  }
  fx.update(fxDt, t); trail.update(now)
  // máy quay
  C.rate = Math.min(6, C.rate + dt * 12) // lấy đà êm khi đổi góc
  const k = 1 - Math.exp(-dt * (drag ? 18 : C.rate))
  C.x += ((C.ox || 0) - C.x) * k; C.y += ((C.oy || 0) - C.y) * k
  C.az += (C.taz - C.az) * k; C.el += (C.tel - C.el) * k; C.d += (C.td * C.zoom - C.d) * k
  C.shake *= Math.exp(-dt * 7)
  if (shot?.cancel) {
    const u = Math.max(0,(now - shot.cancel.at) / 320)
    if (u >= 1) shot = null
    else shot.mix = shot.cancel.mix * (1 - ease(u))
  }
  const yaw = frameCamera(cam, C, shot, innerWidth, innerHeight)
  ranks.forEach(o => { o.rotation.y = yaw })
  gates.forEach(o => { o.rotation.y = yaw })
  star.quaternion.copy(cam.quaternion)
  if (!RM) star.rotateZ(.12 * Math.sin(t * 2.5) + starSpin ** 2 * (Math.PI * 2 / 9))
  shade.position.set(Math.sin(C.az) * .9, -1.3, Math.cos(C.az) * .9)
  // lúc bàn yên, bóng đổ chỉ cần tính cách khung
  odd = !odd; R.shadowMap.needsUpdate = odd || anims.size > 0
  drawShot(R, scene, cam, shot, yaw, HS, shot && [...boxes, ...bananas, ...dice], star)
  if (badgeList.length) positionBadges()
  hooks.frame?.(shot?.mix || 0)
}
export const onFrame = fn => { hooks.frame = fn }
function resize() {
  const w = innerWidth, h = innerHeight
  R.setPixelRatio(Math.min(devicePixelRatio, w * h > 2e6 ? 1.5 : 2) * quality.q); R.setSize(w, h, false)
  cam.aspect = w / h; cam.updateProjectionMatrix()
  pMat.uniforms.uScale.value = h * R.getPixelRatio() / 2 / Math.tan(cam.fov * Math.PI / 360)
  fit()
}
export function initWorld(canvas) {
  cv = canvas
  try { R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { return false }
  R.outputColorSpace = THREE.SRGBColorSpace
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false
  scene.add(new THREE.HemisphereLight('#fffffc', '#ffe0bc', 1.87))
  const sun = new THREE.DirectionalLight('#fff8ef', 1.48); sun.position.set(-8, 29, 10); sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 2, far: 70 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03
  scene.add(sun)
  buildBoard(); bindInput(); resize(); addEventListener('resize', () => { quality.reset(); resize() })
  requestAnimationFrame(frame)
  return true
}
