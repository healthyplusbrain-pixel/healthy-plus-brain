#!/usr/bin/env python3
"""DEPLOY FINAL HEALTHY+BRAIN -> Vercel (Files API v13, datos RAW).
Formula verificada: files RAW bajo /dist/* + projectSettings{buildCommand:'exit 0',
outputDirectory:'dist'} + vercel.json en raiz (rewrites a Firebase para audio/APK).
"""
import json, os, re, sys, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.abspath(__file__))
TOK = open(os.path.join(ROOT, '.vtok'), 'rb').read().decode().strip()
TEAM = 'team_7GDdzq4nAO1zGFKvaDORvdoK'
DIST = os.path.join(ROOT, 'dist')
ALIAS = 'healthy-brain-seven.vercel.app'
FB = 'https://healthy-brain-id.web.app'
SKIP_PREFIXES = ('audio/',)
SKIP_EXACT = {'healthy-brain.dat'}
SKIP_EXT = ('.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp')

def api(path, method='GET', body=None, timeout=300):
    last = None
    for i in range(6):
        try:
            req = urllib.request.Request('https://api.vercel.com' + path, method=method,
                headers={'Authorization': 'Bearer ' + TOK, 'Content-Type': 'application/json'})
            data = json.dumps(body).encode() if body is not None else None
            if data is not None:
                req.data = data
            r = urllib.request.urlopen(req, timeout=timeout)
            return r.status, json.load(r)
        except urllib.error.HTTPError as e:
            try:
                return e.code, json.loads(e.read().decode() or '{}')
            except Exception:
                return e.code, e.read().decode()[:400]
        except Exception as e:
            last = str(e)
            time.sleep(3 + 3 * i)
    return 'ERR', last

def log(*a):
    print(*a, flush=True)

# vercel.json: binarios (QRs, audio, APK) desde Firebase; SPA fallback al final
QR_FILES = ['qr-breb.png', 'qr-pay-breb.png', 'qr-pay-bitcoin.png', 'qr-breve.png',
            'qr-bitcoin.png', 'qr-breve-square.jpg']
vercel_json = {
    'rewrites': [
        {'source': '/audio/:path*', 'destination': FB + '/audio/:path*'},
        {'source': '/healthy-brain.dat', 'destination': FB + '/healthy-brain.dat'},
    ] + [{'source': '/' + q, 'destination': FB + '/' + q} for q in QR_FILES] + [
        {'source': '/((?!.*\\..*).*)', 'destination': '/index.html'},
    ],
}

files, total = [], 0
for dp, _, ns in os.walk(DIST):
    for n in ns:
        p = os.path.join(dp, n)
        rel = os.path.relpath(p, DIST).replace(os.sep, '/')
        if rel in SKIP_EXACT or rel.startswith(SKIP_PREFIXES) or rel.endswith(SKIP_EXT):
            continue
        with open(p, 'r', encoding='utf-8', errors='replace') as f:
            data = f.read()
        total += len(data.encode('utf-8'))
        files.append({'file': '/dist/' + rel, 'data': data})
files.append({'file': '/vercel.json', 'data': json.dumps(vercel_json)})
files.sort(key=lambda f: (f['file'] != '/vercel.json', f['file']))
body = json.dumps({'name': 'healthy-brain', 'target': 'production', 'files': files,
                   'projectSettings': {'buildCommand': 'exit 0', 'outputDirectory': 'dist'}}).encode()
log(f'archivos: {len(files)} | body total: {len(body)/1e6:.1f} MB (limite 10MB)')
if len(body) > 9.8e6:
    log('PAYLOAD DEMASIADO GRANDE'); sys.exit(1)

s, d = api('/v13/deployments?teamId=' + TEAM, 'POST', json.loads(body))
if s not in (200, 201) or not isinstance(d, dict) or 'id' not in d:
    log('FAIL crear deployment:', s, d)
    sys.exit(1)
dep_id = d['id']
log('deployment:', dep_id, '| preview:', d.get('url'))

final = None
for i in range(90):
    time.sleep(10 if i else 4)
    s, d = api('/v13/deployments/' + dep_id + '?teamId=' + TEAM)
    if s != 200 or not isinstance(d, dict):
        log('  poll:', s, d)
        continue
    rs = d.get('readyState')
    log(f'  [{i}] estado: {rs}')
    final = d
    if rs == 'READY':
        break
    if rs in ('ERROR', 'CANCELED'):
        log('FALLO:', d.get('errorCode'), str(d.get('errorMessage'))[:300]); sys.exit(1)
if not final or final.get('readyState') != 'READY':
    log('TIMEOUT READY'); sys.exit(1)

s, d = api('/v9/deployments/' + dep_id + '/aliases?teamId=' + TEAM, 'PATCH',
           {'alias': ALIAS, 'removeExisting': True})
log('alias seven ->', s, str(d)[:200])
if s not in (200, 201):
    s2, d2 = api('/v8/deployments/' + dep_id + '/aliases?teamId=' + TEAM, 'POST',
                 {'alias': ALIAS, 'teamId': TEAM})
    log('alias fallback v8 ->', s2, str(d2)[:200])

# verificacion en vivo
time.sleep(8)
def check(name, url):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url,
                              headers={'Range': 'bytes=0-2047', 'User-Agent': 'hb-check'}), timeout=30)
        body_b = r.read(512)
        ct = r.headers.get('Content-Type', '')[:50]
        log(f'{name}: {r.status} {ct} -> {body_b[:60]}')
    except Exception as e:
        log(f'{name}: ERROR {str(e)[:120]}')
try:
    html = urllib.request.urlopen('https://' + ALIAS + '/', timeout=30).read().decode('utf-8', 'ignore')
    m = re.search(r'assets/index-[A-Za-z0-9_-]+\.js', html)
    log('LIVE bundle:', m.group(0) if m else '(SIN BUNDLE!)')
    log('title:', re.search(r'<title>(.*?)</title>', html).group(1) if re.search(r'<title>(.*?)</title>', html) else '?')
except Exception as e:
    log('root ERROR:', str(e)[:150])
check('audio(cancion1 ->firebase)', 'https://' + ALIAS + '/audio/cancion1.mp3')
check('apk(dat ->firebase)     ', 'https://' + ALIAS + '/healthy-brain.dat')
check('bundle js asset         ', 'https://' + ALIAS + '/assets/index-C958Ouzs.js')
log('DONE')
