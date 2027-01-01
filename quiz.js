function modes(){
 $('mode').innerHTML=[['five','오늘의 5문장'],['core','기본 개념 '+R.length+'문장'],['extra','최근 쟁점 복습 '+I.length+'문장'],['wrong','오답 복습 · '+wrong().length+'개']].map(([v,t])=>`<option value="${v}">${t}</option>`).join('')
 $('mode').value=mode
}
function fresh(m){
 if(m==='five')return planDay(Object.keys(qs),schedule,dateKey())
 const deck=m==='core'?core:m==='extra'?extra:wrong()
 return {deck:shuffled(deck),pos:0,answers:[]}
}
function begin(m,restart=false){
 mode=m
 if((restart&&m!=='five')||!runs[m]||m==='wrong')runs[m]=fresh(m)
 renderQuiz()
}
function renderQuiz(){
 modes()
 if(mode==='five'&&runs.five?.day!==dateKey())delete runs.five
 const run=runs[mode]||=fresh(mode)
 save()
 const n=run.deck.length
 $('dayInfo').hidden=mode!=='five'
 $('dayInfo').innerHTML=mode==='five'?'<b>'+shortDate(run.day)+'</b><span>복습 '+run.reviews+'　새 문장 '+(n-run.reviews)+'</span>':''
 $('rc').innerHTML=quizHtml(run)
 $('quizHint').textContent='틀린 문장은 다음 날부터 다시 나와요. 복습일에 맞히면 3일 뒤, 2주 뒤, 두 달 뒤로 간격이 늘어나요. 미리 맞혀도 예약된 복습은 유지돼요.'
 const times=Object.values(schedule).map(s=>s.due).sort()
 const due=times.filter(day=>day<=dateKey()).length
 const next=times.find(day=>day>dateKey())
 $('studyStatus').textContent='푼 문장 '+times.length+' / '+Object.keys(qs).length+'　복습할 문장 '+due+'개'+(next?'　다음 복습 '+shortDate(next):'')
}
function quizHtml(run,solo=false){
 const {deck,pos,answers}=run,n=deck.length
 const score=answers.filter((a,i)=>qs[deck[i]].o===a).length
 const total=wrong().length
 const wrongButton=total?`<button data-mode="wrong" class="full soft">오답 복습 · ${total}개</button>`:''
 if(pos>=n){
  const daily=mode==='five'
  const status=n?`${n}문장 중 ${score}개 맞혔어요.`:daily?'오늘 풀 문장을 모두 마쳤어요.':'다시 볼 오답이 없어요.'
  const message=daily?'복습할 문장과 아직 풀지 않은 문장을 매일 최대 5개씩 골라요.':'복습 간격을 채운 뒤 맞힌 문장부터 오답 목록에서 빠져요.'
  return `<div class="paper"><p class="tag">${daily?'오늘의 5문장':'기억 점검'}</p><h2 tabindex="-1" class="quizTitle">${status}</h2><p>${message}</p>${wrongButton}<button class="primary full" data-mode="${mode==='wrong'||daily?'core':mode}">${mode==='wrong'||daily?'기본 개념 연습':'처음부터 다시 풀기'}</button></div>`
 }
 const k=deck[pos],x=qs[k],isIssue=k.startsWith('i'),done=pos<answers.length,ok=done&&answers[pos]===x.o
 const progress=solo?'':`<div class="row quizHead"><b>${pos+1} / ${n} 문장</b><span>정답 ${score}개</span></div><progress aria-label="풀이 진행률" max="${n}" value="${answers.length}"></progress>`
 return `<div class="paper">${progress}
 <div class="meta"><span class="pill">${isIssue?(x.quizTopic||x.topic):x.a}</span>${isIssue?x.st+' · '+x.d.replace('-','.'):'기본 개념'}</div>
 <h2 class="quizTitle" tabindex="-1">${(x.original?'당시 판단 · '+x.original.d+'　':'')+esc(x.s)}</h2>
 ${!done?`<div class="choice"><button class="soft" data-pick="1">맞아요</button><button class="soft" data-pick="0">틀려요</button></div>`:
 `<div class="verdict ${ok?'':'miss'}" role="status" tabindex="-1">${ok?'정답이에요':'오답에 담았어요'} · 정답은 ‘${x.o?'맞아요':'틀려요'}’</div>
 ${schedule[k]?'<div class="dueLine">다음 복습　'+(schedule[k].due<=dateKey()?'오늘':shortDate(schedule[k].due))+'</div>':''}
 ${reason('이유',x.original?.r||x.r)}${reason(isIssue?'판단 기준':'한 걸음 더',isIssue?(x.original?.w||x.w):x.x)}
 ${x.original?reason('후속 결정 · 자동 검토',x.r):''}
 ${watchNotice(x)?`<p class="warning" data-watch="${x.id}">${watchNotice(x)}</p>`:''}
 <h3>관련 문단</h3><p>${esc(x.p)}</p>
 ${solo?'<button class="primary full" data-back>원래 화면으로</button>':`<button class="primary full" data-next>${pos+1===n?'결과 보기':'다음 문장'}</button>`}
 ${sources(x.u)}
 ${isIssue&&!solo?related('issue/'+x.id,'쟁점 읽기 · '+x.topic):''}
 ${caseLink(x.c)}
 <div class="actions">${noteButton(k)}</div>`}
 </div>${!solo&&mode!=='wrong'&&total?wrongButton:''}`
}
$('mode').onchange=()=>{begin($('mode').value);window.scrollTo(0,0)}
let soloRun=null
function pick(value,root){
 const run=root===single?soloRun:runs[mode]
 if(!run||run.pos>=run.deck.length||run.pos<run.answers.length)return
 const k=run.deck[run.pos]
 run.answers.push(value)
 results[k]=Number(qs[k].o===value)
 schedule[k]=recordAttempt(schedule[k],results[k],dateKey())
 if((mode!=='five'||root===single)&&runs.five&&!runs.five.answers.length)delete runs.five
 if(root===single)delete runs.wrong
 if(mode!=='wrong')delete runs.wrong
 save()
 if(root===single)single.innerHTML=quizHtml(run,true)
 if(root!==single)renderQuiz()
 const v=root.querySelector('.verdict')
 v.focus({preventScroll:true})
 v.scrollIntoView({block:'nearest'})
}
const single=$('single'),views=['issues','recall','lookup','banks']
const labels={issues:'최근 쟁점',recall:'기억 점검',lookup:'찾아보기',banks:'공시 비교',case:'관련 상황',issue:'쟁점',check:'한 문장 복습'}
let route='',stack=[],lookupReady=false
function show(target,top=0){
 const [path,number]=target.split('/'),n=Number(number),item=(path==='case'?C:I)[n-1]
 const deep=['case','issue','check'].includes(path)&&!!item
 route=deep||views.includes(path)?target:'issues'
 const tab=deep?(path==='case'?'lookup':path==='check'?'recall':'issues'):route
 for(const v of views)$('v-'+v).hidden=v!==route
 $all('nav a').forEach(a=>a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 $('returnBar').hidden=single.hidden=!deep
 if(deep){
  $('back').textContent='← '+(stack.length?labels[stack.at(-1).route.split('/')[0]]:'최근 쟁점')+'으로'
  if(path==='check'){
   soloRun={deck:['i'+n],pos:0,answers:[]}
   single.innerHTML=quizHtml(soloRun,true)
  }else single.innerHTML=path==='case'?details(item,n,true):issue(item,true)
 }else{
  if(route==='lookup'&&!lookupReady){find();lookupReady=true}
  if(route==='recall'){
   if(mode==='wrong'&&!runs.wrong)runs.wrong=fresh('wrong')
   renderQuiz()
  }
  if(route==='issues'&&onlySaved&&$all('#is [data-save]').some(b=>!marks.has(+b.dataset.save)))issues()
  if(route==='issues'&&onlySaved&&$all('#is [data-save]').length!==I.filter(x=>types[+$('type').value][1](x)&&marks.has(x.id)).length)issues()
  single.innerHTML=''
 }
 if(!deep)stack=[]
 window.scrollTo(0,top)
}
function openLink(to){
 stack.push({route,top:window.scrollY,solo:soloRun,trigger:document.activeElement})
 show(to)
 $('back').focus({preventScroll:true})
}
function back(){
 const prev=stack.pop()
 if(!prev){show('issues');return}
 show(prev.route,prev.top)
 if(prev.route.startsWith('check/')){
  soloRun=prev.solo;single.innerHTML=quizHtml(soloRun,true)
  window.scrollTo(0,prev.top)
 }
 if(prev.trigger?.isConnected)prev.trigger.focus({preventScroll:true})
}
$('back').onclick=back
$all('nav a').forEach(a=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 const t=a.hash.slice(1)
 if(location.hash!==a.hash)location.hash=t
 else show(t)
})
window.addEventListener('hashchange',()=>show(location.hash.slice(1)))
async function copy(t,b){
 try{await navigator.clipboard.writeText(t)}
 catch{
  if($('memo').open){$('text').select();$('memoHint').textContent='선택된 내용을 길게 눌러 복사하세요.'}
  else{$('copyArea').value=t;$('manual').showModal();$('copyArea').select()}
  return
 }
 const prev=b.textContent;b.disabled=true;b.textContent='복사했어요'
 setTimeout(()=>{b.disabled=false;b.textContent=prev},1600)
}
function memo(id){
 $('memoHint').textContent='고객명과 사내 수치는 빼 주세요. 메모는 새로고침하거나 파일을 닫으면 사라져요.'
 const t=$('text')
 if(id){
  const label=id[0]==='c'?C[+id.slice(1)-1].t:id[0]==='i'?qs[id].t:qs[id].s
  const heading='['+label+']'
  if(!t.value.includes(heading))t.value+=(t.value?'\n\n':'')+heading+'\n'
 }
 $('memo').showModal()
 t.focus();t.setSelectionRange(t.value.length,t.value.length)
}
$('memoBtn').onclick=()=>memo()
$('copyMemo').onclick=()=>copy($('text').value,$('copyMemo'))
$('resetBtn').onclick=()=>$('reset').showModal()
$('erase').onclick=()=>{
 $('reset').close();results={};schedule={};runs={};mode='five';soloRun=null;stack=[]
 save();show('recall')
 if(location.hash!=='#recall')location.hash='recall'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if('close' in d)b.closest('dialog').close()
 if('save' in d){
  const id=+d.save
  if(marks.has(id))marks.delete(id);else marks.add(id)
  save();refreshMarks()
  if(onlySaved&&route==='issues')issues()
 }
 if('all' in d){onlySaved=false;$('type').value='0';issues()}
 if(d.link)openLink(d.link)
 if('back' in d)back()
 if(d.memo)memo(d.memo)
 if(d.mode){begin(d.mode,true);window.scrollTo(0,0)}
 if('pick' in d)pick(+d.pick,b.closest('#single')||$('rc'))
 if('next' in d){
  const r=runs[mode]
  if(r.pos<r.answers.length)r.pos++
  save();renderQuiz();window.scrollTo(0,0);$('rc').querySelector('.quizTitle')?.focus({preventScroll:true})
 }
 if('reset' in d)go('')
 if(d.n)go(d.n)
 if(d.copy){
  const x=C[d.copy-1]
  copy([x.t,'',...x.s.map(([n,r])=>casename(n)+' · '+r),'',x.m,'',...x.q.map((q,i)=>(i+1)+'. '+q),'','회사에서 찾을 자료',x.o,x.n,'','검토용 요약 · 적용할 원문과 회사 정책을 확인하세요.',contains(x,'감독규정')?links.bank[1]:orgUrl].join('\n'),b)
 }
})
$all('a[href^="https://"]').forEach(a=>{a.rel='noopener noreferrer';a.target='_blank'})
let activeDay=dateKey()
function checkDate(){
 if(dateKey()===activeDay)return
 activeDay=dateKey()
 updateSummary()
 for(const p of $all('[data-watch]'))p.textContent=watchNotice(I[+p.dataset.watch-1])
 if(route==='recall')renderQuiz()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDate()})
window.addEventListener('pageshow',checkDate)
window.addEventListener('focus',checkDate)
setInterval(checkDate,60000)
issues();save();show(location.hash.slice(1))
