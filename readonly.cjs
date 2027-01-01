module.exports=({I,R,C,S,U})=>{
 const e=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const T=Object.fromEntries(S)
 const card=(tag,name,body)=>`<details><summary><span class="meta">${e(tag)}</span><b>${e(name)}</b></summary><div class="inside">${body}</div></details>`
 const p=(a,b)=>`<h3>${a}</h3><p>${e(b)}</p>`
 const refs=x=>`<div class="sources">${x.u.map(([t,u])=>`<a href="${e(u)}">${e(t)} ↗</a>`).join('')}</div>`
 return `<style>nav,#v-issues,#v-recall,#v-lookup,footer .actions,#copyBanks,.topicSwitch,.byDate{display:none}#v-banks[hidden]{display:block!important}.comparison{margin-bottom:28px}.comparison:before{font-size:1.03rem;font-weight:750;display:block;margin:14px 0 7px}.els.q:before{content:"ELS 과징금 · 2026년 3분기 말"}.els.y:before{content:"ELS 과징금 · 2025년 말"}.impact.q:before{content:"제1118호 · 2026년 3분기 말"}.impact.y:before{content:"제1118호 · 2025년 말"}.read h2{margin:20px 0 12px}</style>
 <div class="read"><p class="small">읽기 전용 미리보기입니다. 질문을 눌러 설명을 펼치세요. 검색과 오답 저장은 자바스크립트를 지원하는 브라우저에서 사용할 수 있어요.</p>
 <div class="actions"><a href="#readIssues">최근 쟁점</a>　<a href="#readQuiz">기억 점검</a>　<a href="#readCases">상황별 기준</a></div>
 <h2 id="readIssues">최근 쟁점 ${I.length}개</h2>${[3,12,11,...I.map(x=>x.id).filter(n=>![3,12,11].includes(n))].map(id=>{
  const x=I[id-1]
  return card(x.st+' · '+x.topic+' · '+x.d,x.t,p('확인한 날',x.checked)+(x.notice?p('진행 상황',x.notice):'')+p('흔한 첫 판단',x.g)+p('결론',x.r)+p('판단이 갈린 지점',x.w)+p('실무에서 확인할 것',x.b)+p('관련 문단',x.p)+p('복습 문장',x.s)+p('정답',x.o?'맞아요':'틀려요')+refs(x))
 }).join('')}
 <h2>개정 논의 중인 기준</h2>${U.map(([t,s,m])=>card(s,t,p('진행 상황',m))).join('')}
 <h2 id="readQuiz">기억 점검 ${R.length}문장</h2>${R.map(x=>card(x.id+' · '+x.a,x.s,p(x.o?'맞아요':'틀려요',x.r)+p('한 걸음 더',x.x)+p('관련 문단',x.p)+refs(x))).join('')}
 <h2 id="readCases">상황별 기준 65개</h2>${C.map(x=>card(x.a+' · '+x.s.map(([n])=>n).join(' · '),x.t,p('핵심',x.m)+x.s.map(([n,r])=>p(e(n)+' '+e(T[n]),r)).join('')+'<h3>확인할 점</h3><ol>'+x.q.map(q=>'<li>'+e(q)+'</li>').join('')+'</ol>'+p('회사에서 찾을 자료',x.o)+(x.n?p('참고',x.n):''))).join('')}</div>`
}
