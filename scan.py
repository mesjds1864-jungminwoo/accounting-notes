"""Collect public references only. Never infer an accounting conclusion from a heading."""
import calendar, datetime as dt, json, re, time
from pathlib import Path
from urllib.parse import quote, urlencode
import sys
if __name__=='__main__' and '--system-trust' in sys.argv:
    import truststore
    truststore.inject_into_ssl()
import requests
from bs4 import BeautifulSoup
CIKS = {'국민은행':'00386937','신한은행':'00149293','하나은행':'00158909','우리은행':'00254045','농협은행':'00908757'}

today = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).date()
day = today.isoformat()
file = Path('bulletin.json')
MONTH = {name.lower(): n for n, name in enumerate(calendar.month_name) if n}
IFRS = 'https://www.ifrs.org'
DART = 'https://dart.fss.or.kr'
KASB = 'https://www.kasb.or.kr'
NH = 'https://www.nhbank.com'
FSC = 'https://www.fsc.go.kr'
BANKS = ['국민은행','신한은행','하나은행','우리은행','농협은행']
PROJECT = {'mpm':'management-defined-performance-measures-gross-profit-measures-ifrs-18','fvoci':'sale-equity-investments-measured-fair-value-income'}
sessions={}
def doc(url):
    origin=url.split('/')[2]
    if origin not in sessions:sessions[origin]=requests.Session()
    tries=4 if origin=='dart.fss.or.kr' else 2
    for attempt in range(tries):
        try:
            res=sessions[origin].get(url,timeout=(7,14),allow_redirects=False)
            if res.status_code!=200: raise ValueError('HTTP '+str(res.status_code))
            return BeautifulSoup(res.content.decode('utf8'),'html.parser')
        except (ValueError, requests.RequestException):
            if attempt+1>=tries: raise
            sessions[origin].close()
            sessions[origin]=requests.Session()
            time.sleep(3**(attempt+1))

def add(rows,title,url,date=''):
    title=' '.join(title.split())[:176]
    if not title: raise ValueError('empty title')
    rows.append(dict(title=title,url=url,date=date))

def updates(kind):
    page=doc(IFRS+'/news-and-events/updates/'+kind+'/')
    months={}
    for a in page.select('a[href]'):
        match=re.search('/updates/'+kind+r'/(\d{4})/'+kind+r'-update-([a-z]+)-\1(?:\.html|/)',a['href'])
        if not match or match[2] not in MONTH:continue
        y,m=match[1],match[2]
        date=f'{y}-{MONTH[m]:02}'
        if date<=day: months[date]=IFRS+f'/news-and-events/updates/{kind}/{y}/{kind}-update-{m}-{y}/'
    if not months or max(months) < '2026-11':raise ValueError('missing index')
    rows=[]
    for date in sorted(months,reverse=True)[:2]:
        url=months[date]
        add(rows,kind.upper()+' Update',url,date)
        if kind=='ifric' and date==max(months):
            seen=set()
            for h in doc(url).select('h3'):
                title=re.split(r'\s*[\u2014–-]\s*Agenda Paper',h.get_text(' ',strip=True))[0]
                if not re.search(r'\b(IFRS|IAS|IFRIC)\s*\d+',title) or title in seen:continue
                seen.add(title)
                add(rows,re.sub(r'\s+\((IFRS|IAS|IFRIC)\s+(\d+)[^)]*\)',r' (\1 \2)',title),url,date)
            if not seen:raise ValueError('missing agenda')
    return rows

