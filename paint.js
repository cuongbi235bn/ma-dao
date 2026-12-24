// Tranh nền in trên mặt gỗ. Đơn vị vẽ tương ứng với toạ độ x, z của bàn cờ.
const tau = Math.PI * 2
const ink = '#492c2a', gold = '#edb658', ivory = '#fff1c9'
export const team = ['#c63549', '#28599d', '#238562', '#d9781f']
export const light = ['#ffd2bb', '#c7e6ed', '#c3e6c3', '#ffe397']
function randGen(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296
}
function path(c, d, color, width = 0) {
  const p = new Path2D(d)
  if (!width) { c.fillStyle = color; c.fill(p) }
  else { c.strokeStyle = color; c.lineWidth = width; c.stroke(p) }
}
function circle(c, x, y, r, color, width = 0) {
  c.beginPath(); c.arc(x, y, r, 0, tau)
  if (!width) { c.fillStyle = color; c.fill() }
  else { c.strokeStyle = color; c.lineWidth = width; c.stroke() }
}
function rect(c, x, y, w, h, r, color, width = 0) {
  c.beginPath(); c.roundRect(x, y, w, h, r)
  if (!width) { c.fillStyle = color; c.fill() }
  else { c.strokeStyle = color; c.lineWidth = width; c.stroke() }
}
function repeat(c, n, draw) {
  c.save()
  for (let i = 0; i < n; i++) { draw(i); c.rotate(tau / n) }
  c.restore()
}
function grain(c, size, count) {
  const rnd = randGen(86)
  c.save()
  for (let i = 0; i < count; i++) {
    const x = (rnd() - .82) * size * 1.8, y = (rnd() - .5) * size
    const w = (.02 + .59 * rnd()) * size
    c.beginPath(); c.moveTo(x, y)
    c.bezierCurveTo(x + .3*w, y + .12*Math.sin(y*2), x + .6*w, y + .12*Math.cos(y*3), x + w, y + .045)
    c.lineWidth = .006 + rnd() ** 4 * .036
    c.strokeStyle = i % 3 ? '#6b331113' : '#fff9d936'; c.stroke()
  }
  c.restore()
}
function flower(c, x, y, size, color) {
  c.save(); c.translate(x, y); c.scale(size,size)
  repeat(c,5, () => circle(c, 0, -.53, .45, color))
  circle(c, 0, 0, .3, gold); c.restore()
}
function leaves(c, col) {
  path(c, 'M0 0Q.6 -.2 1.15 -1.3Q.82 -.25 0 0', col)
  path(c, 'M.3 -.15Q.12 -.58 .7 -1.06Q.64 -.44 .3 -.15M.69 -.49Q1.08 -.95 1.65 -.76Q1.25 -.36 .69 -.49M1 -1Q1 -1.7 1.5 -1.87Q1.44 -1.32 1 -1', col)
}
export function boardPrint(c, w, id='valley') {
  c.translate(w/2,w/2); c.scale(w/24,w/24)
  c.lineJoin = c.lineCap = 'round'
  const stain = c.createLinearGradient(-12,-12,8,12)
  const [edge,mid,center,outer,trim]={
    valley:['#8c4227','#af6437','#ffedc3','#c38b52','#8b482a'],
    bloom:['#601d38','#d2434c','#fff1c5','#ed7392','#a52849'],
    reef:['#14436a','#14afc2','#a8fcf0','#2597bd','#156485'],
    nova:['#211445','#704dc8','#6868ce','#201952','#332457']
  }[id]
  ;[edge,mid,edge,mid,edge].forEach((v,i)=>stain.addColorStop(i/4,v))
  rect(c,-12,-12,24,24,.4,stain)
  rect(c,-11.69,-11.69,23.38,23.38,.36,'#4a2921')
  rect(c,-11.53,-11.53,23.06,23.06,.26,gold)
  rect(c,-11.43,-11.43,22.86,22.86,.25,trim)
  const field = c.createRadialGradient(0,0,2,0,0,16)
  field.addColorStop(0,center); if(id==='valley')field.addColorStop(.61,'#f1ce96'); field.addColorStop(1,outer)
  rect(c,-11.1,-11.1,22.2,22.2,.26,field)
  if(id==='valley')grain(c,24,5000)
  else{
    const rnd=randGen(73)
    c.save();c.beginPath();c.roundRect(-11.1,-11.1,22.2,22.2,.26);c.clip()
    if(id==='reef'){
      for(let j=-9;j<10;j++)for(let i=-8;i<9;i++){
        const x=i*1.64+(j%2)*.82,y=j*.76
        for(let n=0;n<4;n++){c.beginPath();c.arc(x,y,.8-n*.167,Math.PI,tau);c.lineWidth=.046;c.strokeStyle='#d6ffff83';c.stroke()}
      }
    }
    if(id==='bloom'){
      for(let n=0;n<260;n++)flower(c,rnd()*22-11,rnd()*22-11,.06+rnd()*.32,n%2?'#fffbdb94':'#e559755c')
    }
    if(id==='nova'){
      for(let n=0;n<710;n++)circle(c,rnd()*22-11,rnd()*22-11,rnd()**3*.077+.012,n%3?'#fff6be':'#72efff')
      for(let n=0;n<10;n++)circle(c,0,0,n*1.35+.7,'#a4eeff63',.035)
    }
    c.restore()
  }
  rect(c,-11.84,-11.84,23.68,23.68,.39,'#ffde92',.045)
  rect(c,-10.91,-10.91,21.82,21.82,.25,'#884922',.037)
  repeat(c,4,s=>{
    for(let i=-13;i<=13;i++){
      c.save(); c.translate(i*.77,-11.27)
      path(c,'M-.34 0L0 -.107.34 0 0 .107Z',i%2 ? '#db9554':ivory)
      c.restore()
    }
    // Nẹp đồng ở góc khung.
    c.save(); c.translate(-11.66,-11.66)
    path(c,'M-.27 2V.3Q-.27 -.27 .3 -.27H2L1.54 .19H.7L.19 .7V1.54Z',ink)
    path(c,'M-.2 1.87V.3Q-.2 -.2 .3 -.2H1.87L1.52 .13H.67L.13 .67V1.52Z',gold)
    for(const [x,y] of [[.1,.1],[1.34,-.03],[-.03,1.34]]) circle(c,x,y,.075,ink)
    c.restore()
    if(id==='valley'){
    // Cành lúa và hoa ở bốn góc.
    c.save(); c.translate(-10.15,-10.15)
    for (const a of [0,1]) {
      c.save(); c.rotate(a ? 1.57 : 0); c.scale(1.33,a ? 1.2 : -1.2)
      c.rotate(a ? -.18 : -.18); leaves(c,'#945128'); c.restore()
    }
    flower(c,0,0,.46,'#a2522a'); flower(c,0,0,.31,ivory); c.restore()
    } else {
      c.save();c.translate(-9.84,-9.84)
      if(id==='bloom'){flower(c,0,0,.95,'#b8274d');flower(c,0,0,.74,ivory)}
      if(id==='reef'){repeat(c,5,()=>path(c,'M-.35 0Q-.08 -2 0 -1Q.1 -1.09 .35 0Z','#ff744b'));circle(c,0,0,.17,ivory)}
      if(id==='nova'){circle(c,0,0,.63,'#dc8afa');c.rotate(-.44);c.scale(1,.25);circle(c,0,0,.99,gold,.124)}
      c.restore()
    }
    // Đế đường chạy, đường chỉ sơn và hai cột mốc chỉ hướng.
    rect(c,-2.19,-10.46,4.38,8.58,.26,id==='valley'?'#693a2b':edge)
    rect(c,-2.12,-10.38,4.24,8.46,.22,id==='valley'?'#a27559':mid)
    for(const sign of [-1,1]){
      c.save(); c.scale(sign,1)
      path(c,'M2.32 -10.45V-7.85Q2.58 -10.4 5.48 -10.4Z',team[((sign>0?1:2)-s+4)%4])
      path(c,'M2.46 -10.33V-9.72L2.86 -10.33Z',ivory)
      for(let j=0;j<3;j++) circle(c,3.18+j*.37,-10.275,.092-j*.018,ivory)
      c.restore()
    }
    c.save(); c.translate(6.35,6.35)
    const shade = c.createRadialGradient(0,0,3.29,0,0,4.29)
    shade.addColorStop(0,'#53250f9c');shade.addColorStop(1,'#723c1500')
    circle(c,0,0,4.29,shade)
    circle(c,0,0,3.83,'#975c2c',.055); circle(c,0,0,3.73,ivory,.045)
    c.restore()
  })
  circle(c,0,0,2.34,ink);circle(c,0,0,2.27,gold); circle(c,0,0,2.16,ink)
  repeat(c,32,()=>circle(c,0,-2.215,.041,ink))
}
export function paddock(c, w, s) {
  c.translate(w/2,w/2); c.scale(w/7.1,w/7.1)
  const color=team[s]
  circle(c,0,0,3.545,color)
  circle(c,0,0,3.435,ivory,.055)
  repeat(c,40,i=>{
    path(c,'M-.2 -3.35L0 -3.11 .2 -3.35Z',i%2?gold:ivory)
  })
  circle(c,0,0,3.08,ivory)
  circle(c,0,0,2.97,light[s])
  c.save(); c.beginPath(); c.arc(0,0,2.97,0,tau);c.clip()
  c.globalAlpha=.10
  repeat(c,24,()=>path(c,'M0 0L-.4 -3.2 .4 -3.2Z',color))
  c.globalAlpha=1; grain(c,7,420); c.restore()
  circle(c,0,-.36,2.36,color,.052)
  circle(c,0,-.36,2.25,ivory,.044)
  c.setLineDash([.12,.12]); circle(c,0,-.36,2.09,color,.027); c.setLineDash([])
  for(const flip of [-1,1]){
    c.save();c.scale(flip,1); c.translate(1.34,1.75); c.rotate(-.06); c.scale(.71,.75)
    leaves(c,color);c.restore()
    flower(c,flip*2.58,.32,.21,ivory)
  }
  c.save(); c.translate(0,-.4); c.globalAlpha=.20
  path(c,'M-.51 -.52C-1.59 .97 1.59 .97 .51 -.52L.32 -.4C1.04 .69 -1.04 .69 -.32 -.4Z',color)
  for(const x of [-.58,.58]) for(const y of [-.24,-.03,.18]) circle(c,x,y,.043,ivory)
  c.restore()
}
export function tilePaint(c,w) {
  c.translate(w/2,w/2); c.scale(w,w)
  rect(c,-.5,-.5,1,1,0,'#f3d6b3')
  rect(c,-.46,-.46,.92,.92,.095,'#fffdf2')
  rect(c,-.393,-.393,.786,.786,.078,'#8f59472e',.024)
  circle(c,0,0,.079,'#9e6c5d63')
}

