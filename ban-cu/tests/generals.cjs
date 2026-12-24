// node tests/generals.cjs [số ván mỗi chế độ]
// Kiểm tra 4 tuyệt kỹ mới, rồi cho máy đấu máy với đội hình ngẫu nhiên từ 8 tướng để đo tỷ lệ thắng từng tướng.
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const source = fs.readFileSync(path.join(__dirname, "../game.js"), "utf8").split("// ---------- 3D")[0]
const math = Object.create(Math)
let seed = 20261222
math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
const R = new Function("window","matchMedia","Math",source + `
 return {newGame,act,bot,checkBoard,ultCan,fixGen,GEN,GOAL,RG}
}`)({},()=>({matches:false}),math)
const {newGame,act,bot,checkBoard,ultCan,fixGen,GEN,GOAL,RG} = R
const U = id => GEN.findIndex(x => x.id === id)

function setup(s, id, H=2) {
  const P=[0,1,2,3].map(i=>({n:"b",b:1,u:i}))
  const other=P.findIndex(p=>p.u===U(id))
  if(other>=0&&other!==s)P[other].u=P[s].u
  P[s].u=U(id)
  const g=newGame(P,1,H,1,"",0)
  g.ch=[];g.tu=s;g.rg[s]=RG
  return g
}
const cast = g => { assert.equal(act(g,{t:"ult"}),true); assert.equal(g.cu,1); checkBoard(g) }

// lineup luôn hợp lệ: trùng tướng thì máy sau đổi sang tướng trống, tên máy theo tướng
{ const P=[{u:4,b:1},{u:4,b:1},null,{id:"me",n:"A"}]; fixGen(P)
  assert.equal(P[0].u,4); assert.notEqual(P[1].u,4); assert.equal(P[1].n,GEN[P[1].u].h); assert.equal(P[3].n,"A")
  assert.equal(new Set(P.filter(Boolean).map(p=>p.u)).size,3) }

// Hoành sóc: đâm ngựa địch phía trước 1–2 ô hoặc sát sau, chọn con đi xa nhất; không đâm được ngựa có khiên, không được thêm lượt
{ const g=setup(0,"nl"); g.x[0]=[10,-1]; g.x[1]=[0,-1]; g.x[2]=[-1,-1]; g.x[3]=[-1,-1]
  // nhà 1 (Lam) đứng ô 12; ngựa đỏ ở ô 10 → cách 2 ô phía trước
  cast(g); assert.deepEqual(g.x[1],[-1,-1]); assert.deepEqual(g.x[0],[10,-1]); assert.equal(g.bn,0) }
{ const g=setup(0,"nl"); g.x[0]=[14,-1]; g.x[1]=[0,-1]; g.sh[1]=1
  assert.equal(ultCan(g,0),false) }
{ const g=setup(0,"nl"); g.x[0]=[14,30]; g.x[1]=[1,-1]; g.x[2]=[5,-1]
  // địch ở ô 13 (Lam đi 1) phía sau ngựa ô 14, và ô 29 (Lục đi 5) phía sau ngựa ô 30: chọn Lục vì đi xa hơn
  cast(g); assert.deepEqual(g.x[2],[-1,-1]); assert.deepEqual(g.x[1],[1,-1]) }

// Thiên Mạc: ai đá ngựa đang tử thủ thì bị đánh bật về thành; hết hiệu lực ở lượt sau của chủ
{ const g=setup(1,"bt"); g.x[1]=[0,-1]; g.x[0]=[9,-1]
  cast(g); assert.equal(g.vg[1],1)
  // nhà đỏ (ô 9) đi 3 đá ngựa lam ở ô 12
  g.tu=0; g.d=[3]; g.dv=3; g.lg=[0]; g.ph="move"
  assert.equal(act(g,{t:"move",i:0}),true)
  assert.deepEqual(g.x[1],[-1,-1]); assert.deepEqual(g.x[0],[-1,-1]); checkBoard(g)
  assert.ok(g.E.at(-1).fx.some(f=>f[0]==="qn")) }
{ const g=setup(1,"bt"); g.x[1]=[-1,-1]; assert.equal(ultCan(g,1),false) }

// Phá cường địch: luôn được thêm một lần đổ
{ const g=setup(2,"qt"); g.x[2]=[-1,-1]
  cast(g); act(g,{t:"roll"}); if(g.ph==="move")act(g,{t:"move",i:g.lg[0]})
  if(g.ph==="pick")act(g,{t:"pick",i:0})
  assert.equal(g.tu,2); assert.equal(g.ph,"roll") }

// Đục thuyền: ngựa sau cùng đổi chỗ với địch gần nhất phía trước, địch lùi đúng số ô
{ const g=setup(3,"yk"); g.x[3]=[2,20]; g.x[0]=[44,-1]
  // nhà 3 (Vàng) xuất phát ô 36: ngựa đi 2 đứng ô 38; nhà 0 đi 44 đứng ô 44, cách 6 ô
  cast(g); assert.deepEqual(g.x[3],[8,20]); assert.deepEqual(g.x[0],[38,-1]); assert.equal(g.E.at(-1).sw.join(),"0,0,44,38") }
{ const g=setup(3,"yk"); g.x[3]=[32,-1]; g.x[2]=[1,-1]
  // ngựa ở ô 20, địch Lục đi 1 ô đứng ô 25: lùi 5 ô sẽ qua ô xuất phát nên không đổi
  assert.equal(ultCan(g,3),false) }

console.log("8 danh tướng: kiểm tra kỹ năng ổn")

// Mô phỏng: 4 máy, tướng ngẫu nhiên không trùng
const games = Number(process.argv[2] || 2000)
const pick4 = () => { const a=GEN.map((_,i)=>i); for(let i=a.length-1;i>0;i--){const j=Math.floor(math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]} return a.slice(0,4) }
const total = GEN.map(()=>({w:0,n:0}))
for (const H of [2,4]) for (const q of [0,12]) {
  const st = GEN.map(()=>({w:0,n:0}))
  for (let i=0;i<games;i++) {
    const us=pick4(), g=newGame(us.map(u=>({n:GEN[u].h,b:1,u})),1,H,1,"",q)
    for (let j=0; g.s==="play"; j++) { const a=bot(g); if(j>20000||!act(g,a)) throw Error("Illegal turn "+JSON.stringify(a)); if(i<60)checkBoard(g) }
    us.forEach((u,s)=>{st[u].n++;total[u].n++;if(g.w===s){st[u].w++;total[u].w++}})
  }
  console.log(`H=${H} q=${q}: `+st.map((x,i)=>GEN[i].id+" "+(100*x.w/x.n).toFixed(1)+"%").join("  "))
}
console.log("Tổng:    "+total.map((x,i)=>GEN[i].id+" "+(100*x.w/x.n).toFixed(1)+"%").join("  "))
