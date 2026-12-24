import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { SEAT } from './rules.js'
import { paintFeatures } from './faces.js'

const pi = Math.PI, sin = Math.sin, cos = Math.cos
const ink = '#382036', warm = '#fff0cd', amber = '#ffbf38'
const coat = new T.MeshLambertMaterial({vertexColors:true})
const outline = new T.MeshBasicMaterial({color:ink,side:T.BackSide})
const sphere = new T.SphereGeometry(1,12,9)
const faceShape = new T.SphereGeometry(1,28,18)
const hat = new T.ConeGeometry(1,1,28)
const hoof = new T.CylinderGeometry(.82,1,1,10)
const hoop = new T.TorusGeometry(1,.06,6,32)
const base = new T.Vector3()
const cache = new Map()

// Gộp chi tiết theo khớp. Màu lông chuyển từ tối ở bụng sang sáng ở sống lưng.
function part(key, draw) {
  if (!cache.has(key)) {
    const fill = [], edge = []
    function add(shape, c, p, size, r = [0,0,0], stroke = .022) {
      const g = shape.clone(), xyz = g.attributes.position, col = new T.Color(c)
      const colors = new Float32Array(3 * xyz.count)
      for (let i = 0; i < xyz.count; i++) {
        const x = xyz.getX(i), y = xyz.getY(i), z = xyz.getZ(i)
        const k = .86 + .18*y + .042*sin(27*x + 21*y + 16*z)
        colors.set([col.r*k, col.g*k*(.96+0.04*y), col.b*k], i*3)
      }
      g.setAttribute('color',new T.BufferAttribute(colors,3))
      g.scale(...size).rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]).translate(...p)
      fill.push(g)
      if (stroke) {
        const b = g.clone()
        b.deleteAttribute('color')
        for (let i=0; i<xyz.count; i++) {
          base.fromBufferAttribute(b.attributes.normal,i).multiplyScalar(stroke)
          b.attributes.position.setXYZ(i,xyz.getX(i)+base.x,xyz.getY(i)+base.y,xyz.getZ(i)+base.z)
        }
        edge.push(b)
      }
    }
    const oval = (...args) => add(sphere,...args)
    // Lọn lông thuôn nhọn, đầu cong theo hướng chải.
    function lock(c,p,size,rot,bend=.58,stroke=.016) {
      const g = sphere.clone(), pos = g.attributes.position
      for (let i=0;i<pos.count;i++) {
        const y = pos.getY(i), w = .82-.47*y
        pos.setXYZ(i,pos.getX(i)*w+bend*y*y,pos.getY(i),pos.getZ(i)*w)
      }
      g.computeVertexNormals()
      add(g,c,p,size,rot,stroke)
    }
    draw(oval,lock,add)
    const group = new T.Group(), mesh = new T.Mesh(mergeGeometries(fill), coat)
    mesh.castShadow = true
    group.add(mesh)
    if (edge.length) group.add(new T.Mesh(mergeGeometries(edge),outline))
    cache.set(key,group)
  }
  return cache.get(key).clone()
}