def project(key):
    url=IFRS+'/projects/work-plan/'+PROJECT[key]+'/'
    page=doc(url)
    name='은행 MPM' if key=='mpm' else 'FVOCI 지분상품 처분'
    text=' '.join(page.stripped_strings)
    if not page.title or ('Gross Profit' if key=='mpm' else 'Sale of Equity') not in page.title.text:raise ValueError('project')
    # An official publication link is a signal for review, never a verdict.
    published=any('agenda-decision' in a['href'] and 'tentative' not in a['href'] and '.pdf' in a['href'] and ('gross-profit' if key=='mpm' else 'sale-of-equity') in a['href'] for a in page.select('a[href]'))
    state='최종 문서 링크 확인 필요' if published else '잠정 결정 후속 검토' if 'Tentative Agenda Decision Feedback' in text else '진행 상황 원문 확인'
    rows=[]
    add(rows,name+' · '+state,url)
    return rows

def domestic():
    rows=[]
    for a in doc(KASB+'/').select('a[onclick]'):
        m=re.search(r"(news|notice)_detail\('(\d+)'\)",a['onclick'])
        if not m:continue
        title=a.select_one('.main_board_tit').get_text(' ',strip=True)
        if not re.search('IFRS|회계기준|회계처리|질의회신|제정|개정|해석위원회',title,re.I):continue
        num='020' if m[1]=='news' else '010'
        add(rows,title,KASB+'/front/board/comm'+num+'View.do?seq='+m[2]+'&siteCd=002000000000000')
    return rows

def regulator():
    rows=[]
    for i in range(1,4):
        links=doc(FSC+'/no010101?curPage='+str(i)).select('a[href^="/no010101/"]')
        if not links:raise ValueError('press page')
        for a in links:
            m=re.match(r'/no010101/\d+',a['href'])
            title=a.get_text(' ',strip=True)
            if m and re.search(r'회계|감리|IFRS|충당|ELS|재무제표|공시제도|과징금',title,re.I):add(rows,title,FSC+m[0])
    return rows

def nh():
    rows=[]
    for suffix in ['02','07']:
        p=doc(NH+'/goSubPage.do?srchGb=KO_NHIR_'+suffix)
        count=0
        for a in p.select('a[onclick]'):
            m=re.search(r"fn_goDownfile\('(/upload/dscls/\d+/[^']+\.pdf)'",a['onclick'],re.I)
            if not m or not re.search('202[5-9]|203[0-9]',m[1]):continue
            name=m[1].split('/')[-1]
            if suffix=='07' and '연결' not in name:continue
            add(rows,'농협은행 · '+name[:-4],NH+quote(m[1]))
            count+=1
            if count>=5:break
        if not count:raise ValueError('NH '+suffix)
    return rows

def daily(last):
    rows=[]
    start=today-dt.timedelta(days=8)
    if last:start=min(start,dt.date.fromisoformat(last))
    if (today-start).days>31:start=today-dt.timedelta(days=31)
    days=0
    while start<=today:
        stamp=start.strftime('%Y.%m.%d')
        start+=dt.timedelta(days=1)
        page=1
        while True:
            time.sleep(.85)
            p=doc(DART+'/dsac001/mainG.do?selectDate='+stamp+'&currentPage='+str(page))
            info=p.select_one('.pageInfo')
            if not info:
                if '최근공시' in p.get_text() and re.search(r'없습니다|없음|없으며',p.get_text()):break
                raise ValueError('DART date '+stamp)
            lastpage=re.search(r'/\s*(\d+)',info.text)
            if not lastpage:raise ValueError('pagination')
            days+=1
            for row in p.select('tbody tr'):
                a=row.select('a')
                if len(a)<2:continue
                bank=a[0].get_text(strip=True)
                if bank not in BANKS:continue
                name=''.join(a[1].text.split())
                receipt=re.search(r'rcpNo=(\d{14})',a[1].get('href',''))
                if receipt and re.search('사업보고서|반기보고서|분기보고서|감사보고서',name):
                    add(rows,bank+' · '+name,DART+'/dsaf001/main.do?rcpNo='+receipt[1],stamp.replace('.','-'))
            if page>=int(lastpage[1]):break
            if page>=50:raise ValueError('pagination limit')
            page+=1
    if not days:raise ValueError('no DART pages')
    return rows

