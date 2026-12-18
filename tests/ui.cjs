const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [320,390,430]) for(const edition of ['Access','Research','Companion']){
 const p=await b.newPage({viewport:{width,height:840}})
 const errs=[];p.on('pageerror',e=>errs.push(e.message))
 if(edition!=='Companion')await p.addInitScript(research=>{
 window.calls=[];window.Sky={command(s){const d=JSON.parse(s);calls.push(d);if(d.op==='sync')syncState({research,status:'尚未连接设备',active:false,installed:[],ready:false})}}
 },edition==='Research')
 await p.goto('file://'+path.resolve('uniapp/hybrid/html/index.html'))
 assert.deepEqual(errs,[])
 assert.equal(await p.locator('#voice svg').evaluate(e=>e.getBoundingClientRect().width),22)
 assert.equal(await p.locator("#cases button").count(),require("../uniapp/hybrid/html/catalog.json").cases.length)
 assert.equal(await p.locator('#variant').innerText(),edition.toUpperCase())
 assert.equal(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
 if(width===390&&process.env.PREVIEWS)await p.screenshot({path:edition+'.png'})
 assert.equal(await p.isVisible('#quick'),edition!=='Companion')
 if(edition!=='Companion'){
  await p.fill('#goal','明天见。带好车票！');await p.click('#reader')
  assert.deepEqual(await p.evaluate(()=>calls.at(-1)),{op:'reader',text:'明天见。带好车票！'})
  await p.click('#clock');assert.equal(await p.evaluate(()=>calls.at(-1).op),'clock')
  await p.evaluate(()=>voiceResult('手机电量还剩多少？'));assert.equal(await p.evaluate(()=>calls.at(-1).op),'battery')
  await p.evaluate(()=>voiceResult('现在几点了？'));assert.equal(await p.evaluate(()=>calls.at(-1).op),'clock')
  await p.evaluate(()=>voiceResult('打开微信'));assert.equal(await p.locator('#goal').inputValue(),'打开微信')
  assert.equal(await p.evaluate(()=>calls.at(-1).op),'clock')
  await p.click('#desk');assert.equal(await p.isVisible('#quick'),false)
  await p.evaluate(()=>voiceResult('现在几点'));assert.equal(await p.locator('#goal').inputValue(),'现在几点')
  await p.click('#daily');assert.equal(await p.evaluate(()=>document.querySelector('#pair').open),false)
 }
 await p.locator('#cases button').nth(2).click()
 assert.match(await p.locator('#goal').inputValue(),/沙发/)
 await p.click('#run');assert.equal(await p.locator('#pair').evaluate(e=>e.open),true)
 if(edition!=='Companion'){
 await p.click('#localFile');assert.equal(await p.evaluate(()=>calls.at(-1).op),'media')
 await p.fill('#goal','明天复盘');await p.click('#newEvent');assert.equal(await p.evaluate(()=>calls.at(-1).title),'明天复盘')
 await p.fill('#goal','打开B站');await p.click('#run')
 assert.deepEqual(await p.evaluate(()=>calls.at(-1)),{op:'open',app:'哔哩哔哩'})
 await p.fill('#goal','打开淘宝搜索洗衣液');await p.check('#consent');await p.fill('#key','test-123456789')
 await p.click('#run');assert.equal(await p.evaluate(()=>calls.at(-1).op),'run')
 }
 assert.deepEqual(errs,[]);await p.close()
 console.log('UI fixture OK',width,edition)
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
