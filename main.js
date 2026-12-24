// Điều phối: màn hình, lượt chơi, máy, phòng online và giao diện trong trận.
import {maps,mapFor} from './catalog.js'
import {api,user,connected,initAccount} from './account.js'
import * as R from './rules.js'
import * as W from './world.js'
import * as S from './sound.js'
import { rollControls } from './shake.js'
import { avatar } from './faces.js'
import { accent } from './manga.js'
import { team, light } from './paint.js'
import { intro } from './intro.js'
import { lettering, letter, countTo } from './lettering.js'
const { SEAT, ITEMS, TURN } = R
{
const $ = id => document.getElementById(id)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 16)
const EMO = ['Hay quá!', 'Ối dồi ôi', 'Nhanh lên nào', 'Xin lỗi nha', 'Hí hí', 'Ván hay!']

// ---------- hình vẽ ----------
const I = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  snd: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  unfull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>'
}
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`
const IT = {
  banana: '<path d="M9 12c1 15 12 26 29 24 3 0 3-3 0-4-13-1-21-9-23-21-1-3-6-3-6 1z" fill="#ffe14d"/><path d="M38 33l4 2M9 12l-1-4"/>',
  rocket: '<path d="M19 32c0 6 2 9 5 12 3-3 5-6 5-12z" fill="#ffa21a"/><path d="M17 26l-7 8 8-1zM31 26l7 8-8-1z" fill="#ff4f79"/><path d="M24 4c8 6 11 17 7 28H17C13 21 16 10 24 4z" fill="#fff"/><circle cx="24" cy="18" r="4.5" fill="#6fd3ef"/>',
  bubble: '<circle cx="24" cy="24" r="17" fill="#bff1ff"/><path d="M15 20a10 10 0 0 1 8-8" stroke="#fff" stroke-width="4"/>',
  hammer: '<path d="M22 20l11 21" stroke-width="8"/><path d="M22 20l11 21" stroke="#ffd23f" stroke-width="3.5"/><rect x="6" y="9" width="30" height="15" rx="7" fill="#ff6fae" transform="rotate(-28 21 16)"/>',
  ice: '<path d="M24 5v38M8 14l32 20M40 14L8 34" stroke-width="7"/><path d="M24 5v38M8 14l32 20M40 14L8 34" stroke="#8fe3ff" stroke-width="3.5"/><circle cx="24" cy="24" r="5" fill="#fff"/>',
  dice2: '<rect x="4" y="15" width="21" height="21" rx="5" fill="#fff" transform="rotate(-12 14 25)"/><rect x="23" y="7" width="21" height="21" rx="5" fill="#fff" transform="rotate(10 33 17)"/><circle cx="14" cy="25" r="3.4" fill="#ff3b5c" stroke="none"/><g fill="#2d1f45" stroke="none"><circle cx="28" cy="12" r="2.3"/><circle cx="33" cy="17.5" r="2.3"/><circle cx="38" cy="23" r="2.3"/></g>',
  rainbow: '<path d="M7 33l17-13 17 13" stroke-width="9"/><path d="M7 33l17-13 17 13" stroke="#ff4f79" stroke-width="4"/><path d="M7 21l17-13 17 13" stroke-width="9"/><path d="M7 21l17-13 17 13" stroke="#35c46a" stroke-width="4"/>',
  shroom: '<rect x="18" y="24" width="12" height="17" rx="5" fill="#fff6e8"/><path d="M5 26C5 12 14 6 24 6s19 6 19 20z" fill="#ff4f6a"/><circle cx="15" cy="17" r="3.5" fill="#fff" stroke="none"/><circle cx="28" cy="12" r="3" fill="#fff" stroke="none"/><circle cx="34" cy="20" r="2.6" fill="#fff" stroke="none"/>',
  box: '<rect x="7" y="9" width="34" height="32" rx="6" fill="#ff6fae"/><path d="M19 20a5 5 0 1 1 7 4c-2 1-2 2-2 4" stroke="#fff" stroke-width="4"/><circle cx="24" cy="34" r="2.4" fill="#fff" stroke="none"/>'
}
const itSvg = (c, cls = 'it') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${IT[c]}</svg>`
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] }
const dieSvg = v => `<svg class="dsv" viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="22" fill="#fffaf0" stroke="#2d1f45" stroke-width="6"/>${PIPS[v].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${v === 1 ? 15 : 9}" fill="${v === 1 || v === 4 ? '#ff3b5c' : '#2d1f45'}"/>`).join('')}</svg>`
const crown = '<svg class="crown" viewBox="0 0 100 60" aria-hidden="true"><path d="M8 52L4 12l26 20L50 4l20 28 26-20-4 40z" fill="#ffd23f" stroke="#2d1f45" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="36" r="6" fill="#ff4f79" stroke="#2d1f45" stroke-width="3"/></svg>'

// Vành răng cưa quanh chân dung, cùng hoa văn với sân ngựa trên bàn.
const teeth = Array.from({ length: 44 }, (_, i) => { const a = i * Math.PI / 22, d = i % 2 ? 37 : 45; return (50 + d * Math.sin(a)).toFixed(1) + ' ' + (50 - d * Math.cos(a)).toFixed(1) }).join('L')
const ring = `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48"/><path d="M${teeth}Z"/><circle cx="50" cy="50" r="37"/></svg>`
const shoe = home => `<svg class="shoe${home ? ' d' : ''}" viewBox="0 0 24 24" aria-hidden="true">${'<path d="M7 5C2.5 11 5 19.5 12 19.5S21.5 11 17 5"/>'.repeat(2)}</svg>`

// ---------- trạng thái ----------
let G=null,role=null,screen='home',myPeer=null,net=null,tmr=0,lastWait=0,pending=false
let animSeat = null, curId = null, seenK = 0, lastTs = -1, turnT = 0, Q2 = [], playing = false, lobbyKey = ''
let myName = ''
try { myName = clean(localStorage.getItem('md-name')) } catch {}
if (!myName) myName = 'Bạn nhỏ'
$('name').value = myName
const isMine = s => { const P = G?.P?.[s]; return !!P && !P.b && (role === 'solo' ? P.id === 'me' : P.id === myPeer) }
function ctrlOf(s) { const P = G?.P?.[s]; if (!P) return null; if (R.auto(P) || role === 'demo') return 'bot'; return isMine(s) ? 'me' : 'human' }
const mySeat = () => [0, 1, 2, 3].find(isMine) ?? -1
const busy = () => playing || Q2.length > 0
const nm = s => G?.P?.[s]?.n || SEAT[s].n
const online = () => role === 'host' || role === 'guest'
const canMove = (s, h) => G?.s === 'play' && G.ph === 'move' && G.tu === s && ctrlOf(s) === 'me' && G.lg.includes(h) && !busy() && !pending
let rollPose
const attachRoll = rollControls({
  toast, refresh: () => { if (screen === 'game') hud() },
  canRoll: () => screen === 'game' && G?.s === 'play' && G.ph === 'roll' && ctrlOf(G.tu) === 'me'
    && !busy() && !pending && !document.hidden && $('menu').hidden && $('help').hidden
    && $('info').hidden && $('emo').hidden && !document.querySelector('dialog[open]'),
  shake: W.shakeDice, cancel: W.hideDice, clack: () => S.sfx('rattle'),
  roll: () => {
    rollPose = W.releaseDice()
    send('roll')
  }
})

