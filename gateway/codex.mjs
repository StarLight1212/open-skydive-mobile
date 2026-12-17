import {spawn} from 'node:child_process'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {createInterface} from 'node:readline'
const desktop='/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex'
export const executable=process.env.SKY_CODEX_BIN||(existsSync(desktop)?desktop:'codex')
export async function decision(body,signal,review=false,research=false){
 const dir=await mkdtemp(join(tmpdir(),'opensky-'))
 try{
 const file=join(dir,'decision.json')
 await writeFile(file,JSON.stringify(body.text.format.schema),{mode:0o600})
 const policy=research?['--ignore-user-config','--ignore-rules','--disable','hooks','-c','web_search="live"']:['--enable','hooks','-c','web_search="disabled"']
 const args=['exec','--ephemeral','--skip-git-repo-check','--sandbox','read-only','--disable','apps','--disable','shell_tool',...policy,'-m',body.model,'-c','model_reasoning_effort="medium"','--json','--output-schema',file]
 const [info,img]=body.input[0].content
 if(img){
 const [type,b64]=img.image_url.split(',')
 const path=join(dir,type.includes('jpeg')?'screen.jpg':'screen.png')
 await writeFile(path,Buffer.from(b64,'base64'),{mode:0o600})
 args.push('-i',path)
 }
 const prompt=[research?'必须使用网页搜索。禁止其他工具。只输出资料 JSON。':'你是本机手机助手的单步决策函数。禁止调用工具、访问其他文件或网络。只输出决策 JSON。',body.instructions,
 review?'独立按当前界面重新定位下一步最符合目标的控件，无法确定就 ask。不得猜测。':'',info.text].join('\n')
 signal?.throwIfAborted()
 const env={...process.env};delete env.SKY_TOKEN;delete env.OPENAI_API_KEY;delete env.CODEX_API_KEY
 const child=spawn(executable,[...args,'-'],{cwd:dir,env,stdio:['pipe','pipe','ignore']})
 const ended=new Promise(resolve=>{child.once('error',()=>resolve(-1));child.once('close',status=>resolve(status))})
 const stop=()=>{child.kill('SIGTERM');setTimeout(()=>{if(child.exitCode==null)child.kill('SIGKILL')},1500).unref()}
 const timer=setTimeout(stop,68000)
 signal?.addEventListener('abort',stop,{once:true})
 child.stdin.on('error',()=>{});child.stdin.end(prompt)
 let answer,usage,blocked=false,searched=false
 try{
 for await(const line of createInterface({input:child.stdout})){
 let e;try{e=JSON.parse(line)}catch{continue}
 if(e.type==='turn.completed')usage=e.usage
 if(e.type==='item.completed'&&e.item?.type==='agent_message')answer=e.item.text
 if(research&&e.item?.type==='web_search'){if(e.type==='item.completed')searched=true;continue}
 if(['command_execution','mcp_tool_call','file_change','web_search'].includes(e.item?.type)){blocked=true;stop()}
 }
 const code=await ended
 if(blocked)throw Error('决策越界，本次已取消')
 if(research&&!searched)throw Error('未实际检索网页')
 if(code!==0||!answer||!usage)throw Error('Codex 未完成决策，请检查本机登录、hooks 信任、模型额度或网络')
 return {...JSON.parse(answer),usage:{input:usage.input_tokens,output:usage.output_tokens,cached:usage.cached_input_tokens||0},engine:'codex',model:body.model,effort:'medium'}
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
 }finally{await rm(dir,{recursive:true,force:true})}
}
