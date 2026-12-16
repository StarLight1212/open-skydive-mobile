import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export function summarize(raw){
 const lines=raw.trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line))
 if(!lines.length)throw Error('empty trace')
 const lat=[],apps=new Set()
 let input=0,output=0,actions=0,rejected=0,prior=-1,last=0
 for(const e of lines){
 if(!Number.isFinite(e.elapsedMs)||e.elapsedMs<prior||!Number.isInteger(e.step)||e.step<last)throw Error('Expect one chronological trace per file')
 prior=e.elapsedMs;last=e.step;apps.add(e.app)
 if(e.event.startsWith('proposed_')){
 if(!Number.isFinite(e.requestMs)||!Number.isInteger(e.usage?.input)||!Number.isInteger(e.usage?.output))throw Error('Missing usage or timing')
 lat.push(e.requestMs);input+=e.usage.input;output+=e.usage.output
 }
 if(e.event==='action_requested'||e.event==='launch_requested')actions++
 if(e.event==='action_rejected')rejected++
 }
 lat.sort((a,b)=>a-b)
 const pct=q=>lat[Math.ceil(lat.length*q)-1]??null
 return {outcome:'UNVERIFIED',apps:[...apps],lastEventMs:prior,decisions:lat.length,p50Ms:pct(.5),p95Ms:pct(.95),input,output,actionRequests:actions,systemRejections:rejected}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(!process.argv[2])throw Error('Usage: node tests/report.mjs file.jsonl [...]')
 for(const file of process.argv.slice(2))console.log(JSON.stringify({file,...summarize(readFileSync(file,'utf8'))}))
}