function toast(m) {
  if (!m) return
  const d = document.createElement('div'); d.textContent = m; $('toast').append(d)
  while ($('toast').children.length > 2) $('toast').firstChild.remove()
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400) }, 2200)
}
function banner(text, s) {
  const b = $('banner'); b.style.setProperty('--c', SEAT[s].c)
  b.innerHTML = `<i class="ribbon"></i>${avatar(s, 'happy')}<b class="lt cream">${lettering(text)}</b>`
  b.classList.remove('go'); void b.offsetWidth; b.classList.add('go')
}
const setTag = () => { $('roomTag').textContent = G?.code ? 'Phòng ' + G.code.toUpperCase() : '' }
function margins() {
  if (screen === 'home') W.setMargins(matchMedia('(min-width:560px) and (min-aspect-ratio:1.12)').matches
    ? { t: 65, b: 82, l: innerWidth * .39, r: 24 }
    : { t: $('logo').getBoundingClientRect().bottom + 4, b: innerHeight - $('tour').getBoundingClientRect().top + 6, l: 8, r: 8 })
  else if (screen !== 'game') W.setMargins({ t: 20, b: 20, l: 0, r: 0 })
  else if (innerWidth >= 560 && innerHeight <= 530) W.setMargins({ t: 48, b: 105, l: 10, r: 10 })
  else if (innerWidth <= 640) W.setMargins({ t: 139, b: 225, l: 6, r: 6 })
  else W.setMargins({ t: innerWidth < innerHeight * 1.14 ? 176 : 70, b: 162, l: 20, r: 20 })
}
function show(w) {
  attachRoll(null)
  rollPose = null
  screen = w; document.body.dataset.screen = w
  $('comic').replaceChildren(); $('toast').replaceChildren()
  $('pops').replaceChildren(); $('fly').replaceChildren(); $('banner').classList.remove('go')
  $('home').hidden = w !== 'home'; $('lobby').hidden = w !== 'lobby'; $('hud').hidden = w !== 'game'
  $('bEmo').hidden = !net; $('emo').hidden = true; $('bLeave').hidden = w === 'home'
  $('end').hidden = true; $('quit').close(); $('bResume').hidden = !saved()
  closeMenu(); clearInfo(); $('online').hidden = true; $('log').textContent = ''; $('plist').replaceChildren(); $('act').replaceChildren(); $('turn').replaceChildren()
  W.setBadges([]); W.setMovable(null); W.showPath(); W.setQuiet(role === 'demo')
  if (w !== 'lobby') lobbyKey = ''
  margins(); W.setView(w === 'game' ? 'game' : 'home', Math.max(0, mySeat()))
  setTag()
}

// ---------- phát lại sự kiện ----------
function view(g) {
  if (!g) return
  pending = false
  W.setMap(g.map)
  if (g.s === 'lobby') { if (screen !== 'lobby') show('lobby'); curId = 0; W.hideDice(); renderLobby(g); return }
  if (g.id !== curId) {
    curId = g.id; lobbyKey = ''
    const fresh = !g.E.length || g.E[0].k === 1
    Q2.length = 0; W.buildHorses(g, fresh); seenK = fresh ? 0 : g.ek; W.syncProps(g); W.hideDice(); lastTs = -1
    if (role !== 'demo') { show('game'); W.setView('game', mySeat() >= 0 ? mySeat() : g.tu) }
  }
  for (const e of g.E) if (e.k > seenK) Q2.push(e)
  seenK = Math.max(seenK, g.ek)
  if (g.ts !== lastTs) {
    lastTs = g.ts; turnT = performance.now()
    if (g.s === 'play' && role !== 'demo' && ctrlOf(g.tu) === 'me') {
      const s = g.tu, ts = g.ts, solo1 = G.P.filter((p, i) => p && isMine(i)).length === 1
      const call = () => {
        if (G !== g || g.ts !== ts || g.ph !== 'roll' || g.cu || screen !== 'game') return
        if (busy()) { setTimeout(call, 80); return }
        if (!$('log').textContent) banner(solo1 ? 'Lượt của bạn!' : 'Lượt của ' + nm(s) + '!', s)
        S.sfx('turn')
      }
      setTimeout(call, lastWait)
    }
  }
  setTag(); drain(); hud()
}
async function drain() {
  if (playing) return
  playing = true; hud()
  while (Q2.length) { const e = Q2.shift(); try { await play(e) } catch (err) { console.error(err) } }
  const last = animSeat
  playing = false; animSeat = null
  if (!G || G.s === 'lobby') return
  // Lời kể về đối thủ mà nằm lại trên nút Đổ thì đọc như đang nhắc mình.
  if (G.s === 'play' && last !== G.tu && ctrlOf(G.tu) === 'me') $('log').textContent = ''
  W.settle(G); hud()
  if (G.s === 'end') {
    if (role === 'demo') { const g = G; setTimeout(() => { if (role === 'demo' && G === g) startDemo() }, 2500) }
    else setTimeout(showEnd, 600)
  }
}
function logLine(e) {
  const n = nm(e.s)
  if (e.t === 'rl') return `${n} đổ được ${e.d.join(' và ')}${e.x2 ? ' (×2 bước)' : ''}`
  if (e.t === 'mv') return (e.kk.length ? `${n} đá bay ngựa ${[...new Set(e.kk.map(k => nm(k[0])))].join(', ')}!` : e.f === -1 ? `${n} xuất chuồng` : e.g ? `${n} đưa một ngựa về đích!` : `${n} đi ${e.p.length} bước`) + (e.b != null ? ' · trượt cầu vồng' : '') + (e.sl ? ' · giẫm vỏ chuối' : '')
  if (e.t === 'it') return `${n} dùng ${ITEMS[e.c].n}` + (e.c === 'ice' ? ' lên ' + nm(e.o) : e.c === 'hammer' ? ' cốc ngựa ' + nm(e.o[0]) : '')
  if (e.t === 'no') return e.reason === 'start' ? '' : `${n}${e.die ? ' đổ được ' + e.die + ' ·' : ''} ${reasonText(e)}`
  if (e.t === 'fz') return `${n} bị đóng băng, mất lượt`
  if (e.t === 's3') return `${n} đổ ba lần 6, mất lượt`
  if (e.t === 'win') return `${n} thắng rồi!`
  return ''
}
function reasonText(e) {
  const who = e.by ? SEAT[e.by[0]].n + ' số ' + (e.by[1] + 1) : ''
  switch (e.reason) {
    case 'block': return who + ' chặn đường'
    case 'own': return 'Ô đã có ngựa nhà'
    case 'safe': return who + ' được bảo vệ'
    case 'gate': return 'Còn ' + e.need + ' ô tới cửa chuồng'
    case 'rank': return 'Cần đổ ' + e.need + ' để lên bậc'
    case 'over': return 'Còn ' + e.need + ' ô tới đích'
    case 'start': return 'Cần ' + (G.opts?.sixOnly ? '6' : '1 hoặc 6') + ' để xuất chuồng'
    case 'done': return 'Ngựa đã về đích'
    default: return 'Không có nước đi'
  }
}
async function play(e) {
  const id = curId
  animSeat = e.s
  if (role !== 'demo') {
    $('banner').classList.remove('go')
    $('act').replaceChildren()
    hud()
    $('log').textContent = e.t === 'rl' ? '' : logLine(e)
    $('log').style.setProperty('--c', SEAT[e.s].c)
    if (e.t === 'rl') {
      $('act').innerHTML = `<div class="rolling">${e.d.map((_, i) => dieSvg(i ? 3 : 5)).join('')}</div>`
    }
    if (e.t === 'no' && e.die) {
      $('act').innerHTML = `<div class="wait">${dieSvg(e.die)}${e.die === 6 ? 'Đổ thêm lượt' : 'Chuyển lượt'}</div>`
    }
    if (e.t === 'mv') {
      $('act').innerHTML = `<div class="steps" style="--c:${SEAT[e.s].c}">${avatar(e.s)}<b></b><div>${e.p.map((_, i) => `<i class="${i >= e.b ? 'extra' : ''}"></i>`).join('')}</div></div>`
      countSteps(0, e.p.length)
    }
  }
  const pose = e.t === 'rl' && isMine(e.s) && e.d.length === rollPose?.length ? rollPose : null
  rollPose = null
  await W.playEvent(e, G, pose)
  if (curId !== id) return
  if (role !== 'demo' && e.t === 'rl') $('log').textContent = logLine(e)
  if (role !== 'demo' && e.t === 'mv' && e.bn && G?.s === 'play') toast(nm(e.s) + ' được đổ thêm!')
}

