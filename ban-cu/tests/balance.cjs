const fs = require("node:fs")
const path = require("node:path")

const source = fs.readFileSync(path.join(__dirname, "../game.js"), "utf8").split("// ---------- 3D")[0]
const games = Number(process.argv[2] || 1000)
const math = Object.create(Math)
let seed = 20261221
math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
new Function("window","matchMedia","games","Math",source + `
for(const H of [2,4]) for(const q of [12,0]){
  const wins=[0,0,0,0], uses=[0,0,0,0]
  for(let i=0;i<games;i++){
    const g=newGame(BOTS.map(n=>({n,b:1})),1,H,1,'',q)
    for(let j=0;g.s==='play';j++){
      const a=bot(g)
      if(a.t==='ult')uses[g.tu]++
      if(j>20000||!act(g,a))throw Error('Illegal turn')
      if(i<100)checkBoard(g)
    }
    wins[g.w]++
  }
  console.log({H,q,wins,uses})
}
}`)({},()=>({matches:false}),games,math)

