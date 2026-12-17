import {readFileSync,writeFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const fixture=read('tests/booking.html').split('<form id="booking"')[1].split('<button type="submit">')[0]
const html=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>听场次，自己选 · OpenSkyDive 离线练习</title>
<style>
:root{color-scheme:light dark;--paper:#f4f6f5;--ink:#122e2c;--accent:#006657;--card:white;--line:#bdcec8}
@media(prefers-color-scheme:dark){:root{--paper:#101d1d;--ink:#f5fffc;--accent:#96e3cb;--card:#192c2b;--line:#598681}}
*{box-sizing:border-box}body{font:1.16rem/1.65 system-ui;margin:0 auto;max-width:39rem;padding:1.2rem;color:var(--ink);background:var(--paper)}
header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;font-weight:650;color:var(--accent)}h1{font-size:1.85em;margin:1em 0 .2em;line-height:1.3}h2{font-size:1.2em;margin:0 0 .6em}p{margin:.5em 0 1em}
section,form{border:1px solid var(--line);border-radius:1.2em;padding:1.1em;background:var(--card);margin-block:1em}
button,input,select{color:inherit;background:var(--card);font:inherit;min-height:54px;padding:.55em .7em;border:1px solid var(--line);border-radius:.7em;min-width:0;max-width:100%}
button{cursor:pointer;flex:1 1 6em;font-weight:650}button:first-child{background:var(--accent);color:var(--card);border-color:var(--accent)}
div{display:flex;flex-wrap:wrap;gap:.5em;margin:.65em 0}input,select{width:100%;margin-top:.2em}label{display:block;margin-top:.7em}
*:focus-visible{outline:4px solid #e77d0a;outline-offset:3px}#output{border-inline-start:5px solid var(--accent);padding:.55em .8em;margin:1.1em 0;font-weight:600;overflow-wrap:anywhere}small{font-size:.9em}
</style></head><body>
<header><span>OpenSkyDive</span><small>离线练习 · 不会下单</small></header>
<h1>听场次，自己选</h1><p>用虚构的练习馆试一次预约。不用登录，也不用填写个人信息。</p>
<section aria-label="预约助手"><div><button id="list">1. 读场次</button><button id="pick">2. 选下午两点</button><button id="check">3. 核对</button></div>
<p id="output" role="status" aria-atomic="true">先按“读场次”。听到两个时间后，再做选择。</p>
<div><button id="play">再听一遍</button><button id="stop">停止朗读</button><button id="mute" aria-pressed="true">自动朗读：开</button></div>
<label>也可以用键盘或系统听写<input id="words" placeholder="例如：选下午一点" autocomplete="off"></label><div><button id="run">执行练习指令</button></div></section>
<form id="booking"${fixture}</form>
<p>可以尝试改动人数，再选一次时间。页面变化时，助手会要求重新读场次。使用系统读屏时可以关闭自动朗读。</p>
<script>${read('uniapp/hybrid/html/commands.js')}\n${read('desktop/extension/page.js')}\n${read('tools/practice-ui.js')}</script></body></html>`
writeFileSync(new URL('../dist/Practice.html',import.meta.url),html)
