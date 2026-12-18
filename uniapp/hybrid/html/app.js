const el=id=>document.getElementById(id), native=!!window.Sky
const send=(op,fields={})=>window.Sky.command(JSON.stringify({op,...fields}))
const msg=t=>{el('status').hidden=!t||['就绪','尚未连接设备'].includes(t);el('status').textContent=t}
let active=false,abort,recognizer,recording=false
function recordingState(v){
 recording=v
 if(native)el('quick').hidden=active||recording
 el('voice').classList.toggle('rec',v)
 el('voice').setAttribute('aria-label',v?'结束录音':'语音输入')
 el('run').disabled=v
 window.refreshAssist?.()
}
function quickCommand(text){
 const phrase=text.trim().replace(/[？?。！!\s]+$/,'').replace(/^(请|麻烦)?(帮我|给我)?/,'')
 if(/^(现在)?(几点了?|几点钟了?|时间|报时|今天几号|今天星期几)$/.test(phrase))send('clock')
 else if(/^(查一下|查看|手机|剩余)?电量(还剩多少|多少|还有多少)?$|^还剩多少电$/.test(phrase))send('battery')
 else if(/^(打开)?(文字朗读|朗读文字|朗读器)$/.test(phrase))send('reader',{text:''})
 else if(phrase==='停止朗读')send('readAssist',{text:''})
 else return false
 return true
}
function voiceResult(text){
 if(!active&&assistMode==='daily'&&quickCommand(text))return
 dictated(text)
}
function localCommand(t){
 const word=t.trim().replace(/[。，！!、 ]/g,'').toLowerCase()
 if(active&&['停止','停一下','停止任务','取消任务'].includes(word)){send('stop');return true}
 if(active)return false
 if(quickCommand(t))return true
 const reading=t.match(/^(?:请)?(?:帮我)?(?:朗读|读一下)[：: ]*([\s\S]+)/)
 if(reading){send('reader',{text:reading[1]});return true}
 const prefix=word.match(/^(请|麻烦)?(帮我|给我)?(打开|启动|进入)/)
 if(/^(播放本地视频|打开播放器|播放本地音乐|本地播放)$/.test(word)){send('media');return true}
 if(!prefix)return false
 const item=word.slice(prefix[0].length)
 const name=catalog.aliases[item]||item
 if(!Object.keys(catalog.apps).includes(name))return false
 send('open',{app:name});return true
}
const shapes={
settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
edit:'M12 5H6Q3 5 3 8V18Q3 21 6 21H16Q19 21 19 18V12M9 15l1-4 9-9 3 3-9 9z',
mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3',
up:'M12 20V4M5 11l7-7 7 7',plus:'M4 12h16M12 4v16',go:'M5 19 19 5M6 5h13v13',
video:'M3 8Q3 5 6 5H18Q21 5 21 8V16Q21 19 18 19H6Q3 19 3 16ZM10 9l5 3-5 3z',
music:'M9 17V5l11-2v12M9 9l11-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
bag:'M4 8h16l1 13H3zM8 10V7a4 4 0 0 1 8 0v3',
meal:'M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-5 4-4 11h4',
pin:'M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 4-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
text:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3'}
function icon(name){
 const box=document.createElementNS('http://www.w3.org/2000/svg','svg')
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.75,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))box.setAttribute(k,v)
 const path=document.createElementNS(box.namespaceURI,'path');path.setAttribute('d',shapes[name]);box.append(path);return box
}
for(const b of document.querySelectorAll('[data-icon]'))b.append(icon(b.dataset.icon))
for(const h of [14,30,50,38,22,34,16]){const i=document.createElement('i');i.style.height=h+'px';el('signal').append(i)}
const settings=()=>{el('pair').open=true;el('pair').scrollIntoView({block:'start'})}
for(const k of ['menu','model','hint'])el(k).onclick=settings
el('save').onclick=()=>{el('pair').open=false;window.scrollTo(0,0)}
el('clear').onclick=()=>{
 if(active)return msg('请先停止当前任务。')
 resetAssist()
 if(native)send('cancelVoice')
 abort?.abort();el('goal').value='';el('file').value='';el('status').hidden=true;el('goal').focus()
}
function dictated(t){el('goal').value=t;el('goal').dispatchEvent(new Event('input'));el('goal').style.height='auto';el('goal').style.height=Math.min(175,el('goal').scrollHeight+4)+'px';el('goal').focus();el('goal').scrollIntoView({block:'center'})}
const titles=catalog.titles
const names=['video','music','bag','meal','pin','video','bag','text','text','edit','text','text']
let expanded=false
catalog.cases.forEach(([name,prompt],i)=>{
 const b=document.createElement('button');b.append(icon(names[i]||'text'),titles[i],icon('go'));b.hidden=i>=4
 b.onclick=()=>dictated(prompt);el('cases').append(b)
})
el('more').onclick=()=>{expanded=!expanded;[...el('cases').children].forEach((b,i)=>b.hidden=i>=4&&!expanded);el('more').textContent=expanded?'收起':'全部场景'}
el('plus').onclick=()=>{if(!expanded)el('more').click();el('scene').scrollIntoView()}
let showAll=false
function listApps(){
 const installed=[...el('apps').children].filter(b=>b.dataset.here==='yes')
 for(const b of el('apps').children)b.hidden=!showAll&&b.dataset.here!=='yes'
 el('empty').hidden=showAll||installed.length>0
 el('showapps').textContent=showAll?'仅已安装':'全部应用'
}
el('showapps').onclick=()=>{showAll=!showAll;listApps()}
function stats(trace){
 const rows=trace.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line))
 const calls=rows.filter(r=>r.usage);const tokens=calls.reduce((v,r)=>v+r.usage.input+r.usage.output,0)
 const ms=calls.reduce((v,r)=>v+r.requestMs,0)
 el('stats').replaceChildren()
 const events=el('events')
 events.replaceChildren()
 const labels={open:'启动',search:'填入搜索词',tap:'点击',scroll:'向下滚动',ask:'需要补充',back:'返回',done:'模型报告完成',handoff:'本人接管',action_requested:'动作已请求',action_rejected:'系统拒绝',launch_requested:'启动已请求',review_matched:'双次复核一致',review_mismatch:'复核不一致',paused:'已暂停',stop:'已停止',timeout:'超时',verified_open:'前台应用一致',cancelled:'已取消'}
 for(const r of rows.slice(-40).reverse()){
  const li=document.createElement('li'),stamp=document.createElement('small')
  const kind=r.event.replace(/^(proposed_|local_)/,'')
  stamp.textContent=(r.elapsedMs/1000).toFixed(1)+' s'
  const txt=document.createElement('div')
  txt.textContent=r.app+' · '+(r.event.startsWith('local_')?'本地':r.event.startsWith('proposed_')?'建议':'')+(labels[kind]||r.event)
  if(r.usage){
   const detail=document.createElement('small')
   detail.textContent='输入 '+r.usage.input+' · 输出 '+r.usage.output+' · '+(r.requestMs/1000).toFixed(1)+' s'
   txt.append(detail)
  }
  li.append(stamp,txt);events.append(li)
 }
 if(!rows.length)events.textContent='运行一次任务后即可查看决策及耗时。'
 for(const [v,k] of [[calls.length,'模型决策'],[calls.length?(ms/calls.length/1000).toFixed(1)+' s':'—','平均等待'],[tokens.toLocaleString(),'Tokens']]){
  const cell=document.createElement('div'),b=document.createElement('b');b.textContent=v;cell.append(b,k);el('stats').append(cell)
 }
}
function syncState(s){
 active=s.active
 if(!active)el('goal').placeholder='输入指令，或用语音描述…'
 document.body.classList.toggle('research',s.research)
 document.body.classList.toggle('connected',s.ready)
 el('title').textContent=active?'任务进行中':s.research?'新建实验':'今天想做什么？'
 stats(s.trace||'')
 el('checks').hidden=false
 el('quick').hidden=active||recording
 if(s.emulator&&!el('url').dataset.edited)el('url').value='http://10.0.2.2:8787'
 el('checks').textContent=[s.ready?'引导服务已连接':'仅跨应用引导需要授权',s.audio?'支持语音输入':'请使用键盘输入',s.installed.length+' 个可启动应用'].join(' · ')
 el('voice').title=s.audio?'语音输入':'未检测到语音服务，点按使用键盘'
 document.body.classList.toggle('access',!s.research);el('variant').textContent=s.research?'RESEARCH':'ACCESS'
 el('lab').hidden=!s.research;el('trace').textContent=s.trace||'尚无记录';el('share').disabled=!s.trace
 el('hint').textContent=s.ready?'引导服务已连接 · 设置':'连接电脑与进阶设置'
 el('run').setAttribute('aria-label',active?'补充指令':'开始任务');el('stop').hidden=!active;msg(s.status)
 for(let b of el('apps').children){b.dataset.here=s.installed.includes(b.textContent)?'yes':'no';b.disabled=b.dataset.here==='no'||active}listApps()
 window.refreshAssist?.()
}
el('url').value=!native&&location.hostname==='127.0.0.1'?location.origin:'http://127.0.0.1:8787'
el('url').oninput=()=>el('url').dataset.edited='true'
if(native){
 document.body.classList.add('phone')
 el('model').hidden=true
 el('voice').append('说话');el('run').append('执行')
 el('scene').querySelector('h2').textContent='进阶任务 · 需配对'
 el('reader').onclick=()=>send('reader',{text:el('goal').value.trim()})
 for(const action of ['clock','battery'])el(action).onclick=()=>send(action)
 el('silence').onclick=()=>send('readAssist',{text:''})
 el('tools').hidden=false
 el('localFile').onclick=()=>send('media')
 el('newEvent').onclick=()=>{const title=el('goal').value.trim();if(!title){msg('请在输入框写下日程标题');return}send('calendar',{title})}
 for(let k of ['localAudio','launch','screens','settings','verify'])el(k).hidden=false
 el('pic').hidden=true
 el('notice').textContent='我同意把指令及目标应用可见文字发送给网关和 OpenAI，并允许启动应用和滚动。点击、输入与返回需我逐次核对。'
 el('help').textContent='单独输入“打开淘宝”或“打开B站”等无需联网和配对。复杂任务需要配对。先打开连接设置并启用本版本无障碍服务。悬浮栏可说话、执行已核对动作、移位或停止。微信和支付宝仅打开后交还控制。在其他应用说话需先在此页使用一次语音输入授权。'
 for(let name of Object.keys(catalog.apps)){let b=document.createElement('button');b.textContent=name;b.onclick=()=>send('open',{app:name});el('apps').append(b)}
 el('share').onclick=()=>send('share');el('settings').onclick=()=>send('settings');send('sync')
}
el('voice').onclick=()=>{
 quietAssist()
 if(native&&(recording||el('asr').checked)){
 const voiceConsent=assistMode==='daily'?el('consent').checked:el('asr').checked
 if(!recording&&(!voiceConsent||!el('key').value)){settings();return msg('语音网关需要配对与授权')}
 return send('dictate',{url:el('url').value.trim().replace(/\/$/,''),key:el('key').value.trim(),consent:voiceConsent})
 }
 if(native&&el('voice').title.startsWith('未检测')){el('goal').focus();return msg('当前设备未提供语音识别，请输入文字或使用键盘听写。')}
 if(native)return send('voice')
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Speech)return msg('请使用系统键盘听写。')
 try{recognizer=new Speech();recognizer.lang='zh-CN';recognizer.onresult=e=>dictated(e.results[0][0].transcript);recognizer.onerror=()=>msg('请检查麦克风权限或使用键盘听写');recognizer.start();msg('正在听，请说话…')}catch{msg('请使用键盘听写')}
}
el('stop').onclick=()=>{if(stopAssist())return;if(native){send('cancelVoice');return send('stop')}abort?.abort();window.speechSynthesis?.cancel();msg('已停止等待')}
el('run').onclick=async()=>{
 const goal=el('goal').value.trim(),url=el('url').value.trim().replace(/\/$/,''),key=el('key').value.trim(),consent=el('consent').checked
 if((key.length>=12&&goal.includes(key))||/\b[a-f0-9]{20,32}\b/i.test(goal)||/sk-[A-Za-z0-9_-]{16,}/.test(goal)){
 el('goal').value='';return msg('任务中疑似包含密钥或配对码，已清空并阻止提交。')
 }
 if(assistMode!=='daily')return runAssist(goal,url,key)
 if(!goal)return msg('请先输入任务')
 if(native&&localCommand(goal))return
 if(native&&active){el('goal').value='';return send('reply',{goal})}
 if(!consent||key.length<12||!url){settings();msg('请先检查网关、配对码和授权');return}
 if(native){
 if(document.body.classList.contains('connected')){el('goal').value='';el('goal').placeholder='补充条件或修改任务…'}
 return send('run',{goal,url,key,consent,images:el('images').checked,dual:el('dual').checked})
 }
 if(!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(url)&&url!=='http://127.0.0.1:8787'&&!(location.hostname==='127.0.0.1'&&location.origin===url))return msg('请使用 HTTPS 网关')
 abort=new AbortController();el('stop').hidden=false;el('run').disabled=true;msg('正在请求模型…')
 const timer=setTimeout(()=>abort.abort(),75000)
 try{
  let file=el('file').files[0],image
  if(file){
   if(file.size>1000000)throw Error('请选择小于 1 MB 的图片')
   image=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})
  }
  const r=await fetch(url+'/step',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({mode:'companion',goal,image}),signal:abort.signal})
  const a=await r.json();msg(a.say||a.error||'未收到答复')
 }catch(e){msg(abort.signal.aborted?'已停止等待或超时':e.message)}
 finally{clearTimeout(timer);el('stop').hidden=true;el('run').disabled=false}
}

