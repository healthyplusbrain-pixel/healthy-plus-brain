#!/usr/bin/env python3
"""Deploy HEALTHY+BRAIN (dist/) a Vercel canónico via Files API (v16).
Uso: python deploy_vercel.py
"""
import json, os, sys, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.abspath(__file__))
TOK = open(os.path.join(ROOT, '.vtok'), 'rb').read().decode().strip()
TEAM = 'team_7GDdzq4nAO1zGFKvaDORvdoK'
PRJ = 'prj_IziUinuxIzMtKWPzbdQ1Z7ubvQQk'
DIST = os.path.join(ROOT, 'dist')
ALIAS = 'healthy-brain-seven.vercel.app'

def api(path, method='GET', body=None, headers=None, raw_body=None, retry=5):
    last = None
    for i in range(retry):
        try:
            req = urllib.request.Request('https://api.vercel.com' + path, method=method,
                headers={ 'Authorization': 'Bearer ' + TOK,
                          'Content-Type': 'application/json' })
            for k, v in (headers or {}).items():
                req.add_header(k, v)
            data = raw_body if raw_body is not None else (json.dumps(body).encode() if body is not None else None)
            if data is not None:
                req.data = data
            r = urllib.request.urlopen(req, timeout=60)
            ct = r.headers.get('content-type', '')
            b = r.read()
            if 'json' in ct:
                return r.status, json.loads(b.decode()), dict(r.headers)
            return r.status, b, dict(r.headers)
        except urllib.error.HTTPError as e:
            try:
                return e.code, json.loads(e.read().decode() or '{}')
            except Exception:
                return e.code, e.read().decode()[:500]
        except Exception as e:
            last = str(e)
            time.sleep(3 + 3 * i)
    return 'ERR', last

def log(*a):
    print(*a, flush=True)

# 1) files de dist
files = []
total = 0
for dirpath, dirs, names in os.walk(DIST):
    for n in names:
        p = os.path.join(dirpath, n)
        rel = os.path.relpath(p, DIST).replace('\\', '/')
        sz = os.path.getsize(p)
        total += sz
        files.append({'path': '/' + rel, 'size': sz, '_abs': p})
files.sort(key=lambda f: f['path'])
log(f'dist: {len(files)} archivos, {total/1e6:.1f} MB')

# 2) crear deployment (production, sin build: subimos artefacto final)
body = {
    'name': 'healthy-brain',
    'target': 'production',
    'projectSettings': {
        'buildCommand': None,
        'outputDirectory': None,
        'installCommand': None,
        'framework': None,
    },
    'files': [{'path': f['path'], 'size': f['size']} for f in files],
}
s, d, _ = (lambda r: (r[0], r[1] if isinstance(r[1], dict) else r[1], r[2] if len(r) > 2 else {}))(
    api('/v13/deployments?teamId=' + TEAM, 'POST', body))
if s not in (200, 201, 202):
    log('FAIL crear deployment:', s, d); sys.exit(1)
dep = d if isinstance(d, dict) else json.loads(d)
dep_id = dep.get('id') or (dep.get('deployment') or {}).get('id')
upload_url = dep.get('uploadUrl') or (dep.get('deployment') or {}).get('uploadUrl')
log('deployment:', dep_id, '| ready:', dep.get('readyState'), '| uploadUrl:', upload_url)
if not dep_id or not upload_url:
    log('respuesta completa:', json.dumps(dep, indent=2)[:1500]); sys.exit(1)

# 3) upload de cada archivo
ok = 0
t0 = time.time()
for i, f in enumerate(files):
    with open(f['_abs'], 'rb') as fh:
        data = fh.read()
    url = upload_url + f['path']
    s2, r2 = api(url, 'POST', raw_body=data, headers={'Content-Type': 'application/octet-stream'}, retry=4)
    if s2 not in (200, 201, 202):
        log('FAIL upload', f['path'], s2, r2)
        sys.exit(1)
    ok += 1
    if ok % 10 == 0:
        log(f'  {ok}/{len(files)} subidos ({(time.time()-t0):.0f}s)')
log(f'upload: {ok}/{len(files)} OK ({(time.time()-t0):.0f}s)')

# 4) esperar READY (la espera finaliza el deployment y arma el alias production)
for i in range(60):
    time.sleep(10 if i else 5)
    s3, d3 = api('/v13/deployments/' + dep_id + '?teamId=' + TEAM)
    if s3 != 200:
        log('poll:', s3, d3); continue
    d3 = d3 if isinstance(d3, dict) else json.loads(d3)
    rs = d3.get('readyState')
    log('  estado:', rs)
    if rs == 'READY':
        break
    if rs in ('ERROR', 'CANCELED'):
        log('DEPLOYMENT FALLO:', json.dumps(d3)[:1200]); sys.exit(1)
else:
    log('TIMEOUT esperando READY'); sys.exit(1)

# 5) confirmar/forzar el alias de producción (PATCH v9 aliases, removeExisting)
s4, d4 = api('/v9/deployments/' + dep_id + '/aliases?teamId=' + TEAM, 'PATCH',
             body={'alias': ALIAS, 'removeExisting': True})
log('alias ->', s4, str(d4)[:300])
if s4 not in (200, 201):
    s5, d5 = api('/v8/deployments/' + dep_id + '/aliases?teamId=' + TEAM, 'POST',
                 body={'alias': ALIAS, 'teamId': TEAM})
    log('alias fallback v8 ->', s5, str(d5)[:300])

# 6) verificación en vivo
time.sleep(8)
req = urllib.request.Request('https://' + ALIAS + '/')
try:
    html = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'ignore')
    import re
    m = re.search(r'assets/index-[A-Za-z0-9_-]+\.js', html)
    log('LIVE bundle:', m.group(0) if m else '(no encontre)')
except Exception as e:
    log('verif error:', e)
log('DONE')
