import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {board} from './server.js'

async function start(t,file=':memory:'){
  const app=board(file)
  app.server.listen(0,'127.0.0.1')
  await once(app.server,'listening')
  const base='http://127.0.0.1:'+app.server.address().port
  async function stop(){
    if(!app.server.listening)return
    const done=once(app.server,'close')
    app.stop()
    await done
  }
  t.after(stop)
  async function api(method='GET',path='',data,status=200){
    const res=await fetch(base+'/api/tasks'+path,{
      method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
    })
    assert.equal(res.status,status)
    return res.json()
  }
  return {base,api,stop}
}

test('Örnek veri ve statik dosya sınırı',async t=>{
  const {api,base}=await start(t)
  assert.equal((await api()).length,10)
  for(const path of ['/','/app.js','/style.css','/model.js'])
    assert.equal((await fetch(base+path)).status,200)
  assert.equal((await fetch(base+'/data/board.sqlite')).status,404)
})

test('İki WebSocket istemcisi her yazma sonrası bildirimi alır', {timeout:8000},async t=>{
  const {api,base}=await start(t)
  const clients=[1,2].map(()=>new WebSocket(base.replace('http','ws')+'/live'))
  await Promise.all(clients.map(c=>once(c,'open')))
  async function change(...args){
    const received=Promise.all(clients.map(c=>once(c,'message')))
    const result=await api(...args)
    for(const [msg] of await received)assert.equal(msg.data,'1')
    return result
  }
  const task=await change('POST','',{title:' Yeni '},201)
  assert.equal(task.title,'Yeni')
  const path='/'+task.id
  await change('PATCH',path,{title:'Düzenlendi'})
  for(const state of ['Yapılıyor','Bitti','Yapılacak']){
    await change('PATCH',path,{state})
    assert.deepEqual((await api())[0],{...task,state,title:'Düzenlendi'})
  }
  await change('DELETE',path)
  assert.ok(!(await api()).some(row=>row.id===task.id))
  await api('PATCH',path,{title:'Yok'},404)
  for(const client of clients)client.close()
})

test('Geçersiz veriler kaydedilmez',async t=>{
  const {api,base}=await start(t)
  const before=await api()
  for(const patch of [{title:' '},{title:'x'.repeat(121)},{description:'a'.repeat(1001)},
    {owner:42},{state:'Beklemede'},{id:2},{priority:null},{tag:'?'},[]])
    await api('PATCH','/1',patch,400)
  await api('POST','',{},400)
  await api('POST','',{title:'a'.repeat(17000)},413)
  assert.equal((await fetch(base+'/api/tasks',{method:'POST',body:'{}'})).status,415)
  assert.deepEqual(await api(),before)
})

test('SQLite yeniden açıldığında kayıtlar ve boş pano korunur',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ekipano-'))
  const file=join(dir,'test.sqlite')
  let app=await start(t,file)
  const task=await app.api('POST','',{title:'Kalıcı'},201)
  await app.stop()
  app=await start(t,file)
  const rows=await app.api()
  assert.deepEqual(rows[0],task)
  for(const row of rows)await app.api('DELETE','/'+row.id)
  await app.stop()
  app=await start(t,file)
  assert.deepEqual(await app.api(),[])
  await app.stop()
  unlinkSync(file)
  rmdirSync(dir)
})
