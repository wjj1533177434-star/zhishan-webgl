from pathlib import Path
import sys,math
from PIL import Image,ImageDraw
folder=Path(__file__).resolve().parents[1]/'review'/sys.argv[1]
for d in folder.iterdir():
 if not d.is_dir() or 'x' not in d.name:continue
 w,h=map(int,d.name.split('x'))
 for name,mask in [('stops','[0-9][0-9].jpg'),('cross','m*.jpg'),('use','[iw]*.jpg'),('bare','clean-*.jpg')]:
    files=sorted(d.glob(mask))
    if not files:continue
    n=3 if w>h else 6
    if name=='use':n=2
    W=480 if w>h else 205
    H=round(W*h/w)
    out=Image.new('RGB',(n*W,math.ceil(len(files)/n)*(H+16)),(20,26,24));dr=ImageDraw.Draw(out)
    for i,f in enumerate(files):
        x=i%n*W;y=i//n*(H+16)
        out.paste(Image.open(f).resize((W,H),Image.Resampling.LANCZOS),(x,y))
        dr.text((x+3,y+H),f.stem,fill=(245,212,157))
    out.save(folder/(name+'-'+d.name+'.jpg'),quality=93)
