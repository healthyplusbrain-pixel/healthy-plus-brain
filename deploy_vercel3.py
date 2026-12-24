#!/usr/bin/env python3
"""Deploy HEALTHY+BRAIN a Vercel (inline Files API v13).
Estrategia: dist MENOS audio/ y healthy-brain.dat (servidos desde
healthy-brain-id.web.app via rewrites de Vercel) => payload < 10MB.
"""
import base64, json, os, re, sys, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.abspath(__file__))
TOK = open(os.path.join(ROOT, '.vtok'), 'rb').read().decode().strip()
TEAM = 'team_7GDdzq4nAO1zGFKvaDORvdoK'
DIST = os.path.join(ROOT, 'dist')
ALIAS = 'healthy-brain-seven.vercel.app'
FB = 'https://healthy-brain-id.web.app'

def api(path, method='GET', body=None, timeout=300):
    last = None
    for i in range(5):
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

# vercel.json: rewrites de audio/APK al dominio Firebase (ya en vivo ahi)
vercel_json = {
    'headers': [],
    'rewrites': [
        {'source': '/audio/:path*', 'destination': FB + '/audio/:path*'},
        {'source': '/healthy-brain.dat', 'destination': FB + '/healthy-brain.dat'},
    ],
}

files = []
total = 0
for dp, _, ns in os.walk(DIST):
    rel0 = os.path.relpath(dp, DIST)
    if rel0 in ('audio',) or os.sep + 'audio' in dp:
        continue
    for n in ns:
        p = os.path.join(dp, n)
        rel = os.path.relpath(p, DIST).replace(os.sep, '/')
        if rel.startswith('audio/') or rel == 'healthy-brain.dat':
            continue
        with open(p, 'rb') as f:
            data = f.read()
        total += len(data)
        files.append({'file': '/' + rel, 'data': base64.b64encode(data).decode()})
files.append({'file': '/vercel.json',
              'data': base64.b64encode(json.dumps(vercel_json).encode()).decode()})
files.sort(key=lambda f: f['file'])
body_b64_estimate = sum(len(f['data']) for f in files)
log(f'archivos: {len(files)} | raw: {total/1e6:.1f} MB | base64 aprox: {body_b64_estimate/1e6:.1f} MB (limite request ~10MB)')

s, d = api('/v13/deployments?teamId=' + TEAM, 'POST', {
    'name': 'healthy-brain',
    'target': 'production',
    'files': files,
    'projectSettings': {'buildCommand': None, 'outputDirectory': None,
                        'installCommand': None, 'framework': None},
})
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
        log('FALLO build/deploy:', json.dumps(d)[:1200])
        sys.exit(1)
if not final or final.get('readyState') != 'READY':
    log('TIMEOUT READY')
    sys.exit(1)

s, d = api('/v9/deployments/' + dep_id + '/aliases?teamId=' + TEAM, 'PATCH',
           {'alias': ALIAS, 'removeExisting': True})
log('alias seven ->', s, str(d)[:200])
if s not in (200, 201):
    s2, d2 = api('/v8/deployments/' + dep_id + '/aliases?teamId=' + TEAM, 'POST',
                 {'alias': ALIAS, 'teamId': TEAM})
    log('alias fallback v8 ->', s2, str(d2)[:200])

# verificar vivo (root, bundle, audio via rewrite, .dat via rewrite)
time.sleep(8)
def http_ok(url):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers={'Range': 'bytes=0-1023'}), timeout=30)
        return r.status, r.headers.get('Content-Type', '')[:40], r.headers.get('Content-Length', r.headers.get('Content-Range', '') or '')
    except Exception as e:
        return 'ERR', str(e)[:100], ''
html = urllib.request.urlopen('https://' + ALIAS + '/', timeout=30).read().decode('utf-8', 'ignore')
m = re.search(r'assets/index-[A-Za-z0-9_-]+\.js', html)
log('LIVE bundle:', m.group(0) if m else '(SIN BUNDLE!)')
print('audio rewrite ->', http_ok('https://' + ALIAS + '/audio/cancion1.mp3'))
print('dat rewrite   ->', http_ok('https://' + ALIAS + '/healthy-brain.dat'))
print('DONE')
