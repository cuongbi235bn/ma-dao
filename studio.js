import * as T from 'three'
import {pony,posePony,actPony} from './ponies.js'
import {trails,items} from './catalog.js'
import {ribbon} from './effects.js'

let stage
function studio(){
  const canvas=document.getElementById('model')
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const scene=new T.Scene(), cam=new T.OrthographicCamera(-2,2,2,-2,.1,50)
  cam.position.set(0,2.8,7);cam.lookAt(0,1,0)
  const key=new T.DirectionalLight('#fff2dc',1.7)
  key.position.set(-4,6,5)
  scene.add(new T.HemisphereLight('#fffcf1','#ffdabd',1.95),key)
  const stand=new T.Group()
  scene.add(stand)
  const base=(y,r,h,c)=>{
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,60),new T.MeshLambertMaterial({color:c}))
    mesh.position.y=y;stand.add(mesh)
  }
  base(-.19,1.12,.14,'#9a4936')
  base(-.11,1.15,.083,'#ffbd36')
  base(-.044,1.09,.088,'#fff4cc')
  const pivot=new T.Group()
  scene.add(pivot)
  const strip=ribbon(scene,cam,false)
  let horse,tab,fx,last=0,drag,angle=0,frame=0
  canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(drag==null)return
    angle+=(e.clientX-drag)*.016;drag=e.clientX
  }
  canvas.onlostpointercapture=()=>{drag=null}
  function draw(now){
    frame=0
    if(!document.getElementById('shop').open)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(w&&h){
      if(w!==lastW || h!==lastH){
        renderer.setSize(w,h,false); lastW=w;lastH=h
        const scale=Math.max(1.58,1.54*h/w)
        cam.top=scale;cam.bottom=-scale;cam.left=-scale*w/h;cam.right=-cam.left;cam.updateProjectionMatrix()
      }
      const t=now/1000, dt=Math.min(.08,(now-last)/1000)
      last=now
      pivot.rotation.y=angle+(reduced?0:.26*Math.sin(t*1.4))
      actPony(horse,tab==='trail'&&!reduced?'run':'idle',t*1.4%1)
      posePony(horse,t,dt,-pivot.rotation.y,false,false,false,reduced)
      if(tab==='trail' && !reduced){
        for(let j=6;j>=0;j--){
          const a=(t-j*.009)*3.9
          strip.add(new T.Vector3(Math.cos(a)*1.26,.16+.09*Math.sin(3*a),Math.sin(a)*.85),fx,0)
        }
      }
      strip.update(now);renderer.render(scene,cam)
    }
    frame=requestAnimationFrame(draw)
  }
  let lastW,lastH
  // Chụp từng bộ bằng chính bục thử đồ, khỏi vẽ tay ảnh nhỏ.
  function snap(s){
    const eye=new T.OrthographicCamera(-1,1,1,-1,.1,50)
    eye.position.copy(cam.position);eye.lookAt(0,.88,0)
    renderer.setSize(110,110,false);lastW=0
    strip.clear();stand.visible=false;pivot.rotation.y=.95
    const shots={}
    for(const {id} of items.filter(i=>i.slot==='coat')){
      const r=pony(s,1,{coat:id})
      posePony(r,0,0,-.95,false,false,false,true)
      pivot.clear();pivot.add(r.body)
      renderer.render(scene,eye)
      shots[id]=canvas.toDataURL()
    }
    stand.visible=true
    return shots
  }
  return {snap,show(s,gear,slot){
    tab=slot
    angle=tab==='back'?2.2:tab==='coat'?1.05:.64
    const idx=trails.findIndex(i=>i.id===gear.trail)
    fx=idx<0?s:6+idx
    strip.clear()
    pivot.clear()
    horse=pony(s,1,gear)
    pivot.add(horse.body)
    if(!frame)frame=requestAnimationFrame(draw)
  }}
}
export function preview(...args){
  stage??=studio()
  stage.show(...args)
}
const portraits=[]
export function portrait(team,id){
  stage??=studio()
  return (portraits[team]??=stage.snap(team))[id]
}
