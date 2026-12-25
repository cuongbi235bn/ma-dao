import {Rooms} from './rooms.js'
import {starter,outfit} from './catalog.js'

const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
const fail=(error,status=400)=>json({error},status)
const missing={gone:true,error:'Phòng không tồn tại hoặc đã đóng.'}
const serialize=r=>JSON.stringify({...r,live:[...r.live],active:[...r.active||[]]})
function restore(data){
  const r=JSON.parse(data)
  r.live=new Map(r.live)
  r.active=new Set(r.active)
  return r
}
// GUEST: máy chủ ngoài ChatGPT không có lớp đăng nhập đứng trước, ai cũng tự ghi được header này nên phải bỏ qua.
async function identity(req,device,guestOnly){
  const account=!guestOnly && req.headers.get('oai-authenticated-user-id')
  if(!account && (typeof device!=='string' || !/^[a-f0-9-]{36}$/.test(device)))return null
  const value=account?'account:'+account:'guest:'+device
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
  return {id:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join(''),guest:!account,site:guestOnly?'guest':true}
}

async function play(db,user,a){
  const sql=(q,...args)=>db.prepare(q).bind(...args)
  const {id}=user, now=Date.now()
  const hosting=a.op==='host'
  const entering=hosting || a.op==='join'
  if(entering && typeof a.name==='string'){
    const n=a.name.trim().normalize('NFC')
    if(!/^[\p{L}0-9_ ]{1,16}$/u.test(n))return fail('Hãy dùng chữ, số, dấu cách hoặc gạch dưới.')
    if(user.name!==n){
      await sql('UPDATE players SET name=?, touched=? WHERE id=?',n,now,id).run()
      user.name=n
    }
  }
  if(!hosting && !/^[A-Z0-9]{4}$/.test(a.code))return json(missing)
  if(hosting)await sql('DELETE FROM rooms WHERE expires<=?',now).run()
  // Khi hai người thao tác cùng lúc, chỉ ghi nếu bàn vẫn ở phiên bản đã đọc.
  for(let attempt=0;attempt<5;attempt++){
    let payout
    const rooms=new Rooms(rewards=>{payout=rewards})
    const old=hosting?null:await sql('SELECT data,revision FROM rooms WHERE code=? AND expires>?',a.code,now).first()
    let lastSeen,previous
    if(!hosting){
      if(!old)return json(missing)
      const r=restore(old.data)
      rooms.rooms.set(a.code,r)
      lastSeen=r.live.get(id)
      previous=r.g.v
      rooms.tick(now)
    }
    const answer=rooms.request(user,a)
    const r=rooms.rooms.values().next().value
    if(!r){
      if(old)await sql('DELETE FROM rooms WHERE code=? AND revision=?',a.code,old.revision).run()
      return json(answer)
    }
    if(previous===r.g.v && !payout && (answer.error || a.op==='sync' && now-lastSeen<12000))return json(answer)
    const revision=crypto.randomUUID()
    const listed=Number(!r.hidden && r.g.s==='lobby' && r.g.P.includes(null))
    const args=[r.g.code,revision,serialize(r),now+300000,listed]
    const changes=[hosting
      ? sql('INSERT OR IGNORE INTO rooms(code,revision,data,expires,listed) VALUES(?,?,?,?,?)',...args)
      : sql('UPDATE rooms SET code=?,revision=?,data=?,expires=?,listed=? WHERE code=? AND revision=?',...args,a.code,old.revision)]
    // Trả thưởng cùng giao dịch, chỉ khi thao tác kết thúc ván được ghi thành công.
    for(const [player,coins] of Object.entries(payout||{})){
      changes.push(sql("UPDATE players SET wallet=json_set(wallet,'$.coins',json_extract(wallet,'$.coins')+?) WHERE id=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)",coins,player,r.g.code,revision))
    }
    const [saved]=await db.batch(changes)
    if(saved.meta.changes)return json(answer)
  }
  return fail('Bàn vừa thay đổi. Thử lại nhé.',409)
}

async function api(req,{DB:db,GUEST}){
  if(req.headers.get('X-Madao')!=='1' || req.headers.get('Content-Type')!=='application/json' ||
    (req.headers.has('Origin') && req.headers.get('Origin')!==new URL(req.url).origin))return fail('Yêu cầu bị từ chối.',403)
  if(Number(req.headers.get('Content-Length'))>2048)return fail('Dữ liệu quá dài.',413)
  const raw=await req.text()
  if(raw.length>2048)return fail('Dữ liệu quá dài.',413)
  let a
  try{a=JSON.parse(raw)}catch{}
  if(typeof a?.op!=='string')return fail('Dữ liệu không hợp lệ.')
  const u=await identity(req,a.device,GUEST)
  if(!u || a.uid && a.uid!==u.id)return fail('Phiên đã thay đổi. Hãy tải lại trang.',401)
  const sql=(q,...args)=>db.prepare(q).bind(...args)
  const now=Date.now()
  if(a.op==='list'){
    const {results}=await sql('SELECT data FROM rooms WHERE listed=1 AND expires>? ORDER BY expires DESC LIMIT 20',now).all()
    const rooms=new Rooms()
    for(const row of results){
      const r=restore(row.data)
      rooms.rooms.set(r.g.code,r)
    }
    return json({rooms:rooms.list()})
  }
  if(a.op==='sync')return play(db,u,a)
  if(a.op==='me'){
    await sql('INSERT OR IGNORE INTO players(id,name,wallet,touched) VALUES(?,?,?,?)',u.id,(u.guest?'Khách ':'Kỵ sĩ ')+u.id.slice(0,4).toUpperCase(),JSON.stringify(starter()),now).run()
  }
  const row=await sql('SELECT name,wallet FROM players WHERE id=?',u.id).first()
  if(!row)return fail('Hãy tải lại trang để vào phòng.',401)
  const wallet=JSON.parse(row.wallet)
  if(a.op==='equip'||a.op==='buy'){
    const error=outfit(wallet,a.id,a.op==='buy')
    if(error)return fail(error)
    const result=await sql('UPDATE players SET wallet=?,touched=? WHERE id=? AND wallet=?',JSON.stringify(wallet),now,u.id,row.wallet).run()
    if(!result.meta.changes)return fail('Kho đồ vừa thay đổi. Hãy thử lại.',409)
  }
  const player={...u,name:row.name,...wallet}
  if(['me','buy','equip'].includes(a.op))return json({user:player})
  return play(db,player,a)
}
export default {
  async fetch(req,env){
    const path=new URL(req.url).pathname
    if((req.method==='GET'||req.method==='HEAD') && ['/', '/index.html','/Ma-Dao.html'].includes(path)){
      return new Response(req.method==='HEAD'?null:GAME_HTML,{headers:{
        'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Referrer-Policy':'no-referrer',
        'X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'self'; script-src 'sha256-"+SCRIPT_HASH+"'; style-src 'unsafe-inline'; img-src 'self' data:; font-src data:; base-uri 'none'; object-src 'none'"
      }})
    }
    if(req.method==='POST' && path==='/api'){
      try{return await api(req,env)}
      catch(err){console.error(err.message);return fail('Máy chủ đang bận. Thử lại nhé.',503)}
    }
    return fail('Không tìm thấy.',404)
  }
}
