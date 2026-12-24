const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const source = fs.readFileSync(path.join(__dirname, "../game.js"), "utf8").split("// ---------- 3D")[0]
const rules = new Function("window","matchMedia",source + `
 return {newGame,act,checkBoard,ultCan,GOAL,RG,BOTS}
}`)({},()=>({matches:false}))
const {newGame,act,checkBoard,ultCan,GOAL,RG,BOTS} = rules
function setup(s, H=2) {
  const g = newGame(BOTS.map(n=>({n,b:1})),1,H,1,"",0)
  g.ch=[]
  g.tu=s
  g.rg[s]=RG
  return g
}
function cast(g) {
  const s=g.tu
  assert.equal(act(g,{t:"ult"}),true)
  assert.equal(g.cu,1)
  assert.equal(act(g,{t:"ult"}),false)
  assert.equal(act(g,{t:"card",i:0}),false)
  checkBoard(g)
  assert.equal(g.tu,s)
}
for(let s=0;s<4;s++){
  const g=setup(s)
  g.x=[ [0,-1],[1,-1],[2,-1],[3,-1] ]
  assert.equal(ultCan(g,s),true)
  g.m=0
  assert.equal(ultCan(g,s),false)
  g.m=1
  g.rg[s]=RG-1
  assert.equal(ultCan(g,s),false)
  g.rg[s]=RG
  g.ph="move"
  assert.equal(ultCan(g,s),false)
}
// Chương Dương stops at the first capture or before a protected target.
for (const shield of [0,1]) {
  const g=setup(0)
  g.x[0][0]=11
  g.x[1]=[1,2]
  g.sh[1]=shield
  cast(g)
  assert.equal(g.x[0][0],shield?12:13)
  assert.deepEqual(g.x[1],shield?[1,2]:[-1,2])
}
{
  const g=setup(1)
  cast(g)
  assert.deepEqual(g.x[1],[0,-1])
  assert.equal(g.sh[1],1)
}
{
  const g=setup(1)
  g.x[1]=[GOAL,12]
  cast(g)
  assert.equal(g.sh[1],2)
}
{
  const g=setup(1,4)
  g.x[1]=[1,2,-1,-1]
  cast(g)
  assert.equal(g.x[1][2],-1)
}
{
  const g=setup(2)
  g.x[0]=[10,21]
  g.x[1]=[1,32]
  g.x[3][0]=42
  g.sh[3]=1
  cast(g)
  assert.deepEqual(g.x[0],[4,21])
  assert.deepEqual(g.x[1],[1,26])
  assert.equal(g.x[3][0],42)
  assert.equal(act(g,{t:"roll"}),true)
  assert.equal(g.d.length,2)
}
{
  const g=setup(3)
  cast(g)
  assert.deepEqual(g.d,[1])
  assert.equal(act(g,{t:"pick",i:1}),false)
  assert.equal(act(g,{t:"pick",i:0}),true)
  assert.equal(g.ph,"move")
}
{
  const g=setup(3)
  g.x[3]=[GOAL,GOAL-1]
  assert.equal(ultCan(g,3),false)
  g.x[3]=[0,GOAL]
  cast(g)
  assert.deepEqual(g.d,[2,3,4,5])
}
{
  const g=setup(3)
  g.x[3]=[0,-1]
  cast(g)
  assert.deepEqual(g.d,[1,2,3,4])
}
console.log("All four commanders passed")
