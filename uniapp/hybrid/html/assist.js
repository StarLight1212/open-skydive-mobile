let assistMode='daily',trip=null,waiting=null,sequence=0,spoken=''
const modes=['daily','outing','desk']
const today=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10)
const placeholders={daily:'输入指令，或用语音描述…',outing:'周六带外婆去看展，少走路，午饭在附近吃。',desk:'试说“读一下可选的场次”或“选下午两点”'}

function quietAssist(){
 if(native){if(assistMode!=='daily')send('readAssist',{text:''})}
 else window.speechSynthesis?.cancel()
}
function readAssist(text){
 if(native)return send('readAssist',{text})
 if(!window.speechSynthesis)return msg('当前浏览器无法朗读，请使用系统读屏。')
 quietAssist()
 for(const line of text.split('\n')){
  const utterance=new SpeechSynthesisUtterance(line);utterance.lang='zh-CN';speechSynthesis.speak(utterance)
 }
}
function refreshAssist(){
 for(const mode of modes){
  el(mode).disabled=active||recording||!!waiting
  el(mode).setAttribute('aria-pressed',String(mode===assistMode))
 }
 const daily=assistMode==='daily',outing=assistMode==='outing'
 document.body.classList.toggle('assisting',!daily)
 el('assist').hidden=daily;el('tripFields').hidden=!outing;el('deskFields').hidden=assistMode!=='desk'
 el('plus').hidden=!daily
 if(!daily)el('hint').textContent='配对与连接设置'
 else if(!native)el('hint').textContent='随身问答'
 if(!active)el('goal').placeholder=outing&&trip?'试说“那就周日去”，或留空重查':placeholders[assistMode]
 if(!daily){
  el('title').textContent=outing?'一起安排出行':'听网页，自己选'
  el('run').setAttribute('aria-label',outing?'并行查询场馆、路线和午餐':'向电脑发送指令')
  el('stop').hidden=!waiting;el('stop').textContent='停止等待'
  el('run').disabled=!!waiting||recording;el('voice').disabled=!!waiting
  for(const id of ['goal','place','date','researchOK','findEntry','readSlots','review'])el(id).disabled=!!waiting
 }
}
function stopAssist(){
 if(!waiting)return false
 waiting.controller.abort();clearTimeout(waiting.timer);waiting=null
 if(native)send('cancelAssist')
 refreshAssist();msg('已停止等待。已发送的网页操作不能撤回，请先核对。');return true
}
function clearReport(){
 quietAssist();spoken='';el('brief').textContent='';el('reports').replaceChildren();el('assistResult').hidden=true;el('replay').textContent='朗读结果'
}
function resetAssist(){
 stopAssist();clearReport();trip=null;el('memory').textContent='';el('researchOK').checked=false
 el('place').value='';el('date').value='';refreshAssist()
}
for(const mode of modes)el(mode).onclick=()=>{
 if(mode===assistMode||active||waiting||recording||el('run').disabled)return
 recognizer?.abort();clearReport();msg('');el('goal').value='';assistMode=mode
 el('date').min=today();el('stop').textContent='停止任务';el('title').textContent='今天想做什么？'
 el('run').setAttribute('aria-label','开始任务');refreshAssist()
 if(native&&mode==='daily')send('sync')
}
el('goal').addEventListener('input',()=>{
 if(assistMode!=='outing')return
 const text=el('goal').value
 const date=outingDate(text,today(),trip?.date)
 if(date&&date!==el('date').value){el('date').value=date;clearReport();msg('出行日期：'+date+'，请核对后查询。')}
})
for(const id of ['place','date'])el(id).addEventListener('input',clearReport)
el('replay').onclick=()=>{readAssist(spoken);el('replay').textContent='再听一遍'};el('quiet').onclick=quietAssist
el('autoRead').onchange=()=>{if(!el('autoRead').checked)quietAssist()}
for(const [id,command] of Object.entries({findEntry:'找预约入口',readSlots:'读可选场次',review:'核对预约'})){
 el(id).onclick=()=>{dictated(command);el('run').click()}
}
function showReports(result){
 const labels={conflict:'有冲突',unknown:'待核实',found:'查到线索'}
 spoken=result.summary||result.say
 el('brief').textContent=spoken;el('assistResult').hidden=false
 for(const item of result.reports||[]){
  const block=document.createElement('article'),heading=document.createElement('h2'),detail=document.createElement('p')
  heading.textContent=item.title+' · '+labels[item.state];detail.textContent=item.detail
  block.dataset.state=item.state;block.append(heading,detail);el('reports').append(block)
  const line=heading.textContent+'。'+item.detail
  spoken+='\n'+line
  const read=document.createElement('button');read.className='secondary';read.textContent='听'+item.title;read.onclick=()=>readAssist(line);block.append(read)
  if(item.source){
   const source=new URL(item.source)
   if(source.protocol!=='https:')continue
   const box=document.createElement('details'),summary=document.createElement('summary'),link=document.createElement(native?'p':'a')
   summary.textContent='参考来源：'+source.hostname;link.textContent=source.href
   if(!native){link.href=source.href;link.rel='noopener noreferrer';link.target='_blank'}
   box.append(summary,link);block.append(box)
  }
 }
 if(result.checkedAt){const stamp=document.createElement('p');stamp.textContent='查询于 '+new Date(result.checkedAt).toLocaleString('zh-CN')+'。网页线索由模型整理，不代表实时余票或电梯状态。';el('reports').append(stamp)}
 if(el('autoRead').checked&&!document.hidden)el('replay').click()
}
function assistantResult(id,result){
 if(id!==waiting?.id)return
 const {timer,body}=waiting;clearTimeout(timer);waiting=null;refreshAssist()
 if(result.error){if(el('autoRead').checked&&!document.hidden)readAssist(result.error);return msg(result.error)}
 if(typeof result.say!=='string'&&!(typeof result.summary==='string'&&Array.isArray(result.reports)))return msg('网关没有返回可读结果，请检查版本。')
 msg('');el('goal').value=''
 if(assistMode==='outing'){
  trip=body;el('memory').textContent='已保留：'+[trip.goal,...trip.changes].join('；')+'。以日期栏为准。'
 }
 refreshAssist();showReports(result)
}
async function runAssist(goal,url,key){
 if(waiting||active||recording)return
 if(/^(再听一遍|再读一遍|重读)[。！]?$/.test(goal)&&spoken)return readAssist(spoken)
 if(/^(停止|停止朗读)[。！]?$/.test(goal))return quietAssist()
 let body,path
 if(assistMode==='outing'){
  const place=el('place').value.trim(),date=el('date').value
  if(place.length<2){el('place').focus();return msg('请先填写城市和具体场馆。')}
  if(!date||date<today()){el('date').focus();return msg('请选择出行日期，也可以在任务里说周六。')}
  if(!goal&&!trip)return msg('请说说你的出行要求。')
  if(!el('researchOK').checked){el('researchOK').focus();return msg('请先确认是否同意联网查询。')}
  body={place,date,goal:trip?.goal||goal,changes:trip&&goal?[...trip.changes,goal]:trip?.changes||[]};path='/outing'
 }else{
  const command=deskCommand(goal)
  if(!command)return msg('只支持找预约入口、读可选场次、选下午两点或核对预约。提交请本人操作。')
  body={command};path='/desk'
 }
 if(!/^[A-Za-z0-9_-]{12,128}$/.test(key)||!(/^(https:\/\/[a-z0-9.-]+(:\d{1,5})?|http:\/\/(127\.0\.0\.1|10\.0\.2\.2):\d{1,5})$/i.test(url))){settings();el(key.length<12?'key':'url').focus();return msg('请检查网关地址和一次会话配对码。')}
 if(JSON.stringify(body).includes(key))return msg('请从任务中移除配对码。')
 clearReport();const id=++sequence,controller=new AbortController()
 const timer=setTimeout(()=>{stopAssist();msg('等待超时，请检查网关。网页上的选择请先核对。')},path==='/desk'?18000:110000)
 waiting={id,controller,body,timer};refreshAssist();msg(path==='/desk'?'正在等待电脑回读…':body.date+'，正在并行查询场馆、路线和午餐…')
 if(native)return send('assist',{id,url,key,path,body,authorized:true})
 try{
  const response=await fetch(url+path,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
  assistantResult(id,await response.json())
 }catch{assistantResult(id,{error:'连接中断，请检查网关。网页上的选择请先核对。'})}
}
