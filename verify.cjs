const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
module.exports=({I,R,C,S})=>{
 assert(I.length>=18&&R.length>=26&&C.length>=65&&S.length>=46)
 for(const group of [I,R]){
  assert(Math.abs(group.reduce((n,x)=>n+(x.o?1:-1),0))<=1,'정답 분포를 확인하세요')
  assert.equal(new Set(group.map(x=>x.s)).size,group.length)
  for(const [i,x] of group.entries()){
   assert.equal(x.id,i+1)
   assert(!/항상|언제나|반드시|자동으로|만으로|할 수 있다\.$/.test(x.s),x.s)
  }
 }
 for(const x of I){
  assert(/^\d{4}-\d\d-\d\d$/.test(x.checked))
  assert(Number.isInteger(x.revision)&&x.revision>0)
 }
 const {banks}=require('./banks.cjs')
 assert.equal(banks.length,5)
 assert.equal(banks.reduce((s,x)=>s+Math.round(x.fine*100),0),344060)
 for(const n of ['app.js','bank-ui.js','quiz.js','search.js','study.js'])new vm.Script(fs.readFileSync(n,'utf8'),{filename:n})
 const m={}
 vm.runInNewContext(fs.readFileSync('study.js','utf8'),m)
 let progress=m.recordAttempt(null,false,'2027-01-01')
 for(const [day,next] of [['2027-01-01','2027-01-02'],['2027-01-02','2027-01-05'],['2027-01-05','2027-01-19'],['2027-01-19','2027-03-19']]){
  progress=m.recordAttempt(progress,true,day)
  assert.equal(progress.due,next)
 }
 assert.equal(m.nextDay('2027-12-31',3),'2028-02-29')
 const plan=m.planDay(['r1','r2','r3','r4','r5','r6'],{r4:progress},'2027-03-19')
 assert.equal(plan.deck.length,5);assert.equal(plan.deck[0],'r4')
 const old=m.editionFor(I.slice(0,-1))
 old.versions[1].revision=0
 const newer=m.editionFor(I,old.versions)
 assert.equal(newer.changes[1],'결론 변경')
 assert.equal(newer.changes[I.length],'새로 추가')
 assert.match(m.watchNotice({st:'잠정 결정',deadline:'2027-02-02'},'2027-02-03'),/최종 결정 확인 필요/)
}
