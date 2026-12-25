// Chạy trên Vercel mỗi lần deploy: tạo bảng nếu chưa có, rồi đặt trang game vào dist/ kèm CSP theo đúng mã băm của script.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createClient} from '@libsql/client/web'
import {schema} from './turso.js'

await createClient({url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN}).batch(schema,'write')
const page=readFileSync('Ma-Dao.html','utf8').replace(/\r\n?/g,'\n')
const script=page.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
const csp=`default-src 'self'; script-src 'sha256-${createHash('sha256').update(script).digest('base64')}'; style-src 'unsafe-inline'; img-src 'self' data:; font-src data:; base-uri 'none'; object-src 'none'`
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',page.replace('<meta charset="utf-8">',m=>`${m}\n<meta http-equiv="Content-Security-Policy" content="${csp}">`))
