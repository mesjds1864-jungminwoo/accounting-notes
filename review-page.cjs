const assert=require('node:assert/strict')
const review=require('./review.json')
const hosts={ifric:'www.ifrs.org',iasb:'www.ifrs.org',kasb:'www.kasb.or.kr',fsc:'www.fsc.go.kr',dart:'dart.fss.or.kr',nh:'www.nhbank.com'}
const esc=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=s=>s.replaceAll('-','.')
function apply(data){
 const ids=new Set()
 assert(!review.checked||/^\d{4}-\d\d-\d\d$/.test(review.checked))
 assert(Number.isInteger(review.pending)&&review.pending>=0)
 for(const r of review.entries){
  const url=new URL(r.url)
  assert(url.protocol==='https:'&&url.hostname===hosts[r.source]&&!url.username&&!url.password&&!url.port)
  assert(/^[a-f0-9]{64}$/.test(r.id)&&!ids.has(r.id))
  ids.add(r.id)
  assert(/^\d{4}-\d\d-\d\d$/.test(r.checked)&&r.checked<=review.checked)
  assert(Number.isInteger(r.topic)&&r.topic>=0&&r.topic<=data.I.length)
  for(const s of [r.title,r.question,r.answer,r.status])assert(typeof s==='string'&&s.length>0&&s.length<=240&&!/[<>]/.test(s))
  assert(['잠정 결정','안건결정','국내 발표','국제 논의','은행 주석'].includes(r.status))
 }
 for(const x of data.I){
  const finals=review.entries.filter(r=>r.topic===x.id&&r.status==='안건결정'&&r.source==='ifric'&&r.checked>=x.checked)
  if(!finals.length)continue
  const r=finals[0]
  x.original={r:x.r,w:x.w,s:x.s,d:x.d,st:x.st}
  x.st='안건결정'; x.checked=r.checked
  x.d=r.checked.slice(0,7)
  x.revision+=finals.filter(v=>v.changed).length
  x.r=r.answer
  x.w='최신 원문을 기준으로 자동 갱신한 요약이에요. 기존 설명은 아래와 같아요. '+x.original.r
  x.notice='AI 자동 검토 · 실제 적용 전에 원문의 사실관계를 확인하세요.'
  delete x.deadline
  x.u.unshift(['후속 안건결정 원문',r.url])
 }
 const recent=review.entries[0]
 if(recent&&recent.checked>data.edition)data.edition=recent.checked
 data.reviews=review.entries
}
function render(bank){
 const rows=review.entries.filter(r=>(r.status==='은행 주석')===bank)
 if(!review.checked)return ''
 const label=bank?'은행 주석 검토':'주간 쟁점 검토'
 const heading='<b>'+label+' · '+date(review.checked)+'</b>'
 const expl='<p class="small">공시 문구가 명확하면 정해진 규칙으로 요약해요. AI 요약은 같은 모델이 근거를 다시 대조해요. 실제 업무에는 원문을 확인하세요.</p>'
 const list=rows.map(r=>'<details class="autoCard" data-entry="'+r.id+'"><summary><span class="meta"><span class="pill '+(r.changed?'draft':'final')+'">'+(r.changed?'결론 변경':esc(r.status))+'</span> '+date(r.checked)+(r.method==='rule'?' 문구 대조':' AI 검토')+'</span><b>'+(bank?esc(r.title.split(' · ').slice(0,-1).join(' · '))+' · ':'')+esc(r.question)+'</b></summary><div class="inside"><p>'+esc(r.answer)+'</p><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.title)+' ↗</a></div></details>').join('')
 return '<details class="feed cloud"><summary>'+heading+'<span class="small">자동 검토 · '+rows.length+'건 보관</span></summary><div class="inside">'+expl+(list||'<p class="small">게시할 새 요약이 없어요.</p>')+(review.pending?'<p class="small">전체 자료 중 검토 보류 또는 대기 '+review.pending+'건</p>':'')+'</div></details>'
}
module.exports={apply,render}
