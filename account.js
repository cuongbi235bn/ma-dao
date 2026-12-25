import {starter, items, outfit} from './catalog.js'
import {SEAT} from './rules.js'
import {preview,portrait} from './studio.js'
import {sfx} from './sound.js'
import {letter,countTo} from './lettering.js'

const $=id=>document.getElementById(id)
export let user={guest:true,name:'Khách',...starter()}
export let connected=false
let device
function guestKey(){
  if(!device){
    try{device=localStorage.getItem('md-device')}catch{}
    if(!device){
      device=crypto.randomUUID()
      try{localStorage.setItem('md-device',device)}catch{}
    }
  }
  return device
}
export async function api(op,data={}){
  let r, value
  try {
    r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Madao':'1'},
      body:JSON.stringify({...data,op,uid:user.id,device:location.protocol==='https:' || window.isSecureContext ? guestKey() : undefined}),signal:AbortSignal.timeout(12000)})
    value=await r.json()
  } catch { throw Error('Không kết nối được máy chủ.') }
  if(!r.ok) throw Object.assign(Error(value.error || 'Không thể thực hiện yêu cầu.'),{session:r.status===401})
  return value
}
const offline='Đăng nhập chỉ có ở bản online.'
const has=i=>!i.price || user.owned.includes(i.id)
const selected=i=>user.gear[i.slot]===i.id
const icons={
  original:'<path fill="#ff5976" d="M24 21Q3 3 5 26T24 29Q44 46 43 24T24 21Z"/><circle cx="24" cy="25" r="6" fill="#ffda3e"/>',
  crown:'<path fill="#ffc531" d="M8 36 4 13 15 21 24 6 33 21 44 13 40 36Z"/><path fill="#fc4061" d="m24 19 5 6-5 6-5-6Z"/><path d="M9 32H39"/>',
  mage:'<path fill="#5852c9" d="M9 34Q14 8 35 5Q29 15 40 34Z"/><ellipse cx="24" cy="35" rx="21" ry="6" fill="#896afa"/><path fill="#ffdc51" d="m25 13 2 5 6 1-5 4 1 5-5-3-5 3 1-5-4-4 6-1Z"/>',
  bunny:'<g fill="white"><ellipse cx="15" cy="23" rx="8" ry="18" transform="rotate(-12 15 23)"/><ellipse cx="33" cy="23" rx="8" ry="18" transform="rotate(12 33 23)"/></g><path stroke="#ff8aa5" stroke-width="6" d="M13 15 16 31M35 15 32 31"/>',
  plain:'<path fill="#e7763a" d="M9 10Q24 20 38 10L42 34Q23 45 6 34Z"/><circle cx="24" cy="28" r="6" fill="#ffd123"/>',
  wings:'<path fill="#eeffff" d="M5 8Q22 12 24 29 27 12 44 8 44 22 37 23L42 23Q39 34 32 34L34 37Q24 44 14 37L16 34Q9 34 6 23H11Q4 22 5 8Z"/><path stroke="#46b3cc" d="M13 21 21 32M35 21 27 32"/>',
  pack:'<ellipse cx="15" cy="13" rx="7" ry="8" fill="white"/><ellipse cx="33" cy="13" rx="7" ry="8" fill="white"/><rect x="8" y="15" width="32" height="26" rx="12" fill="#ffd643"/><path d="M9 30H39M15 23h1M32 23h1" stroke-width="4"/>',
  lotus:'<path fill="#55ca84" d="M3 32Q25 22 45 32 21 50 3 32Z"/><path fill="#ff87b5" d="M23 35Q6 34 6 14L17 19 24 5 31 19 42 14Q42 34 23 35Z"/><circle cx="24" cy="26" r="5" fill="#ffe481"/>'
}
function icon(i,team){
  if(i.slot==='coat')return '<img class="it" src="'+portrait(team,i.id)+'" alt="">'
  const path=icons[i.id] || (i.colors || ['#996745','#ffd579','#fff']).map((c,n)=>`<path stroke="${c}" stroke-width="4" d="M5 ${26+n*3} Q21 ${9+n*3} 40 ${11+n*3}"/>`).join('')+'<path fill="#fff5a6" d="m31 17 4 9 9 3-9 3-4 9-4-9-9-3 9-3Z"/>'
  return '<svg class="it" viewBox="0 0 48 48" aria-hidden="true">'+path+'</svg>'
}

