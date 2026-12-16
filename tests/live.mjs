import {server} from '../gateway/server.mjs'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
if(!process.argv[2])throw Error('Usage: node tests/live.mjs path/to/public.png')
const token=randomBytes(16).toString('hex')
const s=server(token,undefined,4,'codex')
await new Promise(r=>s.listen(0,'127.0.0.1',r))
try{
 for(const d of [{goal:'打开哔哩哔哩找一部唐朝纪录片',app:'首页'},{goal:'请读出这张图的主标题',mode:'companion',image:'data:image/png;base64,'+readFileSync(process.argv[2],'base64')}]){
 const t=Date.now()
 const res=await fetch('http://127.0.0.1:'+s.address().port+'/step',{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify(d)})
 const a=await res.json()
 console.log(JSON.stringify({ms:Date.now()-t,status:res.status,...a}))
 if(!res.ok||a.model!=='gpt-6.1-terra'||a.effort!=='medium')process.exitCode=1
 }
}finally{s.close()}
