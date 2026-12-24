
{
const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const clean=s=>String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,'').trim().slice(0,16)
const sleep=ms=>new Promise(r=>setTimeout(r,document.hidden?0:ms))
const rnd=n=>Math.floor(Math.random()*n)
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- luật ----------
const SEAT=[{n:'Đỏ',c:'#e83632'},{n:'Lam',c:'#2582eb'},{n:'Lục',c:'#13ae78'},{n:'Vàng',c:'#efa81c'}]
// Tướng tách khỏi màu nhà: P[s].u là chỉ số tướng. 4 tướng đầu có chân dung trong danh-tuong.png theo thứ tự.
const GEN=[
  {id:'qk',h:'Trần Quang Khải',k:'cg',n:'Chương Dương',d:'Trước khi đổ, ngựa đi xa nhất còn đường chạy tiến tối đa 3 ô. Dừng sau khi đá một ngựa địch.',c:'#e83632'},
  {id:'hd',h:'Trần Hưng Đạo',k:'td',n:'Bạch Đằng',d:'Khiên 1 vòng, tăng lên 2 vòng khi chỉ còn một ngựa chưa về đích. Xuất thêm một ngựa nếu ô đầu trống và có dưới 2 ngựa trên đường chung.',c:'#2582eb'},
  {id:'nd',h:'Trần Nhật Duật',k:'mt',n:'Hàm Tử',d:'Đẩy lùi tối đa 2 ngựa địch, mỗi con tối đa 6 ô. Ưu tiên ngựa đi xa nhất. Đổ hai viên, chọn một.',c:'#13ae78'},
  {id:'kd',h:'Trần Khánh Dư',k:'tm',n:'Vân Đồn',d:'Thay lần đổ bằng 1–4 bước nếu còn ngựa trong thành, hoặc 2–5 bước khi đã xuất hết quân. Chỉ hiện số đi được.',c:'#efa81c'},
  {id:'nl',h:'Phạm Ngũ Lão',k:'spear',n:'Hoành sóc',d:'Không cần đi, đâm ngựa địch đứng trước một ngựa của bạn 1–2 ô hoặc sát phía sau. Ngựa bị đâm về thành, bạn không được thêm lượt. Ưu tiên ngựa địch đi xa nhất.',c:'#9a6a32'},
  {id:'bt',h:'Trần Bình Trọng',k:'blade',n:'Thiên Mạc',d:'Tử thủ đến lượt sau của bạn: ngựa địch nào đá ngựa của bạn cũng bị đánh bật về thành. Nhận ngay một thẻ chiêu, Chiến ý còn lại 4. Cần có ngựa trên đường chung.',c:'#a3281f'},
  {id:'qt',h:'Trần Quốc Toản',k:'flag',n:'Phá cường địch',d:'Giương cờ: lượt này chắc chắn được đổ thêm một lần sau khi đi. Chiến ý còn lại 2.',c:'#d0762a'},
  {id:'yk',h:'Yết Kiêu',k:'boat',n:'Đục thuyền',d:'Ngựa đi sau cùng của bạn lặn tới đổi chỗ với ngựa địch gần nhất phía trước trong 9 ô. Ngựa địch có khiên hoặc đứng trạm gác thì lặn qua.',c:'#1f7480'}
]
const BOTS=GEN.slice(0,4).map(x=>x.h)
const gu=(g,s)=>g?.P?.[s]?.u??s
const gid=(g,s)=>GEN[gu(g,s)].id
// Mỗi tướng chỉ một nhà dùng; máy mang tên tướng của mình.
function fixGen(P){P.forEach((p,s)=>{if(!p)return;if(!GEN[p.u]||P.some((q,o)=>o<s&&q&&q.u===p.u))p.u=GEN.findIndex((_,i)=>!P.some(q=>q&&q!==p&&q.u===i));if(p.b)p.n=GEN[p.u].h})}
const CARDS={
  dd:{n:'Thúc ngựa',d:'Lượt này đổ hai viên, chọn một viên để đi.'},
  sh:{n:'Khiên thép',d:'Ngựa của bạn không bị đá, không dính chông cho đến lượt sau.'},
  wg:{n:'Phi nước đại',d:'Lượt này ngựa được nhảy qua đầu ngựa khác.'},
  tr:{n:'Chông sắt',d:'Rải chông ngay sau con ngựa đi đầu. Ngựa địch giẫm phải về thành.'},
  op:{n:'Mở cổng thành',d:'Đưa ngay một ngựa ra ô xuất phát, không cần 1 hay 6.'},
  fz:{n:'Xiềng xích',d:'Nhà chơi kế tiếp bị xích, mất một lượt.'}
}
const CK=Object.keys(CARDS)
const N=48,GOAL=54,WIND=[6,18,30,42],SAFE=[9,21,33,45],TURN=25,RG=10
const START=s=>s*12
const tileOf=(s,p)=>p<0||p>47?-1:(START(s)+p)%N
const home=(g,s)=>g.x[s].filter(p=>p===GOAL).length
const nameOf=(g,s)=>g?.P?.[s]?.n||SEAT[s].n
const pts=(g,s)=>g.x[s].reduce((a,p)=>a+(p===GOAL?60:p<0?0:p+1),0)
const seated=g=>g.P.map((p,s)=>p?s:-1).filter(s=>s>=0)

function who(g,t){for(let s=0;s<4;s++){const x=g.x[s]||[];for(let h=0;h<x.length;h++)if(x[h]>=0&&x[h]<=47&&tileOf(s,x[h])===t)return[s,h]}return null}
function laneWho(g,s,r){const h=g.x[s].indexOf(r);return h<0?null:[s,h]}
// ngựa địch không đá được: đang có khiên, hoặc đứng ở trạm gác (chế độ Chiến trận)
const prot=(g,o,t)=>g.sh[o[0]]>0||!!g.m&&SAFE.includes(t)
const freeTile=(g,t)=>t%12!==0&&!WIND.includes(t)&&!SAFE.includes(t)&&!who(g,t)&&!g.ch.includes(t)&&!g.tr.some(z=>z[0]===t)
function spawnChest(g){for(let i=0;i<60;i++){const t=rnd(N);if(freeTile(g,t)){g.ch.push(t);return}}}

function moveFor(g,s,h,d){
  const p=g.x[s][h]
  if(p===GOAL||!d)return null
  if(p<0){
    if(d!==1&&d!==6)return null
    const o=who(g,START(s))
    if(o&&(o[0]===s||prot(g,o,START(s))))return null
    return{h,path:[0],to:0,kick:o}
  }
  const q=p+d
  if(q>GOAL)return null
  const path=[]
  for(let k=1;k<=d;k++){
    const r=p+k;path.push(r)
    if(r===GOAL)break
    const t=r<=47?tileOf(s,r):-1,o=r<=47?who(g,t):laneWho(g,s,r)
    if(k<d){if(o&&!g.wg)return null}
    else if(o){if(o[0]===s||prot(g,o,t))return null;return{h,path,to:q,kick:o}}
  }
  return{h,path,to:q,kick:null}
}
const legal=(g,s,d)=>g.x[s].map((_,h)=>moveFor(g,s,h,d)).filter(Boolean)
function emitE(g,e){e.k=++g.ek;g.E.push(e);if(g.E.length>6)g.E.shift()}
const rage=(g,s,n)=>{if(g.m&&g.P[s])g.rg[s]=Math.min(RG,g.rg[s]+n)}

function startTurn(g,bonus){if(!bonus){if(g.sh[g.tu]>0)g.sh[g.tu]--;if(g.vg)g.vg[g.tu]=0;g.six=0;rage(g,g.tu,1)}g.ph='roll';g.cu=0;g.wg=0;g.bn=0;g.d=[];g.dv=0;g.lg=[];g.ts++}
function finish(g,s,byRound){g.s='end';g.w=s;g.ph='';emitE(g,{t:'win',s,r:byRound?1:0})}
function nextTurn(g){
  let s=g.tu
  for(let i=0;i<4;i++){s=(s+1)%4;if(!g.P[s])continue;if(s===g.st)g.rd++;if(g.fz===s){g.fz=-1;emitE(g,{t:'fz',s});continue}break}
  if(g.q&&g.rd>g.q){finish(g,seated(g).sort((a,b)=>pts(g,b)-pts(g,a))[0],1);return}
  g.tu=s;startTurn(g,0)
}
function doRoll(g){const n=g.dd?2:1;g.dd=0;g.d=Array.from({length:n},()=>1+rnd(6));emitE(g,{t:'rl',s:g.tu,d:g.d.slice()});if(n===1)useDie(g,g.d[0]);else g.ph='pick'}
function useDie(g,v){
  g.dv=v
  if(g.m){g.six=v===6?g.six+1:0;if(g.six>=3){emitE(g,{t:'s3',s:g.tu});g.dv=0;nextTurn(g);return}}
  const L=legal(g,g.tu,v);g.lg=L.map(m=>m.h);if(L.length){g.ph='move';return}
  emitE(g,{t:'no',s:g.tu});endMove(g)
}
function endMove(g){if(g.dv===6||g.bn)startTurn(g,1);else nextTurn(g)}
function kick(g,[s2,h2],e){g.x[s2][h2]=-1;e.kk.push([s2,h2]);revenge(g,s2,e);rage(g,s2,3);rage(g,e.s,2);if(g.m)g.bn=1;if(g.vg?.[s2]&&!e.q){e.q=1;e.fx.push(['qn',s2])}}
// Thiên Mạc: ngựa vừa đá ngựa đang tử thủ bị đánh bật về thành
function backfire(g,s,h,e){if(e.q&&g.x[s][h]>=0&&g.x[s][h]<GOAL){g.x[s][h]=-1;revenge(g,s,e);rage(g,s,3)}}
function revenge(g,s,e){if(g.m&&g.hd[s].length<3){const c=CK[rnd(CK.length)];g.hd[s].push(c);e.fx.push(['rv',s,c])}}
function place(g,s,h,mv,e){
  g.x[s][h]=mv.to
  if(mv.kick)kick(g,mv.kick,e)
  if(mv.to>47||!g.m)return
  const t=tileOf(s,mv.to)
  const ti=g.tr.findIndex(z=>z[0]===t&&z[1]!==s)
  if(ti>=0){g.tr.splice(ti,1);if(g.sh[s]>0)e.fx.push(['bk',t]);else{g.x[s][h]=-1;e.fx.push(['tr',t]);revenge(g,s,e);rage(g,s,3)}return}
  const ci=g.ch.indexOf(t)
  if(ci>=0){g.ch.splice(ci,1);const c=CK[rnd(CK.length)];if(g.hd[s].length<3){g.hd[s].push(c);e.fx.push(['ch',t,c])}else e.fx.push(['ch',t,''])
    spawnChest(g)}
  if(WIND.includes(t)&&!('w' in e)){
    const p=mv.to,q=p+3
    if(q>47)return
    for(let k=1;k<3;k++)if(who(g,tileOf(s,p+k)))return
    const o=who(g,tileOf(s,q))
    if(o&&(o[0]===s||prot(g,o,tileOf(s,q))))return
    e.w=e.p.length;e.p.push(p+1,p+2,q)
    place(g,s,h,{to:q,kick:o},e)
  }
}
function doMove(g,h){
  const s=g.tu,mv=moveFor(g,s,h,g.dv)
  if(!mv)return false
  const e={t:'mv',s,h,f:g.x[s][h],p:mv.path.slice(),kk:[],fx:[]}
  place(g,s,h,mv,e);backfire(g,s,h,e)
  if(g.m&&g.x[s][h]===GOAL)g.bn=1
  if(g.bn&&g.dv!==6)e.bn=1
  emitE(g,e)
  if(g.x[s].every(p=>p===GOAL)){finish(g,s,0);return true}
  endMove(g);return true
}
function opMove(g,s){const h=g.x[s].indexOf(-1);if(h<0)return null;const o=who(g,START(s));if(o&&(o[0]===s||prot(g,o,START(s))))return null;return{h,path:[0],to:0,kick:o}}
function trapTile(g,s){let b=-1;for(const p of g.x[s])if(p>=0&&p<=47&&p>b)b=p;for(let p=b-1;p>=0;p--){const t=tileOf(s,p);if(freeTile(g,t))return t}return -1}
function canUse(g,s,c){
  if(!g.m||g.s!=='play'||g.tu!==s||g.ph!=='roll'||g.cu)return false
  if(c==='op')return !!opMove(g,s)
  if(c==='tr')return trapTile(g,s)>=0
  return !!CARDS[c]
}
function useCard(g,i){
  const s=g.tu,c=g.hd[s][i]
  if(!c||!canUse(g,s,c))return false
  g.hd[s].splice(i,1);g.cu=1
  const e={t:'cd',s,c}
  if(c==='dd')g.dd=1
  if(c==='sh')g.sh[s]=Math.max(g.sh[s],1)
  if(c==='wg')g.wg=1
  if(c==='fz'){let n=s;do n=(n+1)%4;while(!g.P[n]);g.fz=n;e.o=n}
  if(c==='tr'){const t=trapTile(g,s);g.tr=g.tr.filter(z=>z[1]!==s);g.tr.push([t,s]);e.tl=t}
  if(c==='op'){const mv=opMove(g,s);Object.assign(e,{h:mv.h,f:-1,p:[0],kk:[],fx:[]});place(g,s,mv.h,mv,e);backfire(g,s,mv.h,e)}
  emitE(g,e);return true
}
// tuyệt kỹ
function charge(g,s){
  const hs=g.x[s].map((p,h)=>[p,h]).filter(([p])=>p>=0&&p<=47).sort((a,b)=>b[0]-a[0])
  for(const[p,h]of hs){const path=[],kk=[]
    for(let k=1;k<=3;k++){const r=p+k;if(r>47)break;const t=tileOf(s,r),o=who(g,t)
      if(o){if(o[0]===s||prot(g,o,t))break;kk.push(o);path.push(r);break}
      path.push(r)}
    if(path.length)return{h,path,kk}}
  return null
}
function knock(g,s,h,n){const p=g.x[s][h];let q=p;while(q>0&&p-q<n&&!who(g,tileOf(s,q-1)))q--;return q}
function arrows(g,s){const L=[];for(let o=0;o<4;o++){if(o===s||!g.P[o])continue;g.x[o].forEach((p,h)=>{if(p>=0&&p<=47&&!prot(g,[o],tileOf(o,p))&&knock(g,o,h,6)<p)L.push([o,h,p])})}return L.sort((a,b)=>b[2]-a[2]).slice(0,2)}
function vanDon(g,s){
  const choices=g.x[s].includes(-1)?[1,2,3,4]:[2,3,4,5]
  return choices.filter(v=>legal(g,s,v).length)
}
// Hoành sóc: ngựa địch đứng trước 1–2 ô hoặc sát sau một ngựa của mình, chọn con đi xa nhất
function spear(g,s){let b=null
  g.x[s].forEach((p,h)=>{if(p<0||p>47)return;const t0=tileOf(s,p)
    for(const d of[1,2,-1]){const t=(t0+d+N)%N,o=who(g,t);if(o&&o[0]!==s&&!prot(g,o,t)&&(!b||g.x[o[0]][o[1]]>g.x[b.o[0]][b.o[1]]))b={h,o}}})
  return b}
// Đục thuyền: ngựa sau cùng đổi chỗ với ngựa địch gần nhất phía trước trong 9 ô; địch lùi đúng số ô ấy
function dive(g,s){
  const hs=g.x[s].map((p,h)=>[p,h]).filter(([p])=>p>=0&&p<=47).sort((a,b)=>a[0]-b[0])
  for(const[p,h]of hs)for(let d=1;d<=9&&p+d<=47;d++){const t=tileOf(s,p+d),o=who(g,t);if(!o||o[0]===s||prot(g,o,t))continue;const q=g.x[o[0]][o[1]]-d;if(q>=0)return{h,p,d,o,q}}
  return null
}
function ultCan(g,s){
  if(!g.m||g.s!=='play'||g.tu!==s||g.ph!=='roll'||g.cu||g.rg[s]<RG)return false
  const id=gid(g,s)
  if(id==='qk')return !!charge(g,s)
  if(id==='hd')return g.x[s].some(p=>p>=0&&p<48)||!!(g.x[s].includes(-1)&&!who(g,START(s)))
  if(id==='nd')return arrows(g,s).length>0
  if(id==='kd')return vanDon(g,s).length>0
  if(id==='nl')return !!spear(g,s)
  if(id==='bt')return g.x[s].some(p=>p>=0&&p<=47)
  if(id==='yk')return !!dive(g,s)
  return true
}
function useUlt(g){
  const s=g.tu
  if(!ultCan(g,s))return false
  g.rg[s]=0;g.cu=1
  const id=gid(g,s),e={t:'ul',s,u:gu(g,s),kk:[],fx:[]}
  if(id==='qk'){const c=charge(g,s);Object.assign(e,{h:c.h,f:g.x[s][c.h],p:c.path.slice()});for(const o of c.kk)kick(g,o,e);place(g,s,c.h,{to:c.path.at(-1),kick:null},e);backfire(g,s,c.h,e)}
  if(id==='nl'){const b=spear(g,s),bn=g.bn;Object.assign(e,{h:b.h,f:g.x[s][b.h],p:[]});kick(g,b.o,e);g.bn=bn;backfire(g,s,b.h,e)}
  if(id==='bt'){(g.vg||=[0,0,0,0])[s]=1;revenge(g,s,e);g.rg[s]=4}
  if(id==='qt'){g.bn=1;g.rg[s]=2}
  if(id==='yk'){const v=dive(g,s),[o,oh]=v.o;e.sw=[o,oh,g.x[o][oh],v.q];g.x[o][oh]=v.q
    Object.assign(e,{h:v.h,f:v.p,p:Array.from({length:v.d},(_,i)=>v.p+i+1)});place(g,s,v.h,{to:v.p+v.d,kick:null},e)}
  if(id==='hd'){
    g.sh[s]=home(g,s)===g.H-1?2:1
    const mv=opMove(g,s)
    if(mv&&!mv.kick&&g.x[s].filter(p=>p>=0&&p<48).length<2){
      Object.assign(e,{h:mv.h,f:-1,p:[0]})
      place(g,s,mv.h,mv,e)
    }
  }
  if(id==='nd'){g.dd=1;e.ar=[];for(const[o,h]of arrows(g,s)){const p=g.x[o][h],q=knock(g,o,h,6);if(q<p){g.x[o][h]=q;e.ar.push([o,h,p,q]);rage(g,o,1)}}}
  if(id==='kd'){g.d=vanDon(g,s);g.ph='pick'}
  emitE(g,e);return true
}
function act(g,a){
  if(!g||g.s!=='play'||!a)return false
  const i=a.i|0
  if(a.t==='roll'&&g.ph==='roll'){doRoll(g);return true}
  if(a.t==='pick'&&g.ph==='pick'&&g.d[i]){useDie(g,g.d[i]);return true}
  if(a.t==='move'&&g.ph==='move'&&g.lg.includes(i))return doMove(g,i)
  if(a.t==='card')return useCard(g,i)
  if(a.t==='ult')return useUlt(g)
  return false
}
function danger(g,s,t){
  if(g.m&&SAFE.includes(t))return false
  if(t%12===0){const o=t/12;if(o!==s&&g.P[o]&&g.x[o].includes(-1))return true}
  for(let o=0;o<4;o++){if(o===s||!g.P[o])continue;for(const p of g.x[o]){if(p<0||p>47)continue;for(let k=1;k<=6&&p+k<=47;k++)if(tileOf(o,p+k)===t)return true}}
  return false
}
function score(g,s,mv){
  const f=g.x[s][mv.h];let sc=f<0?30:mv.to-f
  if(mv.kick)sc+=g.vg?.[mv.kick[0]]?-20-Math.max(0,f):50
  if(mv.to===GOAL)sc+=45;else if(mv.to>47)sc+=22
  if(mv.to<=47){const t=tileOf(s,mv.to)
    if(g.m){if(g.tr.some(z=>z[0]===t&&z[1]!==s))sc-=90;if(g.ch.includes(t))sc+=15;if(WIND.includes(t))sc+=6;if(SAFE.includes(t))sc+=5}
    if(!(g.sh[s]>0)&&danger(g,s,t))sc-=14}
  if(f>=0&&f<=47&&danger(g,s,tileOf(s,f)))sc+=10
  return sc+Math.random()
}
const best=(g,s,L)=>L.map(m=>[score(g,s,m),m]).sort((a,b)=>b[0]-a[0])[0]
function bot(g){
  const s=g.tu
  if(g.ph==='roll'){
    if(g.m&&!g.cu){
      if(ultCan(g,s)){
        const id=gid(g,s),risk=g.x[s].some(p=>p>=0&&p<=47&&danger(g,s,tileOf(s,p)))
        const w={qk:()=>charge(g,s).kk.length?1:.65,hd:()=>risk?.8:.25,nd:()=>.9,kd:()=>vanDon(g,s).some(v=>legal(g,s,v).some(m=>m.kick||m.to===GOAL))?.95:.15,
          nl:()=>.95,bt:()=>risk?.9:.35,qt:()=>.9,yk:()=>dive(g,s).d>=3?.9:.4}[id]()
        if(Math.random()<w)return{t:'ult'}
      }
      const onTrack=g.x[s].some(p=>p>=0&&p<=47)
      for(const[i,c]of g.hd[s].entries()){if(!canUse(g,s,c))continue
        const w={op:onTrack?.4:.85,sh:g.x[s].some(p=>p>=0&&p<=47&&danger(g,s,tileOf(s,p)))?.7:.05,fz:.35,dd:.45,wg:.3,tr:.4}[c]
        if(Math.random()<w)return{t:'card',i}}}
    return{t:'roll'}
  }
  if(g.ph==='pick'){let b=0,bs=-1e9;g.d.forEach((v,i)=>{const L=legal(g,s,v);const sc=L.length?best(g,s,L)[0]:-50;if(sc>bs){bs=sc;b=i}});return{t:'pick',i:b}}
  if(g.ph==='move')return{t:'move',i:best(g,s,legal(g,s,g.dv))[1].h}
  return null
}
function newGame(P,m,H,v,code,q){
  const g={id:1+rnd(1e9),v,code,s:'play',m,H,q:q|0,rd:1,st:0,P,x:P.map(p=>p?Array(H).fill(-1):[]),tu:0,ph:'roll',d:[],dv:0,lg:[],cu:0,wg:0,dd:0,bn:0,six:0,sh:[0,0,0,0],vg:[0,0,0,0],fz:-1,ch:[],tr:[],hd:[[],[],[],[]],rg:[0,0,0,0],E:[],ek:0,ts:0,w:-1}
  const st=seated(g);g.tu=g.st=st[rnd(st.length)]
  if(m){for(let i=0;i<3;i++)spawnChest(g);st.forEach(s=>{g.hd[s].push(CK[rnd(CK.length)]);g.rg[s]=3})}
  return g
}
// tự kiểm tra: window.__mdTest() chạy nhiều ván máy đấu máy, báo lỗi nếu kẹt, đi sai hoặc hai ngựa chồng ô
function checkBoard(g){const seen=new Set();g.x.forEach((x,s)=>x.forEach(p=>{if(p>=0&&p<GOAL){const k=p<=47?'t'+tileOf(s,p):'l'+s+'-'+p;if(seen.has(k))throw Error('chồng ô '+k);seen.add(k)}}))}
window.__mdTest=(n=300)=>{let most=0;const seen={}
  for(let i=0;i<n;i++){const P=[0,1,2,3].map(s=>s<2||Math.random()<.6?{id:'bot',n:BOTS[s],b:1}:null);let g=newGame(P,i%3?1:0,i%2?4:2,1,'',i%4===3?12:0);let a=0
    while(g.s==='play'){if(++a>20000)throw Error('ván không kết thúc');const x=bot(g);if(!act(g,x))throw Error('máy đi sai '+JSON.stringify(x)+' '+g.ph);for(const e of g.E)seen[e.t+(e.u??'')+(e.c??'')]=1;checkBoard(g);if(i%7===0)g=JSON.parse(JSON.stringify(g))}
    if(g.w<0||!g.P[g.w])throw Error('người thắng sai');most=Math.max(most,a)}
  return 'ổn: '+n+' ván, dài nhất '+most+' thao tác, sự kiện: '+Object.keys(seen).sort().join(' ')}
