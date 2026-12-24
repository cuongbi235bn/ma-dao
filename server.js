import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { starter, outfit } from './catalog.js'
import { Rooms } from './rooms.js'

const derive=promisify(scrypt)
const digest=s=>createHash('sha256').update(s).digest('hex')
const day=86400000
export function makeServer(file=process.env.DB_PATH || 'madao.sqlite') {
  const db=new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, name TEXT, login TEXT UNIQUE, salt TEXT, hash BLOB, wallet TEXT);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT REFERENCES users(id), expires INTEGER);
    CREATE INDEX IF NOT EXISTS by_user ON sessions(uid);`)
  const run=(q,...args)=>db.prepare(q).run(...args)
  function byToken(key) {
    return db.prepare('SELECT users.* FROM users JOIN sessions ON uid=id WHERE token=? AND expires>?').get(key,Date.now())
  }
  const profile=u=>({id:u.id,name:u.name,guest:!u.login,...JSON.parse(u.wallet)})
  function save(id,w){run('UPDATE users SET wallet=? WHERE id=?',JSON.stringify(w),id)}
  const rooms=new Rooms(rewards=>{
    for(const [id,n] of Object.entries(rewards)){
      const row=db.prepare('SELECT wallet FROM users WHERE id=?').get(id)
      if(row){const w=JSON.parse(row.wallet);w.coins+=n;save(id,w)}
    }
  })
  const limits=new Map()
  const timer=setInterval(()=>rooms.tick(),150)
  function cleanup(){
    for(const [k,v] of limits) if(v.until<Date.now()) limits.delete(k)
    run('DELETE FROM sessions WHERE expires<=?',Date.now())
    run('DELETE FROM users WHERE login IS NULL AND NOT EXISTS (SELECT 1 FROM sessions WHERE uid=id)')
  }
  cleanup()
  const cleanTimer=setInterval(cleanup,60000)
  const html=readFileSync(new URL('./Ma-Dao.html',import.meta.url))
  const script=html.toString().match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/\r\n?/g,'\n')
  const scriptHash=createHash('sha256').update(script).digest('base64')
  const secure=process.env.COOKIE_SECURE==='1'
  const server=createServer(async(req,res)=>{
    const reply=(value,status=200)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(value))
    }
    const fail=(error,status=400)=>reply({error},status)
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Ma-Dao','1')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',`default-src 'self'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; img-src 'self' data:; font-src data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'`)
    if(secure) res.setHeader('Strict-Transport-Security','max-age=31536000')
    try {
      const path=req.url.split('?')[0]
      if(req.method==='GET' && ['/','/index.html','/Ma-Dao.html'].includes(path)){
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html)
      }
      if(req.method!=='POST'||path!=='/api') return fail('Không tìm thấy.',404)
      const origin=req.headers.origin
      if(req.headers['content-type']!=='application/json' || req.headers['x-madao']!=='1' ||
         (origin && !['http://'+req.headers.host,'https://'+req.headers.host].includes(origin))) return fail('Yêu cầu bị từ chối.',403)
      function limited(scope,max,seconds) {
        const k=scope+req.socket.remoteAddress
        if(!(limits.get(k)?.until>Date.now())) limits.set(k,{count:0,until:Date.now()+seconds*1000})
        return ++limits.get(k).count>max
      }
      if(limited('api',1200,60)) return fail('Thử lại sau một phút.',429)
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req){
        body+=chunk
        if(body.length>2048) return fail('Dữ liệu quá dài.',413)
      }
      let a
      try{a=JSON.parse(body)}catch{}
      if(!a||typeof a.op!=='string') return fail('Dữ liệu không hợp lệ.')
      const key=digest(req.headers.cookie?.match(/(?:^|; *)md=([a-f0-9]{64})(?:;|$)/)?.[1] || '')
      let u=byToken(key)
      if(a.uid && a.uid!==u?.id) return fail('Phiên đã thay đổi. Hãy tải lại trang.',401)
      function session(id){
        if(u && id!==u.id) rooms.leaveAll(u.id)
        run('DELETE FROM sessions WHERE token=?',key)
        const token=randomBytes(32).toString('hex')
        run('INSERT INTO sessions VALUES(?,?,?)',digest(token),id,Date.now()+30*day)
        res.setHeader('Set-Cookie','md='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000'+(secure?'; Secure':''))
        return reply({user:profile(byToken(digest(token)))})
      }
      if(a.op==='logout' || (a.op==='me' && !u)){
        if(limited('guest',50,60)) return fail('Quá nhiều phiên mới.',429)
        const id=randomUUID()
        run('INSERT INTO users(id,name,wallet) VALUES(?,?,?)',id,'Khách '+id.slice(0,4).toUpperCase(),JSON.stringify(starter()))
        return session(id)
      }
      if(['login','register'].includes(a.op)){
        if(limited('auth',15,900)) return fail('Thử lại sau 15 phút.',429)
        const name=typeof a.name==='string'?a.name.trim().normalize('NFC'):''
        if(!/^[\p{L}0-9_ ]{3,16}$/u.test(name) || /  /.test(name)) return fail('Tên cần 3–16 ký tự gồm chữ, số, dấu cách hoặc gạch dưới.')
        if(typeof a.password!=='string' || a.password.length<8 || a.password.length>128) return fail('Mật khẩu cần 8–128 ký tự.')
        const login=name.toLowerCase(), registering=a.op==='register'
        const row=db.prepare('SELECT * FROM users WHERE login=?').get(login)
        const salt=row?.salt || randomBytes(16).toString('hex')
        const hash=await derive(a.password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
        if(!registering){
          if(!row || !timingSafeEqual(hash,row.hash)) return fail('Tên hoặc mật khẩu không đúng.',401)
          return session(row.id)
        }
        if(row || db.prepare('SELECT id FROM users WHERE login=?').get(login)) return fail('Tên này đã có người dùng.',409)
        if(!u || u.login || byToken(key)?.id!==u.id) return fail('Vui lòng tải lại trang để đăng ký.')
        run('UPDATE users SET name=?,login=?,salt=?,hash=? WHERE id=?',name,login,salt,hash,u.id)
        return session(u.id)
      }
      if(!u) return fail('Phiên đã hết hạn. Tải lại trang để đăng nhập.',401)
      if(a.op==='me') return reply({user:profile(u)})
      if(a.op==='equip' || a.op==='buy'){
        const w=JSON.parse(u.wallet), error=outfit(w,a.id,a.op==='buy')
        if(error) return fail(error)
        save(u.id,w)
        return reply({user:{...profile(u),...w}})
      }
      if(a.op==='list') return reply({rooms:rooms.list()})
      if(u.login===null && ['host','join'].includes(a.op) && typeof a.name==='string'){
        const n=a.name.trim().normalize('NFC')
        if(!/^[\p{L}0-9_ ]{1,16}$/u.test(n)) return fail('Hãy dùng chữ, số, dấu cách hoặc gạch dưới.')
        u.name=n
        run('UPDATE users SET name=? WHERE id=?',n,u.id)
      }
      return reply(rooms.request(profile(u),a))
    } catch(err) {
      console.error('Lỗi máy chủ',err.code)
      if(!res.headersSent) fail('Máy chủ đang bận. Vui lòng thử lại.',500)
    }
  })
  server.on('close',()=>{ clearInterval(timer); clearInterval(cleanTimer);db.close() })
  return server
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||3030)
  makeServer().listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Mã Đáo · http://localhost:'+port))
}
