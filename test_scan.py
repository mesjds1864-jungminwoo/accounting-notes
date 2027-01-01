import datetime as dt
import unittest
from unittest.mock import patch
from bs4 import BeautifulSoup
import scan

class Checks(unittest.TestCase):
    def test_disclosures(self):
        sample=BeautifulSoup("""<div class="pageInfo">[1/1]</div><table><tbody>
        <tr><td><a>우리은행</a></td><td><a href="/dsaf001/main.do?rcpNo=20261116001281">[기재정정] 분기보고서(2026.09)</a></td></tr>
        <tr><td><a>우리금융지주</a></td><td><a href="/dsaf001/main.do?rcpNo=20261116001282">분기보고서(2026.09)</a></td></tr>
        <tr><td><a>하나은행</a></td><td><a href="/dsaf001/main.do?rcpNo=20261116001283">투자설명서</a></td></tr>
        </tbody></table>""",'html.parser')
        with patch.object(scan,'doc',return_value=sample),patch.object(scan.time,'sleep'):
            rows=scan.filings(None)
        newest=scan.merge({},rows,'dart')
        self.assertEqual(len(newest['items']),1)
        self.assertIn('기재정정',newest['items'][0]['title'])
        self.assertEqual(scan.merge(newest,[],'dart'),newest)
    def test_missing_index(self):
        with patch.object(scan,'doc',return_value=BeautifulSoup('<p>failed</p>','html.parser')):
            with self.assertRaises(ValueError):scan.updates('ifric')
    def test_same_link_new_agenda(self):
        a,b=[dict(url='https://www.ifrs.org/',title=s,date='2026-11') for s in ('first','second')]
        self.assertEqual(scan.merge({'items':[a]},[b,a],'ifric')['items'],[b,a])

if __name__=='__main__':unittest.main()
