"""Build the original editable sets and two orthographic Cycles light passes.
The window and shadow map are stationary planes, using the real coordinates of
workshop.py. The player builds everything between those planes as live geometry.
blender -b --factory-startup --python art/atelier.py -- studio cocoon studioP floor garden
"""
from pathlib import Path
import os,sys,runpy
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio
from mathutils import Vector, Euler
from math import pi
cache=studio.CACHE
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['studio','cocoon','studioP','floor','garden']
studio.render=lambda *a,**kw:None
bpy.context.preferences.filepaths.save_version=0
for name in args:
    assert name in ('studio','cocoon','studioP','floor','garden')
    os.environ['UPRIGHT']='1' if name=='studioP' else '0'
    studio.seed.seed(4815)
    data=runpy.run_path(str(studio.ART/('cocoon.py' if name=='cocoon' else 'workshop.py')))
    sc=bpy.context.scene
    if name in ('studio','cocoon','studioP'):
        sc.render.filepath='//'+name+'.png'
        bpy.ops.wm.save_as_mainfile(filepath=str(cache/(name+'.blend')),compress=True)
        continue
    cam=sc.camera
    cam.data.dof.use_dof=False
    cam.data.type='ORTHO'
    sc.render.resolution_percentage=100
    sc.cycles.samples=int(os.getenv('BAKE_SPP','20'))
    sc.render.threads=int(os.getenv('NTHREADS','8'))
    sc.render.film_transparent=True
    if name=='floor':
        sc.render.resolution_x=2160;sc.render.resolution_y=2160
        cam.data.ortho_scale=9.6
        cam.location=(0,0,2.63);cam.rotation_euler=(0,0,0)
    else:
        sc.render.resolution_x=2560;sc.render.resolution_y=1280
        cam.data.ortho_scale=9.6
        cam.location=(0,-.76,2.31);cam.rotation_euler=(pi/2,0,0)
    for ob in sc.objects:
        if ob.type not in ('MESH','CURVE'):continue
        if ob.name.startswith('Air'):ob.hide_render=True;continue
        floor=ob.active_material and ob.active_material.name.startswith('floor')
        back=(ob.location.y>=3.30 and not floor)
        if name=='floor':ob.visible_camera=bool(floor)
        else:
            # Garden blades are separate meshes made in world coordinates.
            garden=ob.active_material and ob.active_material.name.startswith(('Leaf wash','white haze'))
            ob.visible_camera=bool(back or garden)
    sc.render.filepath=str(cache/('loom-'+name+'.png'))
    bpy.ops.render.render(write_still=True)