window.__mdLen=(m,H,np=4,n=150,q=0)=>{let r=0;for(let i=0;i<n;i++){const g=newGame([0,1,2,3].map(s=>s<np?{id:'bot',n:'b',b:1}:null),m,H,1,'',q);while(g.s==='play'){const x=bot(g);if(x.t==='roll')r++;act(g,x)}}return (r/n/np).toFixed(1)+' lần đổ mỗi người'}

// ---------- 3D ----------
let R3,hq=true
try{R3=new THREE.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true,powerPreference:'high-performance'})}
catch(e){$('load').textContent='Trình duyệt này không bật được WebGL nên không vẽ được bàn cờ 3D.';throw e}
const PR=()=>Math.min(devicePixelRatio,hq?1.75:1.15)
R3.setPixelRatio(PR())
R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap
R3.toneMapping=THREE.ACESFilmicToneMapping;R3.toneMappingExposure=1.05
const scene=new THREE.Scene()

const cam=new THREE.PerspectiveCamera(40,1,.5,700)
const Q=Math.PI/2,UP=new THREE.Vector3(0,1,0)
// Bàn chữ thập kiểu Việt: mỗi tay 3 hàng ô, hai hàng ngoài là đường chạy, hàng giữa là đường về chuồng.
// Nhà s xuất quân ở đầu tay mình (hàng phải), chạy vào trong, vòng qua ba tay kia rồi ra lại đầu tay mình để vào chuồng.
// Ô t: 6 ô đầu của nhóm 12 đi vào trong ở hàng phải tay t/12, 6 ô sau đi ra ở hàng trái tay kế tiếp.
const CA=s=>s*Q-Q/2,D=1.38
const ang=t=>(Math.floor(t/12)+(t%12<6?0:1))*Q
const dirA=t=>ang(t)+(t%12<6?0:Math.PI)
const armPoint=(a,x,k,y=0)=>new THREE.Vector3(x,y,k*D).applyAxisAngle(UP,a*Q)
function squarePoint(t,y=0,offset=0){const r=t%12;return r<6?armPoint(t/12|0,D+offset,7-r,y):armPoint((t/12|0)+1,-D-offset,r-4,y)}
const lanePoint=(s,j,y=0)=>armPoint(s,0,7-j,y)
const campPoint=(s,y=0)=>V(Math.SQRT2*6.45,s*Q+Q/2,y)
const V=(r,a,y)=>new THREE.Vector3(r*Math.sin(a),y,r*Math.cos(a))
const adiff=(a,b)=>Math.abs(((a-b)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI)
const HC=(c,k=1)=>new THREE.Color(c).multiplyScalar(k)
const hex=(c,k)=>'#'+new THREE.Color(c).multiplyScalar(k).getHexString()
let reflections=null
function initReflections(){
  const pmrem=new THREE.PMREMGenerator(R3),room=new THREE.RoomEnvironment()
  reflections=pmrem.fromScene(room,.03)
  scene.environment=dScene.environment=reflections.texture
  room.dispose();pmrem.dispose()
}
$('world').addEventListener('webglcontextlost',()=>{
  // Bộ đệm GPU cũ không còn dùng được sau khi WebGL khởi tạo lại.
  reflections=null
  scene.environment=dScene.environment=null
})
$('world').addEventListener('webglcontextrestored',()=>{
  warmupFrames=4
  resize()
})
function draw(){
  if(R3.getContext().isContextLost())return
  if(!reflections)initReflections()
  R3.render(scene,cam)
  if(dRoot.visible)drawDice()
}

const MC=new Map()
function mat(c,r=.85,m=0,o={}){const k=[c,r,m,o.flatShading?1:0,o.emissive||0].join();if(!MC.has(k))MC.set(k,new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:m>.3?.9:.22,...o}));return MC.get(k)}
const basic=(c,o)=>new THREE.MeshBasicMaterial({color:c,...o})
const glowM=(c,o={})=>new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,...o})
function mk(geo,m,x=0,y=0,z=0,parent=scene){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
const seatMat=SEAT.map(s=>mat(s.c,.75))
const ironM=mat(0x2d2c30,.45,.75),steelM=mat(0xaab0b8,.3,.9),brassM=mat(0xeab560,.29,.82),woodM=mat(0x4a3324,.9),darkWood=mat(0x2c1f17,.9)
const stoneM=mat(0x38575a,.46,.52),stoneD=mat(0x18292e,.4,.65)

// ánh sáng hoàng hôn chiến trường
scene.add(new THREE.HemisphereLight(0xfff3dd,0x385060,1.08))
const moonL=new THREE.DirectionalLight(0xffe5c4,2.35);moonL.position.set(-16,30,14);moonL.castShadow=true
Object.assign(moonL.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:5,far:90});moonL.shadow.mapSize.set(innerWidth<820?1024:2048,innerWidth<820?1024:2048);moonL.shadow.bias=-.0006;moonL.shadow.normalBias=.03
scene.add(moonL)
const duskL=new THREE.DirectionalLight(0xaccfff,1.6);duskL.position.set(26,7,-22);scene.add(duskL)
const fireL=new THREE.PointLight(0xff8a3a,10,10,1.35);fireL.position.set(0,3.5,0);scene.add(fireL)
const flashes=[0,1].map(()=>{const L=new THREE.PointLight(0xffa050,0,18,1.5);scene.add(L);return L});let fi=0

// ---------- họa tiết vẽ tay ----------
function ctex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData.c=c;return t}
// Hoa chanh bốn cánh. Các cánh hình ô van gặp nhau ở tâm cụm bốn viên.
function flower(x,cx,cy,r,color){
  x.save();x.translate(cx,cy);x.rotate(Q/2);x.fillStyle=color
  for(let i=0;i<4;i++){
    x.beginPath();x.ellipse(0,-r*.52,r*.212,r*.46,0,0,Math.PI*2);x.fill();x.rotate(Q)
  }
  x.beginPath();x.arc(0,0,r*.1,0,Math.PI*2);x.fill();x.restore()
}
const crestTex=ctex(128,128,x=>flower(x,64,64,71,'#fff4cc'))
// Gạch Quần Ngựa, xem ghi chú trong tu-lieu.html. Hình nổi được vẽ từ trên xuống.
function lotus(x,w,h){
  x.save();x.translate(w/2,h/2);x.scale(w/512,h/512)
  x.strokeStyle='#ffda8b';x.lineWidth=4;x.strokeRect(-248,-248,496,496)
  for(let i=0;i<4;i++){
    x.beginPath();x.moveTo(-65,-231)
    x.bezierCurveTo(-149,-189,-175,-254,-219,-213)
    x.bezierCurveTo(-240,-189,-198,-153,-183,-191)
    x.bezierCurveTo(-213,-178,-201,-231,-169,-208)
    x.bezierCurveTo(-120,-179,-92,-213,-65,-231)
    x.closePath();x.fillStyle='#e8af55';x.fill()
    x.rotate(Q)
  }
  for(let i=0;i<8;i++){
    x.save();x.rotate(Math.PI/8)
    x.fillStyle='#dca257';x.beginPath();x.moveTo(0,-204);x.lineTo(-42,-126);x.lineTo(42,-126);x.closePath();x.fill()
    x.restore()
    x.beginPath();x.moveTo(0,-232)
    x.bezierCurveTo(16,-183,118,-154,19,-65);x.lineTo(-19,-65)
    x.bezierCurveTo(-118,-154,-16,-183,0,-232)
    const ink=x.createLinearGradient(-50,0,50,0)
    ink.addColorStop(0,'#ffd08b');ink.addColorStop(.52,'#894621');ink.addColorStop(1,'#c48845')
    x.fillStyle=ink;x.fill();x.stroke()
    x.beginPath();x.moveTo(0,-194);x.quadraticCurveTo(-62,-126,0,-82);x.quadraticCurveTo(62,-126,0,-194);x.stroke()
    x.rotate(Math.PI/4)
  }
  x.fillStyle='#723318';x.beginPath();x.arc(0,0,67,0,Math.PI*2);x.fill();x.stroke()
  x.fillStyle='#ffdc8a'
  for(let i=0;i<8;i++){x.beginPath();x.arc(0,40,9,0,Math.PI*2);x.fill();x.rotate(Math.PI/4)}
  x.beginPath();x.arc(0,0,16,0,Math.PI*2);x.fill();x.restore()
}
const numTex=['1','2','3','4','5','6'].map(n=>ctex(128,128,x=>{x.font='700 96px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(255,238,205,.3)';x.fillText(n,64,68);x.fillStyle='#15161b';x.fillText(n,64,64)}))
const chevTex=ctex(128,128,x=>{x.strokeStyle='#fff';x.lineWidth=13;x.lineCap='round';x.lineJoin='round';for(const y of[48,84]){x.beginPath();x.moveTo(30,y+22);x.lineTo(64,y-12);x.lineTo(98,y+22);x.stroke()}})
const guardTex=ctex(128,128,x=>{x.strokeStyle='rgba(30,22,14,.8)';x.lineWidth=8;x.beginPath();x.moveTo(34,28);x.lineTo(94,28);x.lineTo(94,62);x.quadraticCurveTo(94,96,64,110);x.quadraticCurveTo(34,96,34,62);x.closePath();x.stroke();x.strokeStyle='rgba(255,238,205,.35)';x.lineWidth=3;x.stroke()})
const softTex=ctex(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)})
// Bệ gỗ phủ sơn và nẹp đồng.
const antique=mat(0x925529,.33,.79), lacquer=mat(0x671813,.32,.26)
function disc(r,y,h,m,parent=scene,b=r){
  return mk(new THREE.CylinderGeometry(r,b,h,96),m,0,y,0,parent)
}
function rim(r,y,t,m,parent=scene){
  const o=mk(new THREE.TorusGeometry(r,t,8,r>5?160:64),m,0,y,0,parent)
  o.rotation.x=Q;return o
}
// Bóng của quân cờ chỉ cần cập nhật khi quân di chuyển.
let warmupFrames=4
R3.shadowMap.needsUpdate=true
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Q),new THREE.ShadowMaterial({opacity:.52}))
floor.position.y=-.99;floor.receiveShadow=true;scene.add(floor)
const turnRims=[]
function slab(w,y,h,m,r=.2,parent=scene){
  const o=mk(slabGeo(w,w,h,r),m,0,y,0,parent)
  o.receiveShadow=true;return o
}
function panel(width,y,map,parent=scene,tint=0xffffff){
  const m=new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.035,color:tint,roughness:.56,metalness:.28,envMapIntensity:.32})
  const o=mk(new THREE.PlaneGeometry(width,width).rotateX(-Q),m,0,y,0,parent)
  o.receiveShadow=true;o.castShadow=false;return o
}
const boardMap=ctex(1536,1536,(x,w)=>{
  x.fillStyle='#182827';x.fillRect(0,0,w,w)
  for(let i=0;i<4;i++){
    x.strokeStyle='#e1a353';x.lineWidth=3;x.strokeRect(6,6,w-12,w-12)
    x.lineWidth=2;x.strokeRect(52,52,w-104,w-104)
    for(let j=0;j<32;j++)flower(x,29+j*(w-58)/32,29,22,'#dbac69')
    x.translate(w,0);x.rotate(Q)
  }
  const c=w/2,u=w/22.14,hw=(1.5*D+.14)*u,L=c-52
  for(const [k,lw,col] of [[0,4,'#e1a353'],[10,1.5,'#e1a35388']]){x.beginPath()
    for(let i=0;i<4;i++){const R=(px,py)=>{const a=i*Q,dx=px-c,dy=py-c;return[c+dx*Math.cos(a)-dy*Math.sin(a),c+dx*Math.sin(a)+dy*Math.cos(a)]}
      for(const [px,py] of [[c-hw-k,c-hw-k],[c-hw-k,c-L],[c+hw+k,c-L]]){const [X,Y]=R(px,py);i||px!==c-hw-k||py!==c-hw-k?x.lineTo(X,Y):x.moveTo(X,Y)}}
    x.closePath();if(!k){x.fillStyle='#10201f';x.fill()}x.lineWidth=lw;x.strokeStyle=col;x.stroke()}
  for(let i=0;i<34000;i++){
    x.fillStyle=i%2?'#04030620':'#ffefcc0c';x.fillRect(Math.random()*w,Math.random()*w,Math.random()*24,1)
  }
})
slab(22.65,-.89,.45,stoneD,.46)
slab(22.55,-.65,.32,antique,.42)
slab(22.45,-.53,.31,lacquer,.39)
slab(22.36,-.25,.12,brassM,.31)
slab(22.24,-.16,.08,stoneD,.25)
panel(22.14,-.034,boardMap)
for(let s=0;s<4;s++){
  const a=s*Q,p=armPoint(s,0,4.5,-.03)
  const lane=mk(new THREE.BoxGeometry(1.3,.07,6*D+.2),mat(hex(SEAT[s].c,.28),.4,.3),p.x,p.y,p.z)
  lane.rotation.y=a
  for(const side of [-1,1])mk(new THREE.BoxGeometry(.05,.08,6*D+.2),brassM,side*.65,.03,0,lane).castShadow=false
  // chiều đi: mũi đồng ở đầu tay chỉ sang hàng bên kia
  const tip=armPoint(s,0,7.66,.065),o=mk(new THREE.ConeGeometry(.158,.47,4),brassM,tip.x,tip.y,tip.z)
  o.rotation.order='YXZ';o.rotation.set(0,a,-Q)
}
function slabGeo(w,d,h,r){const s=new THREE.Shape(),x=-w/2,y=-d/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y)
  const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:.04,bevelSize:.05,bevelSegments:2,curveSegments:4});g.rotateX(-Q);return g}
const tiles=new THREE.InstancedMesh(slabGeo(1.24,1.24,.12,.11),new THREE.MeshStandardMaterial({roughness:.36,metalness:.15,envMapIntensity:.38}),72);tiles.receiveShadow=true;tiles.castShadow=true;scene.add(tiles)
{const M=new THREE.Matrix4(),q=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1),set=(i,p,a,c)=>{one.z=i<N?1:.85;q.setFromAxisAngle(UP,a);M.compose(p,q,one);tiles.setMatrixAt(i,M);tiles.setColorAt(i,c)}
  for(let t=0;t<N;t++){let c=new THREE.Color(t%2?0xe3cda8:0xcab28c).lerp(new THREE.Color(0xba9663),Math.random()*.15)
    if(t%12===0)c=new THREE.Color(SEAT[t/12].c).lerp(new THREE.Color(0x8b8475),.02);else if(WIND.includes(t))c=new THREE.Color(0x953920);else if(SAFE.includes(t))c=new THREE.Color(0x74b6b8)
    set(t,squarePoint(t),ang(t),c)}
  for(let s=0;s<4;s++)for(let j=0;j<6;j++)set(48+s*6+j,lanePoint(s,j),s*Q,new THREE.Color(SEAT[s].c).lerp(new THREE.Color(0xffe6ab),.03+j*.02))
  tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true}