// Lớp nét mực ôm sát khối đầu và mõm, giữ góc nhìn nghiêng khi xoay bàn.
function mask(muzzle) {
  const geo = new T.PlaneGeometry(1,1,28,16)
  const {position,uv} = geo.attributes
  for (let i=0;i<position.count;i++) {
    const a = (uv.getX(i)-.5)*2.94, b = (uv.getY(i)-.5)*(muzzle ? 2.44 : 1.54)
    position.setXYZ(i, sin(a)*cos(b),sin(b),cos(a)*cos(b))
  }
  return geo
}
const masks = [mask(false), mask(true)]
const expressions = new Map()
function features(s, pose, muzzle) {
  const key = s+':'+pose+':'+muzzle
  if (!expressions.has(key)) {
    const cv = document.createElement('canvas')
    cv.width=256; cv.height=128
    const x=cv.getContext('2d')
    if (muzzle) { x.scale(256/58,128/33); x.translate(-21,-60) }
    else { x.scale(256/100,128/46); x.translate(0,-28) }
    paintFeatures(x,s,pose,muzzle)
    const map = new T.CanvasTexture(cv)
    map.colorSpace = T.SRGBColorSpace
    expressions.set(key, new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  }
  return expressions.get(key)
}
const headSize=[.464,.415,.413], noseSize=[.305,.193,.213], noseAt=[0,-.164,.327]
const hair = ['#ff7494','#699bff','#ffbd94','#ffb428']
function hatPiece(id) {
  return part('special-'+id,(oval,lock,add)=>{
    if(id==='crown'){
      add(hoof,'#ffac13',[0,.092,0],[.343,.19,.32])
      add(hoof,'#ffe266',[0,.03,0],[.365,.075,.34])
      for(let j=0;j<6;j++){
        const a=j*pi/3,x=.24*sin(a),z=.234*cos(a)
        add(hat,'#ffcd24',[x,.214,z],[.134,.244,.125])
        oval('#ffed83',[x,.343,z],[.049,.049,.049],undefined,.012)
      }
      add(new T.OctahedronGeometry().setIndex(Array.from({length:24},(_,i)=>i)),'#ff2664',[0,.158,.333],[.097,.13,.067])
    }else if(id==='mage'){
      oval('#5951b4',[0,.012,0],[.572,.071,.524])
      add(hat,'#483797',[0,.318,0],[.404,.679,.369],[0,0,-.1])
      add(hoof,'#ff9427',[0,.117,0],[.38,.118,.348])
      oval('#ffdc46',[.04,.617,0],[.089,.09,.091])
      for(let k=0;k<5;k++){
        const a=k*pi*.4
        lock('#ffe354',[.062*sin(a),.169+.066*cos(a),.338],[.061,.115,.05],[0,0,-a],0,0)
      }
    }else{
      oval('#ffdfd3',[0,0,0],[.414,.103,.312])
      for(const k of [-1,1]){
        oval(warm,[k*.2,.248,0],[.132,.348,.1],[0,0,-k*.23])
        oval('#ff8aa0',[k*.209,.28,.074],[.073,.244,.039],[0,0,-k*.23],0)
      }
    }
  })
}
function saddlePiece(id){
  return part('saddle-'+id,(oval,lock,add)=>{
    if(id==='wings'){
      for(const k of [-1,1])for(let i=0;i<3;i++){
        const p=[k*(.405+.041*i),.187+.126*i,-.29]
        lock(i===0?'#60cced':i===1?'#b1f5ff':'#fffdf0',p,[.094,.36+.035*i,.112],[-1.97+.45*i,0,k*.62],k*.45)
      }
    }else if(id==='pack'){
      oval('#ffbd19',[0,.36,-.316],[.315,.296,.292])
      for(const k of [-1,1]){
        oval('#d2faff',[k*.157,.625,-.31],[.109,.198,.061],[0,0,-k*.7])
        oval(ink,[k*.115,.426,-.582],[.031,.045,.025],undefined,0)
      }
      oval(ink,[0,.283,-.314],[.329,.064,.302],undefined,0)
      oval('#fff1bd',[.012,.46,-.598],[.036,.022,.016],undefined,0)
    }else{
      oval('#38bd82',[0,.316,-.253],[.492,.066,.425])
      for(let j=0;j<9;j++){
        const a=j*pi*2/9
        lock(j%2?'#ff71a5':'#ffb0c5',[.231*sin(a),.444,-.26+.232*cos(a)],[.156,.235,.079],[.9,a,0],0,.009)
      }
      oval('#ffd342',[0,.525,-.268],[.164,.113,.15])
    }
  })
}
// Trang phục thay tấm choàng, chừa đầu và bốn chân để vẫn nhận ra màu đội.
// Thứ tự: áo, viền cổ, cổ áo, mặt dây, rồi các đai [màu, vị trí dọc thân, bề rộng].
const coats = {
  noel:['#1f9d58','#fffaf0','#e2322f',amber,['#fffaf0',.2,1.9],['#fffaf0',-.37,1.9],['#e2322f',-.07,1.5]],
  tet:['#d92730',amber,'#ec4238',amber,[amber,.2,.9],[amber,-.39,.9]],
  melon:['#5fcb62','#f4ffe0','#ff4d63','#3ccf7a',...[.2,.04,-.12,-.28].map(z=>['#1d7f42',z,1.2])],
  hero:['#2b67e0','#ffd23c','#e62e3c','#ffd23c',['#ffd23c',.2,1.3]],
  ninja:['#322e49','#8c2036','#e23446','#e3e9f2',['#e23446',-.07,1.5],['#57507a',.2,1.1]],
  sailor:['#fffdf4','#fffdf4','#24478f','#e62e3c',...[.2,.04,-.12,-.28].map(z=>['#2f64bd',z,1.1])],
  astro:['#eef2fb','#ff8126','#a9bad8','#48b9ff',['#ff8126',.2,1.3],['#ff8126',-.37,1.3]]
}
function dress(id,oval,lock,add) {
  const [suit,trim,collar,medal,...bands] = coats[id]
  const slim = z => Math.sqrt(1-((z+.07)/.5)**2)
  const at = (z,a) => [.43*slim(z)*sin(a),.03+.385*slim(z)*cos(a),z]
  add(faceShape,suit,[0,.03,-.07],[.43,.385,.5])
  for (const [c,z,w] of bands) add(hoop,c,[0,.03,z],[.43*slim(z),.385*slim(z),w],undefined,0)
  oval(trim,[0,.202,.241],[.308,.083,.288],[.39,0,0])
  oval(collar,[0,.226,.251],[.321,.088,.291],[.39,0,0])
  oval(medal,[0,.084,.501],[.079,.088,.055])
  if (id==='hero') add(faceShape,'#e62e3c',[0,.13,-.24],[.412,.35,.42])
  for (const k of [-1,1]) {
    if (id==='noel') oval(amber,at(-.07,k*1.35),[.03,.075,.075],undefined,.009)
    if (id==='tet') for (const [z,a] of [[.1,1.05],[-.2,1.4]]) {
      const [x,y] = at(z,k*a)
      for (let j=0;j<5;j++) oval('#ffd23c',[x,y+.052*cos(j*pi*.4),z+.052*sin(j*pi*.4)],[.024,.036,.036],undefined,0)
      oval('#fff3c4',[x+.012*k,y,z],[.024,.024,.024],undefined,0)
    }
    if (id==='melon') for (const a of [.35,.95]) oval('#33222c',[.3*sin(k*a),.2+.02*cos(a),.24+.29*cos(a)],[.02,.034,.02],undefined,0)
    if (id==='ninja') lock('#e23446',[k*.1,.45,-.1],[.06,.2,.03],[-1.75,0,k*.35],.3*k)
    if (id==='sailor') lock('#e62e3c',[k*.1,.09,.5],[.07,.1,.04],[0,0,k*1.5],0)
    if (id==='astro') ['#ff4d63','#ffd23c','#3ccf7a'].forEach((c,j)=>oval(c,at(.06-.12*j,k*1.35),[.026,.042,.042],undefined,.008))
  }
}
export function pony(s,h,gear={}) {
  const {c,m} = SEAT[s], trim = hair[s]
  const coatId = coats[gear.coat] ? gear.coat : ''
  const body = part('body'+s+coatId,(oval,lock,add) => {
    oval(c,[0,0,-.02],[.39,.356,.54])
    oval(c,[0,.25,.213],[.254,.35,.254],[.4,0,0])
    lock(m,[0,.29,-.018],[.147,.34,.15],[-.48,0,0])
    if (coatId) return dress(coatId,oval,lock,add)
    oval(warm,[0,.202,.241],[.308,.083,.288],[.39,0,0])
    oval(m,[0,.226,.251],[.321,.088,.291],[.39,0,0])
    oval(amber,[0,.084,.501],[.079,.088,.055])
    // Tấm choàng có diềm và huy hiệu hai bên hông.
    oval(warm,[0,.139,-.107],[.399,.238,.311])
    oval(m,[0,.17,-.108],[.397,.231,.283],undefined,0)
    for (const k of [-1,1]) {
      oval(amber,[.389*k,.137,-.11],[.018,.081,.081],undefined,.009)
      oval(warm,[.342*k,.072,-.303],[.02,.036,.041],[0,k*.47,0],0)
    }
  })
  const head = part('head'+s,(oval,lock,add) => {
    add(faceShape,c,[0,0,0],headSize)
    add(faceShape,warm,noseAt,noseSize,undefined,.017)
    for (let j=0;j<3;j++) {
      lock(m,[0,.25-j*.16,-.305-j*.042],[.198,.219,.129],[-2.4,0,.22],.34)
    }
    lock(warm,[0,.209,.346],[.065,.153,.033],[2.55,0,0],.03,0)
    if (s===3 || s===1) return
    for (const k of [-1,1]) lock(m,[k*.16,.349,.123],[.158,.231,.123],[1.88,.27*k,-k*.45],-.4*k)
    lock(m,[.02,.39,.196],[.16,.249,.133],[1.95,-.44,.18],-.42)
    lock(trim,[.02,.472,.217],[.05,.162,.054],[1.99,-.5,.21],-.58,0)
  })
  const eyes = new T.Mesh(masks[0],features(s,'idle',false))
  const nose = new T.Mesh(masks[1],features(s,'idle',true))
  eyes.scale.set(...headSize).multiplyScalar(1.014)
  nose.scale.set(...noseSize).multiplyScalar(1.02)
  nose.position.set(...noseAt); head.add(eyes,nose)
  const ears = [-1,1].map(k => {
    const ear = part('ear'+s,(oval,lock) => {
      lock(c,[0,.092,0],[.162,.241,.112],[0,0,0],.16)
      lock('#ffa99b',[0,.107,.065],[.081,.151,.033],[0,0,0],.23,0)
    })
    ear.position.set(.319*k,.275,-.042)
    head.add(ear)
    return ear
  })
  const special=gear.hat && gear.hat!=='original'
  const accessory = special ? hatPiece(gear.hat) : part('hat'+s,(oval,lock,add) => {
    if (s===0) {
      for (const k of [-1,1]) lock('#ffcf36',[.135*k,.01,0],[.178,.173,.091],[0,0,k*1.42],0)
      oval('#ff792b',[0,0,.056],[.076,.081,.062])
    } else if (s===1) {
      oval('#ff7833',[0,.075,0],[.445,.222,.425])
      oval('#ffad27',[0,.022,.359],[.327,.04,.272],[.12,0,0])
      oval('#fff3ca',[0,.285,0],[.073,.049,.073])
      oval(warm,[0,.181,.358],[.098,.057,.043],[.4,0,0],0)
    } else if (s===2) {
      oval('#479844',[0,.074,0],[.037,.149,.032])
      for (const k of [-1,1]) lock('#9edd44',[k*.141,.19,0],[.129,.192,.06],[.22,0,-k*1.17],.23*k)
      oval('#ffe051',[.211,.016,.084],[.078,.078,.078])
    } else {
      add(hat,'#ffdb8b',[0,.153,0],[.572,.34,.572])
      add(hoof,'#d6532a',[0,.001,0],[.557,.04,.557])
      for(let i=0;i<10;i++){
        const a=i*pi/5
        oval('#cd833f',[sin(a)*.293,.16,cos(a)*.293],[.009,.306,.014],[-1.03,a,0],0)
      }
    }
  })
  const origin = special ? [0,.429,.054] : [[.24,.444,.267],[0,.33,-.026],[0,.465,-.019],[0,.351,-.062]][s]
  if(gear.back && gear.back!=='plain')body.add(saddlePiece(gear.back))
  accessory.position.set(...origin); head.add(accessory)
  const tail = part('tail'+s,(oval,lock) => {
    lock(m,[0,-.063,-.175],[.203,.298,.153],[-1.99,0,0])
    lock(m,[.04,-.147,-.298],[.128,.24,.122],[-2.42,.36,0])
    lock(trim,[0,.009,-.217],[.086,.232,.083],[-2.06,0,.17],.67,0)
  })
  tail.position.set(0,.103,-.427)
  body.add(head,tail)
  const legs = [-1,1].flatMap(z=>[-1,1].map(k=>{
    const sock = h===3 || h===1 && z===1 || h===2 && z===-1
    const leg = part('leg'+s+sock,(oval,lock,add)=>{
      oval(c,[0,-.098,0],[.135,.201,.142])
      oval(sock ? warm : c,[0,-.29,.013],[.108,.161,.111],[0,0,0],0)
      add(hoof,'#583445',[0,-.407,.034],[.132,.121,.151])
    })
    leg.position.set(k*.197,-.128,z*.275)
    body.add(leg)
    return leg
  }))
  return {s,h,body,head,eyes,nose,tail,ears,legs,accessory,origin,special,pose:'idle',action:'idle',phase:0,
    offset:s*.72+h*1.66,blink:1.2+Math.random()*3}
}

export function actPony(r,action,phase=0) {
  r.action = action
  r.phase = phase
}

// Mỗi ô là một chu kỳ vó. world.js giữ tọa độ bàn, các khớp ở đây chỉ diễn tại chỗ.
export function posePony(r,t,dt,view,selected,won,dizzy,reduce) {
  const {s,h,action,phase:u,offset} = r
  const skid = action==='skid', blast = action==='blast', bonk = action==='bonked'
  const run = action==='run', kick = action==='kick', tumble = action==='hit' || bonk || skid
  const active = action!=='idle'
  const clock = (reduce ? 0 : t)*(2.35+.21*s+.095*h)+offset
  const breath = sin(clock)
  const jumping = !active && !reduce && (won || selected)
  const bounce = jumping ? Math.abs(sin(clock*2.35)) : 0
  const nod = run || blast ? sin(u*pi*2) : 0
  const lift = run || blast ? sin(u*pi) : 0
  const wind = kick ? sin(Math.min(1,u/.78)*pi) : 0
  const strike = kick ? Math.max(0,Math.min(1,(u-.66)/.3)) : 0
  const surprise = action==='panic'
  const twirl = tumble && !reduce ? sin(7*pi*u+offset) : 0
  const dazed = dizzy && !active
  const gaze = !active ? Math.max(-.66,Math.min(.66,Math.atan2(sin(view),cos(view)))) : 0
  // Các bạn trong cùng đội cũng có tật riêng khi chờ lượt.
  const idle = !reduce && !active && !selected && !won && !dazed
  const beat = idle ? Math.max(0,cos(clock*.56))**10 : 0
  const peek = h===3 ? beat*.56 : 0
  const tilt = [-.08,.055,.115,-.06][s]+(h-1.5)*.037
  r.body.position.set(0,.608+(active ? 0 : .014*breath)+bounce*(won ? .46 : .21)+strike*.108,0)
  r.body.rotation.set(.29*strike-.13*wind-.093*nod-.115*bounce,0,
      tilt*lift+(dazed ? .17*sin(clock*4) : 0)+twirl*.13)
  r.head.position.set(0,.548+(active ? 0 : .019*breath)-nod*.042,.283+.067*lift)
  r.head.rotation.order='YXZ'
  r.head.rotation.set(-.46 + [0,.054,-.08,.045][s] + .042*breath+.13*nod-.26*wind-.4*strike-(surprise ? .31 : 0)+(h===2 ? beat*.21 : 0),
    gaze-peek+.095*sin(clock*.7)+wind*.65, tilt + .064*sin(clock*.82) + (dazed ? .24*sin(clock*5) : 0)+(h===0 ? beat*.23 : 0) +twirl*.3)
  r.tail.rotation.set(-.12+.13*breath+.45*lift+.64*strike, .36*sin(clock*1.55)+nod*.28, .1*breath)
  if (skid) r.head.rotation.x += .26
  if (bonk) r.head.rotation.z += .24
  if (blast) {
    r.head.rotation.x += .19
    r.tail.rotation.x += .86
  }
  for (let j=0;j<4;j++) {
    const k = j%2 ? 1 : -1, back = j<2
    let swing = .06*(back ? 1 : -1)
    if (run) {
      // Chân trước vươn ra, hai vó sau thu dưới bụng rồi đạp ra sau lệch nhịp.
      const reach = sin(2*pi*u-k*.5+offset*.095)
      swing += (back ? -reach*.97 : reach*1.13)*lift*(s===1?1.18:.93)
    } else if (kick) swing += back ? -wind*.68+strike*(1.67+.14*k) : -.26*strike
    else if (skid) swing -= 1.18 + .76*twirl*k*(back?1:-1)
    else if (blast) swing += (back ? .53 : -.91) + .72*k*nod
    else if (tumble) swing += (back?1:-1)*(1.07+.55*twirl*k)
    else if (surprise) swing -= back ? 0 : .56
    else if (jumping) swing += (back?1:-1)*bounce*.61
    else if (h===1 && j===2) swing -= .75*beat
    r.legs[j].rotation.set(swing,0,k*(.055+.12*lift+.31*Math.abs(twirl)))
  }
  r.ears.forEach((ear,i)=>{
    const k=i?1:-1
    ear.rotation.set(-.18-.64*lift-.54*strike+.3*nod,0,-k*(.38+.072*breath+(dazed ? .68 : 0)+.25*Math.pow(Math.max(0,sin(clock*1.85+i)),12)))
    if (bonk) ear.rotation.z -= k*.98
    if (blast) ear.rotation.x -= 1.03
  })
  r.accessory.position.y=r.origin[1]+.07*lift+.22*Math.abs(twirl)+(surprise ? .115 : 0)
  r.accessory.rotation.set(.1*nod+.27*twirl, .12*(h-1.5), (r.special?.04:[.36,-.12,.16,-.13][s]+.095*(h-1.5))+.15*nod+.42*twirl)
  r.blink -= dt
  if(r.blink<-.13) r.blink = 2+Math.random()*3
  const waiting = h===0 && beat>.75 ? 'happy' : h===2 && beat>.64 ? 'blink' : 'idle'
  const pose = active ? action : dazed ? 'dizzy' : won ? 'happy' : r.blink<0 ? 'blink' : selected ? 'ready' : waiting
  if(r.pose!==pose) {
    r.pose=pose
    r.eyes.material=features(s,pose,false)
    r.nose.material=features(s,pose,true)
  }
}

