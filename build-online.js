// Đóng gói đúng bản HTML và luật chơi dùng chung, không mang theo dữ liệu cá nhân.
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const page = readFileSync('Ma-Dao.html','utf8').replace(/\r\n?/g,'\n')
const script = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
await build({
  entryPoints:['online-worker.js'], outfile:'online-site/worker/index.js',
  format:'esm', platform:'browser', bundle:true, charset:'utf8',
  define:{GAME_HTML:JSON.stringify(page), SCRIPT_HASH:JSON.stringify(createHash('sha256').update(script).digest('base64'))}
})
