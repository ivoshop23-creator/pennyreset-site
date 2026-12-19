import json
import os
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

root = 'https://pennyreset.pro/'
key = '497b380f6260425ea89c4ec0805a5f73'
before = os.environ['BEFORE']

def locations(data):
    return {n.text for n in ET.fromstring(data).findall('.//{*}loc')
            if n.text and n.text.startswith(root)}

changed = subprocess.check_output(
    ['git','diff','--no-renames','--name-only','-z',before,'HEAD']
).decode().split('\0')
urls = set()
for name in changed:
    if name.endswith('.html') and not name.startswith(('.', '_')):
        urls.add(root + urllib.parse.quote(name.removesuffix('index.html')))
    if name == 'sitemap.xml':
        old = subprocess.check_output(['git','show',before+':sitemap.xml'])
        urls.update(locations(old) ^ locations(Path(name).read_bytes()))
if not urls:
    raise SystemExit(0)

def published(url):
    path = urllib.parse.unquote(url[len(root):])
    local = Path(path + 'index.html' if not path or path.endswith('/') else path)
    try:
        with urllib.request.urlopen(url,timeout=15) as res:
            return local.is_file() and res.read().strip() == local.read_bytes().strip()
    except urllib.error.HTTPError as err:
        return err.code in (404,410) and not local.exists()
    except urllib.error.URLError:
        return False

pending = urls | {root + key + '.txt'}
for _ in range(25):
    pending = {url for url in pending if not published(url)}
    if not pending:
        break
    time.sleep(20)
if pending:
    raise SystemExit('Published files differ from this commit. Check Pages deployment.')
payload = dict(host='pennyreset.pro',key=key,keyLocation=root+key+'.txt',urlList=sorted(urls))
req = urllib.request.Request('https://api.indexnow.org/indexnow',
    data=json.dumps(payload).encode(), headers={'Content-Type':'application/json; charset=utf-8'})
with urllib.request.urlopen(req,timeout=30) as response:
    print('IndexNow HTTP',response.status,sorted(urls))
    if response.status not in (200,202):
        raise SystemExit(1)
