import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
export const available=!!(process.env.SKY_VOSK_LIB&&process.env.SKY_VOSK_MODEL)
export function transcribe(pcm){
 if(!available)throw Error('网关未配置本地中文识别')
 if(pcm.length<6400||pcm.length>480000||pcm.length%2)throw Error('录音长度无效')
 return new Promise((resolve,reject)=>{
 const p=execFile('python3',[fileURLToPath(new URL('./speech.py',import.meta.url))],{timeout:18000},(err,out)=>{
 if(err)return reject(Error('本地语音模型运行失败'))
 try{
 const result=JSON.parse(out)
 if(!result.text)throw Error()
 resolve(result)
 }catch{reject(Error('未识别到语音，请重试'))}
 })
 p.stdin.on('error',()=>{});p.stdin.end(pcm)
 })
}