export async function initAccount(onChange,toast){
  const auth=$('auth'), shop=$('shop')
  for(const d of [auth,shop]) d.querySelector('.x').onclick=()=>d.close()
  function show(u){
    user={...u,gear:{...starter().gear,...u.gear}} // kho cũ chưa có ngăn trang phục
    $('identity').textContent=u.guest ? connected && u.site!=='guest'?'Đăng nhập':'Khách' : u.name
    countTo($('funds'),u.coins);countTo($('coins'),u.coins)
    onChange(user)
  }
  if(location.protocol!=='file:' && !window.claude?.use){ // artifact không gọi được máy chủ
    try {
      const data=await api('me')
      if(data.user?.gear){connected=true; show(data.user)}
    }catch{ toast('Chưa kết nối được máy chủ.') }
  }
  if(!connected){
    let w
    try{w=JSON.parse(localStorage.getItem('md-wallet'))}catch{}
    show(w?.gear && Array.isArray(w.owned)?{...user,...w}:user)
  }
  let mode, saving=false
  function switchMode(m){
    mode=m
    for(const b of auth.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',b.dataset.mode===m)
    $('password').autocomplete=m==='login'?'current-password':'new-password'
    $('submitAuth').textContent=m==='login'?'Đăng nhập':'Đăng ký'
    $('authNote').textContent=!connected?offline:!user.guest?'':
      m==='login'?'Đăng ký trước để không mất kho đồ khách.':'Đăng ký giữ nguyên xu và đồ của khách.'
  }
  $('account').onclick=()=>{
    $('profile').textContent=user.name+' · '+user.coins+' xu'
    $('credentials').hidden=!connected || !user.guest
    $('asGuest').hidden=!user.guest
    $('logout').hidden=user.guest
    switchMode('login')
    if(user.site){
      $('credentials').hidden=$('logout').hidden=true
      const link=$('siteAccount')
      link.hidden=user.site==='guest'
      link.href=user.guest?'/signin-with-chatgpt?return_to=%2F':'/signout-with-chatgpt?return_to=%2F'
      link.textContent=user.guest?'Đăng nhập với ChatGPT':'Đăng xuất'
      $('authNote').textContent=user.guest && !link.hidden?'Kho đồ khách tách riêng với kho đăng nhập.':''
    }
    auth.showModal()
  }
  auth.onclose=()=>$('credentials').reset()
  $('asGuest').onclick=()=>auth.close()
  for(const b of auth.querySelectorAll('[data-mode]')) b.onclick=()=>switchMode(b.dataset.mode)
  async function submit(op){
    if(saving)return
    saving=true
    $('submitAuth').disabled=$('logout').disabled=true
    try{
      const data=await api(op,{name:$('userName').value,password:$('password').value})
      show(data.user);auth.close()
      toast(op==='logout'?'Đã đăng xuất':'Xin chào, '+user.name+'!')
    }catch(e){$('authNote').textContent=e.message}
    finally{saving=false;$('submitAuth').disabled=$('logout').disabled=false}
  }
  $('credentials').onsubmit=e=>{e.preventDefault();submit(mode)}
  $('logout').onclick=()=>submit('logout')
  let current, team=0, closet=false
  $('swatches').innerHTML=SEAT.map((s,i)=>`<button style="--c:${s.c}" aria-label="${s.n}" data-team="${i}"></button>`).join('')
  function render(){
    const i=current
    for(const b of shop.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed',b.dataset.tab===i.slot)
    for(const b of shop.querySelectorAll('[data-team]')) b.setAttribute('aria-pressed',+b.dataset.team===team)
    $('products').classList.toggle('looks',i.slot==='coat')
    $('products').innerHTML=items.filter(t=>t.slot===i.slot && (!closet || has(t))).map(t=>
      `<button data-id="${t.id}" aria-pressed="${i===t}">${icon(t,team)}<span>${t.name}<small>${selected(t)?'Đang dùng':has(t)?closet?'':'Đã có':t.price+' xu'}</small></span></button>`).join('')
    $('purchase').disabled=saving || selected(i) || (!has(i)&&user.coins<i.price)
    $('purchase').textContent=selected(i)?'Đang dùng':has(i)?'Trang bị':user.coins<i.price?'Thiếu '+(i.price-user.coins)+' xu':'Mua & trang bị · '+i.price+' xu'
    preview(team,{...user.gear,[i.slot]:i.id},i.slot)
  }
  // Tủ đồ là cửa hàng chỉ bày đồ đang có, thêm ngăn trang phục miễn phí.
  function open(slot){
    closet=slot==='coat'
    letter($('shopTitle'),closet?'Tủ đồ':'Cửa hàng')
    shop.querySelector('[data-tab=coat]').hidden=!closet
    current=items.find(i=>i.id===user.gear[slot])||items.find(i=>i.slot===slot)
    $('shopNote').textContent=''
    shop.showModal();render()
  }
  $('balance').onclick=$('bShop').onclick=()=>open('hat')
  $('bCloset').onclick=()=>open('coat')
  shop.onclick=e=>{
    const b=e.target.closest('[data-id],[data-tab],[data-team]')
    if(!b || saving)return
    if(b.dataset.team) team=+b.dataset.team
    else current=items.find(i=>i.id===(b.dataset.id||user.gear[b.dataset.tab]))
    $('shopNote').textContent=''
    render()
    if(b.dataset.id && !e.detail) $('products').querySelector('[aria-pressed=true]').focus()
  }
  $('purchase').onclick=async()=>{
    if(saving)return
    saving=true;$('purchase').disabled=true
    const i=current
    try{
      if(connected) show((await api(has(i)?'equip':'buy',{id:i.id})).user)
      else {
        const w=structuredClone(user)
        const err=outfit(w,i.id,true)
        if(err)throw Error(err)
        localStorage.setItem('md-wallet',JSON.stringify(w));show(w)
      }
      sfx('item')
      $('shopNote').textContent=''
    }catch(e){$('shopNote').textContent=e.message}
    finally{saving=false;if(shop.open)render()}
  }
  return async reward=>{
    if(connected) show((await api('me')).user)
    else if(reward){
      show({...user,coins:user.coins+reward})
      try{localStorage.setItem('md-wallet',JSON.stringify(user))}catch{}
    }
  }
}
