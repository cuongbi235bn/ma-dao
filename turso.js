// Cho online-worker.js dùng Turso qua đúng các lệnh của Cloudflare D1.
export const schema = [
  'CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, name TEXT NOT NULL, wallet TEXT NOT NULL, touched INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, revision TEXT NOT NULL, data TEXT NOT NULL, expires INTEGER NOT NULL, listed INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS expiry ON rooms(expires)',
  'CREATE INDEX IF NOT EXISTS waiting ON rooms(listed,expires)'
]
const wrote = r => ({meta:{changes:r.rowsAffected}})
export const d1 = client => ({
  prepare:sql=>({bind:(...args)=>({
    query:{sql,args},
    run:async()=>wrote(await client.execute({sql,args})),
    first:async()=>(await client.execute({sql,args})).rows[0],
    all:async()=>({results:(await client.execute({sql,args})).rows})
  })}),
  batch:async list=>(await client.batch(list.map(s=>s.query),'write')).map(wrote)
})
