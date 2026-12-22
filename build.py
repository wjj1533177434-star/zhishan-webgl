"""Portable offline build. Only the Python standard library is required."""
from pathlib import Path
import subprocess,sys,hashlib
root=Path(__file__).resolve().parent
out=root/'outputs'/'织山_典藏版.html'
subprocess.run([sys.executable,'-X','utf8',str(root/'work/zhishan/tools/build.py'),str(out)],check=True)
if '--check' in sys.argv:
    original,marker,notice=out.read_bytes().partition(b'<!-- ZHISHAN-LICENSE\n')
    if not marker or (root/'LICENSE.md').read_text('utf8').encode() not in notice or (root/'LICENSES/MITNC-1.0.txt').read_text('utf8').encode() not in notice:
        raise SystemExit('Missing notices')
    if hashlib.sha256(original).hexdigest()!='183e49ae0cbe6cf814b034482eca6ede6ef59550d3dc030dd1b6c2602875999d':
        raise SystemExit('This file differs from the original edition. Omit --check for a modified project.')
    print('Original content and added license notices verified.')
