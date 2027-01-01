const $all=s=>Array.from(document.querySelectorAll(s))
const key='bank-issue-notes.2027-01.v1'
const book='<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z"/></svg>'
const external=(label,url)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`
const sources=arr=>`<div class="sources small">참고 자료<br>${arr.map(a=>external(...a)).join('')}</div>`
const reason=(title,text)=>`<h3>${title}</h3><p>${esc(text)}</p>`
const noteButton=id=>`<button data-memo="${id}">검토 메모</button>`
const related=(view,label)=>`<div class="related"><button data-link="${view}">${esc(label)}</button></div>`
const caseLink=c=>related('case/'+c,'관련 상황 · '+C[c-1].t)
const casename=(n)=>nameOf(n)+(/^\d|해석/.test(n)?' '+title(n):'')
const orgUrl='https://db.kasb.or.kr/standard/'
const details=(x,id,opened=false)=>`<details ${opened?'open':''}><summary>
<span class="meta"><strong class="tag">${esc(x.a)}</strong>${x.s.map(s=>nameOf(s[0])).join(' · ')}</span><b>${esc(x.t)}</b></summary>
<div class="inside">${reason('핵심',x.m)}
<h3>볼 기준</h3>${x.s.map(([n,p])=>`<div class="ref"><b>${esc(casename(n))}</b><span>${/^[\dBC]/.test(p)?'문단 ':''}${esc(p)}</span></div>`).join('')}
<h3>확인할 점</h3><ol>${x.q.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
${reason('회사에서 찾을 자료',x.o)}
${x.n?`<p class="warning">${esc(x.n)}</p>`:''}
<div class="actions"><button class="primary" data-copy="${id}">내용 복사</button>${noteButton('c'+id)}</div>
${id===44?compareButton('els'):[59,60,61,64,65].includes(id)?compareButton('impact'):''}
${sources([[contains(x,'감독규정')?'은행업감독규정':'K-IFRS 원문',contains(x,'감독규정')?links.bank[1]:orgUrl],...(x.refs||[]).filter(r=>r!=='bank').map(r=>links[r]),...(x.u||[])])}
${I.filter(item=>item.c===id).map(item=>related('issue/'+item.id,'쟁점 · '+item.t)).join('')}
</div></details>`
function issue(x,open=false){
 const b=x.st==='잠정 결정'?'draft':x.st==='안건결정'?'final':''
 return `<article style="position:relative"><details class="issue" ${open?'open':''}><summary>
 <span class="meta"><span class="pill ${b}">${x.st}</span><strong>${x.topic}</strong> · ${x.d.replace('-','.')} ${changes[x.id]?'<span class="pill update" data-update="'+x.id+'">'+changes[x.id]+'</span>':''}</span>
 <b>${esc(x.t)}</b></summary><div class="inside">
 <p class="checked small">확인한 날　${x.checked.replaceAll('-','.')}</p>
 ${watchNotice(x)?`<p class="warning" data-watch="${x.id}">${watchNotice(x)}</p>`:''}
 <h3 class="muted">흔한 첫 판단</h3><p class="muted">${esc(x.g)}</p>
 <div class="answer">${reason(b==='draft'?'잠정 결론':'결론',x.r)}</div>
 ${reason('판단이 갈린 지점',x.w)}${reason('실무에서 확인할 것',x.b)}
 ${x.id===11?compareButton('els'):x.p.includes('제1118호')?compareButton('impact'):''}
 <h3>관련 문단</h3><p>${esc(x.p)}</p>
 ${sources(x.u)}
 <div class="actions"><button data-link="check/${x.id}" class="primary">한 문장 복습</button>${noteButton('i'+x.id)}</div>
 ${caseLink(x.c)}</div></details>
 <button class="bookmark" aria-label="${esc(x.topic)} 쟁점 저장" data-save="${x.id}" aria-pressed="${marks.has(x.id)}">${book}</button></article>`
}
const qs=Object.fromEntries([...R.map(x=>['r'+x.id,x]),...I.map(x=>['i'+x.id,x])])
const core=R.map(x=>'r'+x.id),extra=I.map(x=>'i'+x.id)
let persistent=true,cache={}
try{
 const data=JSON.parse(localStorage.getItem(key)||'{}')
 if(data&&typeof data==='object')cache=data
}catch{persistent=false}
const marks=new Set(I.filter(x=>Array.isArray(cache.marks)&&cache.marks.includes(x.id)).map(x=>x.id))
const reviewed=new Set(Array.isArray(cache.reviewed)?cache.reviewed:[])
function flagReviews(){
 const all=$all('details.autoCard')
 for(const el of all){
  const id=el.dataset.entry
  if(reviewed.has(id))continue
  const span=document.createElement('span')
  span.className='pill update';span.textContent='새로 추가'
  el.querySelector('.meta').prepend(span)
  el.addEventListener('toggle',()=>{
   if(!el.open)return
   reviewed.add(id);span.remove();save();counts()
  },{once:true})
 }
 function counts(){
  for(const group of $all('.cloud')){
   const n=group.querySelectorAll('.autoCard .update').length
   const label=group.querySelector('summary .small')
   label.textContent='자동 검토 '+group.querySelectorAll('.autoCard').length+'건'+(n?' · 읽지 않은 항목 '+n+'건':'')
  }
 }
 counts()
}
flagReviews()
const {versions,changes}=editionFor(I,cache.versions,cache.changes)
let schedule={},results={},runs={},mode=['core','extra','five','wrong'].includes(cache.mode)?cache.mode:'five'
const changedQuestions=new Set()
for(const k of Object.keys(qs)){
 const x=qs[k]
 if(k[0]==='i'&&cache.versions?.[x.id]&&cache.versions[x.id].revision!==x.revision){
  changedQuestions.add(k)
  continue
 }
 if(![0,1].includes(cache.results?.[k]))continue
 results[k]=cache.results[k]
 const stored=cache.schedule?.[k]
 schedule[k]=stored&&/^\d{4}-\d\d-\d\d$/.test(stored.due)&&[0,1,2,3].includes(stored.step)
  ?stored:recordAttempt(null,results[k],dateKey())
}
for(const m of ['core','extra','five','wrong']){
 const v=cache.runs?.[m]
 if(m==='five'&&v?.day!==dateKey())continue
 if(v&&Array.isArray(v.deck)&&v.deck.every(k=>Object.hasOwn(qs,k)&&!changedQuestions.has(k))&&Number.isInteger(v.pos)&&v.pos>=0&&v.pos<=v.deck.length&&Array.isArray(v.answers)&&v.answers.every(n=>n===0||n===1)&&[v.pos,v.pos+1].includes(v.answers.length)&&v.answers.length<=v.deck.length){
  if(!cache.schema)v.answers=v.answers.map((a,i)=>['r5','r9','r11','r12','r18','r20','r22','r26'].includes(v.deck[i])?1-a:a)
  runs[m]=v
 }
}
function wrong(){return Object.keys(qs).filter(k=>schedule[k]?.missed)}
function save(){
 if(persistent)try{localStorage.setItem(key,JSON.stringify({schema:2,reviewed:[...reviewed],marks:[...marks],mode,results,runs,schedule,versions,changes}))}catch{persistent=false}
 $('storage').textContent=(persistent?'책갈피와 학습 기록, 쟁점 변경 확인 기록은 이 브라우저에만 남아요.':'기기 저장을 사용할 수 없어 쟁점과 학습 기록은 이 화면을 닫으면 사라져요.')+' 검색어와 검토 메모는 저장하거나 전송하지 않아요.'
}
const types=[
 ['전체 쟁점',()=>true],['제1118호',x=>x.p.includes('제1118호')],['그 밖의 기준',x=>!x.p.includes('제1118호')],
 ['국내 안내·감리',x=>['국내 의결','감리 사례','국내 안내'].includes(x.st)],
 ['잠정 결정',x=>x.st==='잠정 결정'],['최종 안건결정',x=>x.st==='안건결정']
]
$('type').innerHTML=types.map(([label,f],i)=>`<option value="${i}">${label} (${I.filter(f).length})</option>`).join('')
const priority=[3,12,11,10,1,2,4,5,14,13,9,16,18,6,7,8,15,17]
for(const x of I)if(!priority.includes(x.id))priority.unshift(x.id)
function updateSummary(){
 const count=Object.keys(changes).length
 $('changeSummary').hidden=count===0
 $('changeSummary').textContent='지난 방문 뒤 변경된 쟁점 '+count+'개 보기'
 const after=I.filter(x=>x.st==='잠정 결정'&&x.deadline&&dateKey()>x.deadline)
 $('watchList').innerHTML=after.map(x=>'<button class="watch" data-link="issue/'+x.id+'">'+esc(x.topic)+' · 최종 결정 확인 필요 →</button>').join('')
}
function markRead(id){
 if(!changes[id])return
 delete changes[id]
 $all('[data-update="'+id+'"]').forEach(el=>el.remove())
 save();updateSummary()
}
document.addEventListener('toggle',e=>{
 if(e.target.matches?.('details.issue[open]')){
  const id=e.target.querySelector('[data-update]')?.dataset.update
  if(id)markRead(id)
 }
},true)
$('changeSummary').onclick=()=>{
 onlySaved=false;$('type').value='0';issues()
 $('is').querySelector('[data-update]')?.closest('summary').focus()
}
let onlySaved=false
function refreshMarks(){
 $('saved').setAttribute('aria-pressed',String(onlySaved))
 $('saved').innerHTML=book+'저장 '+marks.size
 $all('[data-save]').forEach(b=>b.setAttribute('aria-pressed',String(marks.has(+b.dataset.save))))
}
function issues(){
 const filtered=priority.map(n=>I[n-1]).filter(x=>types[+$('type').value][1](x)&&(!onlySaved||marks.has(x.id)))
 filtered.sort((a,b)=>Number(!!changes[b.id])-Number(!!changes[a.id]))
 updateSummary()
 $('issueCount').textContent=(onlySaved?'저장한 쟁점 ':'쟁점 ')+filtered.length+'개'
 $('is').innerHTML=filtered.length?filtered.map(x=>issue(x)).join(''):'<div class="paper"><p>여기에 저장된 쟁점이 없어요. 질문 오른쪽 책갈피를 누르면 모아 볼 수 있어요.</p><button class="full" data-all>전체 쟁점 보기</button></div>'
 refreshMarks()
}
$('type').onchange=issues
$('saved').onclick=()=>{onlySaved=!onlySaved;if(onlySaved)$('type').value=0;issues()}
$('projects').innerHTML=U.map(([a,b,c])=>`<article><h3>${a}</h3><strong class="tag small">${b}</strong><p>${c}</p></article>`).join('')+sources(projects)
const issueText=I.map(x=>normalize([x.topic,x.t,x.k,x.w,x.g,x.r,x.b,x.st,...x.p.matchAll(/제(\d{4})호/g)].map(v=>Array.isArray(v)?title(v[1])||'':v).join('|')))
function find(){
 const raw=$('q').value.trim(),{ids,pars,groups}=parse(raw),area=$('area').value
 $('clear').hidden=!$('q').value
 const usable=ids.length||groups.length||pars.length
 const hits=usable?I.filter((x,i)=>ids.every(n=>x.p.includes(nameOf(n)))&&groups.every(g=>g.some(t=>issueText[i].includes(t)))&&pars.every(p=>matchesParagraph({s:x.p.split(' · ').map(z=>[z.match(/제(\d{4})호/)?.[1],z.replace(/제\d{4}호/,'')])},p,ids))):[]
 const auto=raw.length>1?reviews.filter(r=>normalize(r.title+r.question+r.answer).includes(normalize(raw))):[]
 $('matches').innerHTML=hits.map(x=>issue(x)).join('')+auto.map(r=>'<details><summary><span class="meta">'+(r.method==='rule'?'문구 대조':'AI 검토')+' · '+esc(r.status)+'</span><b>'+esc(r.question)+'</b></summary><div class="inside"><p>'+esc(r.answer)+'</p>'+sources([[r.title,r.url]])+'</div></details>').join('')
 $('jump').hidden=!hits.length&&!auto.length
 $('hitCount').textContent='관련 쟁점 '+(hits.length+auto.length)+'개'
 let r=C.filter(x=>(!area||area===x.a)&&ids.every(n=>contains(x,n))&&pars.every(p=>matchesParagraph(x,p,ids)))
 const notes=[]
 if(groups.length){
  const weights=groups.map(g=>Math.log(1+C.length/(1+C.filter(x=>g.some(w=>score(x,w)>1)).length)))
  const fullText=groups.map(g=>g.at(-1)).join('')
  const all=r.map(x=>{
   const pts=groups.map(g=>Math.max(...g.map(w=>score(x,w))))
   const sum=pts.reduce((a,b,i)=>a+b*weights[i],0)
   return {x,hits:pts.filter(Boolean).length,rank:sum+score(x,fullText)*2}
  }).filter(a=>a.hits).sort((a,b)=>b.hits-a.hits||b.rank-a.rank)
  const exact=all.filter(a=>a.hits===groups.length)
  if(!exact.length&&all.length)notes.push('일부 단어만 일치하는 상황이에요.')
  r=(exact.length?exact:all.slice(0,6)).map(a=>a.x)
 }else if(raw&&!usable)r=[]
 const n=ids[0]
 if(ids.length===1&&T[n])notes.unshift(nameOf(n)+' '+title(n)+' · 직접 참조')
 if(pars.length)notes.push('문단은 명시된 번호만 찾아요. 범위 안의 생략된 번호는 원문을 보세요.')
 if(!r.length)notes.push(n&&T[n]&&!C.some(x=>contains(x,n))?'연결된 상황이 없는 기준이에요.':area?'분야를 전체로 바꿔 보세요.':'일치하는 상황이 없어요. 더 짧은 업무 용어나 기준서 번호를 적어 보세요.')
 $('cnt').textContent=(raw?'관련 상황 ':area?'분야별 상황 ':'전체 상황 ')+r.length+'개'
 $('jumpToCases').textContent='상황 '+r.length+'개 바로 보기 ↓'
 $('jumpToCases').hidden=!r.length
 $('note').textContent=notes.join(' ')
 $('out').innerHTML=r.length?r.map(x=>details(x,1+C.indexOf(x))).join(''):`<div class="paper"><div class="row">${external('기준서 열람',orgUrl)}<button data-reset>전체 보기</button></div></div>`
}
function go(q){
 $('area').value='';$('q').value=q;$('numbers').open=false
 find();window.scrollTo(0,0)
}
$('area').innerHTML='<option value="">전체 분야</option>'+[...new Set(C.map(x=>x.a))].map(a=>`<option>${esc(a)}</option>`).join('')
$('area').onchange=find
$('jumpToCases').onclick=()=>{$('q').blur();$('casesHead').scrollIntoView()}
$('q').oninput=find
$('q').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()}
$('clear').onclick=()=>{$('q').value='';find();$('q').focus()}
$('size').onclick=()=>{
 const big=document.documentElement.classList.toggle('big')
 $('size').setAttribute('aria-pressed',String(big));$('size').textContent=big?'가−':'가＋'
 $('size').title=big?'기본 글자':'글자 크게';$('size').setAttribute('aria-label',$('size').title)
}
$all('.examples button').forEach(b=>b.onclick=()=>go(b.textContent))
$('nl').innerHTML=S.map(([n,t])=>{
 const count=C.filter(x=>contains(x,n)).length
 return `<button data-n="${n}"><b>${n}</b><span>${esc(title(n))}</span><span class="small">${count?count+'개':'원문 안내'}</span></button>`
}).join('')
$('v-lookup').insertBefore($('numbers'),$('matches'))
