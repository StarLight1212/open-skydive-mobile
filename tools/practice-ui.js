const element=id=>document.getElementById(id)
let auto=true,working=false
function stopReading(){window.speechSynthesis?.cancel()}
function speakResult(){
 stopReading()
 if(!window.speechSynthesis)return
 const message=new SpeechSynthesisUtterance(element('output').textContent)
 message.lang='zh-CN';speechSynthesis.speak(message)
}
async function operate(command){
 if(working)return
 working=true;stopReading()
 try{
  const line=command?await inspectBooking(command):'没听清具体时间。请试试选下午两点。练习不支持提交。'
  element('output').textContent=line
  if(auto)speakResult()
 }finally{working=false}
}
element('booking').insertAdjacentHTML('afterbegin','<h2>练习馆预约表</h2>')
element('list').onclick=()=>operate('场次')
element('pick').onclick=()=>operate('选14:00')
element('check').onclick=()=>operate('核对')
element('play').onclick=speakResult;element('stop').onclick=stopReading
element('mute').onclick=()=>{
 auto=!auto;stopReading();element('mute').textContent='自动朗读：'+(auto?'开':'关');element('mute').setAttribute('aria-pressed',String(auto))
}
element('run').onclick=()=>operate(deskCommand(element('words').value))
element('words').onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing)element('run').click()}
window.onpagehide=stopReading
