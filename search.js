'use strict'
const $=id=>document.getElementById(id),T=Object.fromEntries(S)
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const nameOf=n=>/^\d/.test(n)?'제'+n+'호':n.replace(/^해석 (\d+)/,'해석서 제$1호')
const title=n=>n==='1008'?T[n]+' (제1118호 적용 시 재무제표의 작성기준)':T[n]
const contains=(x,n)=>x.s.some(s=>s[0]===n)
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·,.:()'"‘’~\-?!]/g,'')
const extras={
 '대출이 연체':'대출연체 연체대출 원리금미납 대출금연체 이자연체 30일연체 90일연체',
 '희망퇴직':'희퇴 명퇴 희망퇴직금 명예퇴직금 특별퇴직 위로금',
 '대손충당금':'손실충당금 대손충당금 대출충당금 충당금설정',
 '만기 연장':'만기연장 금리인하 대출조건변경 대출만기연장',
 '퇴직연금':'퇴직금 퇴직급여충당부채 퇴직급여충당금 퇴직급여부채',
 '사무실이나':'지점임차 사무실임대차 임차계약',
 '2027년부터':'2026결산 2027년변경 2027년결산 2027년1분기',
 '회계처리를':'재무제표의작성기준'
}
const index=C.map(x=>({
 t:normalize(x.t),k:normalize([x.k,x.a,...x.s.map(([n])=>title(n)),...Object.keys(extras).filter(t=>x.t.startsWith(t)).map(k=>extras[k])].join('|')),
 m:normalize([x.m,...x.q,x.o,x.n].join('|'))
}))
const STOP=/^(어떻게|처리|처리해|회계처리|회계|기준|기준서|때|경우|할때|하는|방법|관련|있어|있을때|했을때|해야|하나요|알려줘|알려주세요|뭐야|무엇|k|ifrs|kifrs|호|수|것|좀|를|을|문단|제|찾기|찾아줘|검색|대해|됐어요|했어요|합니다)$/
const TAIL=/(됐을때|했을때|있을때|할때|됐어요|되었어요|되었습니다|됐습니다|했습니다|했어요|해야해요|하나요|인가요|있어요|이에요|예요|입니다|됐다|했다|됐|했|에서|으로|에게|까지|부터|이나|하고|은|는|이|가|을|를|의|에|로|와|과|도)$/
function parse(raw){
 const ids=[],pars=[]
 let rest=raw.normalize('NFKC').toLowerCase().replace(/k\s*[-‐‑–]?\s*ifrs/gi,' ')
 rest=rest.replace(/(?:ifrs|ias)\s*(\d{1,2})(?!\d)/g,(all,v)=>' '+(Number(v)+(all.startsWith('ias')?1000:1100))+' ')
 rest=rest.replace(/(?:기업회계기준서|기준서|해석서|해석)?\s*제?\s*([12]\d{3})(?!\d)\s*(호)?/g,(all,num,suffix,off,str)=>{
   if((off&&/\d/.test(str[off-1]))||(!suffix&&/^20\d\d$/.test(num)&&!all.includes('제')))return all
   ids.push(num.startsWith('2')?'해석 '+num:num);return ' '
 })
 rest=rest.replace(/(?:문단\s*)?((?:한|ag|[bc])\d+(?:\.\d+)*[a-z]?|\d+(?:\.\d+)+[a-z]?)|문단\s*(\d+[a-z]?)/g,(all,p,q,i,s)=>{if(s[i+all.length]==='%')return all;pars.push(p||q);return ' '})
 if(!ids.length&&['개념체계','감독규정','은행업감독규정'].includes(normalize(rest))){ids.push(rest.includes('감독')?'감독규정':'개념체계');rest=''}
 const groups=rest.split(/[\s,?!]+/).map(normalize).filter(w=>w&&!STOP.test(w)).map(w=>{
   const b=w.replace(TAIL,'')
   return b.length>1&&b!==w?[w,b]:[w]
 })
 return {ids,pars,groups}
}
function score(x,w){
 const v=index[C.indexOf(x)]
 return v.t.includes(w)?7:v.k.includes(w)?5:v.m.includes(w)?1:0
}
function matchesParagraph(x,p,ids){
 return x.s.some(([n,r])=>(!ids.length||ids.includes(n))&&
 (r.toLowerCase().match(/(?:한|ag|[bc])?\d+(?:\.\d+)*[a-z]?/g)||[]).includes(p))
}