const decalG=new THREE.PlaneGeometry(1,1).rotateX(-Q)
function decal(m,p,a,s=.7){const o=new THREE.Mesh(decalG,m);o.position.copy(p);o.rotation.y=a;o.scale.setScalar(s);o.renderOrder=2;scene.add(o);return o}
const decM=map=>new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,envMapIntensity:.2})
const battleOnly=[]
const tilePalette=tiles.instanceColor.array.slice()
const plainTile=new THREE.Color(0xd8c19c)
const laneNumbers=[]
for(let s=0;s<4;s++){
  decal(decM(crestTex),squarePoint(START(s),.175),ang(START(s)),1.1)
  for(let j=0;j<6;j++)laneNumbers.push(decal(decM(numTex[j]),lanePoint(s,j,.175),0,.84))
}
const chevM=glowM(HC(0xffbf6a,1.5),{map:chevTex,opacity:.85,polygonOffset:true,polygonOffsetFactor:-2})
for(const t of WIND)battleOnly.push(decal(chevM,squarePoint(t,.18),dirA(t),.92))
for(const t of SAFE)battleOnly.push(decal(decM(guardTex),squarePoint(t,.175),dirA(t),.94))

// lửa dùng chung
const flameG=new THREE.ConeGeometry(.16,.5,7).translate(0,.25,0)
const flameM=[basic(HC(0xff6a20,3.2)),basic(HC(0xffc46a,4.2))]
const glowSprite=(c,s)=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));o.scale.setScalar(s);return o}
// đuốc trạm gác, cờ hiệu tiến quân
const torches=SAFE.map(t=>{const a=ang(t),g=new THREE.Group();g.position.copy(squarePoint(t,0,.95));scene.add(g);battleOnly.push(g)
  mk(new THREE.CylinderGeometry(.07,.1,1.8,6),darkWood,0,.9,0,g);mk(new THREE.CylinderGeometry(.2,.11,.24,8,1,true),ironM,0,1.86,0,g)
  const f=new THREE.Mesh(flameG,flameM[0]);f.position.y=1.9;g.add(f);const f2=new THREE.Mesh(flameG,flameM[1]);f2.scale.setScalar(.55);f2.position.y=1.9;g.add(f2)
  const sp=glowSprite(HC(0xff8a3a,1.2),1.6);sp.position.y=2.15;g.add(sp)
  const L=new THREE.PointLight(0xff8f45,13,11,1.6);L.position.y=2.3;g.add(L)
  return{f,f2,L,p:squarePoint(t,2.2,.95)}})
const flags=[]
function flag(w,h,m,hang){const g=new THREE.PlaneGeometry(w,h,8,6);if(hang)g.translate(0,-h/2,0);else g.translate(w/2,0,0);const o=new THREE.Mesh(g,m);o.castShadow=true;o.userData={b:g.attributes.position.array.slice(),hang,w,h,ph:Math.random()*6};flags.push(o);return o}
function waveFlags(t){for(const o of flags){if(!o.visible||!o.parent?.visible)continue;const a=o.geometry.attributes.position,b=o.userData.b,u=o.userData
  for(let i=0;i<a.count;i++){const x=b[i*3],y=b[i*3+1],k=u.hang?-y/u.h:x/u.w;a.array[i*3+2]=b[i*3+2]+Math.sin(t*3.1+(u.hang?y*3.2:x*4.2)+u.ph)*.1*k}
  a.needsUpdate=true;o.geometry.computeVertexNormals()}}
const warM=new THREE.MeshStandardMaterial({color:0xc04525,side:THREE.DoubleSide,roughness:.9,envMapIntensity:.2})
for(const t of WIND){const a=ang(t),g=new THREE.Group();g.position.copy(squarePoint(t,0,.95));g.rotation.y=a;scene.add(g);battleOnly.push(g)
  mk(new THREE.CylinderGeometry(.045,.05,2.7,6),darkWood,0,1.35,0,g);mk(new THREE.ConeGeometry(.07,.2,6),brassM,0,2.78,0,g)
  const f=flag(.95,.6,warM,false);f.position.y=2.35;g.add(f)}

// ---------- thành của bốn nhà ----------
const chains=[],auras=[]
const garden=ctex(768,768,(x,w,h)=>{
  x.fillStyle='#663320';x.fillRect(0,0,w,h);lotus(x,w,h)
})
for(let s=0;s<4;s++){
  const g=new THREE.Group(),a=s*Q;g.position.copy(campPoint(s));g.rotation.y=a;g.scale.setScalar(.9);scene.add(g)
  const color=SEAT[s].c
  const active=slab(7.36,-.005,.065,basic(0xffd778),.26,g)
  active.visible=false;turnRims.push(active)
  slab(7.09,.015,.072,antique,.22,g)
  slab(6.91,.08,.043,mat(hex(color,.42),.45,.24),.16,g)
  const inset=ctex(512,512,(x,w,h)=>{
    x.fillStyle=hex(color,.4);x.fillRect(0,0,w,h)
    x.globalAlpha=.38;lotus(x,w,h)
    x.globalAlpha=1;x.lineWidth=5;x.strokeStyle='#fbd289';x.strokeRect(9,9,w-18,h-18)
    const grad=x.createRadialGradient(256,256,10,256,256,305)
    grad.addColorStop(0,'#070404bc');grad.addColorStop(.8,'#150d050a');grad.addColorStop(1,'#15070275')
    x.fillStyle=grad;x.fillRect(0,0,w,h)
  })
  panel(6.8,.17,inset,g)
  for(const [r,y,t,m] of [[2.44,.18,.06,brassM],[2.25,.18,.033,antique]])rim(r,y,t,m,g)
  disc(2.24,.181,.016,mat(hex(color,.22),.37,.24),g)

  const ch=new THREE.Group(),L=new THREE.TorusGeometry(.13,.035,6,12);for(let i=0;i<26;i++){const f=i/26*Math.PI*2,m=new THREE.Mesh(L,ironM);m.position.copy(V(2.28,f,.75+Math.sin(f*3)*.1));m.rotation.order='YXZ';m.rotation.set(i%2?Q:0,f,0);m.scale.set(1.5,1,1);m.castShadow=true;ch.add(m)}
  ch.visible=false;g.add(ch);chains.push(ch)
  const au=new THREE.Mesh(new THREE.RingGeometry(2.3,2.75,48).rotateX(-Q),glowM(HC(SEAT[s].c,1.6),{opacity:.6,side:THREE.DoubleSide}));au.position.y=.2;au.visible=false;g.add(au);auras.push(au)}
// Đích chung hình gạch vuông, sen tám cánh và bốn dải lá.
slab(3.75,.12,.18,brassM,.14)
slab(3.61,.28,.13,lacquer,.12)
panel(3.55,.46,garden)
function ridge(path,r,m,parent){
  const curve=new THREE.CatmullRomCurve3(path)
  return mk(new THREE.TubeGeometry(curve,Math.max(6,path.length),r,6,false),m,0,0,0,parent)
}
const CIT_FIRE=new THREE.Vector3(0,.54,0)
const HG={ring:new THREE.TorusGeometry(.595,.047,8,40),bub:new THREE.SphereGeometry(.95,28,18)}

const ringM=basic(HC(0xffe187,2.2))
const bubM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},c:{value:HC(0x8fb8ff,1)}},
  vertexShader:`varying vec3 vN;varying vec3 vV;varying float vY;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);vY=position.y;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float t;uniform vec3 c;varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=pow(clamp(1.-abs(dot(vN,vV)),0.,1.),2.4);float h=.6+.4*sin(vY*16.-t*4.);gl_FragColor=vec4(c*(f*1.7+.05)*h,1.);}`})
// Tạc quân ngựa từ các tiết diện ngang, gộp hình học theo vật liệu để tái sử dụng.
function sculpture(){
  const piece=new THREE.Group(), enamel=mat(0xffffff,.29,.26)
  const sphere=new THREE.SphereGeometry(1,16,12)
  const oval=(m,x,y,z,w,h,d,tilt=0)=>{
    const o=mk(sphere,m,x,y,z,piece);o.scale.set(w,h,d);o.rotation.x=tilt;return o
  }
  disc(.46,.087,.165,antique,piece,.5)
  disc(.458,.17,.087,enamel,piece)
  disc(.32,.236,.07,brassM,piece,.4)
  rim(.45,.192,.036,brassM,piece)
  rim(.483,.053,.025,brassM,piece)
  const rings=[[.24,0,.298,.316],[.36,-.018,.26,.32],[.54,-.06,.226,.29],[.76,-.105,.192,.235],[.95,-.09,.164,.186],[1.095,-.038,.163,.16],[1.21,.043,.146,.137],[1.285,.07,.091,.084],[1.3,.07,.01,.02]]
  const verts=[],ix=[]
  rings.forEach(([y,z,w,d],i)=>{
    for(let j=0;j<24;j++){
      const k=24*i+j,n=24*i+(j+1)%24
      verts.push(w*Math.sin(j*Math.PI/12),y,z+d*Math.cos(j*Math.PI/12))
      if(i)ix.push(k-24,n-24,k,k,n-24,n)
    }
  })
  const neck=new THREE.BufferGeometry()
  neck.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));neck.setIndex(ix);neck.computeVertexNormals()
  mk(neck,enamel,0,0,0,piece)
  oval(enamel,0,1.085,.134,.177,.191,.252,.48)
  oval(enamel,0,.99,.303,.133,.128,.262,.61)
  oval(enamel,0,.87,.47,.12,.106,.123,.64)
  for(const x of [-1,1]){
    oval(enamel,x*.093,1.306,.027,.043,.135,.063,-.32).rotation.z=-x*.19
    oval(brassM,x*.149,1.123,.218,.043,.05,.057)
    oval(ironM,x*.171,1.124,.218,.025,.03,.034)
    oval(ironM,x*.074,.907,.549,.02,.028,.016)
    ridge([[.11,.84,.49],[.135,.95,.33],[.165,1.055,.17],[.17,1.16,.014],[.12,1.245,-.034]].map(([u,y,z])=>new THREE.Vector3(x*u,y,z)),.017,brassM,piece)
    ridge([[.125,.89,.416],[.202,.817,.083],[.187,.875,-.112]].map(([u,y,z])=>new THREE.Vector3(x*u,y,z)),.013,brassM,piece)
  }
  for(let i=0;i<9;i++){
    const a=i/8
    oval(brassM,0,1.24-.79*a,-.097-.282*Math.sin(a*1.85),.076+.028*a,.156,.076,.88-.73*a)
  }
  const band=rim(.124,.93,.019,brassM,piece)
  band.rotation.x=-.89;band.position.z=.409
  oval(brassM,0,.42,.27,.079,.112,.028)
  const grouped=new Map()
  for(const o of piece.children){
    o.updateMatrix()
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    g.deleteAttribute('uv');g.applyMatrix4(o.matrix)
    if(!grouped.has(o.material))grouped.set(o.material,[])
    grouped.get(o.material).push(g)
  }
  return Array.from(grouped,([m,geos])=>[THREE.mergeGeometries(geos),m===enamel?null:m])
}
const carved=sculpture(),glazes=SEAT.map(s=>mat(s.c,.255,.22,{emissive:s.c,emissiveIntensity:.115}))
function makeHorse(s){
  const out=new THREE.Group(),inn=new THREE.Group();out.add(inn)
  for(const [geometry,m] of carved)mk(geometry,m||glazes[s],0,0,0,inn)
  inn.scale.set(1.03,1.23,1.07)

  const ring=new THREE.Mesh(HG.ring,ringM);ring.rotation.x=-Q;ring.position.y=.06;ring.visible=false;out.add(ring)
  const bub=new THREE.Mesh(HG.bub,bubM);bub.position.y=.75;bub.visible=false;out.add(bub)
  out.userData={inn,ring,bub};return out
}
function posOf(s,h,p,H=G?.H||4){
  if(p<0){const c=campPoint(s,.21);return c.add(new THREE.Vector3(h%2?.9:-.9,0,H===2?0:h<2?-.88:.88).applyAxisAngle(UP,s*Q))}
  if(p<=47)return squarePoint(tileOf(s,p),.18)
  if(p<GOAL)return lanePoint(s,p-48,.18)
  return new THREE.Vector3((h-(H-1)/2)*.69,.47,1.4).applyAxisAngle(UP,s*Q)
}
const face=(o,dx,dz)=>{if(dx||dz)o.rotation.y=Math.atan2(dx,dz)}
function rest(o,s,h,p){const v=posOf(s,h,p);o.scale.setScalar(p===GOAL?.54:1.13);o.position.copy(v);o.rotation.x=o.rotation.z=0;if(p>=0&&p<=47){const n=posOf(s,h,p+1);face(o,n.x-v.x,n.z-v.z)}else if(p===GOAL)face(o,v.x,v.z);else face(o,-v.x,-v.z)}

// ---------- rương, chông, xúc xắc, dấu lượt, đích dự kiến ----------
const chests=[],traps=[]
function makeChest(){const g=new THREE.Group(),wood=mat(0x6b4526,.8)
  mk(new THREE.BoxGeometry(.56,.3,.38),wood,0,.15,0,g)
  const lid=new THREE.Group();lid.position.set(0,.3,-.19);g.add(lid);mk(new THREE.CylinderGeometry(.19,.19,.56,10,1,false,0,Math.PI),wood,0,0,.19,lid).rotation.z=Q
  for(const x of[-.18,.18])mk(new THREE.BoxGeometry(.06,.31,.4),ironM,x,.15,0,g)
  mk(new THREE.BoxGeometry(.1,.12,.04),brassM,0,.25,.2,g)
  const gl=glowSprite(HC(0xffc860,1.5),1.4);gl.position.y=.55;g.add(gl)
  g.userData={lid,gl};scene.add(g);return g}
function makeTrap(){const g=new THREE.Group();const tg=new THREE.TetrahedronGeometry(.11)
  for(let i=0;i<8;i++){const m=mk(tg,steelM,0,0,0,g);m.position.copy(V(i?.18+Math.random()*.14:0,i*.8,.06));m.rotation.set(Math.random()*3,Math.random()*3,0)}
  const rag=mk(new THREE.BoxGeometry(.16,.02,.1),seatMat[0],.22,.03,-.18,g);g.userData.rag=rag;scene.add(g);return g}
function syncBoard(g){
  const ch=g?.ch||[],tr=g?.tr||[]
  while(chests.length<ch.length)chests.push(makeChest())
  while(traps.length<tr.length)traps.push(makeTrap())
  chests.forEach((c,i)=>{if(c.userData.open)return;c.visible=i<ch.length;if(c.visible){c.position.copy(squarePoint(ch[i],.17));c.scale.setScalar(1.28);c.userData.lid.rotation.x=0;c.userData.t=ch[i];c.rotation.y=ang(ch[i])}})
  traps.forEach((c,i)=>{c.visible=i<tr.length;if(c.visible){c.position.copy(squarePoint(tr[i][0],.17));c.userData.rag.material=seatMat[tr[i][1]];c.userData.t=tr[i][0]}})
  battleOnly.forEach(o=>o.visible=!!g?.m)
  tiles.instanceColor.array.set(tilePalette)
  if(!g?.m)for(const t of [...SAFE,...WIND])tiles.setColorAt(t,plainTile)
  tiles.instanceColor.needsUpdate=true
}
function pipTex(v){return ctex(128,128,x=>{const g=x.createLinearGradient(0,0,128,128);g.addColorStop(0,'#f2e8d2');g.addColorStop(1,'#d3c3a0');x.fillStyle=g;x.fillRect(0,0,128,128);x.strokeStyle='#b39f7c';x.lineWidth=6;x.strokeRect(3,3,122,122)
  const P={1:[[64,64]],2:[[36,36],[92,92]],3:[[32,32],[64,64],[96,96]],4:[[36,36],[92,36],[36,92],[92,92]],5:[[32,32],[96,32],[64,64],[32,96],[96,96]],6:[[36,30],[92,30],[36,64],[92,64],[36,98],[92,98]]}[v]
  x.fillStyle=v===1||v===4?'#8e2a22':'#2a1d16';for(const[a,b]of P){x.beginPath();x.arc(a,b,v===1?17:11,0,7);x.fill()}})}
