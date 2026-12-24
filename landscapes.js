import { maps } from './catalog.js'

const tau=Math.PI*2
// Phông toàn cảnh và ảnh thu nhỏ của cùng một bản đồ.
function landscape(id){
  const canvas=document.createElement('canvas')
  canvas.width=1600;canvas.height=980
  const c=canvas.getContext('2d')
  c.lineJoin=c.lineCap='round'
  let seed=1923
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  function gradient(top,bottom,...colors){
    const g=c.createLinearGradient(0,top,0,bottom)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function oval(x,y,w,h,col,a=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()
  }
  function glow(x,y,size,col){
    const g=c.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
    oval(x,y,size,size,g)
  }
  function path(d,col,width){
    const p=new Path2D(d)
    if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke(p)}
    else{c.fillStyle=col;c.fill(p)}
  }
  function at(x,y,s,fn){
    c.save();c.translate(x,y);c.scale(s,Math.abs(s));fn();c.restore()
  }
  function field(y,col){c.fillStyle=col;c.fillRect(0,y,1600,980-y)}
  function spark(x,y,r,col){
    at(x,y,r,()=>path('M0 -1 Q.05 -.04 .71 0 Q.05 .04 0 1 Q-.05 .04 -.71 0 Q-.05 -.04 0 -1',col))
  }
  if(id==='nova'){
    field(0,gradient(0,980,'#111541','#433175','#91529f','#283579'))
    glow(1100,170,700,'#367cee99');glow(350,580,590,'#e56dbe88')
    for(let i=0;i<1900;i++){
      const x=rand()*1600,y=i<800?rand()*980:850-x*.45+300*(rand()+rand()-1)
      const r=rand()**5*2.4
      oval(x,y,.5+r,.5+r,i%3?'#fffbe6bb':'#86fbff99')
      if(i%29===0)spark(x,y,5+rand()*12,'#ffe58d')
    }
    function planet(x,y,r,colors,ring){
      at(x,y,r,()=>{
        c.rotate(-.3)
        glow(0,0,1.45,colors[1])
        if(ring)oval(0,0,1.7,.35,'#ffe1a3')
        c.save();c.beginPath();c.arc(0,0,1,0,tau);c.clip()
        oval(0,0,1,1,gradient(-1,1,...colors))
        for(const y of [-.6,-.47,.2,.58])oval(0,y,1.1,.06,'#fff5bb42')
        oval(.31,.44,1,1,'#37136538');c.restore()
        if(ring)path('M-1.7 0C-1.7 .47 1.7 .47 1.7 0C1.65 .24 -1.65 .24 -1.7 0','#ffdc8b')
      })
    }
    planet(1352,205,130,['#fff0bd','#ff9a72','#c14391'],true)
    planet(145,790,202,['#98f7ec','#43b7df','#42348e'])
    planet(715,175,48,['#eac1fd','#9278ee','#592b9a'])
    for(const [x,y] of [[450,65],[1520,505],[748,694],[198,364]]){
      at(x,y,1,()=>{path('M0 0 170 -100 4 6','#ddfffe88');spark(0,0,19,'#fff9ce')})
    }
  } else {
    const pink=id==='bloom'
    field(0,pink?gradient(0,650,'#8e5da1','#ef8798','#ffd285','#ffedba'):gradient(0,540,'#32b8e6','#98e5f2','#fff4ca'))
    const sunX=pink?1200:490
    glow(sunX,284,325,'#fff999be')
    oval(sunX,284,114,114,'#fff5ba')
    for(let i=0;i<18;i++){
      at(rand()*1800-90,100+rand()*320,.35+rand(),()=>{
        c.globalAlpha=.6
        path('M-107 0Q-103 -23 -64 -17C-56 -73 -5 -58 8 -37Q49 -46 59 -14Q109 -15 126 0Z','#fffbe8')
        oval(60,10,54,3,'#fffbe8')
      })
    }
    for(let i=0;i<16;i++){
      const x=rand()*1800-100,y=340+rand()*170
      at(x,y,.63+rand(),()=>path('M-170 180Q-66 54 -55 16Q-6 -64 46 0Q71 74 193 185V260H-170Z',pink?'#a5507866':'#24889177'))
    }
    field(532,pink?gradient(532,980,'#ffcf92','#ec8f9e','#64386b'):gradient(532,980,'#8bf2dc','#20c7da','#06609c'))
    for(let i=0;i<360;i++){
      const y=rand()*450
      oval(rand()*1600,534+y,rand()*60,rand()*3+.4,i%2?'#fff9c955':'#fff6ed33')
      if(i%14===1)spark(rand()*1600,530+y,6+rand()*10,'#fff')
    }
    if(pink){
      function pagoda(){
        for(let j=0;j<4;j++)at(0,-j*72,1-.12*j,()=>{
          path('M-66 -68H66V8H-66Z','#93405a')
          for(let i=-2;i<=2;i++)path('M'+(i*24-7)+' -52h14v31h-14Z','#ffb965')
          path('M-113 -74Q-59 -65 0 -128Q59 -65 113 -74L88 -51H-88Z','#513156')
          path('M-113 -74Q-59 -65 0 -128Q59 -65 113 -74','#ffb26d',5)
        })
        path('M-6 -290 0 -351 6 -290','#50224a')
      }
      at(1401,544,.84,pagoda);at(218,527,.46,pagoda)
      path('M0 590Q221 489 342 550T670 596Q360 663 0 667M1600 484Q1462 462 1171 569T1600 603','#66385f')
      function lantern(){
        glow(0,0,125,'#ffbe4877')
        oval(0,0,40,49,'#b32145')
        oval(0,0,30,50,'#ff5833');oval(0,0,15,50,'#ffa435')
        path('M-20 -50H20M-20 50H20M0 55V78','#582744',10)
        path('M0 60V75','#ffbd39',6)
      }
      for(const [x,y,s] of [[92,255,1.1],[245,186,.69],[1490,222,1],[1354,135,.56],[709,126,.5]]){
        path('M'+x+' 0V'+y,'#693657',4);at(x,y,s,lantern)
      }
      for(const edge of [0,1600])at(edge,0,edge?-1:1,()=>{
        path('M0 240Q83 108 442 13Q94 55 0 149','#482040')
        for(let i=0;i<135;i++){
          const x=rand()*502
          oval(x,116-x*.35+rand()*90-64,13+rand()*27,13+rand()*21,['#a22e5b','#ef4873','#ff81a1','#ffb0ae'][i%4])
        }
        for(let i=0;i<92;i++){
          const x=rand()*760
          oval(x,994-x*.1+rand()*140-100,45,35,['#7a2854','#a63164','#ea4973'][i%3])
        }
      })
      for(let i=0;i<126;i++)oval(rand()*1600,rand()*980,4,10,'#ffdcdfbc',rand()*4)
    }else{
      const palm=()=>{
        path('M-21 0Q-13 -137 60 -212Q6 -103 22 0','#854328')
        path('M-10 -8Q-6 -106 60 -212','#d68a48',11)
        at(61,-204,1,()=>{
          for(let i=-3;i<=3;i++){
            c.save();c.rotate(i*.66)
            path('M0 0Q-27 -92 32 -160L33 -94 18 -83 33 -85 21 -40Z',i%2?'#117b68':'#389447')
            path('M0 0Q2 -76 32 -160L33 -94 18 -83 33 -85 21 -40Z',i%2?'#47ae57':'#94cb42')
            c.restore()
          }
          for(let i=-1;i<2;i++)oval(i*19,18-i*i*16,14,18,'#bc682f')
        })
      }
      for(const [x,y,s] of [[171,566,.59],[1441,555,-.81],[1660,817,-1.49],[20,931,1.15]]){
        at(x,y,s,()=>{oval(0,8,237,27,'#fffbd7');oval(-6,0,225,27,'#ffd07e');palm()})
      }
      for(const [x,y] of [[452,630],[1240,684],[815,574]])at(x,y,.8,()=>{
        path('M-44 0H54L35 18H-25Z','#99472d');path('M0 -98V0','#684033',5)
        path('M-5 -94 -45 -8H-5Z','#fffad9');path('M5 -80 41 -10H5Z','#f4543e')
      })
      path('M0 830Q260 745 575 900T1250 907L1600 776V980H0Z','#ffedaf')
      path('M0 860Q260 775 575 930T1250 937L1600 806V980H0Z','#ffce7b')
      for(let i=0;i<42;i++)oval(rand()*1600,rand()*110+865,rand()*11,4,'#fff2bd')
    }
  }
  return canvas.toDataURL('image/jpeg',.92)
}
export function prepareMaps(){
  for(const map of maps.slice(1)){
    const val='url('+landscape(map.id)+')'
    document.documentElement.style.setProperty('--'+map.id,val)
  }
}
