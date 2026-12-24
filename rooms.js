import * as R from './rules.js'
import {mapFor} from './catalog.js'
import {animTime} from './timing.js'

const bot = s => ({id:'bot', b:1, n:R.SEAT[s].n})
const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const code = () => Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>alphabet[n%alphabet.length]).join('')
const seat = (g,id) => g.P.findIndex(p=>p?.id===id)
const AWAY = 45000, HOLD = 300000
const player = u => ({id:u.id, n:u.name, gear:u.gear})
function lobby(code, P, opts, v=1) {
  return {code,P,v,s:'lobby',E:[],ek:0,id:0,map:mapFor(opts.map).id,
    m:opts.m===0?0:1, H:opts.H===4?4:2, opts:R.options(opts.opts || {})}
}
export class Rooms {
  rooms = new Map()
  constructor(pay) { this.pay=pay }
  list() {
    return [...this.rooms.values()].filter(({g,hidden})=>!hidden && g.s==='lobby' && g.P.includes(null)).slice(0,20)
      .map(({g,host})=>({code:g.code, name:g.P[seat(g,host)].n, count:R.seated(g).length, map:g.map}))
  }
  drop(r,id) {
    const s=seat(r.g,id)
    if(s<0) return
    r.live.delete(id)
    if (!r.live.size) {this.rooms.delete(r.g.code); return}
    if(r.g.s==='lobby') r.g.P[s]=null
    else r.g.P[s].off=1
    if(id===r.host) r.host=r.live.keys().next().value
    r.g.v++
  }
  leaveAll(id) { for(const r of this.rooms.values()) this.drop(r,id) }
  plan(r,wait=0) {
    const {g}=r
    r.auto=R.auto(g.P[g.tu]) || g.ph==='move' && g.lg.length===1
    r.due=Date.now()+wait+(r.auto ? g.opts.fast?470:860 : R.TURN*1000)
  }
  play(r,a,manual=false) {
    const {g}=r, k=g.ek, p=g.P[g.tu]
    if (!R.act(g,a)) return false
    if (manual) {r.active.add(p.id);delete p.idle}
    g.v++
    if(g.s==='end') {
      g.rewards={}
      for(const p of g.P) if(p && !p.b && !p.off && r.active.has(p.id))
        g.rewards[p.id]=p===g.P[g.w]?120:60
      this.pay(g.rewards)
    } else this.plan(r,g.E.filter(e=>e.k>k).reduce((sum,e)=>sum+animTime(e,true),0)*(g.opts.fast?.58:1))
    return true
  }
  tick(now=Date.now()) {
    for(const r of this.rooms.values()){
      for(const [id,t] of r.live){
        // Phòng chờ, hoặc chỉ còn một người, thì đợi lâu hơn để họ kịp sang ứng dụng nhắn tin rồi quay lại.
        const grace = r.g.s==='lobby' || r.live.size===1 ? HOLD : AWAY
        if(now-t>grace) this.drop(r,id)
      }
      // Không còn ai xem thì ván đứng yên chờ.
      const watched=[...r.live.values()].some(t=>now-t<=AWAY)
      if(watched && r.g.s==='play' && now>=r.due){
        const p=r.g.P[r.g.tu]
        if(!r.auto) p.idle=(p.idle||0)+1
        this.play(r,R.bot(r.g))
      }
    }
  }
  request(u,a) {
    const {id}=u, {op,i}=a
    let r=this.rooms.get(a.code)
    if(op==='host'){
      if(this.rooms.size>=500) return {error:'Máy chủ đang đầy.'}
      this.leaveAll(id)
      let c=code()
      while(this.rooms.has(c)) c=code()
      r={host:id,hidden:a.hidden===true,g:lobby(c,[player(u),null,null,null],a),live:new Map([[id,Date.now()]])}
      this.rooms.set(c,r)
    }
    if(!r) return {gone:true,error:'Phòng không tồn tại hoặc đã đóng.'}
    const g=r.g, host=r.host===id
    let from=seat(g,id)
    if(op==='join') {
      if(from<0) {
        if(g.s!=='lobby') return {error:'Phòng đã bắt đầu.'}
        from=g.P.indexOf(null)
        if(from<0) return {error:'Phòng đã đủ đội.'}
        this.leaveAll(id)
        g.P[from]=player(u)
      } else {delete g.P[from].off;delete g.P[from].idle}
      g.v++
    } else if(from<0 || g.P[from].off) return {gone:true,error:'Bạn đã rời phòng.'}
    const seen=r.live.get(id)
    r.live.set(id,Date.now())
    // Ván vừa đứng chờ người này, tính lại giờ từ đầu.
    if(g.s==='play' && Date.now()-seen>AWAY){this.plan(r);g.v++}
    const state = () => ({g:r.g,host:r.host,hidden:r.hidden,emote:r.emote,remaining:r.due-Date.now() || 0})
    if(op==='leave'){this.drop(r,id);return {}}
    if(op==='sync') return a.v===g.v ? {same:true,emote:r.emote} : state()
    if(op==='host'||op==='join') return state()
    if(op==='emo' && Number.isInteger(i) && i>=0 && i<6) {
      r.emote={id,i,k:Date.now()}
      return state()
    }
    if(op==='back'){
      if(g.P[from].idle){
        delete g.P[from].idle
        if(g.s==='play' && g.tu===from) this.plan(r)
        g.v++
      }
      return state()
    }
    if(a.v!==g.v) return {...state(),error:'Bàn vừa thay đổi. Hãy thử lại.'}
    const invalid={error:'Thao tác không hợp lệ.'}
    if(g.s==='play') {
      if(from!==g.tu || !['roll','item','pick','move'].includes(op)
        || (op!=='roll' && (!Number.isInteger(i)||i<0||i>3)) || !this.play(r,{t:op,i},true)) return invalid
      return state()
    }
    if(!host && op!=='sit') return invalid
    if(g.s==='end'){
      if(op!=='again') return invalid
      r.g=lobby(g.code,g.P.map(p=>p?.off?null:p),g,g.v+1)
      return state()
    }
    if(op==='start' && R.seated(g).length>=2){
      for(const p of g.P) if(p) delete p.idle
      r.g=R.newGame(g.P,g.m,g.H,g.v+1,g.code,g.opts,g.map)
      r.active=new Set()
      this.plan(r)
      return state()
    }
    if(op==='setting'){
      if(a.key==='map') g.map=mapFor(i).id
      else if(a.key==='H' && [2,4].includes(i)) g.H=i
      else if(a.key==='m' && [0,1].includes(i)) g.m=i
      else if(typeof a.key==='string' && Object.hasOwn(R.defaults,a.key) && [0,1].includes(i)) g.opts[a.key]=i
      else return invalid
    } else {
      if(!Number.isInteger(i)||i<0||i>3||from===i) return invalid
      if(op==='bot' && !g.P[i]) g.P[i]=bot(i)
      else if(op==='kick' && g.P[i]){
        if(!g.P[i].b){ this.drop(r,g.P[i].id);return state() }
        g.P[i]=null
      } else if((op==='choose'||op==='sit') && (!g.P[i]||host && g.P[i].b)){
        g.P[from]=g.P[i]?bot(from):null
        g.P[i]=player(u)
      } else return invalid
    }
    g.v++
    return state()
  }
}
