import assert from 'node:assert/strict'
import { once } from 'node:events'
import {makeServer} from '../server.js'
import {Rooms} from '../rooms.js'
import {maps,starter} from '../catalog.js'
import * as R from '../rules.js'

const app=makeServer(':memory:').listen(0,'127.0.0.1')
await once(app,'listening')
const url='http://127.0.0.1:'+app.address().port
function client(){
  let cookie=''
  return async (op,data={},status=200)=>{
    const res=await fetch(url+'/api',{method:'POST',headers:{cookie,'content-type':'application/json','X-Madao':'1',origin:url},body:JSON.stringify({op,...data})})
    const next=res.headers.get('Set-Cookie')
    if(next){
      assert.match(next,/HttpOnly; SameSite=Lax/)
      cookie=next.split(';')[0]
    }
    const result=await res.json()
    assert.equal(res.status,status,JSON.stringify(result))
    assert.ok(!result.user?.hash && !result.user?.salt)
    return result
  }
}
try {
  const a=client(),b=client(),c=client()
  await c('list',{},401)
  assert.equal((await fetch(url+'/madao.sqlite')).status,404)
  const login={name:'Bông Sữa',password:'pass-test-only'}
  const guest=(await a('me')).user
  assert.equal(guest.coins,600)
  await a('equip',{id:'mage'},400)
  const dressed=(await a('equip',{id:'tet'})).user
  assert.deepEqual([dressed.gear.coat,dressed.coins],['tet',600])
  await a('buy',{id:'fake',price:0},400)
  for(const x of await Promise.all([a('buy',{id:'crown',price:-500}),a('buy',{id:'crown'})])) assert.equal(x.user.coins,360)
  const alice=(await a('register',login)).user
  assert.equal(alice.id,guest.id)
  assert.equal(alice.gear.hat,'crown')
  assert.equal(alice.guest,false)
  const bob=(await b('me')).user
  assert.notEqual(bob.id,alice.id)
  assert.equal(bob.gear.hat,'original')
  await b('register',login,409)
  await b('login',{...login,password:'bad-password'},401)
  await a('buy',{id:'comet'})
  await a('buy',{id:'bunny'},400)
  await a('logout')
  assert.equal((await a('me')).user.coins,600)
  const restored=(await a('login',login)).user
  assert.equal(restored.coins,100)
  assert.equal(restored.gear.trail,'comet')
  const {g:{code}}=await a('host',{map:'reef'})
  assert.equal((await b('list')).rooms[0].code,code)
  const joined=await b('join',{code,name:'Đào'})
  assert.equal(joined.g.P[0].gear.trail,'comet')
  assert.equal(joined.g.P[0].gear.coat,'tet')
  assert.equal(joined.g.P[1].gear.hat,'original')
  assert.ok((await b('start',{code,v:joined.g.v})).error)
  assert.ok((await b('setting',{code,v:joined.g.v,key:'map',i:'nova'})).error)
  const lobby=await a('setting',{code,v:joined.g.v,key:'map',i:'bloom'})
  const {g}=await a('start',{code,v:lobby.g.v})
  assert.equal(g.map,'bloom')
  const [turn,other]=g.tu===0?[a,b]:[b,a]
  assert.ok((await other('roll',{code,v:g.v})).error)
  const rolled=await turn('roll',{code,v:g.v})
  assert.equal(rolled.g.v,g.v+1)
  assert.ok((await turn('roll',{code,v:g.v})).error)
  assert.deepEqual((await other('sync',{code})).g,rolled.g)
  await a('leave',{code})
  assert.equal((await b('sync',{code})).host,bob.id)
  await b('leave',{code})
  assert.ok((await a('join',{code})).gone)
  const hidden=await a('host',{hidden:true})
  assert.deepEqual((await b('list')).rooms,[])
  assert.equal((await b('join',{code:hidden.g.code})).hidden,true)
} finally {app.close();await once(app,'close')}

