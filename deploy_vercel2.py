#!/usr/bin/env python3
"""Deploy HEALTHY+BRAIN (dist/ completo) a Vercel via Files API v13.
Crea un deployment production inline (base64), espera READY, asigna el alias
healthy-brain-seven.vercel.app y verifica en vivo.
"""
import base64, json, os, re, sys, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.abspath(__file__))
TOK = open(os.path.join(ROOT, '.vtok'), 'rb').read().decode().strip()
TEAM = 'team_7GDdzq4nAO1zGFKvaDORvdoK'
DIST = os.path.join(ROOT, 'dist')
ALIAS = 'healthy-brain-seven.vercel.app'

def api(path, method='GET', body=None, retry=5):
    last = None
    for i in range(retry):
        try:
            req = urllib.request.Request('https://api.vercel.com' + path, method=method,
                headers={'Authorization': 'Bearer ' + TOK, 'Content-Type': 'application/json'})
            data = json.dumps(body).encode() if body is not None else None
            if data is not None:
                req.data = data
            r = urllib.request.urlopen(req, timeout=300)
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

# 1) leer dist
files, total = [], 0
for dp, _, ns in os.walk(DIST):
    for n in ns:
        p = os.path.join(dp, n)
        rel = os.path.relpath(p, DIST).replace(os.sep, '/')
        with open(p, 'rb') as f:
            data = f.read()
        total += len(data)
        files.append({'file': '/' + rel, 'data': base64.b64encode(data).decode()})
files.sort(key=lambda f: f['file'])
log(f'dist: {len(files)} archivos, {total/1e6:.1f} MB (inline base64)')

# 2) crear deployment production (inline files)
s, d = api('/v13/deployments?teamId=' + TEAM, 'POST', {
    'name': 'healthy-brain',
    'target': 'production',
    'files': files,
    'projectSettings': {'buildCommand': None, 'outputDirectory': None,
                        'installCommand': None, 'framework': None},
})
if s not in (200, 201) or not isinstance(d, dict):
    log('FAIL crear deployment:', s, d); sys.exit(1)
dep_id = d['id']
log('deployment:', dep_id, '| estado:', d.get('readyState'), '| preview:', d.get('url'))
if d.get('buildSkipped') is False and d.get('buildingAt'):
    log('aviso: Vercel intentó build (projectSettings activos)')

# 3) esperar READY
final = None
for i in range(90):
    time.sleep(10 if i else 4)
    s, d = api('/v13/deployments/' + dep_id + '?teamId=' + TEAM)
    if s != 200 or not isinstance(d, dict):
        log('  poll:', s, d); continue
    rs = d.get('readyState')
    log(f'  [{i}] estado: {rs}')
    final = d
    if rs == 'READY':
        break
    if rs in ('ERROR', 'CANCELED'):
        log('DEPLOYMENT FALLO:', json.dumps(d)[:1500]); sys.exit(1)
if not final or final.get('readyState') != 'READY':
    log('TIMEOUT esperando READY; último:', json.dumps(final)[:500] if final else 'sin datos'); sys.exit(1)

# 4) alias production
s, d = api('/v9/deployments/' + dep_id + '/aliases?teamId=' + TEAM, 'PATCH',
           {'alias': ALIAS, 'removeExisting': True})
log('alias seven ->', s, str(d)[:250])
if s not in (200, 201):
    s2, d2 = api('/v8/deployments/' + dep_id + '/aliases?teamId=' + TEAM, 'POST',
                 {'alias': ALIAS, 'teamId': TEAM})
    log('alias fallback v8 ->', s2, str(d2)[:250])

# 5) verificar en vivo
time.sleep(8)
try:
    html = urllib.request.urlopen('https://' + ALIAS + '/', timeout=30).read().decode('utf-8', 'ignore')
    m = re.search(r'assets/index-[A-Za-z0-9_-]+\.js', html)
    log('LIVE bundle:', m.group(0) if m else '(sin bundle?!)')
    s3, _ = api('/v0/aliases/' + ALIAS + '?teamId=' + TEAM)
    log('alias owner actual:', s3, json.dumps(_)[:200] if isinstance(_, dict) else _)
except Exception as e:
    log('verif error:', e)
log('DONE')
