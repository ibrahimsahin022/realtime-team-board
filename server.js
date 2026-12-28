import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import {live} from './live.js'
import {choices} from './public/model.js'
import seed from './seed.js'

function fail(status,message){throw Object.assign(new Error(message),{status})}
async function readBody(req){
  if(req.headers['content-type']?.split(';')[0]!=='application/json') fail(415,'JSON gerekli.')
  const chunks=[]
  let size=0
  for await(const chunk of req){
    if((size+=chunk.length)>16384) fail(413,'İstek çok büyük.')
    chunks.push(chunk)
  }
  let value
  try{value=JSON.parse(Buffer.concat(chunks).toString())}catch{fail(400,'Geçersiz JSON.')}
  if(!value || typeof value!=='object' || Array.isArray(value)) fail(400,'Nesne gerekli.')
  return value
}

function validate(input,old={}){
  const task={title:'',description:'',...Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,v[0]])),
    priority:'Orta',owner:'Atanmadı'}
  if(Object.keys(input).some(k=>!Object.hasOwn(task,k))) fail(400,'Bilinmeyen alan.')
  for(const k of Object.keys(task)){
    const value=Object.hasOwn(input,k)?input[k]:old[k]??task[k]
    if(typeof value!=='string'||value.includes('\0')||(choices[k]&&!choices[k].includes(value)))
      fail(400,'Geçersiz alan: '+k)
    task[k]=value.trim()
  }
  if(!task.title || task.title.length>120 || task.description.length>1000)
    fail(400,'Başlık 1–120, açıklama en fazla 1000 karakter olmalı.')
  return JSON.stringify(task)
}

export function board(file){
  const db=new DatabaseSync(file)
  const fresh=!db.prepare("SELECT 1 FROM sqlite_master WHERE name='tasks'").get()
  db.exec('BEGIN; CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY AUTOINCREMENT, body TEXT NOT NULL)')
  const insert=db.prepare('INSERT INTO tasks(body) VALUES(?)')
  if(fresh) for(const item of seed.toReversed()) insert.run(validate(item))
  db.exec('COMMIT')
  const decode=row=>({id:row.id,...JSON.parse(row.body)})
  const assets=new Map(['index.html','app.js','model.js','style.css'].map(name=>[
    name==='index.html'?'/':'/'+name,readFileSync(new URL('./public/'+name,import.meta.url))]))
  const server=createServer(async(req,res)=>{
    const {method,url}=req
    function json(status,data){
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(JSON.stringify(data))
    }
    try{
      if(req.headers.origin && req.headers.origin!=='http://'+req.headers.host) fail(403,'Kaynak reddedildi.')
      if(method==='GET'&&assets.has(url)){
        res.writeHead(200,{'Content-Type':(url==='/'?'text/html':url.endsWith('.js')?'text/javascript':'text/css')+'; charset=utf-8',
          'Content-Security-Policy':"default-src 'self'; connect-src 'self' ws://"+req.headers.host+"; frame-ancestors 'none'"})
        return res.end(assets.get(url))
      }
      const match=url.match(/^\/api\/tasks(?:\/([1-9]\d*))?$/)
      if(!match) fail(404,'Adres bulunamadı.')
      const id=Number(match[1])
      if(!id && method==='GET') return json(200,db.prepare('SELECT * FROM tasks ORDER BY id DESC').all().map(decode))
      if(!id && method==='POST'){
        const body=validate(await readBody(req))
        json(201,decode({id:insert.run(body).lastInsertRowid,body}))
      }else if(id && ['PATCH','DELETE'].includes(method)){
        const input=method==='PATCH'?await readBody(req):null
        const row=db.prepare('SELECT * FROM tasks WHERE id=?').get(id)
        if(!row) fail(404,'Görev artık mevcut değil.')
        if(input){
          const body=validate(input,decode(row))
          db.prepare('UPDATE tasks SET body=? WHERE id=?').run(body,id)
          json(200,decode({id,body}))
        }else{
          db.prepare('DELETE FROM tasks WHERE id=?').run(id)
          json(200,{id})
        }
      }else fail(405,'Yöntem desteklenmiyor.')
      channel.notify()
    }catch(error){
      if(!error.status) console.error(error)
      json(error.status||500,{error:error.status?error.message:'Sunucu hatası.'})
    }
  })
  const channel=live(server)
  server.on('close',()=>db.close())
  return {server,stop(){channel.stop();server.close()}}
}

if(import.meta.main){
  const dir=new URL('./data/',import.meta.url)
  mkdirSync(dir,{recursive:true})
  const port=Number(process.env.PORT||3000)
  board(new URL('board.sqlite',dir)).server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
}
