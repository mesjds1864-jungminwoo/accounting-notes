const topicName={els:'ELS 과징금',impact:'제1118호 도입 영향'}
const bankPanels=$all('.comparison')
function chooseBankTopic(){
 const topic=document.querySelector('[name=topic]:checked').value
 const period=$('bankPeriod').value
 for(const panel of bankPanels)panel.hidden=panel.dataset.topic!==topic||panel.dataset.period!==period
 $('jumpIssue').innerHTML=topic==='els'?related('issue/11','관련 쟁점 · 과징금 확정 전 인식 시점'):related('issue/10','관련 쟁점 · 종전 영업손익 조정 공시')
 $('announceBank').textContent=topicName[topic]+' · '+$('bankPeriod').selectedOptions[0].textContent
}
function jumpBanks(topic){
 $(topic).checked=true
 $('bankPeriod').value='q'
 chooseBankTopic()
 if(location.hash==='#banks')show('banks')
 else location.hash='banks'
}
function compareButton(topic){
 return `<div class="related"><button class="soft" data-banks="${topic}">5대 은행 공시 비교 · ${topicName[topic]}</button></div>`
}
$('bankPeriod').onchange=chooseBankTopic
$all('[name=topic]').forEach(el=>el.onchange=chooseBankTopic)
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-banks]')
 if(b)jumpBanks(b.dataset.banks)
})
$('copyBanks').onclick=()=>{
 const panel=bankPanels.find(p=>!p.hidden)
 const els=panel.dataset.topic==='els'
 const lines=['5대 은행 공시 비교 · '+$('announceBank').textContent,
  panel.querySelector('.bankTip').innerText.trim()]
 for(const row of panel.querySelectorAll('details')){
  const a=row.querySelector('.evidence a')
  lines.push('','['+row.dataset.bank+'은행]')
  if(els){
   const value=row.querySelector('.bal').textContent
   lines.push('관련 충당부채 '+(value==='미확인'?value:value+'억원')+' · '+row.querySelector('.range').textContent,row.querySelector('.levy').textContent.replace(/\s*과징금 /,' · 과징금 '))
  }else lines.push(row.querySelector('.impactLead').textContent)
  lines.push(row.querySelector('h3').textContent,...Array.from(row.querySelectorAll('.inside p'),p=>p.textContent),a.href)
 }
 if(els)lines.push('','5개 은행 확정 과징금 합계 '+panel.querySelector('.ledger strong').textContent+'억원','금융위 과징금 의결표 · '+panel.querySelector('a[href*="getFile"]').href)
 else lines.push('',panel.querySelectorAll('.bankTip p')[1].textContent)
 lines.push('',panel.querySelector('.coverage').textContent,'2027.01.01 확인 · 최신 정정 공시는 원문에서 확인하세요.')
 copy(lines.join('\n'),$('copyBanks'))
}
chooseBankTopic()
