import {spawn} from 'node:child_process'
import {makeServer} from './server.js'

const url='http://127.0.0.1:3030/'
function openGame(){
  const browser=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'})
  browser.once('error',()=>console.log('Mở '+url+' trong trình duyệt.'))
  browser.unref()
}
const app=makeServer()
app.once('error',async error=>{
  app.close()
  if(error.code==='EADDRINUSE'){
    const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(2500)}).catch(()=>null)
    if(r?.ok && r.headers.get('X-Ma-Dao')==='1')return openGame()
  }
  console.error('Không mở được máy chủ Mã Đáo.',error.code)
  process.exitCode=1
})
app.listen(3030,'127.0.0.1',()=>{
  console.log('Mã Đáo · '+url+' · Giữ cửa sổ này mở trong khi chơi. Ctrl+C để dừng.')
  openGame()
})
