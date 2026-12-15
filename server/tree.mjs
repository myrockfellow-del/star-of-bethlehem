import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { resolve, extname, sep } from 'node:path'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const kinds = ['star','stocking','gift_box','gingerbread','candy_cane']
const mime = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.jpg':'image/jpeg','.woff2':'font/woff2'}
export function treeServer(file) {
  const db = new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS wishes(seq INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL)')
  const latest = db.prepare('SELECT data FROM wishes ORDER BY seq DESC LIMIT 10')
  const read = () => latest.all().map(row => JSON.parse(row.data))
  function hang(author,message) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const before = read()
      const replacedWish = before[9] ?? null
      const slotIndex = replacedWish?.slotIndex ?? before.length
      const newWish = {id:randomUUID(),author,message,slotIndex,isOnTree:true,
        ornamentType:kinds[slotIndex%5],createdAt:Date.now()}
      db.prepare('INSERT INTO wishes(data) VALUES (?)').run(JSON.stringify(newWish))
      db.exec('DELETE FROM wishes WHERE seq NOT IN (SELECT seq FROM wishes ORDER BY seq DESC LIMIT 10)')
      db.exec('COMMIT')
      return {newWish,replacedWish,allWishes:[newWish,...before.slice(0,9)]}
    } catch (err) { db.exec('ROLLBACK'); throw err }
  }
  const server = createServer(async (req,res) => {
    function send(status,data) {
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
      res.end(JSON.stringify(data))
    }
    const path = req.url.split('?')[0]
    if(path !== '/api/wishes') {
      const asset = resolve('dist','.'+(path==='/'?'/index.html':path))
      if(!asset.startsWith(resolve('dist')+sep)) return send(404,null)
      try {
        const bytes = await readFile(asset)
        res.writeHead(200,{'Content-Type':mime[extname(asset)] || 'application/octet-stream'})
        res.end(bytes)
      } catch { send(404,null) }
      return
    }
    try {
      if(req.method==='GET') return send(200,read())
      if(req.method!=='POST') return send(405,null)
      if(!/^application\/json(;|$)/i.test(req.headers['content-type']||'') || req.headers['sec-fetch-site']==='cross-site') return send(403,null)
      let raw=''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw+=chunk
        if(raw.length>4096) return send(413,null)
      }
      const input = JSON.parse(raw)
      const valid = (value,n) => typeof value==='string' && value.trim().length>0 && value.length<=n
      if(input?.isPublic!==true || !valid(input.author,24) || !valid(input.message,240)) return send(400,null)
      send(201,hang(input.author.trim(),input.message.trim()))
    } catch(err) { send(err instanceof SyntaxError?400:500,null) }
  })
  server.on('close',()=>db.close())
  return server
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  treeServer(process.env.WISH_DB || 'wishes.sqlite').listen(Number(process.env.PORT || 8787),process.env.HOST || '127.0.0.1')
}
