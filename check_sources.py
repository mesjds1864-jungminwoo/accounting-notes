import truststore
truststore.inject_into_ssl()
from scan import doc, NH, DART
import concurrent.futures
def check(pair):
    name,url=pair
    try:
        p=doc(url)
        print('RESULT',name,p.title and p.title.get_text(strip=True)[:50],len(p.select('a.downBtn')),len(p.select('tbody tr')),flush=True)
    except Exception as e:
        print('RESULT',name,type(e).__name__,str(e)[-120:],flush=True)
with concurrent.futures.ThreadPoolExecutor(3) as pool:
    list(pool.map(check,[
        ('NH',NH+'/goSubPage.do?srchGb=KO_NHIR_02'),
        ('DART',DART+'/dsac001/mainG.do?selectDate=2026.11.16&currentPage=1'),
        ('IFRS','https://www.ifrs.org/news-and-events/updates/ifric/2026/ifric-update-november-2026/'),
    ]))
check(('DART-report',DART+'/dsaf001/main.do?rcpNo=20261116001281'))
check(('NH-audit',NH+'/goSubPage.do?srchGb=KO_NHIR_07'))
