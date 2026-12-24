"""Push local master -> fork main (token desde archivo, no inline)."""
import os, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
TOK = open(os.path.join(ROOT, '.gtkok'), 'rb').read().decode().strip()
FORK = 'healthyplusbrain-pixel/healthy-plus-brain'
remote = f'https://x-access-token:{TOK}@github.com/{FORK}.git'

def run(args, **kw):
    r = subprocess.run(args, cwd=ROOT, capture_output=True, text=True, **kw)
    return r.returncode, r.stdout.strip(), r.stderr.strip()

# 1) validad token
c, out, err = run(['git', 'ls-remote', '--heads', remote, 'main'])
print('ls-remote ->', c, (out.splitlines() or ['(vacio)'])[:1], err[:200])
if c != 0:
    print('FALLO ls-remote'); sys.exit(1)

# 2) push master:main
c, out, err = run(['git', 'push', '--force-with-lease', remote, 'master:main'])
print('push ->', c, out[:300], err[:300])
sys.exit(c)