// ---------- giao diện trong trận ----------
function countSteps(n, total) {
  const bar = $('act').querySelector('.steps')
  if (!bar) return
  bar.querySelector('b').textContent = n + '/' + total
  bar.querySelectorAll('i').forEach((el, i) => el.classList.toggle('done', i < n))
}
W.onStep(countSteps)
W.onAccent((kind, s, pt, other) => {
  if (screen !== 'game') return
  const icon = kind === 'home' ? crown : kind === 'kick' ? `<strong class="lt">${lettering('ĐÁ BAY!')}</strong>` : itSvg(kind)
  const opponent = kind === 'kick' && other != null ? `<div class="victim">${avatar(other,'hit')}</div>` : ''
  accent(kind, pt, SEAT[s].c, avatar(s, kind), opponent + icon)
})
let preview = -1
function previewHorse(h) {
  const s = G?.tu
  if (!canMove(s, h) || h === preview) return
  const mv = R.previewFor(G, s, h)
  if (!mv) return
  preview = h
  W.showPath(s, h, mv)
  for (const el of document.querySelectorAll('#badges button, [data-preview]')) {
    const active = +(el.dataset.h ?? el.dataset.preview) === h
    el.classList.toggle('chosen', active)
    if (el.hasAttribute('data-preview')) el.setAttribute('aria-pressed', active)
  }
  const start = G.x[s][h] < 0, tile = R.tileOf(s, mv.to)
  const steps = start ? 'Xuất chuồng' : G.opts?.stack && mv.to > 47 ? 'Lên bậc ' + (mv.to - 47) : `Đi ${mv.b ?? mv.path.length} ô`
  if ($('mult')) $('mult').hidden = start || (G.opts?.stack && G.x[s][h] >= 47)
  const hints = []
  if (mv.firstKick) hints.push('Đá ngựa')
  if (mv.b != null) hints.push('Cầu vồng +' + (mv.path.length - mv.b))
  if (mv.kick) hints.push('Đá ngựa')
  else if (mv.slip) hints.push('Trượt vỏ chuối')
  else if (mv.to === R.GOAL || G.opts?.stack && mv.to === 53 - R.home(G, s)) hints.push('Về đích!')
  else if (G.opts?.stack && mv.to === 47) hints.push('Tới cửa chuồng')
  else if (G.m && G.box.includes(tile)) hints.push(G.it[s].length < R.MAXI ? 'Nhận quà' : 'Túi đầy')
  else if (G.m && R.isSafe(G,tile)) hints.push('Ô an toàn')
  else if (mv.to > 47) hints.push('Lên bậc ' + (mv.to - 47))
  $('goMove').textContent = steps
  const forced = G.lg.length === 1
  if (!hints.length && forced) {
    const other = G.x[s].findIndex((_, i) => i !== h && R.inspectMove(G, s, i, G.dv).by)
    if (other >= 0) hints.push('Ngựa ' + (other + 1) + ' bị chặn')
  }
  $('log').textContent = forced || hints.length ? ['Ngựa ' + (h + 1) + (forced ? ' tự đi' : ''), ...hints].join(' · ') : ''
}
function marks() {
  const g = G, my = g?.s === 'play' && g.ph === 'move' && ctrlOf(g.tu) === 'me' && !busy() && !pending && screen === 'game'
  W.setMovable(my ? g.lg.map(h => [g.tu, h]) : null)
  W.setBadges(my && g.lg.length > 1 ? g.lg.map(h => [g.tu, h, h + 1, R.previewFor(g, g.tu, h).to]) : [])
  if (!my) { preview = -1; if (animSeat == null) W.showPath() }
}
function chip(g, i, on) {
  const p = g.P[i], hm = R.home(g, i), tag = R.auto(p) ? 'Máy' : isMine(i) ? 'Bạn' : ''
  const st = (g.sh[i] ? itSvg('bubble') : '') + (g.fz === i ? itSvg('ice') : '')
  return `<li class="chip${on ? ' on' : ''}" data-seat="${i}" style="--c:${SEAT[i].c};--deep:${team[i]};--light:${light[i]}">
<span class="face">${ring}${avatar(i,W.teamPose(i))}${tag ? `<small>${tag}</small>` : ''}${st ? `<span class="st">${st}</span>` : ''}</span>
<b>${esc(p.n)}</b>
<div class="own"><span class="pips" role="img" aria-label="${hm}/${g.H} về đích">${shoe(1).repeat(hm)}${shoe(0).repeat(g.H - hm)}</span>${g.m ? `<span class="bag">${Array.from({ length: R.MAXI }, (_, k) => `<i>${g.it[i][k] ? itSvg(g.it[i][k]) : ''}</i>`).join('')}</span>` : ''}</div>
${on && online() && ctrlOf(i) !== 'bot' ? '<i class="timer"></i>' : ''}</li>`
}
// Giữ thẻ cũ, chỉ vá phần đổi, để chuyển động CSS liền mạch và khỏi giải mã lại chân dung.
function setChips(html) {
  const box = document.createElement('ol'); box.innerHTML = html
  const now = [...box.children], old = [...$('plist').children]
  if (now.length !== old.length || now.some((n, i) => n.dataset.seat !== old[i].dataset.seat)) { $('plist').replaceChildren(...now); return }
  now.forEach((n, i) => { old[i].classList.toggle('on', n.classList.contains('on')); if (old[i].innerHTML !== n.innerHTML) old[i].innerHTML = n.innerHTML })
}
function hud() {
  marks()
  const g = G
  if (!g || g.s === 'lobby' || role === 'demo' || screen !== 'game') return
  const live = g.s === 'play', s = busy() && animSeat != null ? animSeat : g.tu, mine = live && ctrlOf(s) === 'me', ready = mine && !busy() && !pending
  W.setActive(live ? s : -1)
  const away = live && ctrlOf(mySeat()) === 'bot'
  $('bAwake').hidden = !away; $('act').hidden = away
  setChips(g.P.map((p, i) => p ? chip(g, i, live && i === s) : '').join(''))
  arrange(true)
  const turn = live ? `<b>Vòng ${g.rd}</b><span style="--c:${SEAT[s].c}">${esc(mine && g.P.filter((p, i) => p && isMine(i)).length === 1 ? 'Lượt của bạn' : nm(s))}</span>` : ''
  if ($('turn').dataset.t !== turn || !$('turn').firstChild) { $('turn').dataset.t = turn; $('turn').innerHTML = turn }
  let h = ''
  if (live && !busy() && !pending) {
    if (!mine) h = `<div class="wait" style="--c:${SEAT[s].c}">${g.ph === 'move' ? dieSvg(g.dv) : avatar(s)}<span>${esc(nm(s))} đang ${g.ph === 'move' ? 'chọn ngựa' : g.ph === 'pick' ? 'chọn xúc xắc' : 'lắc xúc xắc'}…</span></div>`
    else if (g.ph === 'roll') {
      const bag = g.m ? `<div class="items">${[0, 1].map(i => { const c = g.it[s][i]; return c ? `<button class="item" data-item="${i}" aria-label="${ITEMS[c].n}" data-ok="${R.canUse(g, s, c)}">${itSvg(c)}</button>` : '<span class="item empty"></span>' }).join('')}</div>` : ''
      h = `${bag}<button class="roll" id="bRoll" style="--c:${SEAT[s].c}">${dieSvg(g.dd ? 2 : 5)}<b>${g.dd ? 'Đổ đôi!' : g.x2 ? 'Đổ ×2!' : 'Đổ!'}</b></button>`
    } else if (g.ph === 'pick') h = `<div class="pick"><span>Chọn một viên</span>${g.d.map((v, i) => {
      const count = R.legal(g, s, v).length
      const tip = v === 6 && g.six >= 2 ? 'Mất lượt' : count ? count + ' ngựa' : 'Bị kẹt'
      return `<button class="die" data-pick="${i}" aria-label="Chọn ${v}, ${tip}">${dieSvg(v)}<small>${tip}</small></button>`
    }).join('')}</div>`
    else if (g.ph === 'move') {
      const opts = g.lg.length > 1 ? g.lg.map(i => `<button data-preview="${i}" aria-label="Xem đường ngựa ${i + 1}">${i + 1}</button>`).join('') : ''
      h = `<div class="route" style="--c:${SEAT[s].c}">${dieSvg(g.dv)}${g.x2 ? '<b id="mult">×2</b>' : ''}${opts}<button id="goMove" class="candy"></button></div>`
    }
  }
  if (!busy() || animSeat == null) {
    $('act').innerHTML = h
    if (ready) rollPose = null
    attachRoll($('bRoll'), g)
  }
  $('act').dataset.ready = ready
  if (ready && g.ph === 'move') {
    const h = g.lg.includes(preview) ? preview : g.lg[0]
    preview = -1
    previewHorse(h)
  }
}
const CORN = { tl: -2.356, tr: -.785, br: .785, bl: 2.356 }, CS = ['tl', 'tr', 'br', 'bl']
let lastArr = 0
function arrange(force) {
  const now = performance.now()
  if (screen !== 'game' || (!force && now - lastArr < 250)) return
  lastArr = now
  const cx = innerWidth / 2, cy = innerHeight / 2
  const ang = [0, 1, 2, 3].map(s => { const p = W.seatScreen(s); return Math.atan2(p.y - cy, p.x - cx) })
  const order = [0, 1, 2, 3].sort((a, b) => ang[a] - ang[b])
  let best = 0, bs = 1e9
  for (let r = 0; r < 4; r++) { let d = 0; order.forEach((s, i) => { let x = Math.abs(ang[s] - CORN[CS[(i + r) % 4]]); if (x > Math.PI) x = 2 * Math.PI - x; d += x }); if (d < bs) { bs = d; best = r } }
  order.forEach((s, i) => { const el = document.querySelector(`.chip[data-seat="${s}"]`); if (el) el.dataset.corner = CS[(i + best) % 4] })
}
// Chân dung phóng to biểu cảm ngay cả khi bàn cờ thu nhỏ trên điện thoại.
const chipFaces = []
W.onFrame(zoom => {
  document.body.classList.toggle('closeup-active', zoom > .22)
  if (screen === 'game') for (let s=0; s<4; s++) {
    const pose = W.teamPose(s)
    if (chipFaces[s] === pose) continue
    chipFaces[s] = pose
    const img = document.querySelector(`.chip[data-seat="${s}"] .av`)
    if (img) img.outerHTML = avatar(s,pose)
  }
  arrange(false)
  const t = document.querySelector('.chip.on .timer')
  if (t && G) t.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - (performance.now() - turnT - lastWait) / TURN / 1000))})`
})
W.onItemFly((s, c, pt) => {
  if (screen !== 'game' || role === 'demo') return
  const chipEl = document.querySelector(`.chip[data-seat="${s}"]`); if (!chipEl) return
  const r = chipEl.getBoundingClientRect(), el = document.createElement('div')
  el.className = 'flyer'; el.innerHTML = itSvg(c); el.style.left = pt.x + 'px'; el.style.top = pt.y + 'px'
  $('fly').append(el)
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translate(${r.left + r.width / 2 - pt.x}px,${r.top + r.height / 2 - pt.y}px) scale(.45)` }))
  setTimeout(() => {
    if (!el.isConnected) return
    el.remove(); S.sfx('item')
    const dest = document.querySelector(`.chip[data-seat="${s}"]`)
    if (dest) { dest.classList.remove('got'); void dest.offsetWidth; dest.classList.add('got') }
  }, 760)
})
function clearInfo() { $('info').hidden = true; $('info').replaceChildren(); delete $('info').dataset.k }
function inspect(k, title, desc, action) {
  if ($('info').dataset.k === k) { clearInfo(); return }
  $('info').dataset.k = k
  $('info').innerHTML = `<button class="ic x" aria-label="Đóng">${ic('x')}</button>${title}<p>${esc(desc)}</p>${action}`
  $('info').hidden = false
}
function showEnd() {
  const g = G; if (!g || g.s !== 'end') return
  const order = R.seated(g).sort((a, b) => (b === g.w) - (a === g.w) || R.home(g, b) - R.home(g, a) || R.progress(g, b) - R.progress(g, a))
  $('victor').innerHTML = `<span>${crown}${avatar(g.w,'happy')}</span>`; $('victor').style.setProperty('--c', SEAT[g.w].c)
  $('endT').style.setProperty('--c', SEAT[g.w].c)
  $('endT').innerHTML = `<span class="who"><i class="ribbon"></i><b class="lt cream">${lettering(nm(g.w))}</b></span><b class="lt">${lettering('Thắng rồi!')}</b>`
  $('rank').innerHTML = order.map((i, k) => `<li style="--c:${SEAT[i].c};--k:${k}"><b>${k + 1}</b>${avatar(i)}<span>${esc(nm(i))}</span><small>${R.home(g, i)}/${g.H} về đích</small></li>`).join('')
  const reward=online()?g.rewards?.[myPeer]:!connected && mySeat()>=0 ? isMine(g.w)?120:60 : 0
  $('reward').innerHTML = reward ? '<i class="coin"></i><span>+0</span>' + Array.from({ length: 9 }, (_, k) => `<i class="coin spill" style="--k:${k * 5 % 9};--x:${(k - 4) * 26}px;--y:${-40 - k * 37 % 50}px"></i>`).join('') : ''
  if (reward) setTimeout(() => { const n = $('reward').querySelector('span'); if (n && G === g) { countTo(n, reward, '+'); S.sfx('item') } }, 1450)
  if(paidGame!==g.id){paidGame=g.id;refreshWallet?.(reward).catch(()=>toast('Chưa cập nhật được số dư.'))}
  const host = role !== 'guest'; $('bAgain').hidden = !host; $('endWait').hidden = host; $('end').hidden = false
}