const dieMats=[3,4,1,6,2,5].map(v=>new THREE.MeshStandardMaterial({map:pipTex(v),roughness:.42,envMapIntensity:.6}))
// xúc xắc lớn: cảnh riêng vẽ đè giữa màn hình sau sa bàn, máy quay đang ở góc nào cũng thấy rõ
const dieGeo=new THREE.RoundedBoxGeometry(1,1,1,3,.11)
const dScene=new THREE.Scene(),dCam=new THREE.PerspectiveCamera(30,1,.1,40),dRoot=new THREE.Group(),tray=new THREE.Group()
dScene.environment=scene.environment;dScene.add(dRoot,new THREE.HemisphereLight(0xfff0d6,0x2a2024,1.2))
{const l=new THREE.DirectionalLight(0xffdcae,2.4);l.position.set(-2,6,3);dScene.add(l)}
dCam.position.set(0,5,3.5);dCam.lookAt(0,.4,0);dRoot.visible=false;dRoot.add(tray)
tray.add(new THREE.Mesh(new THREE.CircleGeometry(1.55,48).rotateX(-Q),new THREE.MeshStandardMaterial({color:0x231b17,roughness:.95})))
tray.add(new THREE.Mesh(new THREE.TorusGeometry(1.55,.06,8,64).rotateX(Q),new THREE.MeshStandardMaterial({color:0xb08a4a,metalness:.85,roughness:.35})))
const dShM=new THREE.MeshBasicMaterial({map:ctex(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#000000c0');g.addColorStop(1,'#00000000');x.fillStyle=g;x.fillRect(0,0,64,64)}),transparent:true,depthWrite:false})
const dGlow=new THREE.Mesh(new THREE.RingGeometry(.86,1,48).rotateX(-Q),glowM(HC(0xffc860,1.4),{opacity:0}));dGlow.position.y=.02;dRoot.add(dGlow)
const dice=[0,1].map(()=>{const d=new THREE.Mesh(dieGeo,dieMats),sh=new THREE.Mesh(new THREE.CircleGeometry(.75,24).rotateX(-Q),dShM);sh.position.y=.01;d.userData.sh=sh;dRoot.add(d,sh);return d})
let dHide=0,dTok=0
const hideDice=()=>{clearTimeout(dHide);dTok++;dRoot.visible=false;dRoot.scale.setScalar(1)}
function drawDice(){const w=innerWidth,h=innerHeight,S=Math.round(Math.min(166,Math.max(96,Math.min(w,h)*.2))),W=Math.round(S*dCam.aspect),x=Math.round((w-W)/2),y=Math.round(h*(.5+C.offY)-S/2)
  R3.autoClear=false;R3.setScissorTest(true);R3.setViewport(x,y,W,S);R3.setScissor(x,y,W,S);R3.clearDepth();R3.render(dScene,dCam);R3.setScissorTest(false);R3.setViewport(0,0,w,h);R3.autoClear=true}
const FACE={1:[0,0,0],6:[Math.PI,0,0],2:[-Q,0,0],5:[Q,0,0],3:[0,0,Q],4:[0,0,-Q]}
// Tâm điểm đến có viền tối để đọc được cả trên ô ngà và ô màu.
const marker=new THREE.Mesh(new THREE.RingGeometry(.31,.51,40).rotateX(-Q),basic(0xffd27a))
marker.visible=false;scene.add(marker)
const outline=new THREE.Mesh(new THREE.RingGeometry(.245,.57,40).rotateX(-Q),basic(0x241402))
outline.position.y=-.012;marker.add(outline)
const pathDots=Array.from({length:5},()=>{
  const d=new THREE.Mesh(new THREE.CircleGeometry(.16,16).rotateX(-Q),basic(0x2a170b))
  const center=new THREE.Mesh(new THREE.CircleGeometry(.09,16).rotateX(-Q),basic(0xffcc55))
  center.position.y=.012;d.add(center);d.visible=false;scene.add(d);return d
})
// ---------- hạt hiệu ứng ----------
function parts(n,add){
  const g=new THREE.BufferGeometry(),A=k=>new Float32Array(n*k)
  const S={n,i:0,P:A(3),C:A(3),Z:A(1),O:A(1),v:A(3),life:A(1),max:A(1),s0:A(1),s1:A(1),a0:A(1),gr:A(1),dr:A(1),g}
  g.setAttribute('position',new THREE.BufferAttribute(S.P,3));g.setAttribute('pc',new THREE.BufferAttribute(S.C,3));g.setAttribute('ps',new THREE.BufferAttribute(S.Z,1));g.setAttribute('pa',new THREE.BufferAttribute(S.O,1))
  S.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{px:{value:1}},
    vertexShader:`attribute vec3 pc;attribute float ps;attribute float pa;varying vec3 vC;varying float vA;uniform float px;void main(){vC=pc;vA=pa;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=ps*px*300./max(.1,-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC,vA*(1.-smoothstep(${add?'0.':'.2'},.5,d)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`})
  const o=new THREE.Points(g,S.m);o.frustumCulled=false;o.renderOrder=3;scene.add(o);return S
}
const FXA=parts(1800,1),FXS=parts(800,0),tc=new THREE.Color()
function emit(S,o){const n=o.n||1
  for(let k=0;k<n;k++){const i=S.i,j=i*3,r=o.r||0,ry=o.ry??r;S.i=(S.i+1)%S.n
    S.P[j]=o.p.x+(Math.random()-.5)*2*r;S.P[j+1]=o.p.y+(Math.random()-.5)*2*ry;S.P[j+2]=o.p.z+(Math.random()-.5)*2*r
    let x=Math.random()*2-1,y=Math.random()*2-1,z=Math.random()*2-1;const l=Math.hypot(x,y,z)||1,sp=(o.sp||0)*(.4+Math.random()*.6)
    if(o.flat)y*=.15
    S.v[j]=(o.v?.x||0)+x/l*sp;S.v[j+1]=(o.v?.y||0)+y/l*sp+(o.up||0)*(.5+Math.random()*.5);S.v[j+2]=(o.v?.z||0)+z/l*sp
    const lf=o.l*(.6+Math.random()*.4);S.life[i]=S.max[i]=lf
    const c=o.c2?tc.copy(o.c).lerp(o.c2,Math.random()):o.c;S.C[j]=c.r;S.C[j+1]=c.g;S.C[j+2]=c.b
    S.s0[i]=o.s;S.s1[i]=o.s1??o.s;S.a0[i]=o.a??1;S.gr[i]=o.g??0;S.dr[i]=o.d??0}}
function stepParts(S,dt){
  for(let i=0;i<S.n;i++){if(S.life[i]<=0){S.O[i]=0;continue}
    S.life[i]-=dt;const k=1-Math.max(0,S.life[i])/S.max[i],j=i*3,dr=Math.exp(-S.dr[i]*dt)
    S.v[j+1]+=S.gr[i]*dt;for(let a=0;a<3;a++){S.v[j+a]*=dr;S.P[j+a]+=S.v[j+a]*dt}
    S.Z[i]=S.s0[i]+(S.s1[i]-S.s0[i])*k;S.O[i]=S.a0[i]*(1-k)*Math.min(1,k*10)}
  for(const a of['position','pc','ps','pa'])S.g.attributes[a].needsUpdate=true
}
const sparks=(p,n=40,c=HC(0xffa850,3.2))=>emit(FXA,{p,n,sp:6,up:2.5,l:.7,s:.13,s1:.02,g:-13,d:1.4,c,c2:HC(0xfff0c0,4.5)})
const dust=(p,n=18,r=.4)=>emit(FXS,{p:p.clone().setY(Math.max(p.y,.2)),n,r,ry:.05,sp:1.8,up:.5,flat:1,l:1.2,s:.55,s1:1.5,a:.42,g:.25,d:2.6,c:HC(0x857a68),c2:HC(0x5d554a)})
const gold=(p,n=40)=>emit(FXA,{p,n,r:.3,sp:2.6,up:3.5,l:1.2,s:.12,s1:.03,g:-6,d:.8,c:HC(0xffcf60,3),c2:HC(0xfff2b8,4.5)})
const rings=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,56).rotateX(-Q),glowM(0xffffff));m.visible=false;scene.add(m);return m});let ri=0
function shock(p,c=HC(0xffb060,2),R=6,dur=560){const m=rings[ri++%3];m.visible=true;m.position.copy(p).setY(p.y+.06);m.material.color.copy(c);return tween(dur,k=>{m.scale.setScalar(.4+k*R);m.material.opacity=(1-k)**1.6}).then(()=>m.visible=false)}
function flash(p,c=0xffa050,I=90,dur=480){const L=flashes[fi++%2];L.color.set(c);L.position.copy(p).setY(p.y+1.3);return tween(dur,k=>L.intensity=I*(1-k)**2)}
const pillarM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color()},o:{value:0}},
  vertexShader:`varying float vY;varying vec3 vN;varying vec3 vV;void main(){vY=uv.y;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform vec3 c;uniform float o;varying float vY;varying vec3 vN;varying vec3 vV;void main(){float f=clamp(1.-abs(dot(normalize(vN),normalize(vV))),0.,1.);f=.12+.88*f*f*f;gl_FragColor=vec4(c*o*f*pow(clamp(1.-vY,0.,1.),2.),1.);}`})
const pillars=[0,1,2,3].map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.6,.85,16,24,1,true).translate(0,8,0),pillarM.clone());m.visible=false;scene.add(m);return m})
function pillar(p,c,dur=1400,w=1){const m=pillars.find(m=>!m.visible)||pillars[0];m.visible=true;m.position.copy(p).setY(p.y);m.material.uniforms.c.value.copy(c);return tween(dur,k=>{m.material.uniforms.o.value=Math.sin(Math.PI*Math.min(1,k*1.3))*.75;m.scale.set(w*(1+k*.5),1,w*(1+k*.5))}).then(()=>m.visible=false)}
function makeArrow(){const g=new THREE.Group();mk(new THREE.CylinderGeometry(.016,.016,.85,5),woodM,0,0,0,g);mk(new THREE.ConeGeometry(.04,.14,5),steelM,0,.48,0,g);for(const r of[0,Q])mk(new THREE.BoxGeometry(.09,.16,.006),mat(0xd8ccb0,.9),0,-.34,0,g).rotation.y=r;g.scale.setScalar(1.8);g.visible=false;scene.add(g);return g}
const arrowsM=Array.from({length:20},makeArrow)

// ---------- hoạt ảnh ----------
const anims=new Set()
// tab ẩn thì requestAnimationFrame dừng: cho hoạt ảnh xong ngay để ván không bị treo
const tween=(dur,f)=>new Promise(r=>{if(document.hidden){f(1);r();return}anims.add({t0:performance.now(),dur:Math.max(1,dur),f,r})})
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const a of anims){anims.delete(a);a.f(1);a.r()}})
const SP=RM?.5:1
function hop(o,a,b,dur,ht=.45,cb){face(o,b.x-a.x,b.z-a.z);const inn=o.userData.inn;return tween(dur*SP,k=>{o.position.lerpVectors(a,b,k);o.position.y=a.y+(b.y-a.y)*k+Math.sin(Math.PI*k)*ht;inn.rotation.x=-Math.sin(Math.PI*k)*.3;cb?.(k)}).then(()=>{inn.rotation.x=0})}
function slide(o,b){const a=o.position.clone();return tween(250,k=>o.position.lerpVectors(a,b,k))}
async function rollDice(s,vals){
  hideDice();const n=vals.length,tok=dTok
  const fin=vals.map(v=>new THREE.Quaternion().setFromAxisAngle(UP,Math.random()*6.28).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...FACE[v]))))
  const ax=vals.map(()=>new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize()),spin=new THREE.Quaternion()
  dCam.aspect=n>1?1.6:1;dCam.updateProjectionMatrix();dGlow.material.opacity=0;dRoot.visible=true
  dice.forEach((d,i)=>d.visible=d.userData.sh.visible=i<n)
  await tween(950*SP,k=>{const p=Math.min(1,.6+k*2);tray.scale.set((n>1?1.6:1)*p,1,p)
    vals.forEach((v,i)=>{const d=dice[i],b=Math.abs(Math.cos(k*Math.PI*2.5))*(1-k)**2,sh=d.userData.sh;d.position.set((i-(n-1)/2)*1.2-(1-k)**3*1.4,.5+1.9*b,-((1-k)**2)*.6);spin.setFromAxisAngle(ax[i],(1-k)**2*16);d.quaternion.multiplyQuaternions(spin,fin[i]);sh.position.x=d.position.x;sh.position.z=d.position.z;sh.scale.setScalar(1-b*.5)})})
  if(vals.includes(6)){gold(castleP(s).setY(1.6),24);dGlow.position.x=dice[vals.indexOf(6)].position.x;tween(700,k=>{dGlow.material.opacity=(1-k)*1.2;dGlow.scale.setScalar(.85+k*.75)})}
  dHide=setTimeout(()=>tween(220,k=>{if(tok===dTok)dRoot.scale.setScalar(1-k*k)}).then(()=>{if(tok===dTok)hideDice()}),1000)
}

// ---------- máy quay ----------
const C={az:.9,el:.55,d:40,taz:.9,tel:.55,td:40,off:0,toff:0,offY:0,toffY:0,lx:0,ly:-1,lz:0,sh:0}
let zoom=1,shot=null,camMode=0
try{camMode=(+localStorage.getItem('md-cam')||0)%3}catch{}
const CAMS=[{n:'Toàn cảnh',el:1.165,z:1},{n:'Cận chiến',el:.68,z:.99},{n:'Theo lượt',el:.94,z:1}]
const tall=()=>innerWidth/innerHeight<.8
const camEl=()=>Math.min(1.4,CAMS[camMode].el+(tall()?.12:0))
// nhìn chéo từ thành mình: bốn thành nằm bốn góc màn hình, không thành nào bị Hoàng thành che
const AZO=Q/2+Q
// khung hình trận: lùi máy vừa đủ thấy trọn sa bàn và bốn thành, chừa thanh trên và khối hành động bên dưới
const FITP=[],fc=new THREE.PerspectiveCamera(40,1,.5,700),pv=new THREE.Vector3()
for(const x of [-11.45,11.45])for(const z of [-11.45,11.45])for(const y of [-1,.3])FITP.push(new THREE.Vector3(x,y,z))
for(const t of [...WIND,...SAFE])FITP.push(squarePoint(t,2.94,.95))
function frameBox(el,az,d){const ce=Math.cos(el);fc.aspect=innerWidth/innerHeight;fc.updateProjectionMatrix();fc.position.set(d*ce*Math.sin(az),-1+d*Math.sin(el),d*ce*Math.cos(az));fc.lookAt(0,-1,0);fc.updateMatrixWorld()
  const b=[9,-9,9,-9];for(const p of FITP){pv.copy(p).project(fc);if(pv.z>1)return[-9,9,-9,9];b[0]=Math.min(b[0],pv.x);b[1]=Math.max(b[1],pv.x);b[2]=Math.min(b[2],pv.y);b[3]=Math.max(b[3],pv.y)}return b}
const sideLayout=matchMedia('(min-aspect-ratio: 13/10)')
let tourPaused=false
function snapCamera(){
  Object.assign(C,{az:C.taz,d:C.td,el:C.tel,off:C.toff,offY:C.toffY,lx:0,ly:-1,lz:0})
}
function resetCamera(){
  shot=null;zoom=1
  if(screen==='game'){camMode=0;camTitle();try{localStorage.setItem('md-cam','0')}catch{}}
  C.tel=screen==='game'?camEl():screen==='tour'?(tall()?1.24:1.05):.87
  aimAz(CA(Math.max(0,mySeat()))+AZO);fitCam()
}
function fitCam(){
  const w=innerWidth,h=innerHeight,wide=sideLayout.matches
  if(screen==='home'||screen==='lobby')return
  let T,B,L,R
  if(screen==='tour'){
    T=42;B=85;L=R=14
  }else if(wide){
    T=h<520?32:48;B=Math.min(94,h*.12);L=R=Math.min(245,w*.18)
  }else{
    T=Math.min(148,h*.18);B=Math.min(198,h*.235);L=R=11
  }
  const el=C.tel,az=C.taz
  let lo=10,hi=520
  for(let i=0;i<17;i++){
    const d=(lo+hi)/2,b=frameBox(el,az,d)
    if(b[1]-b[0]<=2*(w-L-R)/w&&b[3]-b[2]<=2*Math.max(120,h-T-B)/h)hi=d
    else lo=d
  }
  const b=frameBox(el,az,hi)
  C.td=hi*zoom*(screen==='game'?CAMS[camMode].z:1)
  C.toff=(L-R)/(2*w)-(b[0]+b[1])/4
  C.toffY=(B-T)/(2*h)-(b[2]+b[3])/4
}

function resize(){const w=innerWidth,h=innerHeight;R3.setPixelRatio(PR());R3.setSize(w,h,false);FXA.m.uniforms.px.value=FXS.m.uniforms.px.value=PR()*h*1.37/300;cam.aspect=w/h;if(screen==='game')C.tel=camEl();fitCam()}
function aimAz(a){C.taz=a+Math.PI*2*Math.round((C.az-a)/(Math.PI*2))}
const near=a=>a+Math.PI*2*Math.round((C.az-a)/(Math.PI*2))
// cảnh quay điện ảnh: tạm dời máy tới chỗ đang có biến, xong thì trả về góc cũ
function cine(o){if(camMode!==1||RM||role==='demo'||document.hidden||screen!=='game')return;shot={k:3.4,ly:.6,...o,az:near(o.az)}}
const endShot=()=>{shot=null}
const sideAz=(a,b,k=.85)=>{const d=b.clone().sub(a).setY(0).normalize(),w=new THREE.Vector3(d.z,0,-d.x).multiplyScalar(k).sub(d.multiplyScalar(.55));return Math.atan2(w.x,w.z)}
function camUpdate(dt){
  const T=shot||{az:C.taz,el:C.tel,d:C.td,lx:0,ly:-1,lz:0},f=1-Math.exp(-dt*(shot?shot.k:3.5))
  if(shot?.follow){T.lx=shot.follow.position.x;T.lz=shot.follow.position.z}
  for(const k of['az','el','d','lx','ly','lz'])C[k]+=(T[k]-C[k])*f
  const g=1-Math.exp(-dt*4);C.off+=((shot?0:C.toff)-C.off)*g;C.offY+=((shot?0:C.toffY)-C.offY)*g
  for(const n of laneNumbers)n.rotation.y=C.az
  const ce=Math.cos(C.el);cam.position.set(C.lx+C.d*ce*Math.sin(C.az),C.ly+C.d*Math.sin(C.el),C.lz+C.d*ce*Math.cos(C.az));cam.lookAt(C.lx,C.ly,C.lz)
  if(C.sh>.003&&camMode===1&&!RM){cam.position.x+=(Math.random()-.5)*C.sh;cam.position.y+=(Math.random()-.5)*C.sh;C.sh*=Math.exp(-dt*7)}
  const w=innerWidth,h=innerHeight;cam.setViewOffset(w,h,-C.off*w,C.offY*h,w,h)
}
const cv=$('world'),pts2=new Map();let drag=null
const pinch=()=>{const p=[...pts2.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}
cv.addEventListener('pointerdown',e=>{tourPaused=true;cv.setPointerCapture(e.pointerId);pts2.set(e.pointerId,{x:e.clientX,y:e.clientY});drag={x:e.clientX,y:e.clientY,moved:pts2.size>1?99:0,az:C.taz,el:C.tel,pd:pinch(),z:zoom}})
cv.addEventListener('pointermove',e=>{
  if(pts2.has(e.pointerId))pts2.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(!drag){if(G?.ph==='move')hover(e);return}
  if(pts2.size>1){const d=pinch();if(drag.pd&&d){zoom=Math.min(1.45,Math.max(.3,drag.z*drag.pd/d));fitCam()}return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved=Math.max(drag.moved,Math.abs(dx)+Math.abs(dy))
  if(drag.moved>5){shot=null;C.taz=drag.az-dx*.008;C.tel=Math.min(1.35,Math.max(.25,drag.el+dy*.005));fitCam()}})
cv.addEventListener('dblclick',resetCamera)
const up=e=>{pts2.delete(e.pointerId);if(drag&&drag.moved<6&&!pts2.size&&e.type==='pointerup')clickBoard(e);if(!pts2.size)drag=null}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up)
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.min(1.45,Math.max(.3,zoom*(1+Math.sign(e.deltaY)*.08)));fitCam()},{passive:false})
cv.addEventListener('pointerleave',()=>showPath(null))
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2()
function pickHorse(e){ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ndc,cam)
  for(const hit of ray.intersectObjects(HS.flat().map(o=>o.userData.inn),true)){let o=hit.object;while(o&&!o.userData.sh)o=o.parent;if(o&&canMove(o.userData.sh))return o.userData.sh}
  let best=24,result=null
  for(const h of G?.lg||[]){if(!canMove([G.tu,h]))continue
    const p=HS[G.tu][h].position.clone();p.y+=.55;p.project(cam)
    const d=Math.hypot((p.x-ndc.x)*innerWidth/2,(p.y-ndc.y)*innerHeight/2)
    if(d<best){best=d;result=[G.tu,h]}}
  return result}
const canMove=k=>!!(k&&G?.s==='play'&&G.ph==='move'&&G.tu===k[0]&&ctrlOf(k[0])==='me'&&G.lg.includes(k[1])&&!busy()&&!pending)
function showPath(mv,k){marker.visible=!!mv;pathDots.forEach(d=>d.visible=false);if(!mv)return;const[s,h]=k
  marker.position.copy(posOf(s,h,mv.to)).setY(mv.to===GOAL?.72:.2);marker.material.color.copy(mv.kick?HC(0xff5a3a,2.2):HC(0xffd27a,1.8))
  mv.path.slice(0,-1).forEach((q,i)=>{const d=pathDots[i];if(d){d.visible=true;d.position.copy(posOf(s,h,q)).setY(.2)}})}
function hover(e){const k=pickHorse(e),ok=canMove(k);cv.classList.toggle('pick',ok);showPath(ok?moveFor(G,k[0],k[1],G.dv):null,k)}
function clickBoard(e){if(G?.ph!=='move')return;const k=pickHorse(e);if(canMove(k)){showPath(null);send('move',k[1])}}

