import {mkdir,copyFile} from 'node:fs/promises'
const output=new URL('../dist/ListenWeb/',import.meta.url)
await mkdir(output,{recursive:true})
for(const file of ['manifest.json','page.js','popup.html','popup.js','commands.js']){
 const folder=file==='commands.js'?'uniapp/hybrid/html':'desktop/extension'
 await copyFile(new URL(`../${folder}/${file}`,import.meta.url),new URL(file,output))
}
