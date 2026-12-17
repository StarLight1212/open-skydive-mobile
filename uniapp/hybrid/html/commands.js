function deskCommand(text){
 const words=text.replace(/[，。！!？?\s]/g,'').replace(/^请(?:帮我)?/,'')
 if(/^(?:找|定位|找到|查找)?(?:一下)?预约入口$/.test(words))return '入口'
 if(/^(?:(?:读|念|听|查看)(?:一下|一遍|出)?)?(?:可选的?|可预约的?)?(?:场次|时间段|时段)$/.test(words))return '场次'
 if(/^(?:核对|回读|读一下|确认一下)(?:预约信息|预约|日期人数和地点|表单|当前选择)?$/.test(words))return '核对'
 const match=words.match(/^选(?:择)?(上午|下午|中午|晚上)?(\d{1,2}|[一二两三四五六七八九十]{1,2})(?:[:：](\d\d)|[点时](半|整|\d{1,2}分?)?)$/)
 if(!match)return null
 const number=match[2].replace('两','二')
 let hour=/^\d+$/.test(number)?Number(number):['零','一','二','三','四','五','六','七','八','九','十','十一','十二'].indexOf(number)
 const minute=match[3]??(match[4]==='半'?30:parseInt(match[4])||0)
 if(hour<0||hour>23||minute>59||(!match[1]&&!match[3]&&hour<=12)||match[1]&&(hour===0||hour>12))return null
 if(match[1]==='上午'&&hour===12||match[1]==='中午'&&hour!==12)return null
 if(['下午','晚上'].includes(match[1])&&hour<12)hour+=12
 return '选'+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')
}

function outingDate(text,today,previous){
 const match=[...text.matchAll(/(下周|下星期|本周|这周|周|星期)([一二三四五六日天])|今天|明天|后天/g)].pop()
 if(!match)return ''
 const base=previous&&['周','星期'].includes(match[1])?previous:today
 const date=new Date(base+'T00:00:00Z')
 let delta=['今天','明天','后天'].indexOf(match[0])
 if(match[2]){
  const day='一二三四五六日'.indexOf(match[2].replace('天','日'))
  delta=day-(date.getUTCDay()+6)%7
  if(match[1].startsWith('下')||delta<0&&base===today&&['周','星期'].includes(match[1]))delta+=7
 }
 date.setUTCDate(date.getUTCDate()+delta)
 return date.toISOString().slice(0,10)
}