// ---------- âm thanh: tổng hợp bằng WebAudio, có vang như sân thành ----------
let AC=null,muted=false,OUT=null,REV=null,NB=null,amb=null
try{muted=localStorage.getItem('md-mute')==='1'}catch{}
function audio(){
  if(AC)return AC
  AC=new AudioContext();OUT=AC.createGain();OUT.gain.value=muted?0:.9
  const comp=AC.createDynamicsCompressor();OUT.connect(comp).connect(AC.destination)
  const len=AC.sampleRate*2.4,ir=AC.createBuffer(2,len,AC.sampleRate)
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
  REV=AC.createConvolver();REV.buffer=ir;const wet=AC.createGain();wet.gain.value=.24;REV.connect(wet).connect(OUT)
  NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const nd=NB.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1
  return AC
}
const wake=()=>{try{audio();AC.resume();ambience()}catch{}}
addEventListener('pointerdown',wake,{once:true});addEventListener('keydown',wake,{once:true})
const ok=()=>AC&&!muted&&role!=='demo'
function bus(rv){const g=AC.createGain();g.connect(OUT);if(rv){const s=AC.createGain();s.gain.value=rv;g.connect(s).connect(REV)}return g}
function tone(f,d=.15,type='sine',v=.12,f2=0,at=0,rv=.25){
  if(!ok())return
  const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain()
  o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d)
  o.connect(g).connect(bus(rv));o.start(t);o.stop(t+d+.05)
}
function noise(d=.2,v=.2,type='bandpass',f=1000,q=1,at=0,f2=0,rv=.25){
  if(!ok())return
  const t=AC.currentTime+at,s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain()
  s.buffer=NB;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);fl.Q.value=q
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0008,t+d)
  s.connect(fl).connect(g).connect(bus(rv));s.start(t,Math.random()*.5);s.stop(t+d+.05)
}
const metal=(f=600,v=.08,at=0,d=.7)=>[1,2.76,5.4,8.93].forEach((m,i)=>tone(f*m,d/(1+i*.5),'sine',v/(1+i*.8),0,at,.45))
function horn(f=147,d=1.1,at=0,v=.11){
  if(!ok())return
  const t=AC.currentTime+at,fl=AC.createBiquadFilter(),g=AC.createGain();fl.type='lowpass'
  fl.frequency.setValueAtTime(260,t);fl.frequency.linearRampToValueAtTime(1500,t+.22);fl.frequency.linearRampToValueAtTime(800,t+d)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.12);g.gain.setValueAtTime(v,t+d-.25);g.gain.linearRampToValueAtTime(0,t+d)
  fl.connect(g).connect(bus(.55))
  for(const[m,dt]of[[1,0],[1.5,4],[2,-3]]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f*m;o.detune.value=dt;o.connect(fl);o.start(t);o.stop(t+d+.05)}
}
// vó ngựa trên đất: chỉ còn tiếng trầm, bỏ dải cao gây "cạch"
const clop=at=>{noise(.07,.13,'lowpass',420,.7,at,0,.1);tone(105,.09,'sine',.13,52,at,.08);noise(.06,.08,'lowpass',360,.7,at+.09,0,.1);tone(92,.08,'sine',.09,48,at+.09,.08)}
const SFX={
  dice:()=>{for(let i=0;i<4;i++){const at=i*.13+Math.random()*.04;noise(.07,.16-i*.03,'bandpass',520+Math.random()*300,1.2,at,0,.15);tone(140+Math.random()*40,.08,'sine',.09,80,at,.1)}},
  hop:()=>clop(0),
  neigh:()=>{tone(640,.55,'sawtooth',.035,360,0,.35);tone(820,.35,'sawtooth',.02,980,.06,.35);noise(.3,.05,'bandpass',1800,2,0,900,.3)},
  kick:()=>{tone(110,.55,'sine',.5,32,0,.3);noise(.4,.55,'lowpass',2600,.7,0,260,.35);metal(520,.13,0,1);noise(.12,.3,'highpass',3200,.7,0,0,.3)},
  whoosh:()=>noise(.65,.22,'bandpass',380,1.2,0,2600,.2),
  thud:()=>{tone(90,.28,'sine',.32,42,0,.2);noise(.22,.22,'lowpass',650,.7,0,0,.2)},
  chest:()=>{noise(.16,.18,'bandpass',600,2,0,0,.2);for(let i=0;i<10;i++)tone(2200+rnd(2400),.2,'sine',.045,0,.1+i*.045,.45)},
  trap:()=>{metal(940,.08);noise(.3,.3,'highpass',2600,1,0,0,.3);tone(220,.4,'sawtooth',.05,90,.02,.3)},
  card:()=>{tone(392,.6,'triangle',.07,0,0,.55);tone(587,.6,'triangle',.05,0,.06,.55);noise(.45,.07,'bandpass',3000,1,0,6500,.45)},
  horn:()=>horn(),
  chain:()=>{for(let i=0;i<8;i++){const at=i*.065+Math.random()*.03;noise(.06,.17,'bandpass',3500+rnd(2500),6,at,0,.3);metal(1100+rnd(600),.025,at,.3)}},
  shield:()=>{[523,659,784,1046].forEach((f,i)=>tone(f,1.3,'sine',.045,0,i*.05,.65));metal(1500,.04,0,1.2)},
  wind:()=>noise(.95,.2,'bandpass',300,.8,0,1500,.3),
  arrows:()=>{for(let i=0;i<16;i++)noise(.4,.06,'bandpass',4200,8,i*.045+Math.random()*.05,1700,.2);for(let i=0;i<12;i++)noise(.08,.2,'lowpass',900,1,.6+i*.05+Math.random()*.04,0,.2)},
  charge:()=>{horn(147,.9,0,.1);horn(196,.9,.12,.07);for(let i=0;i<9;i++)clop(.35+i*.13)},
  gold:()=>{[784,988,1175,1568,1976].forEach((f,i)=>tone(f,1,'sine',.055,0,i*.08,.65));noise(1.2,.05,'bandpass',5000,2,0,9000,.5)},
  home:()=>[523,659,784,1046].forEach((f,i)=>{tone(f,1.5,'sine',.07,0,i*.12,.6);tone(f*2.01,1.1,'sine',.02,0,i*.12,.6)}),
  win:()=>{let at=0;for(const[f,d]of[[196,.35],[262,.35],[330,.35],[392,1.3]]){horn(f,d+.1,at,.1);at+=d}setTimeout(()=>sfx('home'),1100)},
  turn:()=>metal(740,.05,0,.9),
  six:()=>tone(880,.25,'triangle',.06,1320,0,.4),
  s3:()=>{tone(300,.55,'sawtooth',.06,110,0,.3);sfx('neigh')},
  no:()=>tone(200,.3,'triangle',.06,140,0,.2),
  rv:()=>tone(330,.4,'triangle',.05,660,0,.4)
}
const sfx=k=>{try{SFX[k]?.()}catch{}}
// âm nền: gió thổi qua thung lũng, kèm nhạc nền, chạy cả ở màn chính
function ambience(){
  if(amb||!AC)return
  amb=AC.createGain();amb.gain.value=.9;amb.connect(OUT)
  const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=360;const g=AC.createGain();g.gain.value=.03;s.connect(f).connect(g).connect(amb);s.start()
  const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.06;lg.gain.value=170;lfo.connect(lg).connect(f.frequency);lfo.start()
  music()
}
// nhạc nền: bè trầm ngân như đàn quay tay, lute gảy hợp âm rải, sáo dọc hát giai điệu; Rê Dorian, nhịp 3/4, ~2 phút một vòng
function music(){
  const E=60/72/2,M=n=>440*2**((n-69)/12),mg=AC.createGain(),now=AC.currentTime
  mg.gain.setValueAtTime(0,now);mg.gain.linearRampToValueAtTime(1.1,now+5);mg.connect(OUT);const mr=AC.createGain();mr.gain.value=.45;mg.connect(mr).connect(REV)
  const dl=AC.createBiquadFilter();dl.type='lowpass';dl.frequency.value=380;const dg=AC.createGain();dg.gain.value=.026;dl.connect(dg).connect(mg)
  for(const[n,dt]of[[38,0],[38,6],[45,-4],[50,3]]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=M(n);o.detune.value=dt;o.connect(dl);o.start()}
  const lf=AC.createOscillator(),lg=AC.createGain();lf.frequency.value=.05;lg.gain.value=120;lf.connect(lg).connect(dl.frequency);lf.start()
  const env=(t,v,a,d)=>{const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+d);g.connect(mg);return g}
  const osc=(type,f,t,d,to)=>{const o=AC.createOscillator();o.type=type;o.frequency.value=f;o.connect(to);o.start(t);o.stop(t+d+.1);return o}
  const lute=(n,t,d,v)=>{const f=M(n),fl=AC.createBiquadFilter();fl.type='lowpass';fl.Q.value=1.2;fl.frequency.setValueAtTime(Math.min(3800,f*6),t);fl.frequency.exponentialRampToValueAtTime(f*1.4,t+.35);fl.connect(env(t,v,.014,d));osc('sawtooth',f,t,d,fl);osc('triangle',f*2.003,t,d,fl)}
  const flute=(n,t,d,v)=>{const f=M(n),g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.09);g.gain.setValueAtTime(v,t+Math.max(.1,d-.1));g.gain.linearRampToValueAtTime(0,t+d+.08);g.connect(mg)
    const o=osc('triangle',f,t,d,g),h=AC.createGain();h.gain.value=.22;h.connect(g);const o2=osc('sine',f*2,t,d,h),vg=AC.createGain();vg.gain.value=f*.007;vg.connect(o.frequency);vg.connect(o2.frequency);osc('sine',5.2,t,d,vg)}
  const drum=(t,v)=>osc('sine',95,t,.35,env(t,v,.006,.35)).frequency.exponentialRampToValueAtTime(48,t+.3)
  // hợp âm từng ô nhịp: Rê thứ, Đô, Rê thứ, La thứ, Fa, Đô, La thứ, Rê thứ
  const CH=[[50,53,57],[48,52,55],[50,53,57],[45,48,52],[53,57,60],[48,52,55],[45,48,52],[50,53,57]],AR=[0,2,4,2,3,2]
  const on=m=>m.map(b=>{const o={};for(let i=0,e=0;i<b.length;i+=2){o[e]=[b[i],b[i+1]];e+=b[i+1]}return o})
  const A=on([[69,2,74,2,72,1,69,1],[67,3,64,1,67,2],[65,2,69,2,74,2],[76,4,72,2],[72,2,69,1,72,1,77,2],[76,3,74,1,72,2],[69,2,71,1,72,1,64,2],[62,6]])
  const B=on([[74,1,76,1,77,2,76,1,74,1],[76,2,72,2,67,2],[69,1,72,1,74,3,69,1],[72,2,71,1,69,1,64,2],[65,1,69,1,72,2,77,2],[79,3,77,1,76,2],[76,2,74,1,72,1,71,2],[74,6]])
  const SEQ=[[0],[A,lute],[B,flute],[0],[B,lute],[A,flute]]
  let nx=0,st=0
  setInterval(()=>{
    if(muted||document.hidden){nx=0;return}
    if(!nx)nx=AC.currentTime+.15
    while(nx<AC.currentTime+.7){
      const bar=(st/6|0)%8,e=st%6,[mel,ins]=SEQ[(st/48|0)%SEQ.length],c=CH[bar],tn=[...c,...c.map(x=>x+12)]
      lute(tn[AR[e]],nx,1.3,.018)
      if(!e)lute(c[0]-12,nx,2.4,.03)
      const m=mel&&mel[bar][e];if(m)ins===lute?lute(m[0],nx,m[1]*E*2.2,.045):flute(m[0],nx,m[1]*E,.03)
      if(mel&&(e===0||e===4))drum(nx,e?.03:.06)
      nx+=E;st++
    }
  },160)
}

// ---------- giao diện ----------
const ICON={
  swords:'<path d="M3 3l4 1 12 13-2 2L4 7zM14 20l6-6m-2 4 3 3M14 9l3-5 4-1-1 4-4 4M8 14l-3 3 2 2 3-3m0 4-6-6m2 4-3 3"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1M5 13l4 1M15 10l4-1m-4 5 4-1"/>',
  die:'<rect x="3" y="3" width="18" height="18" rx="3"/><path stroke-width="3" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',dd:'<rect x="2.5" y="8" width="10" height="10" rx="2"/><rect x="11.5" y="3" width="10" height="10" rx="2"/><circle cx="7.5" cy="13" r=".8"/><circle cx="16.5" cy="8" r=".8"/>',
  sh:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',wg:'<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
  tr:'<path d="M3 19h18M5 19l2-8 2 8M10 19l2-10 2 10M15 19l2-8 2 8"/>',op:'<path d="M5 21V9a7 7 0 0 1 14 0v12M9 21v-8h6v8"/>',
  fz:'<path d="M9 15l6-6"/><path d="M10 7l1-1a4 4 0 0 1 6 6l-1 1M14 17l-1 1a4 4 0 0 1-6-6l1-1"/>',
  cg:'<path d="M7 20v-9a5 5 0 0 1 10 0v9"/><path d="M5 20h4M15 20h4M9 10h.01M15 10h.01M12 3v3"/>',td:'<path d="M5 21V8h3V5h2v3h4V5h2v3h3v13z"/><path d="M10 21v-5h4v5"/>',
  mt:'<path d="M6 3v13M12 5v14M18 3v13"/><path d="M3 13l3 3 3-3M9 16l3 3 3-3M15 13l3 3 3-3"/>',tm:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  spear:'<path d="M3 21L15 9"/><path d="M15 9l1-5 5-1-1 5z"/><path d="M12 10l2 2"/>',blade:'<path d="M12 2v13"/><path d="M8.5 15h7M12 15v3"/><circle cx="12" cy="20" r="1.6"/><path d="M6 12c-1.6-2.4.4-4.4.4-7 1.8 1.6 2 3.6 1.2 5.4M18 12c1.6-2.4-.4-4.4-.4-7-1.8 1.6-2 3.6-1.2 5.4"/>',
  flag:'<path d="M5 21V3"/><path d="M5 4h14l-3 4 3 4H5"/><path d="M8 7h5M8 9h3"/>',boat:'<path d="M3 12h18l-2.5 4.5h-13z"/><path d="M12 12V4l6 6h-6"/><path d="M3 20c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0"/>',swap:'<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  snd:'<path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',mute:'<path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.5"/>',cam:'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  exit:'<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/>',plus:'<path d="M12 5v14M5 12h14"/>',play:'<path d="M7 4l12 8-12 8z"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .5 3 2.5 3 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'}
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`
// Tướng chưa có tranh chân dung: ấn trống đồng mang biểu tượng tuyệt kỹ, đổi sang tranh khi có
function sealSvg(x){const c=new THREE.Color(x.c),hx=k=>'#'+c.clone().multiplyScalar(k).getHexString()
  const star=Array.from({length:14},(_,i)=>{const a=i*Math.PI/7,P=(r,d)=>(50+r*Math.sin(a+d)).toFixed(1)+' '+(66-r*Math.cos(a+d)).toFixed(1);return 'M'+P(23,0)+'L'+P(9,.2)+'L'+P(9,-.2)+'Z'}).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 170"><defs><linearGradient id="b" x2="0" y2="1"><stop offset="0" stop-color="${hx(.55)}"/><stop offset=".55" stop-color="${hx(.22)}"/><stop offset="1" stop-color="#0b0705"/></linearGradient><radialGradient id="g" cx=".5" cy=".39" r=".42"><stop offset="0" stop-color="${hx(1.1)}" stop-opacity=".55"/><stop offset="1" stop-color="${hx(1)}" stop-opacity="0"/></radialGradient></defs>`+
    `<rect width="100" height="170" fill="url(#b)"/><rect width="100" height="170" fill="url(#g)"/><g fill="none" stroke="#e8c47e" opacity=".38"><circle cx="50" cy="66" r="27"/><circle cx="50" cy="66" r="30" stroke-dasharray="1.2 2.2" stroke-width="2.4"/><circle cx="50" cy="66" r="34"/><circle cx="50" cy="66" r="41" stroke-dasharray="5 3"/><circle cx="50" cy="66" r="46"/></g>`+
    `<path d="${star}" fill="#e8c47e" opacity=".16"/><circle cx="50" cy="66" r="22" fill="#0b0705" opacity=".5"/><g transform="translate(32 48) scale(1.5)" fill="none" stroke="#f4d08a" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${ICON[x.k]}</g></svg>`}
const ART=GEN.map((x,i)=>i<4?`--pos:${1+i*98/3}%`:`--art:url('data:image/svg+xml,${encodeURIComponent(sealSvg(x))}');--bs:100%;--pos:50%`)
const cardHTML=(c,attr='')=>`<button class="card" ${attr}>${svg(c)}<span><b>${CARDS[c].n}</b><i>${CARDS[c].d}</i></span></button>`
$('bHost').insertAdjacentHTML('afterbegin',svg('plus'));$('bJoin').insertAdjacentHTML('afterbegin',svg('users'))
$('bBack').innerHTML=svg('exit');$('bHelp').innerHTML=svg('book');$('bLeave').innerHTML=svg('exit');$('bEmo').innerHTML=svg('chat');$('bHClose').innerHTML=svg('x');$('bCam').innerHTML=svg('cam')
const setSnd=()=>{$('bSnd').innerHTML=svg(muted?'mute':'snd');$('bSnd').setAttribute('aria-pressed',String(!muted))};setSnd()
$('hCards').innerHTML=CK.map(c=>cardHTML(c,'tabindex="-1"')).join('')
$('hUlt').innerHTML=GEN.map(u=>`<button class="card" tabindex="-1" style="--c:${u.c}">${svg(u.k)}<span><b>${u.n}</b><i>${u.h}. ${u.d}</i></span></button>`).join('')
const EMO=['Hay quá!','Ối giời ơi','Nhanh lên nào','Xin lỗi nha','Cảm ơn nhé','Ván hay!']
$('emo').innerHTML=EMO.map((m,i)=>`<button data-x="${i}">${m}</button>`).join('')
const numberEls=Array.from({length:4},(_,i)=>{
  const b=document.createElement('button')
  b.className='horseNumber';b.textContent=i+1;b.hidden=true
  b.ariaLabel='Đi ngựa '+(i+1)
  b.onpointerenter=()=>{if(canMove([G.tu,i]))showPath(moveFor(G,G.tu,i,G.dv),[G.tu,i])}
  b.onclick=()=>{if(canMove([G.tu,i]))send('move',i)}
  $('tags').append(b);return b
})
const tagEls=[0,1,2,3].map(s=>{const d=document.createElement('div');d.className='tag';d.hidden=true;d.style.setProperty('--c',SEAT[s].c);d.innerHTML='<span></span><i></i>';$('tags').append(d);return d})
function toast(m){if(!m||screen==='home'&&$('online').hidden)return;const d=document.createElement('div');d.textContent=m;$('toast').append(d);while($('toast').children.length>1)$('toast').firstChild.remove();setTimeout(()=>{d.style.opacity=0;setTimeout(()=>d.remove(),400)},1800)}
function flashText(id,html,ms,c){if(role==='demo'||screen!=='game')return;const el=$(id);if(c)el.style.setProperty('--c',c);el.innerHTML=html;el.hidden=false;el.classList.remove('go');void el.offsetWidth;el.classList.add('go');clearTimeout(el._t);el._t=setTimeout(()=>el.hidden=true,ms)}
const cast=(title,sub,c)=>flashText('cast',esc(title),1350,c)
const stamp=t=>flashText('boom',esc(t),980)

// ---------- trạng thái ----------
let G=null,role=null,screen='home',myPeer=null,net=null,roomApi=null,lobbyPeers=[],t0=0,tmr=0,lastWait=0,ak=0,ek2=0,pending=false,hostSeen=0,known=new Set()
let HS=[[],[],[],[]],disp=[[],[],[],[]],curId=null,seenK=0,lastTs=-1,turnT=0,Q2=[],playing=false
const lastA=new Map(),lastE=new Map()
let myName=''
try{myName=localStorage.getItem('md-name')||''}catch{}
if(!myName)myName='Kỵ sĩ'
$('name').value=myName
const isMine=s=>{const P=G?.P?.[s];return !!P&&!P.b&&(role==='solo'?P.id==='me':P.id===myPeer)}
function ctrlOf(s){const P=G?.P?.[s];if(!P)return null;if(P.b||P.off||role==='demo')return 'bot';return isMine(s)?'me':'human'}
const mySeat=()=>[0,1,2,3].find(isMine)??-1
const busy=()=>playing||Q2.length>0
const nm=s=>nameOf(G,s)
const castleP=s=>campPoint(s,.2)
const setTag=()=>{
  $('roomTag').textContent=G?.code?'Phòng '+G.code.toUpperCase():screen==='game'?(G.m?'Chiến trận':'Cổ điển'):''
}

function show(w){screen=w;document.body.dataset.screen=w;$('home').hidden=w!=='home';$('lobby').hidden=w!=='lobby';$('hud').hidden=w!=='game';$('bLeave').hidden=w==='home';$('bEmo').hidden=w==='home'||w==='tour'||role==='solo';$('emo').hidden=true;if(w!=='game')$('end').hidden=true;shot=null
  closeMenu();clearInfo();closeRoster();$('turn').replaceChildren();$('tour').hidden=w!=='tour';$('online').hidden=true;$('log').textContent='';$('toast').replaceChildren()
  numberEls.forEach(el=>el.hidden=true)
  $('cast').hidden=$('boom').hidden=true
  setTag();zoom=1;C.tel=w==='game'?camEl():w==='tour'?(tall()?1.24:1.05):.87;fitCam();snapCamera();updateTags()}
  