// ---------- phòng chờ ----------
const settings = [
  ['m', 'Chế độ', [[1, 'Vui nhộn'], [0, 'Cổ điển']]],
  ['H', 'Mỗi đội', [[2, '2 ngựa'], [4, '4 ngựa']]],
  ['block', 'Trên đường', [[1, 'Chặn quân'], [0, 'Nhảy qua']]],
  ['sixOnly', 'Xuất chuồng', [[0, '1 hoặc 6'], [1, 'Chỉ 6']]],
  ['stack', 'Về đích', [[0, 'Lên sao'], [1, 'Xếp chuồng']]],
  ['fast', 'Tốc độ', [[0, 'Thường'], [1, 'Nhanh']]]
]
$('opts').innerHTML = settings.map(([key, title, values]) =>
  `<div class="setting" role="group" aria-label="${title}"><span>${title}</span>${values.map(([val, label]) =>
    `<button data-setting="${key}" value="${val}">${label}</button>`).join('')}</div>`).join('')
function preferences() {
  let saved
  try { saved = JSON.parse(localStorage.getItem('md3-rules')) } catch {}
  return { map:mapFor(saved?.map).id, m: saved?.m === 0 ? 0 : 1, H: saved?.H === 4 ? 4 : 2, opts: R.options(saved?.opts ?? {}) }
}
function rulesFor(g) {
  const opts = g.opts || {}
  const start = 'Đổ ' + (opts.sixOnly ? '6' : '1 hoặc 6') + ' để xuất chuồng. Đổ 6 được thêm lượt.'
  const block = opts.block ? 'Cả ngựa nhà lẫn ngựa địch đều cản đường.' : 'Được nhảy qua ngựa khác.'
  const goal = opts.stack ? 'Xếp đủ các bậc ' + (g.H === 4 ? '6, 5, 4, 3' : '6, 5') + ' để thắng.' : 'Đi vừa đủ bước lên sao với tất cả ngựa để thắng.'
  return { start, block, goal }
}
function renderRules(g, host) {
  for (const btn of $('opts').querySelectorAll('button')) {
    const key = btn.dataset.setting
    btn.disabled = !host
    btn.setAttribute('aria-pressed', +(btn.value) === (g[key] ?? g.opts?.[key] ?? 0))
  }
}
$('opts').onclick = e => {
  const btn = e.target.closest('button[data-setting]')
  if (!btn || btn.disabled || G?.s !== 'lobby' || role === 'guest') return
  const key = btn.dataset.setting
  if (online()) return command('setting',+btn.value,key)
  if (key === 'm' || key === 'H') G[key] = +btn.value
  else {
    G.opts ??= R.options()
    G.opts[key] = +btn.value
  }
  S.sfx('click'); publish()
}
function lobbyHorses(g) {
  const k = JSON.stringify(g.P) + g.H
  if (k === lobbyKey) return
  lobbyKey = k; W.buildHorses({ P: g.P, H: g.H, x: g.P.map(p => p ? Array(g.H).fill(-1) : []) }, true); W.syncProps(null)
}
function renderLobby(g) {
  const solo = role === 'solo', host = role === 'host' || solo
  letter($('lbTitle'), solo ? 'Cài đặt ván chơi' : 'Phòng ' + g.code.toUpperCase())
  $('lbShare').hidden = solo
  $('seats').innerHTML = g.P.map((p, s) => {
    let ctl
    if (solo) { const k = p ? (p.b ? 'bot' : 'human') : 'empty'; ctl = `<select data-s="${s}" aria-label="Ai chơi đội ${SEAT[s].n}">${[['human', 'Người chơi'], ['bot', 'Máy'], ['empty', 'Bỏ trống']].map(([v, n]) => `<option value="${v}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select>` }
    else if (!p) ctl = `<button class="candy small" data-op="${host ? 'bot' : 'sit'}" data-s="${s}">${host ? 'Thêm máy' : 'Ngồi đây'}</button>`
    else if (host && p.id !== myPeer) ctl = `<button class="candy small white" data-op="kick" data-s="${s}">${p.b ? 'Bỏ máy' : 'Mời ra'}</button>`
    else ctl = `<span class="tag">${isMine(s) ? 'Bạn' : p.b ? 'Máy' : 'Người chơi'}</span>`
    const name = solo && p && !p.b ? `<input data-name="${s}" maxlength="16" value="${esc(p.n)}" aria-label="Tên người chơi đội ${SEAT[s].n}">` : p?.b ? '' : `<b>${p ? esc(p.n) : 'Ghế trống'}</b>`
    const take = host && mySeat() >= 0 && !isMine(s) && (!p || p.b) ? `<button class="take" data-op="choose" data-s="${s}">Chọn đội này</button>` : ''
    return `<article class="seat${p ? '' : ' empty'}${isMine(s) ? ' me' : ''}" style="--c:${SEAT[s].c}">${avatar(s)}<em>${SEAT[s].n}</em>${ctl}${name}${take}</article>`
  }).join('')
  for(const b of $('maps').children){
    b.setAttribute('aria-pressed',b.dataset.map===g.map);b.disabled=!host
  }
  renderRules(g, host)
  const n = R.seated(g).length
  $('bStart').hidden = !host; $('bStart').disabled = n < 2
  $('lbWait').textContent = !host ? 'Đợi chủ phòng bắt đầu' : n < 2 ? 'Cần ít nhất 2 đội' : solo ? '' : net.hidden ? 'Phòng riêng' : 'Phòng công khai'
  lobbyHorses(g)
}
function setSeat(s, kind) {
  if (role !== 'solo' || G?.s !== 'lobby') return
  G.P[s] = kind === 'bot' ? { id: 'bot', n: SEAT[s].n, b: 1 } : kind === 'human' ? { id: 'me', gear:mySeat()<0?user.gear:undefined, n: mySeat() < 0 ? myName : 'Người chơi ' + (s + 1) } : null
  publish()
}

// Điều phối ván tại máy
function publish() { G.v++;keep();view(G);schedule() }
// Ván trên máy này được ghi lại sau mỗi nước, hết ván thì xóa.
function keep() {
  if (role !== 'solo' || G.s === 'lobby') return
  try { if (G.s === 'play') localStorage.setItem('md3-game', JSON.stringify(G)); else localStorage.removeItem('md3-game') } catch {}
}
function saved() {
  try { const g = JSON.parse(localStorage.getItem('md3-game')); return g?.s === 'play' && g.P && g.it ? g : null } catch { return null }
}
function resume(g) { stopDemo(); role = 'solo'; G = g; curId = null; lastWait = 0; view(G); schedule() }
function run(a) { if (!G) return; const k0 = G.ek; if (!R.act(G, a)) return; lastWait = G.E.filter(e => e.k > k0).reduce((t, e) => t + W.animTime(e), 0) * W.pace(G); publish() }
function schedule() {
  clearTimeout(tmr)
  if (!G || G.s !== 'play' || online() || !role) return
  const c = ctrlOf(G.tu), w = lastWait
  const forced = G.ph === 'move' && G.lg.length === 1
  if (c === 'bot' || forced) {
    const auto = () => {
      if (busy()) { tmr = setTimeout(auto, 80); return }
      run(forced ? { t: 'move', i: G.lg[0] } : R.bot(G))
    }
    const botDelay = role === 'demo' ? 300 : G.opts?.fast ? 200 : G.ph === 'roll' ? 650 : 500
    const delay = c === 'bot' ? botDelay : G.opts?.fast ? 520 : 900
    tmr = setTimeout(auto, w + delay)
  }
}
function send(t,i){
  if(busy()||pending||!G||ctrlOf(G.tu)!=='me')return
  S.sfx('click')
  if(online())return command(t,i)
  run({t,i})
}
function bubble(id, x) {
  const m = EMO[x]; if (!m) return
  const s = G?.P?.findIndex(P => P && !P.b && P.id === id) ?? -1, el = s >= 0 && document.querySelector(`.chip[data-seat="${s}"]`)
  if (!el) { toast(m); return }
  el.querySelector('.say')?.remove(); const b = document.createElement('span'); b.className = 'say'; b.textContent = m; el.append(b); setTimeout(() => b.remove(), 3000)
}
// Máy chủ giữ trạng thái, kiểm tra lượt và phát thưởng. Chỉ gửi lựa chọn của người chơi.
let refreshWallet, opening=false, selectedMap=preferences().map, paidGame
async function netInit(){
  refreshWallet=await initAccount(u=>{
    myPeer=u.id
    myName=u.name
    $('name').value=myName
    $('name').readOnly=!u.guest && !u.site
    if(role==='demo' && JSON.stringify(G.P[0].gear||{})!==JSON.stringify(u.gear)) startDemo()
  },toast)
  if(!connected){
    $('online').classList.add('offline')
    $('note').textContent='Chưa kết nối được máy chủ. Tải lại trang để thử lại.'
    return
  }
  $('bHost').disabled=$('bJoin').disabled=false
  $('note').textContent=''
}
function readInvite(){
  if(role!=='demo')return
  const invite=location.hash.match(/^#p-([a-z0-9]{4})$/i)
  if(!invite && location.hash!=='#online')return
  if(!connected){openOnline();return}
  if(invite){
    $('code').value=invite[1].toUpperCase(); openOnline()
    $('note').textContent='Đang vào phòng '+$('code').value+'…'
    joinRoom($('code').value)
  }else openOnline()
}
addEventListener('hashchange',readInvite)
let listing=false
async function listRooms(){
  if(!connected || listing || $('online').hidden || $('code').value.trim())return
  listing=true
  try {
    const {rooms}=await api('list')
    $('rooms').innerHTML=rooms.map(r=>`<button data-code="${r.code}"><span><b>${r.code}</b> · ${esc(r.name)}</span><span>${mapFor(r.map).name} · ${r.count}/4</span></button>`).join('')
  }catch(e){$('rooms').textContent='Chưa tải được danh sách phòng.'}
  finally{listing=false}
}
setInterval(listRooms,5000)
function receive(data){
  if(data.gone){leave(false);toast(data.error);return}
  if(data.error) toast(data.error)
  if(data.emote && data.emote.k>(net.emote||0)){
    net.emote=data.emote.k
    if(data.emote.id!==myPeer)bubble(data.emote.id,data.emote.i)
  }
  if(!data.g || G && data.g.v<=G.v)return
  if(role==='guest' && data.host===myPeer)toast('Bạn là chủ phòng mới.')
  role=data.host===myPeer?'host':'guest'
  G=data.g
  if(G.s==='lobby')Q2.length=0
  if(curId===G.id && G.E.length && G.E[0].k>seenK+1)curId=null
  view(G)
  if(G.s==='play')turnT=performance.now()+data.remaining-TURN*1000
}
async function command(op,i,key){
  const connection=net
  if(!connection||!G)return
  if(op==='sync' && (pending || connection.syncing))return
  if(op==='sync')connection.syncing=true
  else if(op!=='emo'){if(pending)return;pending=true;hud()}
  try{
    let result=await api(op,{code:connection.code,v:G.v,i,key})
    if(net!==connection)return
    // Vắng quá lâu thì ghế đã giao cho máy. Quay lại là xin ngồi vào tiếp.
    if(result.gone && G.s!=='lobby'){
      result=await api('join',{code:connection.code})
      if(net!==connection)return
      result.gone=!result.g
    }
    connection.failed=false
    receive(result)
  }catch(e){
    if(net===connection && e.session){leave(false);toast(e.message);return}
    if(net===connection && !connection.failed){toast(e.message+' Đang kết nối lại…');connection.failed=true}
  }finally{
    if(op==='sync')connection.syncing=false
    else if(net===connection && op!=='emo' && pending){pending=false;hud()}
  }
}
setInterval(()=>{if(net)command('sync')},720)
async function enter(op,raw=''){
  if(!connected||opening)return
  const code=raw.trim().toUpperCase()
  if(op==='join' && !/^[A-Z0-9]{4}$/.test(code)){toast('Mã phòng gồm 4 ký tự.');$('code').focus();return}
  opening=true
  try{
    const result=await api(op,{code,name:myName,...preferences(),map:selectedMap,hidden:$('privateRoom').checked})
    if(result.error){$('note').textContent=result.error;return}
    if($('online').hidden){api('leave',{code:result.g.code}).catch(()=>{});return}
    stopDemo();G=null;pending=false;lastWait=0
    $('inviteLink').hidden=true
    net={code:result.g.code,hidden:result.hidden}
    history.replaceState(null,'','/#p-'+net.code)
    receive(result)
  }catch(e){$('note').textContent=e.message}
  finally{opening=false}
}
const hostRoom=()=>enter('host'), joinRoom=code=>enter('join',code)
$('lbShare').onclick=async()=>{
  if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
    return toast('Phòng thử trên máy này chỉ dùng được với mã '+G.code+'.')
  }
  const link=location.origin+'/#p-'+net.code
  try{await navigator.clipboard.writeText(link);toast('Đã sao chép link')}
  catch{
    const field=$('inviteLink')
    field.value=link;field.hidden=false;field.focus();field.select()
    toast('Nhấn giữ liên kết để sao chép.')
  }
}
function leave(notify=true){
  if(net && notify)api('leave',{code:net.code}).catch(()=>{})
  net=null;pending=false;G=null
  $('code').value=''
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
  $('inviteLink').hidden=true
  startDemo()
}
function tour(dir){
  selectedMap=maps[(maps.findIndex(m=>m.id===selectedMap)+dir+maps.length)%maps.length].id
  startDemo()
}
$('prevMap').onclick=()=>tour(-1)
$('nextMap').onclick=()=>tour(1)
$('maps').innerHTML=maps.map(m=>`<button data-map="${m.id}"><span>${m.name}</span></button>`).join('')
$('maps').onclick=e=>{
  const b=e.target.closest('[data-map]')
  if(!b||b.disabled||G.s!=='lobby')return
  if(online())return command('setting',b.dataset.map,'map')
  G.map=b.dataset.map;publish()
}
// ván máy tự chơi làm nền cho sảnh
function startDemo() {
  clearTimeout(tmr); role = 'demo'; Q2.length = 0; lastWait = 0; curId = null
  $('place').textContent=mapFor(selectedMap).name
  G = R.newGame(SEAT.map((s,i) => ({ id: 'bot', n: s.n, b: 1,gear:i?undefined:user.gear })), 1, 2, 1, '',{},selectedMap)
  show('home'); view(G); schedule()
}
function stopDemo() { clearTimeout(tmr); Q2.length = 0; W.hideDice(); if (role === 'demo') role = null }
function soloLobby(two) {
  stopDemo(); role = 'solo'
  G = { id: 0, v: 1, s: 'lobby', ...preferences(), map:selectedMap,P: [{ id: 'me', n: myName,gear:user.gear }, two ? { id: 'me', n: 'Người chơi 2' } : { id: 'bot', n: SEAT[1].n, b: 1 }, { id: 'bot', n: SEAT[2].n, b: 1 }, { id: 'bot', n: SEAT[3].n, b: 1 }], E: [], ek: 0 }
  show('lobby'); publish()
}

// ---------- sự kiện giao diện ----------
for (const el of document.querySelectorAll('.phead h2, #quit h2')) if (el.textContent) letter(el, el.textContent)
$('bMenu').innerHTML = ic('menu'); $('bEmo').innerHTML = ic('chat'); $('bBack').innerHTML = ic('back')
for (const b of document.querySelectorAll('.ic.x')) b.innerHTML = ic('x')
function sndIcon() {
  $('bSnd').innerHTML = ic(S.isMuted() ? 'mute' : 'snd')
  $('bSnd').setAttribute('aria-label', S.isMuted() ? 'Bật âm thanh' : 'Tắt âm thanh')
  $('bMusic').textContent = S.isMusic() ? 'Tắt nhạc nền' : 'Bật nhạc nền'
}
sndIcon()
for (const key of ['music', 'effects']) {
  const slider = $(key)
  slider.value = S.volume(key)
  slider.oninput = () => {
    S.setVolume(key, slider.valueAsNumber)
    if (key === 'music' && !S.isMusic() && slider.valueAsNumber > 0) { S.setMusic(true); sndIcon() }
  }
  if (key === 'effects') slider.onchange = () => S.sfx('item')
}
$('hItems').innerHTML = Object.entries(ITEMS).map(([k, v]) => `<div>${itSvg(k)}<b>${v.n}</b><p>${v.d}</p></div>`).join('')
$('hTiles').innerHTML = [['rainbow', 'Ô cầu vồng', 'Dừng ở đây thì trượt cầu vồng thêm 3 ô.'], ['shroom', 'Ô nấm', 'Ngựa đứng trên nấm không bị đá.'], ['box', 'Hộp quà', 'Dừng đúng ô hộp quà để nhận một món đồ chơi.'], ['banana', 'Vỏ chuối', 'Ngựa nào chạy qua cũng trượt chân, dừng ngay tại đó.']].map(([k, n, d]) => `<div>${itSvg(k)}<b>${n}</b><p>${d}</p></div>`).join('')
$('emo').innerHTML = EMO.map((m, i) => `<button data-x="${i}">${m}</button>`).join('')

// Chạm tay chỉ được tính là thao tác mở tiếng khi nhấc lên.
for (const type of ['pointerdown', 'pointerup']) addEventListener(type, S.unlock)
addEventListener('keydown', S.unlock, { once: true })
$('name').addEventListener('input', () => { myName = clean($('name').value) || 'Bạn nhỏ'; try { localStorage.setItem('md-name', myName) } catch {} })
$('name').onblur = () => { $('name').value = myName }
$('bHost').onclick = hostRoom
$('bJoin').onclick = () => joinRoom($('code').value)
$('code').onkeydown = e => { if (e.key === 'Enter') joinRoom($('code').value) }
$('rooms').onclick = e => { const b = e.target.closest('[data-code]'); if (b) joinRoom(b.dataset.code) }
$('bSolo').onclick = () => soloLobby(false)
const openOnline = () => {
  if(connected) $('note').textContent=''
  $('online').hidden = false; $('closeNet').focus();listRooms()
}
// Không có máy chủ (file trên máy, artifact) thì để liên kết mở bản online.
$('bNet').onclick = e => { if(connected){ e.preventDefault(); openOnline() } }
$('closeNet').onclick = () => { $('online').hidden = true; $('bNet').focus();if(location.hash)history.replaceState(null,'',location.pathname) }
$('online').onclick = e => { if (e.target === $('online')) $('closeNet').click() }
$('local').onclick = () => soloLobby(true)
function openHelp() {
  const g = screen === 'home' || !G ? preferences() : G
  const { start, block, goal } = rulesFor(g)
  $('ruleTitle').textContent = (g.m ? 'Vui nhộn' : 'Cổ điển') + ' · ' + g.H + ' ngựa mỗi đội'
  $('hStart').textContent = start
  $('hBlock').textContent = block + (g.opts?.block ? ' Nếu có quân ở giữa, hãy chọn ngựa khác. Khi không còn nước đi, máy tự chuyển lượt.' : '')
  $('hGoal').textContent = (g.opts?.stack ? 'Đi trọn vòng và dừng đúng ô có cổng cùng màu cạnh bậc 1. Lần đổ sau vào bậc đúng số nút. Từ đó, muốn leo một bậc phải đổ đúng số của bậc kế tiếp. ' : 'Chạy trọn vòng rồi leo 6 bậc cùng màu. ') + goal
  $('funHelp').hidden = screen !== 'home' && !g.m
  closeMenu(); $('help').hidden = false; $('bHClose').focus()
}
const closeHelp = () => { $('help').hidden = true }
$('bHelp').onclick = openHelp; $('bHelp2').onclick = openHelp; $('bHClose').onclick = closeHelp
$('help').onclick = e => { if (e.target === $('help')) closeHelp() }
$('bBack').onclick = leave; $('bLeave').onclick = () => {
  closeMenu()
  if (G?.s !== 'play') return leave()
  $('quitNote').hidden = !online(); $('quit').showModal()
}
$('bStay').onclick = () => $('quit').close(); $('bGo').onclick = leave
$('bResume').onclick = () => { const g = saved(); if (g) resume(g) }
$('bAwake').onclick = () => command('back')
 $('bOut').onclick = leave
$('bSnd').onclick = () => { S.setMuted(!S.isMuted()); sndIcon() }
$('bMusic').onclick = () => { S.setMusic(!S.isMusic()); sndIcon() }
// Sở thích riêng trên máy này, kể cả khi chơi trong phòng của người khác.
const closeups = [$('closeupSetup'), $('closeupMenu')]
function syncCloseups(enabled) {
  W.setCloseups(enabled)
  for (const input of closeups) input.checked = enabled
}
let savedCamera
try { savedCamera = localStorage.getItem('md3-closeups') } catch {}
syncCloseups(savedCamera == null ? !matchMedia('(prefers-reduced-motion: reduce)').matches : savedCamera === '1')
for (const input of closeups) input.onchange = () => {
  syncCloseups(input.checked)
  try { localStorage.setItem('md3-closeups', input.checked ? '1' : '0') } catch {}
}
$('bCam').onclick = () => { closeMenu(); W.setView(screen === 'game' ? 'game' : 'home', Math.max(0, mySeat())) }
$('bFull').hidden = !document.fullscreenEnabled
function fullIcon() {
  const on = !!document.fullscreenElement
  $('bFull').innerHTML = ic(on ? 'unfull' : 'full')
  $('bFull').setAttribute('aria-label', on ? 'Thoát toàn màn hình' : 'Toàn màn hình')
}
fullIcon()
document.addEventListener('fullscreenchange', fullIcon)
// Không giữ focus sau khi bấm chuột, để phím cách vẫn đổ xúc xắc.
$('bFull').onmousedown = e => e.preventDefault()
$('bFull').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen() } catch { toast('Trình duyệt chưa cho mở toàn màn hình.') } }
function closeMenu() { $('bMenu').ariaExpanded = 'false'; $('menu').hidden = true }
$('bMenu').onclick = () => { const open = $('menu').hidden; $('menu').hidden = !open; $('bMenu').ariaExpanded = String(open) }
$('bEmo').onclick = () => { $('emo').hidden = !$('emo').hidden }
$('emo').onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; const x = +b.dataset.x; $('emo').hidden = true; bubble(myPeer, x); if(net)command('emo',x) }
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#top,#menu')) closeMenu()
  if (!e.target.closest('#info,#act') && !$('info').hidden) clearInfo()
  if (!e.target.closest('#emo,#bEmo')) $('emo').hidden = true
})
$('seats').onclick = e => {
  const b = e.target.closest('[data-op]'); if (!b || G?.s !== 'lobby') return
  const s = +b.dataset.s, op = b.dataset.op
  if(online())return command(op,s)
  if (op === 'choose' && role === 'solo') { const from = mySeat(); if (from < 0 || G.P[s] && !G.P[s].b) return; const me = G.P[from]; G.P[from] = G.P[s] ? { id: 'bot', b: 1, n: SEAT[from].n } : null; G.P[s] = me; publish(); return }
}
$('seats').onchange = e => {
  const b = e.target
  if (b.matches('select')) { setSeat(+b.dataset.s, b.value); return }
  if (!b.matches('input') || role !== 'solo') return
  const s = +b.dataset.name
  b.value = G.P[s].n = clean(b.value) || G.P[s].n
  if (s === mySeat() && user.guest) { myName = b.value; $('name').value = myName; try { localStorage.setItem('md-name', myName) } catch {} }
}
$('seats').onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur() }
$('bStart').onclick = () => {
  if (G?.s !== 'lobby' || R.seated(G).length < 2 || role === 'guest') return
  const { m, H, opts,map } = G
  selectedMap=map
  try { localStorage.setItem('md3-rules', JSON.stringify({ m, H, opts,map })) } catch {}
  if(online())return command('start')
  lastWait = 0; G = R.newGame(G.P.map(P => P && { ...P }), m, H, G.v, G.code, opts,map); publish()
}
$('bAgain').onclick=()=>{
  if(!G || role==='guest')return
  if(online())return command('again')
  $('end').hidden=true
  G={id:0,v:G.v,s:'lobby',map:G.map,m:G.m,H:G.H,opts:R.options(G.opts),P:G.P,E:[],ek:0}
  publish()
}
$('act').onclick = e => {
  const b = e.target.closest('button'); if (!b || !G) return
  if (b.id === 'bRoll') send('roll')
  else if (b.id === 'goMove' && canMove(G.tu, preview)) send('move', preview)
  else if (b.dataset.preview != null) previewHorse(+b.dataset.preview)
  else if (b.dataset.pick) send('pick', +b.dataset.pick)
  else if (b.dataset.item) {
    const i = +b.dataset.item, c = G.it[G.tu][i]; if (!c) return
    inspect('it' + i, `<div class="ih">${itSvg(c)}<b>${ITEMS[c].n}</b></div>`, ITEMS[c].d, R.canUse(G, G.tu, c) ? `<button class="candy" data-use="${i}">Dùng ngay</button>` : '<small>Chưa dùng được lúc này</small>')
  }
}
$('info').onclick = e => { const b = e.target.closest('button'); if (!b) return; const u = b.dataset.use; clearInfo(); if (u != null) send('item', +u) }
$('badges').onclick = e => { const b = e.target.closest('button'); if (b && canMove(+b.dataset.s, +b.dataset.h)) send('move', +b.dataset.h) }
$('plist').onclick = e => {
  const b = e.target.closest('.chip'); if (!b || G?.s !== 'play') return
  const s = +b.dataset.seat, g = G
  inspect('seat' + s, `<div class="ih" style="--c:${SEAT[s].c}">${avatar(s)}<b>${esc(nm(s))}</b></div>`, `Đội ${SEAT[s].n} · ${R.home(g, s)}/${g.H} ngựa về đích${g.m ? ' · ' + (g.it[s].length ? 'đang giữ ' + g.it[s].map(c => ITEMS[c].n).join(', ') : 'chưa có đồ chơi') : ''}${g.sh[s] ? ' · có bong bóng' : ''}${g.fz === s ? ' · sắp bị đóng băng' : ''}`, '')
}
W.onPick((s, h) => {
  if (canMove(s, h)) send('move', h)
  else if (screen === 'game' && G?.ph === 'move' && G.tu === s && isMine(s) && !busy()) {
    const why = R.inspectMove(G, s, h, G.dv)
    if (why.reason) { toast(reasonText(why)); W.markBlock(why.by) }
  }
})
W.onHover(sh => { if (sh && sh[0] === G?.tu) previewHorse(sh[1]) })
for (const type of ['pointerover', 'focusin']) $('badges').addEventListener(type, e => {
  const b = e.target.closest('button')
  if (b) previewHorse(+b.dataset.h)
})
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return
  if (e.key === 'Escape') {
    if (!$('info').hidden) clearInfo(); else if (!$('menu').hidden) closeMenu(); else if (!$('help').hidden) closeHelp(); else if (!$('online').hidden) $('online').hidden = true; else $('emo').hidden = true
    return
  }
  if (e.key.toLowerCase() === 'c' && screen === 'home' && !(e.ctrlKey || e.metaKey || e.altKey) && $('help').hidden && $('online').hidden && !e.target.closest?.('input')) { $('bCloset').click(); return }
  if (e.target.closest?.('input,select') || screen !== 'game' || !G || !$('help').hidden) return
  if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return
  if (e.key === ' ' || e.key === 'Enter') { const b = $('bRoll'); if (b) { e.preventDefault(); b.click() } }
  const n = +e.key
  if (n >= 1 && n <= 4) { if (G.ph === 'pick' && G.d[n - 1]) send('pick', n - 1); else if (canMove(G.tu, n - 1)) send('move', n - 1) }
})
addEventListener('resize', () => { margins(); if (screen === 'game') hud() })

// ---------- khởi động ----------
// Mở phiên trước khi WebGL biên dịch shader lần đầu trên máy chậm.
const { settled, lift } = intro($('load'))
await netInit()
await settled
if (!W.initWorld($('world'))) { $('load').textContent = 'Trình duyệt này chưa bật được đồ họa 3D (WebGL).'; throw Error('WebGL') }
lift()
// giữ ván chơi một mình khi trang được nạp lại bản mới
const hot = window.claude?.hot
hot?.snapshot?.(() => ({ solo: role === 'solo' ? G : null }))
const boot = d => { if (d?.solo?.P && d.solo.it) resume(d.solo); else startDemo(); readInvite() }
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {})
}
