"""Encode the two world-space room planes. Geometry lives in 04-workshop.js."""
from pathlib import Path
from PIL import Image
base=Path(__file__).resolve().parents[1]
for key in ['floor','garden']:
    im=Image.open(base.parent/'rushes'/('loom-'+key+'.png')).convert('RGBA')
    dst=base/'assets'/('loom-'+key+'.webp')
    matte=Image.new('RGB',im.size,'#332014' if key=='floor' else '#7a5736')
    matte.paste(im,mask=im.getchannel('A'))
    matte.save(dst,'WEBP',quality=94,method=6)
    print(dst.name,dst.stat().st_size)
    matte.thumbnail((650,600))
    matte.save(base.parent/'rushes'/('check-'+key+'.jpg'),quality=90)

