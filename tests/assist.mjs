import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {server} from '../gateway/server.mjs'
import {outingRequest} from '../gateway/outing.mjs'

const {deskCommand,outingDate}=runInNewContext(readFileSync(new URL('../uniapp/hybrid/html/commands.js',import.meta.url),'utf8')+';({deskCommand,outingDate})')
const trip={place:'测试市 科技馆',date:'2099-06-20',goal:'周六带外婆去看展，少走路',changes:['那就周日去']}
const key='temporary-12345'
async function fixture(limit,provider,check){
 const gateway=server(key,null,limit,'custom',provider)
 await new Promise(resolve=>gateway.listen(0,'127.0.0.1',resolve))
 const call=(path,body,secret=key)=>fetch('http://127.0.0.1:'+gateway.address().port+path,{method:'POST',headers:{Authorization:'Bearer '+secret},body:JSON.stringify(body)})
 try{await check(call)}finally{gateway.closeAllConnections();gateway.close()}
}

test('Mandarin dates, weekend changes and exact time only',()=>{
 assert.equal(outingDate('周六带外婆','2026-12-17'),'2026-12-19')
 assert.equal(outingDate('那就周日去','2026-12-17'),'2026-12-20')
 assert.equal(outingDate('那就周日去','2026-12-17','2026-12-26'),'2026-12-27')
 assert.equal(outingDate('下周一','2026-12-31'),'2027-01-04')
 assert.equal(deskCommand('选下午两点。'),'选14:00')
 assert.equal(deskCommand('选下午二点半'),'选14:30')
 assert.equal(deskCommand('读一下可选的场次'),'场次')
 for(const text of ['选两点','选25:00','选14:70','提交','选下午两点并提交','别选下午两点'])assert.equal(deskCommand(text),null)
})
test('invalid calendar dates, sensitive numbers, and missing venue stop before search',()=>{
 for(const edit of [{date:'2099-02-29'},{date:'2020-01-01'},{place:''},{goal:'联系13800138000'}])assert.throws(()=>outingRequest({...trip,...edit}))
})
test('outing jobs overlap, preserve amendments and fail independently, with atomic budget',async()=>{
 const roles=new Set();let release
 const together=new Promise(resolve=>{release=resolve})
 await fixture(4,async({role,body})=>{
  roles.add(role);if(roles.size===3)release()
  await together
  const request=JSON.parse(body.input[0].content[0].text)
  assert.deepEqual(request.changes,trip.changes);assert.equal(request.goal,trip.goal);assert.equal(request.date,trip.date)
  if(role==='附近午餐')throw Error('secret internal error')
  return {state:'found',detail:role==='场馆与预约'?'当天闭馆':'电梯检修',source:'https://example.org/info'}
 },async call=>{
  assert.equal((await call('/outing',trip,'wrong')).status,401)
  const result=await (await call('/outing',trip)).json()
  assert.equal(roles.size,3);assert.match(result.summary,/先别出发/)
  assert.deepEqual(result.reports.map(item=>item.state),['conflict','conflict','unknown'])
  assert.doesNotMatch(JSON.stringify(result),/secret/)
  assert.equal((await call('/outing',trip)).status,429)
 })
})
test('no source means no factual claims, no arbitrary fields are forwarded',async()=>{
 await fixture(3,async({body})=>{
  assert.doesNotMatch(JSON.stringify(body),/private-screen/)
  return {state:'found',detail:'保证有票',source:'javascript:alert(1)'}
 },async call=>{
  const result=await (await call('/outing',{...trip,screen:'private-screen'})).json()
  assert.ok(result.reports.every(item=>item.state==='unknown'&&!item.source));assert.doesNotMatch(JSON.stringify(result),/保证有票/)
 })
})
test('desk only serves connected peers, expires replies, never calls a model',async()=>{
 await fixture(0,()=>assert.fail(),async call=>{
  assert.equal((await call('/desk/poll',{},'bad')).status,401)
  assert.equal((await call('/desk',{command:'核对'})).status,409)
  const poll=call('/desk/poll',{})
  await new Promise(resolve=>setTimeout(resolve,30))
  assert.equal((await call('/desk',{command:'提交'})).status,400)
  const response=call('/desk',{command:'选14:00'})
  const {id,command}=await (await poll).json();assert.equal(command,'选14:00')
  assert.equal((await call('/desk/reply',{id:'wrong',say:'test'})).status,409)
  await call('/desk/reply',{id,say:'已读到'})
  assert.deepEqual(await (await response).json(),{say:'已读到'})
  assert.equal((await call('/desk/reply',{id,say:'again'})).status,409)
 })
})
