import unittest
from unittest.mock import patch
import review as r
from bs4 import BeautifulSoup

class ReviewTests(unittest.TestCase):
    def test_status(self):
        title='<h3>Management-defined Performance Measures—Gross Profit Measures (IFRS 18)—Agenda Paper 3</h3><p>Bank</p>'
        rows=list(r.ifric(BeautifulSoup('<h2>Tentative agenda decisions</h2>'+title+'<h2>Agenda decisions for IASB consideration</h2>'+title+'<h2>Addendum to IFRIC Update—Committee’s agenda decisions</h2>'+title,'html.parser')))
        self.assertEqual([(row[1],row[2]) for row in rows],[('잠정 결정',3),('안건결정',3)])
    def test_invalid(self):
        self.assertFalse(r.safe('손실은 500억원으로 결정했습니다.','과징금 52억원'))
        self.assertFalse(r.safe('이전의 이전의 이전의 이전의 확인입니다.',''))
        self.assertFalse(r.safe('이익을 <script>로 분류해요',''))
        evidence='The entity presented a subtotal in the report.'
        a={'question':'어떤 중간합계를 공시했나요?','answer':'보고서에 중간합계를 표시했습니다.','evidence':evidence}
        with patch.object(r,'ask',return_value=a):
            with self.assertRaises(ValueError):r.assess('공시','안건결정','Other matter.')
            with self.assertRaises(ValueError):r.assess('공시','잠정 결정',evidence)
        with patch.object(r,'ask',side_effect=[a,dict(supported='NO')]):
            with self.assertRaises(ValueError):r.assess('공시','안건결정',evidence)
        with patch.object(r,'ask',side_effect=[a,dict(supported='YES',change='SAME')]):
            self.assertEqual(r.assess('공시','안건결정',evidence)[1],a['answer'])
    def test_company(self):
        page=BeautifulSoup("""<table><tbody><tr><td><a href="javascript:openCorpInfoNew('00908757')">농협은행</a></td><td><a href="/dsaf001/main.do?rcpNo=20260331003539">연결감사보고서 (2025.12)</a></td></tr></tbody></table>[1/1]""",'html.parser')
        with patch.object(r.scan,'doc',return_value=page):
            self.assertEqual(r.scan.company('농협은행')[0]['date'],'2026-03-31')
            with self.assertRaises(ValueError):r.scan.company('국민은행')

if __name__=='__main__':unittest.main()