for(const m of maps){
  const rewards=[], rooms=new Rooms(r=>rewards.push(r))
  const u={id:'one',name:'A',...starter()}, v={id:'two',name:'B',...starter()}
  const {g:{code}}=rooms.request(u,{op:'host',map:m.id,opts:{block:0}})
  const {g:lobby}=rooms.request(v,{op:'join',code})
  const {g}=rooms.request(u,{op:'start',code,v:lobby.v})
  assert.ok(R.isBoost(g,m.boost+12) && R.isSafe(g,m.safe+24))
  assert.ok(g.box.every(t=>!R.isBoost(g,t)&&!R.isSafe(g,t)))
  const r=rooms.rooms.get(code)
  const before=g.v
  rooms.tick(r.due+1)
  assert.equal(g.v,before+1)
  for(let n=0;n<10000&&g.s==='play';n++){
    const a=R.bot(g)
    const result=rooms.request(g.tu?v:u,{op:a.t,i:a.i,v:g.v,code})
    assert.ok(!result.error)
  }
  assert.equal(g.s,'end')
  assert.equal(rewards.length,1)
  assert.equal(rewards[0][g.P[g.w].id],120)
  assert.equal(rewards[0][g.P[1-g.w].id],60)
  const next=rooms.request(u,{op:'again',code,v:g.v})
  assert.equal(next.g.s,'lobby')
  assert.equal(next.g.map,m.id)
  rooms.tick(Date.now()+46000)
  assert.equal(rooms.rooms.size,1)
  rooms.tick(Date.now()+301000)
  assert.equal(rooms.rooms.size,0)
}
// Treo máy, vắng mặt rồi quay lại. Dùng đồng hồ giả.
{
  const clock=Date.now
  let now=clock()
  Date.now=()=>now
  try {
    const table=()=>{
      const rooms=new Rooms(()=>{}), u={id:'one',name:'A',...starter()}, v={id:'two',name:'B',...starter()}
      const {g:{code}}=rooms.request(u,{op:'host'})
      const {g:lobby}=rooms.request(v,{op:'join',code})
      rooms.request(u,{op:'start',code,v:lobby.v})
      const r=rooms.rooms.get(code)
      const wait=(seconds,...present)=>{for(let i=0;i<seconds*2;i++){now+=500;for(const p of present)rooms.request(p,{op:'sync',code,v:r.g.v});rooms.tick(now)}}
      return {rooms,u,v,code,r,wait}
    }
    // B mở tab nhưng không đánh: hai lần hết giờ thì máy cầm thay, bấm Chơi tiếp thì lấy lại quyền.
    let {rooms,u,v,code,r,wait}=table()
    wait(240,u,v)
    assert.ok(R.auto(r.g.P[0]) && R.auto(r.g.P[1]))
    if(r.g.s==='play'){
      const before=r.g.v
      assert.ok(rooms.request(v,{op:'back',code}).g.v>before)
      assert.ok(!R.auto(r.g.P[1]) && R.auto(r.g.P[0]))
      if(r.g.tu===1) assert.equal(r.due-now,R.TURN*1000)
    }
    // Tự đánh một nước thì xóa số lần hết giờ.
    ;({rooms,u,v,code,r,wait}=table())
    const mover=r.g.P[r.g.tu]
    mover.idle=1
    rooms.request(mover.id==='one'?u:v,{op:'roll',code,v:r.g.v})
    assert.equal(mover.idle,undefined)
    // B vắng một phút giữa ván: ghế giao cho máy, vào lại bằng mã thì ngồi đúng chỗ.
    ;({rooms,u,v,code,r,wait}=table())
    wait(60,u)
    assert.ok(rooms.request(v,{op:'sync',code}).gone)
    const back=rooms.request(v,{op:'join',code})
    assert.equal(back.g.P[1].id,'two')
    assert.ok(!R.auto(back.g.P[1]))
    // Cả hai cùng vắng một phút: ván đứng chờ, cả hai đều quay lại được.
    ;({rooms,u,v,code,r,wait}=table())
    wait(50)
    const stopped=r.g.ek
    wait(60)
    assert.equal(r.g.ek,stopped)
    assert.ok(rooms.request(v,{op:'sync',code}).g)
    assert.ok(rooms.request(u,{op:'join',code}).g)
    assert.equal(rooms.request(v,{op:'sync',code,v:r.g.v}).same,true)
    // Vắng quá 5 phút thì đóng phòng.
    wait(301)
    assert.equal(rooms.rooms.size,0)
  } finally {Date.now=clock}
}
console.log('OK · khách, tài khoản, kho đồ, quyền phòng, lượt, thưởng và chơi lại trên 4 bản đồ, treo máy và quay lại')
