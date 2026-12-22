"""Build separate offline viewer and reusable engine packages, without private files."""
from pathlib import Path
import subprocess,sys,zipfile
r=Path(__file__).resolve().parent
out=r/'outputs'
project=r/'work/zhishan'
subprocess.run([sys.executable,'-X','utf8',str(r/'build.py')],check=True)
def bundle(name,files):
    with zipfile.ZipFile(out/name,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
        for arc,p in files.items():z.write(p,arc)
    with zipfile.ZipFile(out/name) as z:
        assert z.testzip() is None and set(z.namelist())==set(files)
viewer={'织山_典藏版.html':out/'织山_典藏版.html','先读我.txt':r/'VIEWER.txt',
        'LICENSE.md':r/'LICENSE.md','LICENSES/MITNC-1.0.txt':r/'LICENSES/MITNC-1.0.txt',
        'work/zhishan/licences/NotoSerifSC-OFL.txt':project/'licences/NotoSerifSC-OFL.txt'}
bundle('织山_观众体验版.zip',viewer)
engine={f:project/'src'/f for f in ('core.js','02-frame.js','transport.js')}
engine['LICENSE.txt']=r/'LICENSES/MITNC-1.0.txt'
bundle('zhishan-engine-mitnc.zip',engine)