function buildHorses(g,fromStart){
  warmupFrames=4
  R3.shadowMap.needsUpdate=true
  HS.flat().forEach(o=>scene.remove(o));HS=[[],[],[],[]];disp=[[],[],[],[]]
  g.P.forEach((P,s)=>{if(!P)return;for(let h=0;h<g.H;h++){const o=makeHorse(s);o.userData.sh=[s,h];scene.add(o);HS[s][h]=o;disp[s][h]=fromStart?-1:g.x[s][h];rest(o,s,h,disp[s][h])}})
}
function view(g){
  if(!g)return
  pending=false
  if(g.s==='lobby'){if(screen!=='lobby')show('lobby');curId=0;hideDice();renderLobby(g);return}
  if(g.id!==curId){curId=g.id;const rp=!g.E.length||g.E[0].k===1;buildHorses(g,rp);seenK=rp?0:g.ek;Q2.length=0;syncBoard(g);hideDice();lastTs=-1
    if(role!=='demo'){show('game');const s=mySeat();aimAz(CA(s>=0?s:g.tu)+AZO);fitCam();snapCamera();if(rp&&!RM)sfx('horn')}}
  for(const e of g.E)if(e.k>seenK)Q2.push(e)
  seenK=Math.max(seenK,g.ek)
  if(g.ts!==lastTs){lastTs=g.ts;turnT=performance.now()
    if(g.s==='play'&&role!=='demo'){if(ctrlOf(g.tu)==='me')setTimeout(()=>sfx('turn'),lastWait);if(camMode===2)setTimeout(()=>{if(G===g&&screen==='game'&&!shot)aimAz(CA(g.tu)+AZO)},lastWait)}}
  setTag();drain();hud();if(g.ek===0)snapCamera()
}
async function drain(){
  if(playing)return;playing=true
  while(Q2.length){const e=Q2.shift();try{await play(e)}catch(err){console.error(err);endShot()}}
  playing=false;settle();hud()
  if(G?.s==='end'){showEnd()}
}
async function play(e){
  movingSeat=e.s
  if(e.t==='rl')$('log').textContent=''
  if(e.t==='mv')$('log').textContent=nm(e.s)+(e.kk.length?' đá ngựa đối thủ':e.f===-1?' xuất quân':' tiến '+e.p.length+' ô')
  if(e.t==='no')$('log').textContent='Không có nước đi'
  if(e.t==='cd')$('log').textContent=nm(e.s)+' dùng '+CARDS[e.c].n
  if(e.t==='ul')$('log').textContent=nm(e.s)+' dùng '+GEN[e.u].n
  if(e.t==='fz')$('log').textContent=nm(e.s)+' bị xích'
  hud()
  if(e.t==='rl'){sfx('dice');await rollDice(e.s,e.d);$('log').textContent=nm(e.s)+' đổ được '+e.d.join(' và ');if(e.d.includes(6))sfx('six');return}
  if(e.t==='cd'){sfx('card');cast(CARDS[e.c].n,nm(e.s),SEAT[e.s].c);await cardFx(e);if(e.h!=null)await playMove(e);return}
  if(e.t==='ul'){cast(GEN[e.u].n,`Tuyệt kỹ của ${GEN[e.u].h} · ${nm(e.s)}`,SEAT[e.s].c);await ultFx(e);return}
  if(e.t==='mv'){await playMove(e);return}
  if(e.t==='no'){sfx('no');await sleep(450*SP);return}
  if(e.t==='fz'){sfx('chain');const ch=chains[e.s];ch.visible=true;await tween(600,k=>ch.rotation.y=Math.sin(k*Math.PI*4)*.06);ch.visible=false;return}
  if(e.t==='s3'){sfx('s3');stamp('Loạn ngựa!');toast(`${nm(e.s)} đổ ba lần 6, ngựa hoảng loạn và mất lượt`);await sleep(850*SP);return}
  if(e.t==='win'){sfx('win');if(e.r)toast(`Hết ${G.q} vòng. ${nm(e.s)} nhiều điểm nhất`);winFx(e.s);await sleep(1000*SP)}
}
async function cardFx(e){
  const s=e.s,cp=castleP(s)
  if(e.c==='dd'){sfx('gold');gold(cp.clone().setY(1),36);flash(cp,0xffd27a,50);await sleep(500*SP)}
  if(e.c==='sh'){sfx('shield');pillar(cp,HC(0x8fb8ff,.9),1100,1.4);marks();HS[s].forEach(o=>{const b=o.userData.bub;tween(450,k=>b.scale.setScalar(.05+k*.95))});await sleep(650*SP)}
  if(e.c==='wg'){sfx('wind');emit(FXA,{p:cp.clone().setY(.9),n:50,r:1.6,ry:.6,sp:4,l:.8,s:.16,s1:.04,c:HC(0xdfe8ff,1.5),d:1});await sleep(500*SP)}
  if(e.c==='tr'){sfx('trap');syncBoard(G);const tp=squarePoint(e.tl,.25),t=traps.find(c=>c.visible&&c.userData.t===e.tl);dust(tp,14,.3);sparks(tp,16,HC(0xcfd8e8,2.6));if(t)await tween(350,k=>t.scale.set(1,Math.max(.01,k),1));else await sleep(350)}
  if(e.c==='op'){sfx('horn');flash(cp,0xffb060,70);dust(cp,22,.9);await sleep(450*SP)}
  if(e.c==='fz'){sfx('chain');const ch=chains[e.o];ch.visible=true;flash(castleP(e.o),0x9fb4d8,50);await tween(520,k=>{ch.scale.setScalar(1.7-.7*k);ch.position.y=(1-k)*2.5});ch.position.y=0}
}
async function ultFx(e){
  const s=e.s,cp=castleP(s),c=HC(SEAT[s].c,1.6),id=GEN[e.u].id
  if(id==='qk'){const o=HS[s][e.h];if(!o)return;const a=o.position.clone(),b=posOf(s,e.h,e.p.at(-1))
    sfx('charge');cine({az:sideAz(a,b),el:.42,d:11,lx:a.x,lz:a.z,follow:o,k:4})
    pillar(a.clone().setY(0),c,1000,.7);await tween(520*SP,k=>{o.userData.inn.rotation.x=-.85*Math.sin(Math.PI*k)});sfx('neigh')
    await playMove(e,1);endShot();return}
  if(id==='hd'){sfx('shield');horn(110,1.2,0,.08);cine({az:CA(s)+Q+.6,el:.4,d:13,lx:cp.x,lz:cp.z})
    pillar(cp,HC(0x8fb8ff,1),1500,1.8);shock(cp,HC(0x8fb8ff,1.6),5,800)
    HS[s].forEach((o,h)=>{const b=o.userData.bub;tween(500,k=>b.scale.setScalar(.05+k*.95));if(disp[s][h]>=0)pillar(o.position.clone().setY(0),HC(0x8fb8ff,.8),1200,.6)})
    await sleep(1000*SP);if(e.h!=null)await playMove(e);endShot();return}
  if(id==='nd'){const T=e.ar.map(([o,h,p])=>posOf(o,h,p)),mid=T.reduce((a,b)=>a.add(b),new THREE.Vector3()).multiplyScalar(1/Math.max(1,T.length))
    const spread=T.reduce((m,a)=>Math.max(m,...T.map(b=>a.distanceTo(b))),0);cine({az:Math.atan2(mid.x,mid.z)+.5,el:.82,d:14+spread*1.15,lx:mid.x,lz:mid.z,k:2.6});await sleep(250*SP)
    await volley(T,cp.clone().setY(3))
    for(const[o,h,p,q]of e.ar){const k=HS[o][h];if(!k)continue;sfx('thud');sparks(k.position.clone().setY(.7),18);flash(k.position,0xffb070,50);C.sh=.25
      for(let r=p-1;r>=q;r--){const a=k.position.clone(),b=posOf(o,h,r);await tween(140*SP,t=>{k.position.lerpVectors(a,b,t);k.position.y=b.y+Math.sin(Math.PI*t)*.25;k.userData.inn.rotation.x=.35*Math.sin(Math.PI*t)});disp[o][h]=r}
      k.userData.inn.rotation.x=0;rest(k,o,h,q)}
    toast(e.ar.map(([o,,p,q])=>`Ngựa ${nm(o)} bị đẩy lùi ${p-q} ô`).join(' · '))
    await sleep(300*SP);endShot();return}
  if(id==='kd'){sfx('gold');cine({az:CA(s)+Q+.5,el:.3,d:11,lx:cp.x,lz:cp.z});pillar(cp,HC(0xffd27a,1.3),1600,2.2);gold(cp.clone().setY(2.5),70);await sleep(1200*SP);endShot()}
  if(id==='nl'){const o=HS[s][e.h],[s2,h2]=e.kk[0]||[],k=HS[s2]?.[h2];if(!o||!k)return
    const a=o.position.clone(),b=k.position.clone(),m=a.clone().lerp(b,.42),inn=o.userData.inn
    sfx('charge');cine({az:sideAz(a,b),el:.38,d:9.5,lx:b.x,lz:b.z,k:4.2});face(o,b.x-a.x,b.z-a.z)
    await tween(320*SP,t=>inn.rotation.x=-.8*Math.sin(t*Q));sfx('neigh')
    await tween(170*SP,t=>{o.position.lerpVectors(a,m,t*t);inn.rotation.x=-.8*(1-t)})
    sfx('kick');impact(b);stamp('Hoành sóc!')
    await tween(240*SP,t=>o.position.lerpVectors(m,a,t));inn.rotation.x=0
    await playMove(e);await sleep(150*SP);endShot();return}
  if(id==='bt'){const ember=HC(0xff6a2a,1.4);sfx('horn');cine({az:CA(s)+Q+.6,el:.42,d:13,lx:cp.x,lz:cp.z});pillar(cp,ember,1500,1.6);shock(cp,HC(0xff6a30,1.8),5,800);flash(cp,0xff6a30,70)
    HS[s].forEach((o,h)=>{if(disp[s][h]<0||disp[s][h]>47)return;pillar(o.position.clone().setY(0),HC(0xff5a2a,.9),1300,.55);emit(FXA,{p:o.position.clone().setY(.5),n:30,r:.4,sp:1.4,up:2.5,l:.9,s:.16,s1:.02,g:1.5,c:HC(0xff7a2a,3),c2:HC(0xffd27a,4),d:.6})})
    for(const f of e.fx)if(f[0]==='rv'){sfx('rv');toast(`${nm(s)} nhận thẻ ${CARDS[f[2]].n}`)}
    await sleep(1200*SP);endShot();return}
  if(id==='qt'){sfx('horn');cine({az:CA(s)+Q+.5,el:.3,d:11,lx:cp.x,lz:cp.z});pillar(cp,HC(0xffa040,1.3),1400,1.8);shock(cp,HC(0xffc060,1.8),5,700);gold(cp.clone().setY(2.2),50);await sleep(1100*SP);endShot();return}
  if(id==='yk'){const[o,oh,p0,q]=e.sw,k=HS[o][oh];if(!k)return
    const splash=p=>emit(FXA,{p:p.clone().setY(.3),n:40,r:.5,sp:2.2,up:3,l:.8,s:.14,s1:.03,g:-9,c:HC(0x7fd0e0,2.2),c2:HC(0xe6fbff,3),d:.8})
    cine({az:sideAz(HS[s][e.h].position,k.position),el:.5,d:12,lx:k.position.x,lz:k.position.z,k:3})
    sfx('whoosh');splash(k.position);const y=k.position.y
    await tween(450*SP,t=>k.position.y=y-1.8*t)
    await playMove(e,1)
    disp[o][oh]=q;rest(k,o,oh,q);const y2=k.position.y;sfx('thud');splash(k.position)
    await tween(450*SP,t=>k.position.y=y2-1.8*(1-t))
    toast(`Ngựa ${nm(o)} bị đục thuyền, lùi ${p0-q} ô`);endShot()}
}
async function volley(T,from){
  sfx('arrows')
  const jobs=arrowsM.map((ar,i)=>{const tg=T[i%T.length].clone().add(new THREE.Vector3((Math.random()-.5)*1.6,0,(Math.random()-.5)*1.6));tg.y=.45
    const st=from.clone().add(new THREE.Vector3((Math.random()-.5)*3,4+Math.random()*2,(Math.random()-.5)*3)),prev=st.clone(),p=new THREE.Vector3(),dir=new THREE.Vector3()
    return sleep(i*40).then(()=>{ar.visible=true;return tween(700,k=>{p.lerpVectors(st,tg,k);p.y+=Math.sin(Math.PI*k)*6;dir.subVectors(p,prev);if(dir.lengthSq()>1e-6)ar.quaternion.setFromUnitVectors(UP,dir.normalize());prev.copy(p);ar.position.copy(p);if(Math.random()<.6)emit(FXA,{p,n:1,l:.35,s:.12,s1:.02,c:HC(0xffd9a0,1.6)})})}).then(()=>{dust(tg,3,.12);if(i%4===0)sparks(tg,5)})})
  await Promise.all(jobs);setTimeout(()=>arrowsM.forEach(a=>a.visible=false),1500)
}
function impact(p,small){sparks(p.clone().setY(.7),small?30:60);dust(p,small?12:24,.5);shock(p,HC(0xffb060,2.2),small?4:7);flash(p,0xffa050,small?60:110);C.sh=small?.25:.55}
async function launch(s2,h2){
  const k=HS[s2][h2];if(!k)return
  const a=k.position.clone(),b=posOf(s2,h2,-1),r=[3+Math.random()*5,4+Math.random()*5]
  sfx('whoosh')
  await tween(950*SP,t=>{const e=t*t*(3-2*t);k.position.lerpVectors(a,b,e);k.position.y=a.y+(b.y-a.y)*e+Math.sin(Math.PI*t)*6.5;k.rotation.x=r[0]*t;k.rotation.z=r[1]*t;if(Math.random()<.75)emit(FXS,{p:k.position,n:1,r:.15,sp:.3,l:.8,s:.35,s1:1,a:.5,c:HC(0x5d5650),c2:HC(0x3a3632)})})
  disp[s2][h2]=-1;rest(k,s2,h2,-1);dust(b,14,.4);sfx('thud')
}
async function strike(o,a,b,hits,fast){
  const inn=o.userData.inn
  if(!fast){cine({az:sideAz(a,b),el:.38,d:9.5,lx:b.x,lz:b.z,k:4.2});await tween(260*SP,k=>inn.rotation.x=-.8*Math.sin(k*Q));sfx('neigh')}
  face(o,b.x-a.x,b.z-a.z)
  await tween((fast?170:380)*SP,k=>{const e=k*k;o.position.lerpVectors(a,b,e);o.position.y=a.y+(b.y-a.y)*e+Math.sin(Math.PI*k)*(fast?.4:1.1);inn.rotation.x=(fast?0:-.8)*(1-k)+.3*Math.sin(Math.PI*k)})
  inn.rotation.x=0
  sfx('kick');impact(b,fast);if(!fast)stamp('Đá!')
  await sleep((fast?30:120)*SP)
  const L=hits.map(v=>launch(v.s2,v.h2))
  if(fast)return L
  await Promise.all(L);await sleep(150*SP);endShot();return[]
}
function openChest(c){c.userData.open=1
  tween(450,k=>c.userData.lid.rotation.x=-1.9*k).then(()=>{gold(c.position.clone().setY(.6),40);flash(c.position,0xffc860,40);return sleep(650)}).then(()=>tween(300,k=>c.scale.setScalar(Math.max(.01,1-k)))).then(()=>{c.visible=false;c.userData.open=0;syncBoard(G)})}
async function playMove(e,ch){
  const s=e.s,o=HS[s][e.h];if(!o)return
  const vt=e.kk.map(([s2,h2])=>{const p2=disp[s2][h2];return{s2,h2,t:p2>=0&&p2<=47?tileOf(s2,p2):-1}}),fl=[]
  let p=e.f
  for(let i=0;i<e.p.length;i++){
    if(i===e.w){sfx('wind');toast(`Cờ hiệu tiến quân: ngựa ${nm(s)} được đẩy thêm 3 ô`);emit(FXA,{p:o.position.clone().setY(.8),n:26,r:.4,sp:3,l:.6,s:.14,s1:.03,c:HC(0xffd8a0,1.6),d:1})}
    const q=e.p[i],tq=q<=47?tileOf(s,q):-99,hit=vt.filter(v=>v.t===tq&&!v.done),a=posOf(s,e.h,p),b=posOf(s,e.h,q)
    if(hit.length){hit.forEach(v=>v.done=1);fl.push(...await strike(o,a,b,hit,ch))}
    else{await hop(o,a,b,ch?150:i>=(e.w??99)?170:230,ch?.3:.45,ch?()=>{if(Math.random()<.6)emit(FXA,{p:o.position.clone().setY(.6),n:2,r:.2,sp:.6,l:.5,s:.22,s1:.05,c:HC(SEAT[s].c,2.4),c2:HC(0xffb060,3)})}:null);sfx('hop');if(ch)dust(b,3,.2)}
    p=q;disp[s][e.h]=q}
  for(const v of vt)if(!v.done)fl.push(launch(v.s2,v.h2))
  await Promise.all(fl)
  rest(o,s,e.h,p)
  for(const f of e.fx||[]){
    if(f[0]==='ch'){sfx('chest');const c=chests.find(c=>c.visible&&c.userData.t===f[1]);if(c)openChest(c);toast(f[2]?`${nm(s)} mở rương được thẻ ${CARDS[f[2]].n}`:`${nm(s)} mở rương nhưng đã đủ 3 thẻ`);await sleep(450*SP)}
    if(f[0]==='tr'||f[0]==='bk'){const t=traps.find(c=>c.visible&&c.userData.t===f[1]);if(t)t.visible=false}
    if(f[0]==='tr'){sfx('trap');sparks(o.position.clone().setY(.4),26,HC(0xdfe6f2,3));stamp('Giẫm chông!');toast(`${nm(s)} giẫm chông, ngựa về thành`);await sleep(200*SP);await launch(s,e.h);p=-1}
    if(f[0]==='bk'){sfx('shield');toast(`Khiên giúp ${nm(s)} phá chông`)}
    if(f[0]==='qn'){sfx('kick');stamp('Tử thủ!');toast(`Thế tử thủ Thiên Mạc: ngựa ${nm(s)} bị đánh bật về thành`);await sleep(200*SP);await launch(s,e.h);p=-1}
    if(f[0]==='rv'){sfx('rv');toast(`${nm(f[1])} nhận thẻ báo thù ${CARDS[f[2]].n}`)}
  }
  if(p===GOAL){sfx('home');cine({az:s*Q+.55,el:.5,d:13,lx:0,ly:1.6,lz:0});pillar(o.position.clone().setY(.6),HC(SEAT[s].c,1.4),1300,.7);gold(o.position.clone().setY(1),50);toast(`${nm(s)} đưa một chiến mã vào Hoàng thành`);await sleep(1000*SP);endShot()}
  if(e.bn)toast(`${nm(s)} được thêm một lượt`)
}
function winFx(s){if(role==='demo')return;pillar(new THREE.Vector3(0,3.4,0),HC(SEAT[s].c,1.5),2400,1.6)
  for(let i=0;i<6;i++)setTimeout(()=>{emit(FXA,{p:V(2+Math.random()*6,Math.random()*6.28,4+Math.random()*3),n:60,sp:5,l:1.3,s:.14,s1:.03,g:-4,d:.8,c:HC(SEAT[s].c,3),c2:HC(0xffe0a0,4)});sfx('six')},i*320)}
