async function inspectBooking(command,session){
 const clean=value=>String(value||'').replace(/\s+/g,' ').trim().slice(0,80)
 const visible=node=>{
  if(node.closest('[hidden],[inert],[aria-hidden="true"]')||!node.getClientRects().length)return false
  const style=getComputedStyle(node)
  return style.visibility==='visible'&&style.opacity!=='0'
 }
 const label=node=>{
  const explicit=node.getAttribute('aria-label')||node.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.innerText).join(' ')
  if(explicit)return clean(explicit)
  const wrapper=node.labels?.[0]?.cloneNode(true)
  wrapper?.querySelectorAll('select,input,textarea,button,script,style,[hidden],[aria-hidden=true]').forEach(child=>child.remove())
  return clean(wrapper?.textContent||node.getAttribute('title'))
 }
 const safe=value=>!/(密码|手机|验证码|证件|身份证|银行卡|邮箱|姓名|电话|支付|下单|确认订单|提交|删除|登录|授权|\d{7}|@)/i.test(value)
 const focus=node=>{node.scrollIntoView({block:'center'});node.focus({preventScroll:true})}
 if(command==='入口'){
  const entries=[...document.querySelectorAll('a[href],button,[role=button]')].filter(node=>{
   const text=label(node)||clean(node.innerText)
   return visible(node)&&safe(text)&&!node.matches(':disabled,[aria-disabled=true]')&&/^(?:立即预约|参观预约|在线预约|个人预约|预约参观|预约入口|预约购票|预约|门票预约|我要预约|预约服务|预约通道|前往预约)$/.test(text)
  })
  if(!entries.length)return '没找到明确标注的预约入口。请检查网页是否已加载，或使用读屏浏览链接。'
  const selected=entries[0];focus(selected)
  return `找到 ${entries.length} 个入口。${document.activeElement===selected?'已定位':'已滚动到'}第一个：${label(selected)||clean(selected.innerText)}。未点击，请关闭弹窗后核对。`
 }
 const time=text=>{
  const match=text.match(/(?:^|[^\d])(?:上午|下午|晚上|中午)?\s*([01]?\d|2[0-3])[:：]([0-5]\d)(?!\d)/)
  if(!match)return ''
  if(/\b(?:am|pm)\b/i.test(text)||/上午\s*12[:：]/.test(text))return ''
  let hour=Number(match[1]);if(/下午|晚上/.test(match[0])&&hour<12)hour+=12
  return String(hour).padStart(2,'0')+':'+match[2]
 }
 const slots=[],fields={日期:[],人数:[],地点:[]}
 const controls=document.querySelectorAll('select,input[type=radio],input[type=date],input[type=number],input[type=text],input:not([type])')
 for(const node of controls){
  if(!visible(node))continue
  const name=label(node),context=clean(node.closest('fieldset')?.querySelector('legend')?.innerText)
  if(!safe(name+context)||node.autocomplete&&/password|tel|cc-|one-time-code|email|name|address/.test(node.autocomplete))continue
  if(node.type==='radio'||node.type==='select-one'){
   for(const item of node.options||[node]){
    const text=node===item?name:clean(item.label)
    const start=time(text)
    if(!start||!safe(text)||item.hidden||!/(?:场次|时段|时间|入场|参观|预约|出发|班次|场馆)/.test(name+context+text))continue
    const blocked=node.matches(':disabled,[aria-disabled=true],[readonly]')||item.matches(':disabled,[aria-disabled=true]')||item.closest('optgroup:disabled,[aria-disabled=true]')||/售罄|约满|已满|不可|停售|无票|停用|已结束|已过期|暂停|候补|已售完|未开放|(?:余票|剩余|余量|余)\s*[:：]?\s*0(?!\d)/.test(text)
    slots.push({node,item,start,text,blocked:!!blocked,selected:!!(item.selected||item.checked)})
   }
  }
  if(node.type==='radio'&&!node.checked)continue
  if(!['date','number','radio','select-one','text'].includes(node.type)||node.type!=='date'&&!/日期|哪一天|人数|票数|数量|地点|场馆|展馆|场地|地址|馆区|分馆/.test(name))continue
  const value=clean(node.type==='select-one'?node.selectedOptions[0]?.label:node.type==='radio'?name:node.value)
  if(!value||!safe(value)||/请选择/.test(value))continue
  if((node.type==='date'||/日期|哪一天/.test(name))&&/^\d{4}[-年/]\d{1,2}[-月/]\d{1,2}日?$/.test(value))fields.日期.push(value)
  if(/人数|票数|数量/.test(name)&&/^\d{1,3}\s*(人|位|张)?$/.test(value))fields.人数.push(value)
  if(/^(?:预约|参观|入场|活动)?(?:地点|场馆|展馆|场地|地址|馆区|分馆)\s*[:：*]?$/.test(name)&&value.length<=40)fields.地点.push(value)
 }
 if(command==='核对'){
  fields.场次=slots.filter(slot=>slot.selected).map(slot=>slot.text+(slot.blocked?'，当前不可选':''))
  return Object.entries(fields).map(([key,values])=>key+'：'+(values.length>1?'多项，请本人核实':values[0]||'未读到')).join('。')+'。请核对后自行决定是否提交。'
 }
 const available=slots.filter(slot=>!slot.blocked)
 const signature=JSON.stringify([fields,slots.map(slot=>[slot.text,slot.item.value,slot.blocked,slot.selected])])
 if(command==='场次'){
  globalThis.skyRead={session,signature,items:slots.map(slot=>slot.item),until:Date.now()+120000,href:location.href}
  if(!available.length)return slots.length?'已识别的场次都不可选。':'没有读到带时间的标准场次控件。请展开表单或使用系统读屏。'
  return `可选 ${available.length} 场。`+available.slice(0,15).map(slot=>slot.text+(slot.selected?'，已选':'')).join('；')+(available.length>15?'。只读前十五场。':'。')+(slots.length>available.length?`已排除 ${slots.length-available.length} 个不可选场次。`:'')
 }
 if(!/^选(?:[01]\d|2[0-3]):[0-5]\d$/.test(command))return '不支持该操作。'
 const previous=globalThis.skyRead
 if(!previous||previous.session!==session||Date.now()>previous.until||location.href!==previous.href||previous.signature!==signature||slots.some((slot,index)=>slot.item!==previous.items[index]))return '尚未读过或网页已变化，请重新读场次再选。'
 const matches=available.slice(0,15).filter(slot=>slot.start===command.slice(1))
 if(matches.length!==1)return matches.length?'有多个同时间场次，未选择。请在网页上核对。':'已读的可选场次中没有这个开始时间，未选择。'
 const {node,item,text,selected}=matches[0]
 if(selected)return '当前已选 '+text+'。请核对预约信息。'
 globalThis.skyRead=null
 if(node.hasAttribute('onchange')||node.hasAttribute('oninput')||node.form?.hasAttribute('onchange'))return '网页包含联动操作，请本人选择。'
 if(node===item)node.checked=true
 else node.selectedIndex=item.index
 node.dispatchEvent(new Event('input',{bubbles:true}))
 node.dispatchEvent(new Event('change',{bubbles:true}))
 await new Promise(resolve=>setTimeout(resolve,180))
 if(!item.isConnected||!(item.selected||item.checked)||(node===item?label(node):clean(item.label))!==text)return '网页没有保持选择或已刷新，请重新核对。'
 return '控件当前选中 '+text+'。请再核对日期、人数和地点。助手未点击提交。'
}
