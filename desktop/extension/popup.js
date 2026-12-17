const field=id=>document.getElementById(id)
const session=crypto.randomUUID()
let connection,busy=false
const target=chrome.tabs.query({active:true,currentWindow:true}).then(async ([tab])=>{
 if(!/^https?:/.test(tab.url))return null
 const [frame]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>location.origin})
 if(!frame.documentId)return null
 return {tabId:tab.id,documentIds:[frame.documentId]}
}).catch(()=>null)

async function execute(command){
 if(busy)return '正在处理上一条指令。'
 busy=true;speechSynthesis.cancel()
 try{
  const documentTarget=await target
  if(!documentTarget)throw Error()
  const [frame]=await chrome.scripting.executeScript({target:documentTarget,func:inspectBooking,args:[command,session]})
  return frame.result||'页面没有回复，请先核对。'
 }catch{return '无法读取当前页或页面已切换，请在普通网页重新打开扩展。'}
 finally{busy=false}
}
async function run(command){
 const text=command?await execute(command):'指令不明确。请说“选下午两点”，或输入“选14:00”。不支持提交。'
 field('result').textContent=text;return text
}
for(const button of document.querySelectorAll('[data-cmd]'))button.onclick=()=>run(button.dataset.cmd)
document.querySelector('form').onsubmit=event=>{event.preventDefault();run(deskCommand(field('words').value))}
field('play').onclick=()=>{
 speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(field('result').textContent);speech.lang='zh-CN';speechSynthesis.speak(speech)
}
field('stop').onclick=()=>speechSynthesis.cancel()
window.onpagehide=()=>{connection?.abort();speechSynthesis.cancel()}
field('link').onclick=async()=>{
 if(connection){connection.abort();return}
 const secret=field('token').value.trim()
 if(!/^[\w-]{12,128}$/.test(secret)){field('network').textContent='请填写本机配对码。';return}
 if(!await target){field('network').textContent='请在普通网页打开扩展。';return}
 connection=new AbortController();const {signal}=connection
 field('token').value='';field('link').textContent='断开手机';field('network').textContent='等待手机指令，请保持弹窗打开。'
 async function request(path,data){
  const response=await fetch('http://127.0.0.1:8787/desk/'+path,{method:'POST',redirect:'error',signal,
   headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!response.ok)throw Error()
  return response.json()
 }
 try{
  while(!signal.aborted){
   const {id,command,expires}=await request('poll',{})
   if(!id)continue
   if(signal.aborted)break
   const say=Date.now()>expires?'指令过期，请重试。':await run(command)
   await request('reply',{id,say})
  }
 }catch{field('network').textContent=signal.aborted?'已断开。':'连接失败，请检查配对码、网关或其他弹窗。'}
 finally{connection=null;field('link').textContent='允许手机连接'}
}