function animTime(e){
  if(e.t==='rl')return 1100
  const mv=e.h!=null&&e.p?250*e.p.length+1500*e.kk.length+(e.fx||[]).reduce((t,f)=>t+(f[0]==='tr'||f[0]==='qn'?1300:f[0]==='ch'?500:0),0)+(e.p.at(-1)===GOAL?1100:0):0
  if(e.t==='mv')return mv+300
  if(e.t==='cd')return 900+mv
  if(e.t==='ul')return 1700+mv+(e.ar?e.ar.length*900+1400:0)+(e.sw?900:0)
  return{no:500,fz:700,s3:900,win:1200}[e.t]||0
}
function settle(){
  R3.shadowMap.needsUpdate=true
  const g=G;if(!g||g.s==='lobby'||role==='demo')return
  g.P.forEach((P,s)=>{if(!P)return;g.x[s].forEach((p,h)=>{const o=HS[s][h];if(!o)return;if(disp[s][h]!==p){disp[s][h]=p;slide(o,posOf(s,h,p)).then(()=>rest(o,s,h,p))}else rest(o,s,h,p)})})
  syncBoard(g)
}
function marks(){
  const g=G,my=g?.s==='play'&&g.ph==='move'&&ctrlOf(g.tu)==='me'&&!busy()&&!pending
  HS.forEach((row,s)=>row.forEach((o,h)=>{o.userData.ring.visible=!!(my&&s===g.tu&&g.lg.includes(h));const p=disp[s][h];o.userData.bub.visible=!!(g?.sh?.[s]>0&&p>=0&&p<GOAL)}))
  const live=g?.s==='play'
  turnRims.forEach((r,s)=>r.visible=live&&activeSeat(g)===s)
  chains.forEach((ch,s)=>ch.visible=!!live&&g.fz===s)
  auras.forEach((a,s)=>a.visible=!!(live&&g.m&&g.P[s]&&g.rg?.[s]>=RG))
  if(!my){showPath(null);cv.classList.remove('pick');numberEls.forEach(b=>b.hidden=true)}
}
function updateTags(){tagEls.forEach((el,s)=>{const P=G?.P?.[s];el.hidden=!P||screen==='home'||screen==='tour';if(!P)return
  if(el.querySelector('span').textContent!==P.n){el.querySelector('span').textContent=P.n;el._w=0}el.classList.toggle('on',G.s==='play'&&G.tu===s)
  el.querySelector('i').textContent=G.s==='lobby'?`${GEN[gu(G,s)].h} · ${P.b?'máy':isMine(s)?'bạn':'người chơi'}`:''})}
const paint=(g,s,u=gu(g,s))=>'--c:'+SEAT[s].c+';'+ART[u]
let movingSeat=null,orientation=-1
function activeSeat(g){return busy()&&movingSeat!=null?movingSeat:g.tu}
// Chân dung đổi góc theo hướng nhìn trên bàn cờ.
function arrangeSeats(){
  const offset=(Math.round((C.az-CA(0)-AZO)/Q)%4+4)%4
  if(offset===orientation)return
  orientation=offset
  for(const el of $('plist').children)el.dataset.corner=(+el.dataset.seat-offset+4)%4
}
function clearInfo(){
  $('info').hidden=true
  $('info').replaceChildren()
  delete $('info').dataset.source
}
function inspect(id,title,desc,action=''){
  if($('info').dataset.source===id){clearInfo();return}
  $('info').dataset.source=id
  $('info').innerHTML='<button class="dismiss" aria-label="Đóng">'+svg('x')+'</button><b>'+esc(title)+'</b><p>'+esc(desc)+'</p>'+action
  $('info').hidden=false
}
function hud(){
  marks();updateTags()
  const g=G
  if(!g||g.s==='lobby'||role==='demo')return
  clearInfo()
  const live=g.s==='play',s=activeSeat(g),mine=live&&ctrlOf(s)==='me',ready=mine&&!busy()&&!pending
  $('plist').innerHTML=g.P.map((p,i)=>{
    if(!p)return ''
    const active=live&&i===s,hm=home(g,i)
    const status=(p.b||p.off?'Máy':isMine(i)?'Bạn':'')+' · '+hm+'/'+g.H+' về đích'
    return `<li data-seat="${i}" class="${active?'on':''}" style="${paint(g,i)}">
      <button aria-label="${esc(p.n)} · ${status}" title="${esc(p.n)} · ${status}">
        <i class="face"></i>
        <span class="player">
          <b>${esc(p.n)}</b>
          ${g.m?`<span class="rage" style="--power:${100*g.rg[i]/RG}%"></span>`:''}
          <span class="stats">${'<i class="done"></i>'.repeat(hm)+'<i></i>'.repeat(g.H-hm)}
          ${g.q?'<strong>'+pts(g,i)+'đ</strong>':''}${g.sh[i]?svg('sh'):''}${g.vg?.[i]?svg('blade'):''}${g.fz===i?svg('fz'):''}</span>
        </span>
        ${active?'<i class="bar"></i>':''}
      </button>
    </li>`
  }).join('')
  orientation=-1;arrangeSeats()
  const focus=mine&&g.P.filter((p,i)=>p&&isMine(i)).length===1?'Bạn':nameOf(g,s)
  $('turn').innerHTML=live?`<b>Vòng ${g.rd}${g.q?' / '+g.q:''}</b><span class="sr">Lượt của ${esc(focus)}</span>`:''
  let h=''
  if(live){
    if(busy()||pending)h=`<span class="actionText">${esc($('log').textContent)}</span>`
    else if(!mine)h=`<span class="actionText">${esc(nameOf(g,s))}${g.ph==='move'?' đi '+g.dv+' bước':' đang chơi'}</span>`
    else if(g.ph==='roll')h=`<button class="command" id="bRoll">${svg('die')}Đổ xúc xắc</button>`
    else if(g.ph==='pick')h=`<div class="pickRow" aria-label="Chọn số">${g.d.map((v,i)=>`<button data-pick="${i}">${v}</button>`).join('')}</div>`
    else if(g.ph==='move'){
      h=`<span class="actionText">${g.lg.every(i=>g.x[s][i]===-1)?'Xuất quân':g.dv+' bước'}</span>`
      if(g.lg.length===1)showPath(moveFor(g,s,g.lg[0],g.dv),[s,g.lg[0]])
      else h+='<div class="pickRow">'+g.lg.map(i=>`<button data-horse="${i}" aria-label="Đi ngựa ${i+1}">${i+1}</button>`).join('')+'</div>'
    }
  }
  $('act').innerHTML=h
  const rolling=ready&&g.ph==='roll'
  $('hand').hidden=!(rolling&&g.m&&g.hd[s].length)
  $('hand').innerHTML=$('hand').hidden?'':g.hd[s].map((c,i)=>
    `<button class="skill" data-card="${i}" aria-label="${CARDS[c].n}" title="${CARDS[c].n}" data-usable="${canUse(g,s,c)}">${svg(c)}</button>`).join('')
  const u=GEN[gu(g,s)]
  $('special').innerHTML=rolling&&ultCan(g,s)?`<button class="skill" id="bUlt" title="${u.n}" aria-label="${u.n}">${svg(u.k)}</button>`:''
}
function showEnd(){
  const g=G,order=seated(g).sort((a,b)=>(b===g.w)-(a===g.w)||(g.q?pts(g,b)-pts(g,a):home(g,b)-home(g,a))||pts(g,b)-pts(g,a))
  $('victor').style.cssText=paint(g,g.w)
  $('endT').textContent=nameOf(g,g.w)+' thắng'
  $('rank').innerHTML=order.map((i,k)=>`<li style="${paint(g,i)}"><b>${k+1}</b><span>${esc(nameOf(g,i))}</span><span>${g.q?pts(g,i)+' điểm':home(g,i)+' / '+g.H+' về đích'}</span></li>`).join('')
  const host=role!=='guest';$('bAgain').hidden=!host;$('endWait').hidden=host;$('end').hidden=false
}
function setSeat(s,kind){
  if(role!=='solo'||G?.s!=='lobby')return
  G.P[s]=kind==='bot'?{id:'bot',n:BOTS[s],b:1}:kind==='human'?{id:'me',n:mySeat()<0?myName:'Kỵ sĩ '+(s+1)}:null
  publish()
}
function renderLobby(g){
  const solo=role==='solo',host=role==='host'||solo
  $('lbCode').textContent=solo?'Chọn tướng':'Phòng '+g.code.toUpperCase()
  $('lbShare').hidden=solo
  $('seats').innerHTML=g.P.map((p,s)=>{
    const name=p?esc(p.n):'Ghế trống'
    let control=''
    if(solo){
      const kind=p?(p.b?'bot':'human'):'empty'
      control=`<label class="role"><span>${kind==='bot'?'Máy':kind==='human'?'Người chơi':'Trống'}</span>
        <select data-s="${s}" aria-label="Nhà ${SEAT[s].n}">${[['human','Người chơi'],['bot','Máy'],['empty','Trống']].map(([id,n])=>`<option value="${id}" ${kind===id?'selected':''}>${n}</option>`).join('')}</select></label>`
    }else if(!p)control=`<button data-op="${host?'bot':'sit'}" data-s="${s}">${host?'Thêm máy':'Ngồi đây'}</button>`
    else if(host&&p.id!==myPeer)control=`<button data-op="kick" data-s="${s}">${p.b?'Bỏ máy':'Mời ra'}</button>`
    else control='<span>'+(isMine(s)?'Bạn':p.b?'Máy':'Người chơi')+'</span>'
    const u=GEN[gu(g,s)],op=p&&(solo||isMine(s)||role==='host'&&p.b)?'gen':!p&&(solo||role==='host')&&mySeat()>=0?'choose':''
    const portrait=op==='gen'?`<button class="portrait" data-op="gen" data-s="${s}" aria-label="Đổi tướng nhà ${SEAT[s].n}" title="Đổi tướng"><span class="swap">${svg('swap')}</span></button>`
      :op?`<button class="portrait" data-op="choose" data-s="${s}" aria-label="Ngồi ghế nhà ${SEAT[s].n}"></button>`:'<div class="portrait"></div>'
    const skill=g.m&&p?`<button class="tech" data-op="skill" data-s="${s}" aria-label="Xem chiêu ${u.n}">${svg(u.k)}${u.n}</button>`:''
    const player=solo&&p&&!p.b?`<input data-name="${s}" aria-label="Tên người chơi ${s+1}" maxlength="16" value="${name}">`:p&&!p.b?`<b>${name}</b>`:''
    return `<article class="banner ${!p?'empty':''} ${isMine(s)?'owned':''}" style="${paint(g,s)}">
      <div class="silk">${portrait}<div class="caption"><strong>${p?u.h:'Ghế trống'}</strong>${skill}</div><div class="owner">${player}</div></div>
      <div class="slot">${control}</div>
    </article>`
  }).join('')
  for(const [id,v] of [['optM',g.m],['optH',g.H],['optQ',g.q|0]]){
    const el=$(id)
    el.value=String(v)
    el.disabled=!host
  }
  $('bStart').hidden=!host
  $('bStart').disabled=seated(g).length<2
  $('lbWait').hidden=host&&seated(g).length>=2
  $('lbWait').textContent=host?'Cần ít nhất 2 đội':'Đợi chủ phòng'
  updateTags()
  if(!$('roster').hidden)renderRoster()
}
// Chọn tướng cho một nhà. Tướng đang thuộc nhà khác thì hai nhà đổi tướng cho nhau, trừ khi nhà kia là người chơi khác.
let rosterSeat=-1
const canTake=(P,s,u)=>{const o=P.findIndex(p=>p&&p.u===u);return o<0||o===s||!!P[o].b||role==='solo'}
function setGen(s,u){const P=G.P,o=P.findIndex(p=>p&&p.u===u);if(!P[s]||!GEN[u]||o===s||!canTake(P,s,u))return false;if(o>=0)P[o].u=P[s].u;P[s].u=u;return true}
function renderRoster(){
  const P=G?.P,s=rosterSeat;if(G?.s!=='lobby'||!P?.[s]){$('roster').hidden=true;return}
  $('rT').textContent='Tướng nhà '+SEAT[s].n
  $('rList').innerHTML=GEN.map((x,i)=>{const o=P.findIndex(p=>p&&p.u===i)
    const note=o===s?'Đang chọn':o<0?'':canTake(P,s,i)?'Đổi với nhà '+SEAT[o].n:esc(P[o].n)+' đã chọn'
    return `<button class="gen" data-u="${i}" style="${ART[i]};--c:${x.c}" aria-pressed="${o===s}" ${canTake(P,s,i)?'':'disabled'}><i class="face"></i>
      <span><b>${x.h}</b><em>${svg(x.k)}${x.n}</em><span class="desc">${x.d}</span>${note?`<small>${note}</small>`:''}</span></button>`}).join('')
}
function openRoster(s){rosterSeat=s;$('roster').hidden=false;renderRoster();($('rList').querySelector('[aria-pressed=true]')||$('bRClose')).focus()}
const closeRoster=()=>{$('roster').hidden=true;rosterSeat=-1}

// ---------- điều phối ván (máy chủ là người tạo phòng, hoặc máy này khi luyện tập) ----------
const bytes=o=>new TextEncoder().encode(JSON.stringify(o)).length
function publish(){
  if(G.s==='lobby')fixGen(G.P)
  G.v++
  if(role==='host'&&net){const c=JSON.parse(JSON.stringify(G));while(c.E.length>1&&bytes(c)>3400)c.E.shift();net.presence({n:myName,t:t0,h:1,g:c}).catch(e=>console.warn(e));advertise()}
  view(G);schedule()
}
function run(a){if(!G)return;const k0=G.ek;if(!act(G,a))return;lastWait=G.E.filter(e=>e.k>k0).reduce((t,e)=>t+animTime(e),0);publish()}
function schedule(){
  clearTimeout(tmr)
  if(!G||G.s!=='play'||role==='guest'||!role)return
  const c=ctrlOf(G.tu),w=lastWait
  if(c==='bot')tmr=setTimeout(()=>run(bot(G)),w+(G.ph==='roll'?550:420))
  else if(G.ph==='move'&&G.lg.length===1)tmr=setTimeout(()=>run({t:'move',i:G.lg[0]}),w+700)
  else if(role==='host')tmr=setTimeout(()=>run(bot(G)),w+TURN*1000)
}
function send(t,i){
  if(busy()||pending||!G)return
  if(role==='guest'){if(ctrlOf(G.tu)!=='me'&&t!=='seat'&&t!=='gen')return;pending=true;hud();net?.presence({a:{k:++ak,v:G.v,t,i}}).catch(()=>{pending=false});setTimeout(()=>{if(pending){pending=false;hud()}},4000);return}
  if(ctrlOf(G.tu)==='me')run({t,i})
}
function onRemote(peer,a){
  if(!a||typeof a!=='object'||a.v!==G.v||typeof a.t!=='string')return
  if(G.s==='lobby'){if(a.t==='gen'){const s=G.P.findIndex(P=>P&&P.id===peer);if(s>=0&&setGen(s,a.i|0))publish();return}
    if(a.t==='seat'){const i=a.i|0,from=G.P.findIndex(P=>P&&P.id===peer);if(i>=0&&i<4&&!G.P[i]){const n=clean(roomPeer(peer)?.presence?.n)||'Khách';G.P[i]=from>=0?G.P[from]:{id:peer,n};if(from>=0)G.P[from]=null;publish()}}return}
  if(G.s==='play'&&G.P[G.tu]?.id===peer&&!G.P[G.tu].off)run(a)
}
const roomPeer=id=>net?.peers().find(p=>p.peer===id)
function hostSync(ch){
  const ids=new Set(ch.peers.map(p=>p.peer))
  const rival=ch.peers.find(p=>!p.sameTab&&p.presence?.h&&(p.presence.t||0)<t0)
  if(rival){role='guest';hostSeen=Date.now();clearTimeout(tmr);net.presence({h:null,g:null}).catch(()=>{});return onRoomPeers(ch)}
  for(const p of ch.peers){if(p.sameTab)continue;const a=p.presence?.a;if(a&&a.k!==lastA.get(p.peer)){lastA.set(p.peer,a.k);onRemote(p.peer,a)}}
  let dirty=false
  if(G.s==='lobby'){
    G.P.forEach((P,s)=>{if(P&&!P.b&&P.id!==myPeer&&!ids.has(P.id)){G.P[s]=null;dirty=true}})
    for(const p of ch.peers){if(p.sameTab||p.kind!=='viewer'||typeof p.presence?.n!=='string'||p.presence.h)continue
      const n=clean(p.presence.n)||'Khách',s=G.P.findIndex(P=>P&&P.id===p.peer)
      if(s>=0){if(G.P[s].n!==n){G.P[s].n=n;dirty=true}}
      else if(!known.has(p.peer)){const f=G.P.findIndex(P=>!P);if(f>=0){G.P[f]={id:p.peer,n};dirty=true}}
      known.add(p.peer)}
  }else G.P.forEach(P=>{if(!P||P.b||P.id===myPeer)return;const here=ids.has(P.id);if(!here&&!P.off){P.off=1;dirty=true}else if(here&&P.off){P.off=0;dirty=true}})
  if(dirty)publish()
}
function onRoomPeers(ch){
  emotesFrom(ch.peers)
  if(role==='host')return hostSync(ch)
  if(role!=='guest')return
  const h=ch.peers.filter(p=>!p.sameTab&&p.presence?.h&&p.presence.g&&typeof p.presence.g==='object').sort((a,b)=>(a.presence.t||0)-(b.presence.t||0))[0]
  if(h){hostSeen=Date.now();if(h.presence.g!==lastHG&&(h.presence.g.v!==G?.v||h.presence.g.id!==G?.id)){lastHG=h.presence.g;G=h.presence.g;view(G)}}
}
let lastHG=null
function becomeHost(){
  role='host';G=JSON.parse(JSON.stringify(G));const ids=new Set(net.peers().map(p=>p.peer));known=new Set(ids)
  G.P.forEach((P,s)=>{if(P&&!P.b&&!ids.has(P.id)){if(G.s==='lobby')G.P[s]=null;else P.off=1}})
  toast('Chủ phòng đã rời đi. Máy bạn giữ phòng.');renderAny();publish()
}
const renderAny=()=>{if(G?.s==='lobby')renderLobby(G);else hud()}
setInterval(()=>{
  if(role!=='guest'||!G||!net||Date.now()-hostSeen<6000)return
  const c=net.peers().filter(p=>p.kind==='viewer'&&typeof p.presence?.t==='number').sort((a,b)=>a.presence.t-b.presence.t||(a.peer<b.peer?-1:1))
  if(c[0]?.sameTab)becomeHost()
},1000)
function emotesFrom(ps){for(const p of ps){if(p.sameTab)continue;const e=p.presence?.e;if(!lastE.has(p.peer)){lastE.set(p.peer,e?.k??0);continue}if(e&&typeof e.k==='number'&&e.k!==lastE.get(p.peer)){lastE.set(p.peer,e.k);bubble(p.peer,e.x|0)}}}
function bubble(id,x){const m=EMO[x];if(!m)return;const s=G?.P?.findIndex(P=>P&&!P.b&&P.id===id)??-1
  if(s>=0){const el=tagEls[s];el.querySelector('b')?.remove();const b=document.createElement('b');b.textContent=m;el.prepend(b);setTimeout(()=>b.remove(),3000)}else toast(m)}
