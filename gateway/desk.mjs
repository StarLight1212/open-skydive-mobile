import {randomUUID} from 'node:crypto'

export function deskRelay(){
 let listener,pending
 function finish(message){
  if(!pending)return
  clearTimeout(pending.timer)
  pending.send(200,{say:message})
  pending=null
 }
 return (path,data,res,send)=>{
  if(path==='/desk/poll'){
   if(listener||pending)return send(409,{error:'已有电脑连接或正在处理指令'})
   const timer=setTimeout(()=>{listener=null;send(200,{})},12000)
   listener={send,timer}
   res.once('close',()=>{clearTimeout(timer);if(listener?.send===send)listener=null})
   return
  }
  if(path==='/desk/reply'){
   if(!pending||data.id!==pending.id||typeof data.say!=='string')return send(409,{error:'指令已过期'})
   finish(data.say.slice(0,1600));return send(200,{})
  }
  if(!listener)return send(409,{error:'电脑尚未连接或正忙。请在目标网页打开扩展并连接，再试一次。'})
  if(typeof data.command!=='string'||data.command.length>32||!/^(入口|场次|核对|选(?:[01]\d|2[0-3]):[0-5]\d)$/.test(data.command))return send(400,{error:'不支持的电脑指令'})
  const id=randomUUID()
  pending={id,send,timer:setTimeout(()=>finish('电脑没有及时回复，操作状态未知，请先核对。'),10000)}
  res.once('close',()=>{if(pending?.id===id){clearTimeout(pending.timer);pending=null}})
  clearTimeout(listener.timer)
  listener.send(200,{id,command:data.command,expires:Date.now()+5000});listener=null
 }
}
