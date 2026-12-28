import {createHash} from 'node:crypto'

// Only server notifications and short control frames are supported.
export function live(server) {
  const peers = new Set()
  server.on('upgrade',(req,socket,head)=>{
    const key = req.headers['sec-websocket-key']
    if(req.url !== '/live' || req.headers.upgrade?.toLowerCase() !== 'websocket' ||
       req.headers['sec-websocket-version'] !== '13' || !key ||
       (req.headers.origin && req.headers.origin !== 'http://'+req.headers.host))
      return socket.destroy()
    const accept = createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
    socket.write(['HTTP/1.1 101 Switching Protocols','Upgrade: websocket','Connection: Upgrade',
      'Sec-WebSocket-Accept: '+accept,'',''].join('\r\n'))
    peers.add(socket)
    socket.on('close',()=>peers.delete(socket))
    socket.on('error',()=>socket.destroy())
    socket.on('end',()=>socket.end())
    let pending = Buffer.alloc(0)
    function receive(chunk) {
      pending = Buffer.concat([pending,chunk])
      while(pending.length>=2){
        const op = pending[0], size = pending[1]&127
        if(![136,137,138].includes(op) || pending[1]<128 || size>125) return socket.destroy()
        if(pending.length<6+size) return
        const body = pending.subarray(6,6+size)
        for(let i=0;i<size;i++) body[i]^=pending[2+i%4]
        if(op===136) return socket.end(Buffer.from([136,0]))
        if(op===137) socket.write(Buffer.concat([Buffer.from([138,size]),body]))
        if(op===138) socket.alive=true
        pending=pending.subarray(6+size)
      }
    }
    socket.on('data',receive)
    receive(head)
  })
  const timer = setInterval(()=>{
    for(const socket of peers){
      if(socket.alive===false) socket.destroy()
      else {socket.alive=false; socket.write(Buffer.from([137,0]))}
    }
  },20000).unref()
  return {
    notify(){for(const socket of peers) socket.write(Buffer.from([129,1,49]))},
    stop(){clearInterval(timer); for(const socket of peers) socket.destroy()}
  }
}
