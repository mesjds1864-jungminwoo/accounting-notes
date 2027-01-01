// Treat a day as a local calendar date, including on daylight saving transitions.
function dateKey(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function nextDay(from,step){
 const [y,m,d]=from.split('-').map(Number)
 if(step<3)return dateKey(new Date(y,m-1,d+[1,3,14][step],12))
 return dateKey(new Date(y,m+1,Math.min(d,new Date(y,m+2,0).getDate()),12))
}
function shortDate(day){return day.slice(5).split('-').map(Number).join('월 ')+'일'}
function shuffled(list){
 const a=[...list]
 for(let i=a.length-1;i>0;--i){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
function recordAttempt(old,ok,day){
 if(!ok)return {last:day,due:nextDay(day,0),step:0,missed:true}
 // Early practice must not cancel the next review or count as a spaced success.
 if(old&&old.due>day)return old
 const step=Math.min(3,(old?.step||0)+1)
 const missed=!!old?.missed&&old.step<3
 return {last:day,due:nextDay(day,step),step,missed}
}
function planDay(keys,schedule,day){
 const due=shuffled(keys.filter(k=>schedule[k]?.due<=day)).sort((a,b)=>
  schedule[a].due.localeCompare(schedule[b].due)||Number(schedule[b].missed)-Number(schedule[a].missed))
 const unseen=shuffled(keys.filter(k=>!schedule[k]))
 return {deck:[...due,...unseen].slice(0,5),pos:0,answers:[],day,reviews:Math.min(5,due.length)}
}
function editionFor(items,previous={},unread={}){
 const versions={},changes={}
 const visited=Object.keys(previous).length>0
 for(const x of items){
  const id=x.id,prev=previous[id]
  versions[id]={status:x.st,revision:x.revision}
  if(!visited)continue
  if(!prev||unread[id]==='새로 추가')changes[id]='새로 추가'
  else if(prev.revision!==x.revision||unread[id]==='결론 변경')changes[id]='결론 변경'
  else if(prev.status!==x.st||unread[id]==='상태 변경')changes[id]='상태 변경'
 }
 return {versions,changes}
}
function watchNotice(x,day=dateKey()){
 if(x.st==='잠정 결정'&&x.deadline){
  return day>x.deadline?'의견 접수 종료 · 최종 결정 확인 필요':'의견 마감 '+x.deadline.replaceAll('-','.')+' · 최종 결정 전'
 }
 return x.notice||''
}
