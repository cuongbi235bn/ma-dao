import assert from 'node:assert/strict'
import {createClient} from '@libsql/client'
import worker from '../online-worker.js'
import {d1,schema} from '../turso.js'
import * as R from '../rules.js'

const client=createClient({url:':memory:'})
const origin='https://example.test', DB=d1(client)
function visitor(){
  const device=crypto.randomUUID()
  return async(op,data={},headers={})=>{
    const res=await worker.fetch(new Request(origin+'/api',{method:'POST',headers:{origin,'content-type':'application/json','X-Madao':'1',...headers},body:JSON.stringify({op,device,...data})}),{DB,GUEST:true})
    assert.equal(res.status,200,await res.clone().text())
    return res.json()
  }
}
try {
  await client.batch(schema,'write')
  await client.batch(schema,'write') // deploy lại không được làm hỏng bảng đang có
  const [a,b,c]=[visitor(),visitor(),visitor()]
  const me=(await a('me')).user, bob=(await b('me')).user
  await c('me')
  assert.deepEqual([me.guest,me.site,me.coins],[true,'guest',600])
  // Tự ghi header đăng nhập của ChatGPT thì vẫn chỉ là khách của máy đó.
  assert.equal((await a('me',{},{'oai-authenticated-user-id':'someone'})).user.id,me.id)
  assert.equal((await a('buy',{id:'crown'})).user.coins,360)
  const {g:{code}}=await a('host',{name:'Chủ phòng'})
  assert.equal((await b('list')).rooms[0].code,code)
  // Vào cùng lúc: không ai bị ghi đè ghế.
  await Promise.all([b('join',{code}),c('join',{code})])
  let s=await a('sync',{code})
  assert.equal(R.seated(s.g).length,3)
  await c('leave',{code})
  s=await a('sync',{code})
  let {g}=await a('start',{code,v:s.g.v})
  // Hai lệnh đổ cùng lúc chỉ được tính một.
  const turn=()=>g.P[g.tu].id===me.id?a:b
  const both=await Promise.all([turn()('roll',{code,v:g.v}),turn()('roll',{code,v:g.v})])
  assert.equal(both.filter(x=>!x.error).length,1)
  g=(await a('sync',{code})).g
  for(let n=0;n<5000 && g.s==='play';n++){
    const m=R.bot(g), r=await turn()(m.t,{i:m.i,v:g.v,code})
    assert.ok(!r.error,r.error)
    g=r.g
  }
  assert.equal(g.s,'end')
  // Thưởng ghi đúng một lần cho mỗi người.
  const won=g.P[g.w].id===me.id
  assert.equal((await a('me')).user.coins,360+(won?120:60))
  assert.equal((await b('me')).user.coins,bob.coins+(won?60:120))
} finally {client.close()}
console.log('OK · bản Vercel: khách, chống giả đăng nhập, vào cùng lúc, đổ cùng lúc, hết ván và trả thưởng')
