const {banks,fsc,fscPdf}=require('./banks.cjs')
const h=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const link=(s,u)=>`<a target="_blank" rel="noopener noreferrer" href="${h(u)}">${s} ↗</a>`
const money=n=>n===null?'미확인':n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const dates={q:'2026.09.30',y:'2025.12.31'}
const amt=x=>x.amt===null?'미확인':money(x.amt/100)
function src(b,x,p){
 const actual=x.later?'q':p
 const a=b[actual]
 const n=a.no
 if(!n)return `<div class="evidence"><b>NH농협은행 · ${a.kind}</b><br>${link('PDF 해당 쪽',a.viewer+'#page='+x.page)}${link('게시 목록',a.url)}</div>`
 const kind=actual==='q'?'3분기보고서':'사업보고서'
 return `<div class="evidence"><b>${b.name}은행 · ${a.amended?'정정 ':''}${kind} · ${n.slice(0,4)}.${n.slice(4,6)}.${n.slice(6,8)}</b><br>
 ${link('연결 주석',a.viewer)}${link('DART 보고서',a.url)}
 ${x.later?link('2025년 사업보고서',b.y.url):''}
 <div>접수번호 ${n}</div></div>`
}
function row(b,t,p){
 const x=b[t][p],els=t==='els'
 const head=els?`<span class="numbersRow"><strong>${b.name}</strong><span class="bal ${x.amt===null?'dim':''}">${amt(x)}</span><span class="fine">${money(b.fine)}</span></span>
 <span class="range">${h(x.scope)}</span>`:`<span class="impactRow"><strong>${b.name}은행</strong><span class="pill ${p==='q'&&b.name==='농협'?'draft':''}">${x.tag}</span></span><span class="impactLead">${x.lead}</span>`
 const penalty=els?`<div class="levy"><b>금융위 의결 · 2026.11.04</b><br>과징금 ${money(b.fine)}억원${b.other?' · 별도 과태료 '+money(b.other)+'억원':' · 과태료 없음'}</div>`:''
 return `<details class="bankCard" data-bank="${b.name}"><summary>${head}</summary><div class="inside"><h3>${h(x.ref)}</h3><p>${h(x.body)}</p>
 <h3>비교할 때 주의할 점</h3><p>${h(x.why)}</p>${penalty}${src(b,x,p)}</div></details>`
}
function panel(t,p){
 const q=p==='q',els=t==='els'
 const head=els?`<div class="bankTip"><b>차액만으로 환입액을 알 수 없어요.</b><p>은행마다 충당부채에 포함한 항목이 달라요. 확정 과징금은 금융위가 2026년 11월 4일 의결한 금액으로 과태료는 제외했어요. 미확인은 0원을 뜻하지 않아요.</p></div>
 <div class="stat"><b>홍콩 H지수 ELS</b><span>단위 · 억원</span></div>
 <div class="numbersRow headings"><span>은행</span><span>관련 충당부채<small>${dates[p]}</small></span><span>확정 과징금<small>2026.11.04</small></span></div>`:
 `<div class="bankTip"><b>${q?'4곳은 2027년 1분기 첫 적용 예정':'5곳 모두 제1118호 영향을 검토했어요.'}</b><p>${q?'국민·신한·하나·우리의 연결 주석을 비교했어요. 농협은 같은 분기 경영공시에서 상세 설명을 확인하지 못했어요.':'하나와 우리는 영업손익 계산은 달라져도 순손익에는 영향이 없을 것으로 봤어요. 국민·신한·농협은 영향 검토 중이라고 설명했어요.'}</p></div>
 <div class="stat"><b>영업손익과 공시 변화</b><span>${dates[p]}</span></div>`
 const result=els?`<div class="ledger"><b>5개 은행 확정 과징금</b><strong>${money(banks.reduce((total,b)=>total+Math.round(b.fine*100),0)/100)}</strong></div>
 <p class="small">금융위가 발표한 은행 7곳 합계 3,619.60억원 중 SC은행 179억원을 제외한 금액이에요. 수협은행에는 과태료만 부과됐어요.</p>
 <div class="evidence">${link('금융위 의결표 · PDF 3쪽',fscPdf)}${link('금융위 발표',fsc)}</div>`:
 `<div class="bankTip"><b>영업손익이 얼마만큼 바뀔까요?</b><p>위 자료에서 은행별 영업손익 증감 추정액은 확인하지 못했어요. 영향 검토 중이라는 설명을 변동이 없다는 뜻으로 해석하면 안 돼요.</p></div>
 <div class="evidence">${link('금융위 · 제1118호 도입 안내','https://www.fsc.go.kr/no010101/85886')}</div>`
 const comment=q?'4개 은행은 DART 분기보고서의 은행 연결 주석을, 농협은 은행 경영공시를 사용했어요. 5곳의 연결 주석을 같이 보려면 2025년 말을 선택하세요.':'5개 은행의 연말 연결재무제표 기준이에요. 국민·신한은 정정 보고서를 사용했어요.'+(els?' 하나은행의 잔액은 2026년 3분기 주석에 나온 전기말 비교액이에요.':'')
 return `<div class="comparison ${t} ${p}" data-topic="${t}" data-period="${p}">
 ${head}<div class="bankSheet">${banks.map(b=>row(b,t,p)).join('')}</div>${result}
 <p class="small coverage">${comment}</p><p class="small">2027.01.01에 확인한 공개 자료예요. 후속 공시와 정정 내역은 위의 은행 공시 원문과 주간 검토를 함께 보세요.</p>
 </div>`
}
module.exports=()=>`<section id="v-banks" hidden>
<div class="row bankHead"><h2>5대 은행 공시 비교</h2><button id="copyBanks" class="soft">비교 복사</button></div>
<fieldset class="topicSwitch"><legend>비교 주제</legend>
<input type="radio" id="els" name="topic" value="els" checked><label for="els">ELS 과징금</label>
<input type="radio" id="impact" name="topic" value="impact"><label for="impact">제1118호 도입</label></fieldset>
<div class="row byDate"><span class="small">보고 기준</span><select id="bankPeriod" aria-label="비교할 보고 기간"><option value="q">2026년 3분기 말</option><option value="y">2025년 말</option></select></div>
<p id="announceBank" class="visuallyHidden" role="status"></p>
${['els','impact'].map(t=>['q','y'].map(p=>panel(t,p)).join('')).join('')}
<div id="jumpIssue" class="related"></div></section>`
