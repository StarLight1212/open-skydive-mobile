import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const src=new URL('../uniapp/hybrid/html/catalog.json',import.meta.url)
export function validateCatalog(c){
 const entries=Object.entries(c.apps), ids=new Set()
 if(!entries.length||!Array.isArray(c.assist)||!c.variants||!c.aliases)throw Error('应用配置不完整')
 for(const [name,pkg] of entries){
  if(!name.trim()||!Array.isArray(c.variants[name]??[]))throw Error('应用名或变体错误')
  for(const id of [pkg,...(c.variants[name]??[])]){
   if(!/^[a-zA-Z][a-zA-Z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(id)||ids.has(id))throw Error('重复或无效的 Android 包名 '+id)
   ids.add(id)
   if(['com.tencent.mm','com.eg.android.AlipayGphone'].includes(id)&&c.assist.includes(name))throw Error('私人应用仅可移交')
  }
 }
 for(const key of [...c.assist,...Object.keys(c.variants),...Object.values(c.aliases)])if(!Object.hasOwn(c.apps,key))throw Error('未知应用 '+key)
 if(!c.cases.length||c.titles.length!==c.cases.length||!c.cases.every(r=>Array.isArray(r)&&typeof r[1]==='string'&&r[1].trim()))throw Error('任务与标题不匹配')
 return c
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const catalog=validateCatalog(JSON.parse(readFileSync(src)))
 const dest=new URL('catalog.js',src),body='window.catalog='+JSON.stringify(catalog)+'\n'
 if(process.argv.includes('--check')){
  if(readFileSync(dest,'utf8')!==body)throw Error('请先运行 node tools/catalog.mjs')
 }else writeFileSync(dest,body)
}
