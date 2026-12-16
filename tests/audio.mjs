import {server} from '../gateway/server.mjs'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
const token=randomBytes(18).toString('hex')
const s=server(token,'',1,'codex')
await new Promise(r=>s.listen(0,'127.0.0.1',r))
try{
 const pcm=readFileSync(process.argv[2])
 const t=Date.now()
 const r=await fetch('http://127.0.0.1:'+s.address().port+'/speech',{method:'POST',headers:{authorization:'Bearer '+token},body:pcm})
 const a=await r.json()
 console.log(JSON.stringify({source:'macOS synthesized audio',ms:Date.now()-t,status:r.status,...a}))
 if(!r.ok||a.text!==process.argv[3])process.exitCode=1
}finally{s.close()}
