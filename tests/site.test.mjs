import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../online-site/worker/index.js'

const db=new DatabaseSync(':memory:')
db.exec(readFileSync('online-site/drizzle/0000_rooms.sql','utf8'))
const DB={
  prepare(text){
    const s=db.prepare(text)
    return {bind(...values){return {
      run:()=>({meta:s.run(...values)}),first:()=>s.get(...values),all:()=>({results:s.all(...values)})
    }}}
  },
  batch(ops){return ops.map(o=>o.run())}
}
const origin='https://example.test'
function visitor(){
  const device=crypto.randomUUID()
  return async (op,data={})=>{
    const req=new Request(origin+'/api',{method:'POST',headers:{origin,'content-type':'application/json','X-Madao':'1'},body:JSON.stringify({op,device,...data})})
    const res=await worker.fetch(req,{DB})
    const result=await res.json()
    assert.equal(res.status,200,JSON.stringify(result))
    return result
  }
}
const [a,b,c,d,f]=Array.from({length:5},visitor)
for(const client of [a,b,c,d,f])await client('me')
const {g:{code}}=await a('host',{hidden:true,name:'Chủ phòng'})
assert.deepEqual((await b('list')).rooms,[])
await Promise.all([b('join',{code}),c('join',{code}),d('join',{code})])
const state=await a('sync',{code})
assert.equal(new Set(state.g.P.map(x=>x.id)).size,4)
assert.match((await f('join',{code})).error,/đủ/)
const {g}=await a('start',{code,v:state.g.v})
const players=[a,b,c,d]
for(const client of players){
  const uid=(await client('me')).user.id
  if(g.P[g.tu].id!==uid)continue
  const both=await Promise.all([client('roll',{code,v:g.v}),client('roll',{code,v:g.v})])
  assert.equal(both.filter(x=>!x.error).length,1)
}
const fresh=(await a('sync',{code})).g
assert.equal(fresh.v,g.v+1)
assert.deepEqual((await b('join',{code})).g.x,fresh.x)
for(const client of players)await client('leave',{code})
assert.ok((await f('join',{code})).gone)
// Chơi với máy trong phòng online, sang ứng dụng khác một phút rồi quay lại.
const mine=(await a('host',{hidden:true})).g
let v=mine.v
for(const i of [1,2,3])v=(await a('bot',{code:mine.code,v,i})).g.v
await a('start',{code:mine.code,v})
const clock=Date.now
Date.now=()=>clock()+60000
try{assert.equal((await a('sync',{code:mine.code})).g.s,'play')}finally{Date.now=clock}
db.close()
console.log('OK · phòng riêng, 4 máy, vào cùng lúc, đồng bộ lượt, vào lại và đóng phòng')
