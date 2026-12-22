"""Build the standalone offline edition from checked-in assets. Python 3.10+ stdlib."""
import base64, hashlib, json, re, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];src=root/'src'
paths=[item for item in sys.argv[1:] if item!='--type']
if len(paths)>1:raise SystemExit('python tools/build.py [path.html] [--type]')
out=Path(paths[0]) if paths else root.parents[1]/'outputs'/'织山_典藏版.html'
def read(p):return p.read_text(encoding='utf-8-sig')
def b64(p):return base64.b64encode(p.read_bytes()).decode('ascii')
models='\n'.join(read(p) for p in [src/'core.js',*sorted(src.glob('[0-9][0-9]*.js'))])
files=['story.js','transport.js','composite.js',*[p.name for p in sorted(src.glob('link-*.js'))],'prepare.js','player.js']
js='\n'.join(read(src/name) for name in files)
page=read(src/'shell.html')
css=read(src/'style.css')
font=root/'type/Shan.woff2'
chars=''.join(sorted(set(page+css+js+'？「」——《》　0123456789·，。 ')))
if '--type' in sys.argv or not font.exists():
    from fontTools import subset
    from fontTools.ttLib import TTFont
    f=TTFont(root/'type/NotoSerifSC-VF.ttf',recalcTimestamp=False)
    absent=[v for v in chars if '\u4e00'<=v<='\u9fff' and ord(v) not in f.getBestCmap()]
    if absent:raise ValueError(absent)
    opts=subset.Options();opts.hinting=False;opts.recalc_timestamp=False
    sub=subset.Subsetter(options=opts);sub.populate(text=chars);sub.subset(f)
    f.flavor='woff2';f.save(font)
def pack(folder):
    return json.dumps({p.stem:b64(p) for p in sorted((root/folder).glob('*.webp')) if p.stem not in {'title','seal','studioZ','studioP','studioPZ'}},separators=(',',':'))
assert len(list((root/'stills').glob('*.webp')))==36
assert len(list((root/'strips').glob('*.webp')))==34
for name,v in dict(MODELS=models,JS=js,CSS=css,FONT=b64(font),TITLE=b64(root/'assets/title.webp'),SEAL=b64(root/'assets/seal.webp'),AUDIO=b64(root/'assets/score.mp3'),DATA=pack('assets'),STILLS=pack('stills'),STRIPS=pack('strips'),OFL=read(root/'licences/NotoSerifSC-OFL.txt')).items():
    tag='@@'+name+'@@';assert page.count(tag)==1;page=page.replace(tag,v)
assert not re.search('@@[A-Z]+@@',page)
repo=root.parents[1]
notice=read(repo/'LICENSE.md')+'\n'+read(repo/'LICENSES/MITNC-1.0.txt')
if '--' in notice: raise ValueError('Invalid HTML comment in license')
page+='<!-- ZHISHAN-LICENSE\n'+notice+'-->\n'
data=page.encode('utf-8')
out.parent.mkdir(exist_ok=True,parents=True);out.write_bytes(data)
print(out.name,len(data),hashlib.sha256(data).hexdigest())
