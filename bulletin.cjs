const assert=require('node:assert/strict')
const {banks}=require('./banks.cjs')
const sources={
 kasb:['한국회계기준원','www.kasb.or.kr'],ifric:['해석위원회 안건','www.ifrs.org'],iasb:['IASB 회의','www.ifrs.org'],
 mpm:['은행 MPM','www.ifrs.org'],fvoci:['FVOCI 처분','www.ifrs.org'],fsc:['금융위원회','www.fsc.go.kr'],
 dart:['DART 정기·정정 보고서','dart.fss.or.kr'],nh:['농협은행 경영공시·감사보고서','www.nhbank.com']
}
const h=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=s=>s.replaceAll('-','.')
const pattern=/^\d{4}-\d\d-\d\d$/
function render(data,bank=false){
 assert(pattern.test(data.attempt)&&Array.isArray(data.failed))
 const keys=Object.keys(sources).filter(k=>['dart','nh'].includes(k)===bank)
 const failed=keys.filter(k=>data.failed.includes(k))
 const summary=(bank?'은행 공시 원문':'기준·공시 새 소식')+' · '+date(data.attempt)
 const groups=keys.map(k=>{
  const [label,domain]=sources[k],src=data.sources[k]
  if(!src){assert(failed.includes(k));return '<h3>'+label+' · 연결 실패</h3>'}
  assert(pattern.test(src.checked)&&src.checked<=data.attempt)
  if(!failed.includes(k))assert.equal(src.checked,data.attempt)
  const rows=[...src.items]
  if(k==='dart'){
   for(const p of ['q','y'])for(const b of banks.filter(b=>b[p].no)){
    const f=b[p],d=f.no.slice(0,8)
    if(!rows.some(x=>x.url===f.url))rows.push({title:b.name+'은행 · '+(f.amended?'정정 ':'')+(p==='q'?'분기보고서 (2026.09)':'사업보고서 (2025.12)'),url:f.url,date:d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)})
   }
   rows.sort((a,b)=>b.date.localeCompare(a.date))
  }
  const alt=k==='nh'&&data.alternatives?.nh
  const backup=alt?'<p class="warning">농협은행 홈페이지 연결 지연 · 분기 경영공시는 이전 목록을 유지했어요. 아래 감사보고서는 DART에서 '+date(alt.checked)+'에 확인했어요.</p>'+alt.items.map(a=>{
   assert(/^https:\/\/dart\.fss\.or\.kr\/dsaf001\/main\.do\?rcpNo=\d{14}$/.test(a.url)&&alt.checked===data.attempt)
   return '<a href="'+a.url+'" target="_blank" rel="noopener noreferrer">'+h(a.title)+' ↗</a>'
  }).join(''):''
  const list=rows.map(x=>{
   const u=new URL(x.url)
   assert(u.protocol==='https:'&&u.hostname===domain&&!u.username&&!u.password&&!u.port&&x.title.length<=200)
   return '<li><a href="'+h(u.href)+'" rel="noopener noreferrer" target="_blank">'+(x.date?'<small>'+h(date(x.date))+'</small>　':'')+h(x.title)+'&nbsp;↗</a></li>'
  }).join('')
  return '<h3>'+label+'</h3>'+backup+'<p class="small">'+(failed.includes(k)?(alt?'경영공시 마지막 확인 ':'접속 실패 · 이전 자료 '):'목록 확인 ')+date(src.checked)+'</p>'+(list?'<ul>'+list+'</ul>':'<p>수집 범위에서 관련 항목을 찾지 못했어요.</p>')
 }).join('')
 return '<details class="feed"><summary><b>'+summary+'</b>'+(failed.length?'<span class="small">'+failed.length+'곳은 지난 자료 유지</span>':'')+'</summary><div class="inside"><p class="small">'+(bank?'최근 공시와 비교표의 근거 자료예요. 자동 검토 결과는 위의 은행 주석 검토에서 확인하세요. 아래 과거 비교표는 해당 시점의 자료예요.':'매주 공개 목록을 수집해요. 회계처리 결론과 공시 금액은 아래 쟁점과 비교표에 적힌 확인일을 기준으로 보세요.')+'</p>'+groups+'</div></details>'
}
module.exports=render