function advertise(){if(role!=='host'||!roomApi||!G)return;roomApi.presence({open:{c:G.code,n:G.P.filter(Boolean).length,h:myName,m:G.m,p:G.s==='lobby'?0:1}}).catch(()=>{})}
function renderRooms(){
  const list=lobbyPeers.filter(p=>!p.sameTab&&/^[a-z0-9]{4}$/.test(p.presence?.open?.c||'')).slice(0,5)
  $('rooms').innerHTML=list.map(p=>{const o=p.presence.open;return `<button data-code="${o.c}"><span><b>${o.c.toUpperCase()}</b> · ${esc(clean(o.h))}</span><span>${Math.min(4,o.n|0)}/4 · ${o.p?'đang chơi':o.m?'Chiến trận':'Cổ điển'}</span></button>`}).join('')
}
async function netInit(){
  for(let i=0;i<24&&location.protocol!=='file:'&&!window.claude?.use;i++)await sleep(250)
  try{roomApi=await window.claude?.use?.('room')}catch{roomApi=null}
  if(!roomApi){$('online').classList.add('offline');$('note').textContent='Chơi online chưa khả dụng tại đây.';return}
  roomApi.onPeers(ch=>{lobbyPeers=ch.peers;const m=ch.peers.find(p=>p.sameTab);if(m)myPeer=m.peer;renderRooms()},()=>{roomApi=null;$('note').textContent='Mất kết nối online. Bạn vẫn luyện tập được với máy.';$('bHost').disabled=$('bJoin').disabled=true})
  roomApi.presence({n:myName}).catch(()=>{})
  $('online').classList.remove('offline');$('bHost').disabled=$('bJoin').disabled=false;$('note').textContent=''
  const m=location.hash.match(/^#p-([a-z0-9]{4})$/);if(m&&role==='demo'){$('bNet').click();$('code').value=m[1].toUpperCase();$('note').textContent='Bạn được mời vào phòng '+m[1].toUpperCase()+'. Đặt tên rồi bấm Vào phòng.';$('name').select()}
}
async function waitPeer(){for(let i=0;i<50&&!myPeer;i++)await sleep(100);return myPeer}
async function openNet(code){
  if(!roomApi||!(await waitPeer())){toast('Chưa kết nối được phòng online.');return null}
  try{return await roomApi.join('md-'+code)}catch(e){toast(e?.code==='not_permitted'?'Tài khoản này chưa được vào phòng online ở trang này.':'Không mở được phòng, thử lại sau.');return null}
}
async function hostRoom(){
  const code=Array.from({length:4},()=>'abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)]).join('')
  const n=await openNet(code);if(!n)return
  clearPreview();net=n;role='host';t0=Date.now();known=new Set([myPeer]);lastA.clear()
  G={id:0,v:1,s:'lobby',code,m:1,H:2,q:0,P:[{id:myPeer,n:myName},null,null,null],E:[],ek:0}
  net.onPeers(onRoomPeers,()=>{toast('Mất kết nối phòng.');leave()})
  try{history.replaceState(null,'','#p-'+code)}catch{}
  show('lobby');aimAz(CA(0)+Q*.5);publish();fitCam();snapCamera()
}
async function joinRoom(raw){
  const code=String(raw||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,4)
  if(code.length!==4){toast('Mã phòng gồm 4 ký tự.');$('code').focus();return}
  const n=await openNet(code);if(!n)return
  clearPreview();net=n;role='guest';t0=Date.now();G=null;lastHG=null;hostSeen=Date.now();pending=false
  net.presence({n:myName,t:t0}).catch(()=>{})
  net.onPeers(onRoomPeers,()=>{toast('Mất kết nối phòng.');leave()})
  $('note').textContent='Đang tìm phòng '+code.toUpperCase()+'…'
  setTimeout(()=>{if(role==='guest'&&!G&&net===n){toast('Không thấy phòng '+code.toUpperCase()+'. Kiểm tra lại mã.');leave()}},8000)
}
async function leave(){
  clearTimeout(tmr);const n=net;net=null;role=null;G=null;pending=false
  if(n)try{await n.leave()}catch{}
  roomApi?.presence({open:null}).catch(()=>{})
  try{if(location.hash)history.replaceState(null,'',location.pathname+location.search)}catch{}
  $('note').textContent=roomApi?'':$('note').textContent
  showHome()
}
function showHome(){clearTimeout(tmr);role='demo';G=null;curId=null;lastWait=0;Q2.length=0;hideDice();show('home')}
function clearPreview(){clearTimeout(tmr);Q2.length=0;if(role==='demo')role=null}
function soloLobby(){clearPreview();role='solo';G={id:0,v:1,s:'lobby',m:1,H:2,q:0,P:[{id:'me',n:myName},...[1,2,3].map(s=>({id:'bot',n:BOTS[s],b:1}))],E:[],ek:0};show('lobby');aimAz(CA(0)+Q*.5);publish();fitCam();snapCamera()}

// ---------- sự kiện giao diện ----------
$('name').addEventListener('input',()=>{myName=clean($('name').value)||'Kỵ sĩ';try{localStorage.setItem('md-name',myName)}catch{};roomApi?.presence({n:myName}).catch(()=>{})})
$('bHost').onclick=hostRoom
$('bJoin').onclick=()=>joinRoom($('code').value)
$('code').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom($('code').value)})
$('rooms').onclick=e=>{const b=e.target.closest('[data-code]');if(b)joinRoom(b.dataset.code)}
$('bSolo').onclick=soloLobby
$('name').onfocus=()=> $('name').select()
$('name').onblur=()=> $('name').value=myName
$('name').onkeydown=e=>{if(e.key==='Enter')$('name').blur()}
$('bNet').insertAdjacentHTML('afterbegin',svg('users'))
$('guide').insertAdjacentHTML('afterbegin',svg('book'))
$('guide').onclick=()=>openHelp()
$('bNet').onclick=()=>{
  if($('online').classList.contains('offline')){$('local').click();return}
  $('online').hidden=false;$('closeNet').focus()
}
$('closeNet').innerHTML=svg('x')
$('closeNet').onclick=()=>{$('online').hidden=true;$('bNet').focus()}
$('online').onclick=e=>{if(e.target===$('online'))$('closeNet').click()}
$('local').onclick=()=>{soloLobby();setSeat(1,'human')}
$('tourPlay').onclick=soloLobby
$('tourBack').onclick=showHome
$('preview').onclick=()=>{
  tourPaused=false
  G=newGame(BOTS.map(n=>({id:'bot',n,b:1})),1,4,1)
  G.x=[[4,-1,-1,17],[1,-1,-1,11],[-1,15,-1,34],[-1,-1,9,48]]
  G.ch=[7,19,32]
  aimAz(CA(0)+AZO);show('tour');buildHorses(G,false);syncBoard(G);marks()
  turnRims.forEach(o=>o.visible=false)
}
$('bFull').hidden=!document.fullscreenEnabled
$('bFull').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('bFull').hidden=true}
}
document.addEventListener('fullscreenchange',()=>{
  $('bFull').title=$('bFull').ariaLabel=document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình'
})

$('bBack').onclick=leave;$('bLeave').onclick=leave;$('bOut').onclick=leave
$('bSnd').onclick=()=>{muted=!muted;try{localStorage.setItem('md-mute',muted?'1':'0')}catch{};if(OUT)OUT.gain.value=muted?0:.9;setSnd()}
const camTitle=()=>{$('bCam').title=$('bCam').ariaLabel='Góc máy: '+CAMS[camMode].n+'. Bấm để đổi'};camTitle()
$('bCam').onclick=()=>{camMode=(camMode+1)%3;try{localStorage.setItem('md-cam',camMode)}catch{};camTitle();if(screen==='game'){zoom=1;aimAz(CA(Math.max(0,mySeat()))+AZO);toast('Góc máy: '+CAMS[camMode].n);C.tel=camEl();fitCam();if(camMode===2&&G?.s==='play')aimAz(CA(G.tu)+AZO)}}
const openHelp=()=>{closeMenu();$('help').hidden=false;$('bHClose').focus()},closeHelp=()=>{$('help').hidden=true;$('hUlt').querySelector('.highlight')?.classList.remove('highlight')}
$('bHelp').onclick=openHelp;$('bHClose').onclick=closeHelp;$('help').onclick=e=>{if(e.target===$('help'))closeHelp()}
$('bRClose').innerHTML=svg('x');$('bRClose').onclick=closeRoster
$('roster').onclick=e=>{if(e.target===$('roster')){closeRoster();return}
  const b=e.target.closest('[data-u]');if(!b||b.disabled||G?.s!=='lobby')return
  const u=+b.dataset.u,s=rosterSeat;closeRoster()
  if(role==='guest')send('gen',u);else if(setGen(s,u))publish()
}
$('bEmo').onclick=()=>{$('emo').hidden=!$('emo').hidden}
$('emo').onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;const x=+b.dataset.x;$('emo').hidden=true;bubble(role==='solo'?'me':myPeer,x);if(net)net.presence({e:{k:++ek2,x}}).catch(()=>{})}
$('seats').onclick=e=>{const b=e.target.closest('[data-op]');if(!b||G?.s!=='lobby')return;const s=+b.dataset.s,op=b.dataset.op
  if(op==='choose'&&(role==='solo'||role==='host')){
    const from=mySeat()
    if(from<0||G.P[s]&&!G.P[s].b)return
    const owner=G.P[from]
    G.P[from]=G.P[s]?{id:'bot',b:1,n:BOTS[from]}:null
    G.P[s]=owner
    publish();return
  }
  if(op==='gen'){openRoster(s);return}
  if(op==='skill'){
    const u=gu(G,s),cards=$('hUlt').children
    $('tabs').children[2].click();openHelp()
    for(const card of cards)card.classList.toggle('highlight',card===cards[u])
    cards[u].scrollIntoView({block:'nearest'})
    return
  }
  if(op==='sit'){send('seat',s);return}
  if(role==='host'&&op==='bot'&&!G.P[s])G.P[s]={id:'bot',n:BOTS[s],b:1}
  else if(role==='host'&&op==='kick'&&G.P[s]?.id!==myPeer)G.P[s]=null
  else return
  publish()}
for(const[id,k]of[['optM','m'],['optH','H'],['optQ','q']]){
  $(id).onchange=e=>{
    if(e.target.disabled||G?.s!=='lobby')return
    G[k]=+e.target.value
    publish()
  }
}
$('bStart').onclick=()=>{if(G?.s!=='lobby'||G.P.filter(Boolean).length<2||role==='guest')return;lastWait=0;G=newGame(G.P.map(P=>P&&{...P}),G.m,G.H,G.v,G.code,G.q);publish()}
$('bAgain').onclick=()=>{if(!G||role==='guest')return;$('end').hidden=true;G={id:0,v:G.v,s:'lobby',code:G.code,m:G.m,H:G.H,q:G.q|0,P:G.P.map(P=>P&&!P.off?{id:P.id,n:P.n,u:P.u,...(P.b?{b:1}:{})}:null),E:[],ek:0};publish()}
function closeMenu(){
  $('menu').ariaExpanded='false'
  $('tools').classList.remove('open')
}
$('menu').onclick=()=>{
  const open=$('tools').classList.toggle('open')
  $('menu').ariaExpanded=String(open)
}
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('header'))closeMenu()
  if(!e.target.closest('#info,#hand,#special,#plist')&&!$('info').hidden)clearInfo()
})
$('tabs').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  Array.from($('tabs').children).forEach((item,i)=>{
    item.setAttribute('aria-pressed',String(item===b))
    $('manual').children[i].hidden=item!==b
  })
}
$('seats').onchange=e=>{
  const b=e.target
  if(b.matches('select')){setSeat(+b.dataset.s,b.value);return}
  if(!b.matches('input')||role!=='solo')return
  const s=+b.dataset.name
  b.value=G.P[s].n=clean(b.value)||G.P[s].n
  if(s===mySeat()){
    myName=b.value;$('name').value=myName
    try{localStorage.setItem('md-name',myName)}catch{}
  }
}
$('seats').onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input'))e.target.blur()}
$('seats').onfocusin=e=>{if(e.target.matches('input'))e.target.select()}
$('plist').onclick=e=>{
  const b=e.target.closest('li');if(!b||G?.s!=='play')return
  const s=+b.dataset.seat,g=G
  const stats=[g.P[s].b?'':nameOf(g,s),g.P[s].b||g.P[s].off?'Máy':isMine(s)?'Bạn':'',home(g,s)+'/'+g.H+' về đích']
  if(g.m)stats.push(GEN[gu(g,s)].n,'Chiến ý '+g.rg[s]+'/'+RG,g.hd[s].length+' thẻ',g.vg?.[s]?'Đang tử thủ':'')
  inspect('seat'+s,GEN[gu(g,s)].h,stats.filter(Boolean).join(' · '))
}
$('act').onpointerover=e=>{
  const b=e.target.closest('[data-horse]');if(!b)return
  const h=+b.dataset.horse
  if(canMove([G.tu,h]))showPath(moveFor(G,G.tu,h,G.dv),[G.tu,h])
}
$('act').onpointerleave=()=>showPath(null)
$('act').onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return
  if(b.id==='bRoll')send('roll')
  else if(b.dataset.horse)send('move',+b.dataset.horse)
  else if(b.dataset.pick)send('pick',+b.dataset.pick)
}
$('hand').onclick=e=>{
  const b=e.target.closest('[data-card]');if(!b)return
  const i=+b.dataset.card,c=G.hd[G.tu][i],card=CARDS[c]
  if(!card)return
  inspect('card'+i,card.n,card.d,canUse(G,G.tu,c)?`<button data-use="${i}">Dùng thẻ</button>`:'<small>Chưa thể dùng</small>')
}
$('special').onclick=e=>{
  if(e.target.closest('#bUlt')){const u=GEN[gu(G,G.tu)];inspect('ult',u.n,u.d,'<button data-use="ult">Thi triển</button>')}
}
$('info').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  const action=b.dataset.use
  clearInfo()
  if(action==='ult')send('ult')
  else if(action!=null)send('card',+action)
}


addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!$('info').hidden){clearInfo();return}
    if($('menu').ariaExpanded==='true'){closeMenu();return}
    if(!$('roster').hidden)closeRoster()
    else if(!$('help').hidden)closeHelp()
    else if(!$('online').hidden)$('online').hidden=true
    else if(screen==='tour')showHome()
    else $('emo').hidden=true
  }
  if(e.target.closest?.('input,select')||screen!=='game'||!G||!$('help').hidden)return
  if(e.target.closest?.('button')&&(e.key===' '||e.key==='Enter'))return
  if(e.key===' '||e.key==='Enter'){const b=$('bRoll');if(b&&!b.disabled){e.preventDefault();b.click()}}
  if(e.key==='u'||e.key==='U'){const b=$('bUlt');if(b&&!b.disabled)b.click()}
  const n=+e.key
  if(n>=1&&n<=6){
    if(G.ph==='pick'){
      // Vân Đồn chọn theo số bước hiện trên nút. Thẻ hai xúc xắc chọn theo vị trí.
      const index=G.E.at(-1)?.t==='ul'?G.d.indexOf(n):n-1
      if(index>=0&&G.d[index])send('pick',index)
    }else if(n<=4&&canMove([G.tu,n-1]))send('move',n-1)
  }
})
addEventListener('resize',()=>{resize();if(screen==='game')hud();snapCamera()})


// ---------- vòng vẽ ----------
let lastT=performance.now(),lastFit=0,fq=[],qDone=false
function stepAnims(now){for(const a of anims){const k=Math.max(0,Math.min(1,(now-a.t0)/a.dur));a.f(k);if(k>=1){anims.delete(a);a.r()}}}
// khung hình bị trình duyệt hãm (tab nền, khung ẩn) thì vẫn cho hoạt ảnh chạy theo đồng hồ
setInterval(()=>{const now=performance.now();if(now-lastT>300)stepAnims(now)},120)
const ASH={x:.7,y:-.22,z:.35},UPV={x:0,y:2.2,z:0},TUPV={x:0,y:1.4,z:0}
function frame(now){
  requestAnimationFrame(frame)
  const dt=Math.min(.16,Math.max(0,now-lastT)/1000),t=now/1000;lastT=now
  stepAnims(now);if(screen==='home'||screen==='lobby')return;stepParts(FXA,dt);stepParts(FXS,dt)

  fireL.intensity=9+Math.sin(t*7.3)*1.4
  torches.forEach((o,i)=>{const k=1+Math.sin(t*13+i*3)*.12+Math.sin(t*29+i)*.07;o.f.scale.set(1,k,1);o.f2.scale.set(.55,.55*k,.55);o.L.intensity=5*k;if(o.f.parent.visible&&Math.random()<dt*3)emit(FXA,{p:o.p,n:1,r:.08,v:TUPV,sp:.3,l:1.4,s:.06,s1:.01,c:HC(0xff8a3a,4),d:.3})})
  if(Math.random()<dt*16)emit(FXA,{p:CIT_FIRE,n:1,r:.35,v:UPV,sp:.6,l:2.4,s:.09,s1:.015,c:HC(0xff7a2a,4),c2:HC(0xffd27a,5),d:.35})
  if(Math.random()<dt*9)emit(FXS,{p:new THREE.Vector3((Math.random()-.5)*44,4+Math.random()*6,(Math.random()-.5)*44),n:1,v:ASH,sp:.2,l:10,s:.07,a:.55,c:HC(0x9d968c)})
  waveFlags(t);bubM.uniforms.t.value=t
  chests.forEach((c,i)=>{if(c.visible&&!c.userData.open){c.userData.gl.material.opacity=.55+Math.sin(t*3+i)*.25;c.position.y=.17+Math.max(0,Math.sin(t*2.2+i))*.05}})
  auras.forEach((a,i)=>{if(a.visible){a.material.opacity=.4+Math.sin(t*4+i)*.25;a.scale.setScalar(1+Math.sin(t*2)*.03)}})
  const win=G?.s==='end'?G.w:-1
  HS.forEach((row,s)=>row.forEach(o=>{const u=o.userData;u.inn.position.y=u.ring.visible?Math.abs(Math.sin(t*6))*.2:s===win&&!RM?Math.abs(Math.sin(t*5+o.id))*.45:0;if(u.ring.visible)u.ring.scale.setScalar(1+Math.sin(t*6)*.08);}))
  if(screen==='tour'&&!drag&&!RM&&!tourPaused){C.taz+=dt*.055;if(now-lastFit>220){fitCam();lastFit=now}}
  if(warmupFrames>0){
    R3.shadowMap.needsUpdate=true
    if(!--warmupFrames)R3.shadowMap.autoUpdate=false
  }
  if(anims.size||busy())R3.shadowMap.needsUpdate=true
  camUpdate(dt);draw()
  const w=innerWidth,h=innerHeight
  numberEls.forEach((el,index)=>{
    el.hidden=screen!=='game'||!canMove([G.tu,index])||G.lg.length===1
    if(el.hidden)return
    const p=pv.copy(HS[G.tu][index].position);p.y+=1.46;p.project(cam)
    el.style.transform=`translate(${(1+p.x)*w/2}px,${(1-p.y)*h/2}px) translate(-50%,-100%)`
  })
  tagEls.forEach((el,s)=>{if(el.hidden||!el.querySelector('b'))return;const p=campPoint(s,2.7).project(cam);const hw=(el._w||=el.offsetWidth)/2+6;el.style.transform=`translate(${Math.min(w-hw,Math.max(hw,(p.x+1)/2*w))}px,${(1-p.y)/2*h}px) translate(-50%,-100%)`;el.style.visibility=p.z<1&&!shot?'visible':'hidden'})
  if(screen==='game')arrangeSeats()
  const bar=document.querySelector('#plist .bar');if(bar&&G)bar.style.width=(role==='host'||role==='guest')&&ctrlOf(G.tu)!=='bot'?Math.max(0,100-(now-turnT-lastWait)/TURN/10)+'%':'0'
  // Hạ độ phân giải ở máy yếu sau khi khởi tạo shader.
  if(!qDone&&screen==='game'&&!document.hidden){fq.push(dt);if(fq.length>70){const avg=fq.slice(30).reduce((a,b)=>a+b,0)/(fq.length-30);qDone=true;if(avg>.03){hq=false;resize()}}}
}
resize();requestAnimationFrame(frame)
$('load').remove()

// giữ ván luyện tập khi trang được nạp lại bản mới
const hot=window.claude?.hot
hot?.snapshot?.(()=>({solo:role==='solo'?G:null}))
const boot=d=>{if(d?.solo?.P&&d.solo.rg){role='solo';G=d.solo;curId=null;view(G);schedule()}else showHome();netInit()}
hot?.ready?hot.ready(boot):boot(hot?.data??{})
}

