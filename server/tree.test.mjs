import test from 'node:test'
import assert from 'node:assert/strict'
import { treeServer } from './tree.mjs'
import { once } from 'node:events'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('shared, public only, ten unique slots, FIFO and restart',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'tree-'))
  let server,url
  async function start(){
    server=treeServer(join(dir,'db')).listen(0,'127.0.0.1')
    await once(server,'listening')
    url='http://127.0.0.1:'+server.address().port+'/api/wishes'
  }
  await start()
  t.after(()=>server.close(()=>rmSync(dir,{recursive:true})))
  const post=(author,isPublic=true)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({author,message:'Peace',isPublic})})
  const read=async()=> (await fetch(url)).json()
  assert.equal((await post('A',false)).status,400)
  assert.equal((await post(' ')).status,400)
  assert.deepEqual(await read(),[])
  const first=await (await post('A')).json()
  assert.equal((await read())[0].id,first.newWish.id)
  await Promise.all(Array.from({length:9},(_,i)=>post(String(i))))
  const last=await (await post('B')).json()
  assert.equal(last.replacedWish.id,first.newWish.id)
  assert.equal(new Set(last.allWishes.map(w=>w.slotIndex)).size,10)
  server.close()
  await once(server,'close')
  await start()
  assert.deepEqual(await read(),last.allWishes)
  assert.equal((await read()).length,10)
})
