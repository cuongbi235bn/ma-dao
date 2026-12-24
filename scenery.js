import * as T from 'three'
import { SEAT } from './rules.js'

// Cụm mô hình ở rìa sân, ngoài phạm vi của cả bốn quân.
const ball=new T.SphereGeometry(1,12,8), tube=new T.CylinderGeometry(1,1,1,16)
const cone=new T.ConeGeometry(1,1,16), box=new T.BoxGeometry()
const gem=new T.OctahedronGeometry()
gem.setIndex(Array.from({length:gem.attributes.position.count},(_,i)=>i))
const ring=new T.TorusGeometry(1,.104,7,30)
const pi=Math.PI
export function landmark(id,seat,bake){
  const parts=[], color=SEAT[seat].c
  const add=(g,c,p,s,r,edge=0)=>parts.push({g,c,p,s,r,o:edge})
  const orb=(c,x,y,z,w,h=w,d=w,r)=>add(ball,c,[x,y,z],[w,h,d],r)
  const drum=(c,y,w,h)=>add(tube,c,[0,y,2.3],[w,h,w])
  const gold='#ffc83d',cream='#fff2cf'
  if(id==='reef'){
    // Hải đăng và hai rặng san hô.
    drum('#945a40',.49,1.04,.32)
    drum('#ffdd82',.67,1.02,.14)
    for(let j=0;j<4;j++)drum(j%2?cream:color,.91+j*.31,.66-j*.064,.32)
    drum('#224063',2.04,.7,.16)
    drum('#fff692',2.36,.441,.51)
    for(let j=0;j<6;j++)add(tube,'#7f5137',[.44*Math.cos(j*pi/3),2.37,2.3+.44*Math.sin(j*pi/3)],[.043,.54,.043])
    add(cone,color,[0,2.87,2.3],[.69,.6,.69],null,1)
    orb(gold,0,3.19,2.3,.105)
    for(const k of [-1,1]){
      for(let i=0;i<6;i++){
        const x=k*(1.13+i*.304),z=2.05-i*.319
        orb(i%2?'#fad581':'#ffefb0',x,.43,z,.51,.21,.4)
        const shade=['#ff5260','#10beb3','#ff9357'][i%3]
        orb(shade,x,.68,z,.115,.43,.15)
        for(const a of [-1,1])orb(shade,x+.14*a,.79,z,.08,.25,.11,[0,0,-a*.67])
      }
      orb('#387781',k*1.43,.78,1.67,.383,.46,.394)
      for(let i=-2;i<=2;i++)orb('#a2dd48',k*1.43+i*.162,1.26,1.67,.155,.63,.168,[0,0,-i*.55])
    }
  }else if(id==='bloom'){
    // Cổng gỗ, lồng đèn và tán đào.
    for(const k of [-1,1]){
      add(tube,'#bf2c36',[k*.865,1.38,2.18],[.147,2.14,.147])
      for(const y of [.51,1.95,2.37])add(tube,gold,[k*.865,y,2.18],[.179,.19,.179])
      orb('#e9253c',k*1.35,1.84,2.18,.27,.36,.27)
      orb('#ffae38',k*1.35,1.84,2.18,.14,.37,.28)
      add(tube,gold,[k*1.35,1.39,2.18],[.056,.22,.056])
      add(tube,'#692d3b',[k*2.22,.99,1.07],[.144,1.35,.144],[0,0,k*.24])
      for(let j=0;j<10;j++){
        const a=j*2.4,x=2.25+.45*Math.cos(a),z=1.04+.44*Math.sin(a),y=1.32+j*.083
        orb(['#cb2756','#fa5480','#ff8dae','#ffbed2'][Math.floor(j/3)],k*x,y,z,.489,.374,.453)
        orb(cream,k*x,y+.29,z,.084)
      }
      for(let j=0;j<4;j++)orb(j%2?'#6db347':'#23855c',k*(1.43+j*.383),.53,1.77-j*.39,.415,.342,.42)
      add(box,'#442445',[k*1.28,2.68,2.18],[.99,.19,.66],[0,0,k*.245])
    }
    for(const [y,w,c] of [[2.06,2.44,'#d6363d'],[2.4,3.25,'#c52b37'],[2.54,2.8,gold],[2.62,2.16,'#432344']])
      add(box,c,[0,y,2.18],[w,.154,.55])
    add(box,gold,[0,2.19,2.18],[.52,.65,.61])
    add(box,color,[0,2.19,2.18],[.4,.54,.64])
  }else{
    // Bệ phóng, tên lửa và vệ tinh có vành đai.
    drum('#614291',.45,1.04,.234);drum('#76eeff',.61,.974,.089)
    drum('#354170',.754,.687,.261)
    orb(cream,0,1.738,2.3,.61,1.098,.61)
    add(cone,color,[0,2.66,2.3],[.532,1.08,.532])
    for(const k of [-1,1]){
      orb(color,k*.535,1.18,2.3,.24,.61,.26,[0,0,.29*k])
      orb('#332867',0,1.94,2.3+k*.57,.31,.312,.062)
      orb('#58e6ff',0,1.94,2.3+k*.628,.213,.217,.055)
      orb('#a384ef',k*2.21,1.53,1.23,.504)
      add(ring,gold,[k*2.21,1.53,1.23],[.78,.78,.78],[1.1,k*.28,.35])
      for(let j=0;j<7;j++){
        const x=k*(1.32+j*.257),z=2.17-j*.31
        add(gem,j%2?'#7169e5':'#58deff',[x,.57,z],[.26,.34+j%3*.18,.26],[.15,0,k*.23])
      }
    }
  }
  return bake(parts)
}
