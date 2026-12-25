import {createClient} from '@libsql/client/web'
import worker from '../online-worker.js'
import {d1} from '../turso.js'

const DB=d1(createClient({url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN}))
export const POST=req=>worker.fetch(req,{DB,GUEST:true})
