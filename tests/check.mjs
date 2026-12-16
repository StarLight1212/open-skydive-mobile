import {test} from 'node:test'
import assert from 'node:assert/strict'
import {server,prepare,validate,infer} from '../gateway/server.mjs'
const d={goal:'找纪录片',app:'哔哩哔哩',screen:'5 • 搜索'}
const a={action:'tap',target:'5',say:'搜索',note:''}
test('only visible targets',()=>{
 assert.deepEqual(validate(a,d),a)
 for(const target of ['2','15','',true,'5\n'])assert.throws(()=>validate({...a,target},d))
})
test('private applications are excluded',()=>{
 for(const app of ['微信','支付宝','浏览器'])assert.throws(()=>prepare({...d,app}))
})
test('no device commands in companion',()=>assert.throws(()=>validate(a,{...d,mode:'companion'})))
test('no arbitrary package or tool',()=>{
 for(const action of ['pay','shell','open'])assert.throws(()=>validate({...a,action},d))
})
test('malformed images and oversized prompts fail',()=>{
 assert.throws(()=>prepare({...d,image:'https://example.org'}))
 assert.throws(()=>prepare({...d,goal:'a'.repeat(2000)}))
})
test('synthetic transport fixture checks Terra contract and usage accounting',async()=>{
 const decision=await infer(d,'test',async(url,args)=>{
  assert.equal(url,'https://api.openai.com/v1/responses')
  const body=JSON.parse(args.body)
  assert.equal(body.store,false);assert.equal(body.model,'gpt-6.1-terra')
  assert.equal(body.text.format.strict,true)
  return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(a)}]}],usage:{input_tokens:123,output_tokens:23}})
 })
 assert.equal(decision.usage.input,123);assert.equal(decision.usage.output,23)
})
test('loopback HTTP rejects missing auth and key, enforces cap',async()=>{
 const s=server('hello-test-123','',1)
 await new Promise(r=>s.listen(0,'127.0.0.1',r))
 try{
 const url='http://127.0.0.1:'+s.address().port
 const call=key=>fetch(url+'/step',{method:'POST',headers:{Authorization:'Bearer '+key},body:JSON.stringify(d)})
 assert.match(await (await fetch(url+'/')).text(),/OpenSkyDive/);assert.equal((await fetch(url+'/server.mjs')).status,404)
 assert.equal((await (await fetch(url+'/health')).json()).configured,false)
 assert.equal((await call('bad')).status,401)
 const leak=await fetch(url+'/step',{method:'POST',headers:{Authorization:'Bearer hello-test-123'},body:JSON.stringify({...d,goal:'任务误填 hello-test-123'})})
 assert.match((await leak.json()).error,/配对码/)
 assert.match((await (await call('hello-test-123')).json()).error,/OPENAI_API_KEY/)
 assert.equal((await call('hello-test-123')).status,429)
 }finally{s.close()}
})
import {summarize} from './report.mjs'
test('report does not infer success from model or action',()=>{
 const e={app:'淘宝',elapsedMs:1300,step:1,requestMs:1100,usage:{input:23,output:4},event:'proposed_done'}
 const s=summarize([e,{...e,event:'action_requested'}].map(x=>JSON.stringify(x)).join('\n'))
 assert.equal(s.outcome,'UNVERIFIED');assert.equal(s.p95Ms,1100);assert.equal(s.input,23);assert.equal(s.actionRequests,1)
})
import {plan} from '../gateway/server.mjs'
test('independent checks must agree, and both calls count',async()=>{
 const make=(target='5')=>({...a,target,usage:{input:20,output:6,cached:4}})
 const accepted=await plan(d,async()=>make(),true)
 assert.equal(accepted.review,'matched');assert.equal(accepted.action,'tap')
 assert.equal(accepted.usage.input,40);assert.equal(accepted.usage.cached,8)
 const declined=await plan({...d,screen:'5 • 搜索\n6 • 图片搜索'},async review=>make(review?'6':'5'),true)
 assert.equal(declined.action,'ask');assert.equal(declined.target,'');assert.equal(declined.usage.output,12)
})
test('no double cost on questions',async()=>{
 let calls=0
 await plan(d,async()=>{calls++;return {...a,action:'ask',target:''}},true)
 assert.equal(calls,1)
})
test('only public OS utilities permitted in addition to configured apps',()=>{
 for(const app of ['计算器','时钟'])assert.equal(prepare({...d,app}).model,'gpt-6.1-terra')
 assert.throws(()=>prepare({...d,app:'设置'}))
})
import {validateCatalog} from '../tools/catalog.mjs'
import {readFileSync} from 'node:fs'
const registry=JSON.parse(readFileSync(new URL('../uniapp/hybrid/html/catalog.json',import.meta.url)))
test('duplicate package aliases and private app escalation are rejected',()=>{
 assert.equal(validateCatalog(registry),registry)
 for(const edit of [c=>c.assist.push('支付宝'),c=>c.variants['抖音'].push(c.apps['微信']),c=>c.aliases.x='未知应用']){
 const c=structuredClone(registry);edit(c);assert.throws(()=>validateCatalog(c))
 }
})
test('provider extension passes through authentication and device target validation',async()=>{
 const s=server('local-check-123',null,5,'custom',async({review,body})=>{
  assert.equal(body.store,false)
  return {...a,target:review?'88':'5',usage:{input:6,output:9}}
 })
 await new Promise(r=>s.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+s.address().port
 try{
  assert.equal((await fetch(root+'/demo.html')).status,404)
  const go=dual=>fetch(root+'/step',{method:'POST',headers:{Authorization:'Bearer local-check-123'},body:JSON.stringify({...d,dual})})
  assert.equal((await (await go(false)).json()).target,'5')
  assert.equal((await go(true)).status,400)
 }finally{s.close()}
})