def company(bank,end=today):
    # One targeted query per unlisted bank. A year of overlap also finds amendments.
    params=dict(currentPage=1,textCrpCik=CIKS[bank],textCrpNm=bank,option='corp',
        startDate=(end-dt.timedelta(days=364)).strftime('%Y%m%d'),endDate=end.strftime('%Y%m%d'),
        publicType=['A001','A002','A003','F001','F002'],pageCount=100)
    url=DART+'/dsab007/detailSearch.ax?'+urlencode(params,doseq=True)
    p=doc(url)
    rows=[]
    for row in p.select('tbody tr'):
        a=row.select('a')
        if len(a)<2 or a[0].get_text(strip=True)!=bank or CIKS[bank] not in a[0].get('href',''):continue
        name=''.join(a[1].text.split())
        receipt=re.fullmatch(r'/dsaf001/main.do\?rcpNo=(\d{14})',a[1].get('href',''))
        if receipt and re.search('사업보고서|반기보고서|분기보고서|감사보고서',name):
            date=dt.datetime.strptime(receipt[1][:8],'%Y%m%d').date().isoformat()
            add(rows,bank+' · '+name,DART+receipt[0],date)
    if not rows or not re.search(r'\[1\s*/\s*1\]',p.get_text()):raise ValueError('DART '+bank)
    return rows

def filings(last):
    rows=[]
    for bank in BANKS:
        try:rows+=company(bank)
        except (ValueError,requests.RequestException):
            # Do not lose other companies when an individual listing fails.
            print('::warning::DART daily fallback',bank)
            rows+=daily(last)
            break
        time.sleep(2)
    return sorted(rows,key=lambda r:r['date'],reverse=True)

def merge(old,items,category):
    if not items and category not in ('dart','fsc'):raise ValueError('empty')
    merged={}
    for t in items+old.get('items',[]):
        key=(t['url'],t['title'] if category=='ifric' else '')
        if key not in merged:merged[key]=t
    return dict(checked=day,items=list(merged.values())[:{'dart':50,'ifric':30,'nh':12}.get(category,10)])

def main():
    data=json.loads(file.read_text(encoding='utf8')) if file.exists() else {'sources':{}}
    sources=data['sources']
    tasks={'ifric':lambda:updates('ifric'),'iasb':lambda:updates('iasb'),'mpm':lambda:project('mpm'),'fvoci':lambda:project('fvoci'),'kasb':domestic,'fsc':regulator,'nh':nh,'dart':lambda:filings(sources.get('dart',{}).get('checked'))}
    if '--retry' in sys.argv:
        if not data.get('failed'):return
        if data.get('attempt')==day:tasks={k:tasks[k] for k in data['failed']}
    data.update(attempt=day,failed=[],alternatives={})
    if 'dart' in tasks:tasks['nh']=tasks.pop('nh') if 'nh' in tasks else nh
    for key,fn in tasks.items():
        try:
            items=fn()
            old=sources.get(key,{})
            sources[key]=merge(old,items,key)
            print(key,len(items),'found',sum(x not in old.get('items',[]) for x in items),'new',flush=True)
        except Exception as e:
            print('::warning::'+key+' '+type(e).__name__+' '+str(e)[-210:],flush=True)
            data['failed'].append(key)
    if 'nh' in data['failed']:
        if 'dart' not in data['failed'] and sources.get('dart',{}).get('checked')==day:
            audits=[row for row in sources['dart']['items'] if row['title'].startswith('농협은행 · ') and '감사보고서' in row['title']]
            if audits:
                data['alternatives']['nh']=dict(checked=day,items=audits)
                print('NH: DART audit fallback',len(audits),audits[0]['date'])
    if len(data['failed'])==len(tasks):raise SystemExit('All sources unavailable')
    file.write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode('utf8'))
if __name__=='__main__':main()
