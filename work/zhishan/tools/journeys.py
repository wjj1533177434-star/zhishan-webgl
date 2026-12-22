"""Make readable review sheets of actual sampled transition strips."""
from pathlib import Path
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1]/'review'/'voyage'
for size,x,rows in [('720x405',1218,6),('390x844',833,4)]:
 files=sorted(root.glob(size+'-*.jpg'))
 for start in range(0,len(files),rows):
    part=files[start:start+rows]
    w,h=Image.open(part[0]).size
    y=round(x*h/w)
    img=Image.new('RGB',(x+26,(y+4)*len(part)),(21,27,24))
    ink=ImageDraw.Draw(img)
    for idx,f in enumerate(part):
        img.paste(Image.open(f).resize((x,y),Image.Resampling.LANCZOS),(26,(y+4)*idx))
        ink.text((3,(y+4)*idx+4),f.stem[-2:],(226,193,126))
    img.save(root/('story-'+size+'-'+str(start+1)+'.jpg'),quality=94)

