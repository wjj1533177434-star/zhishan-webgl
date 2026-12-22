"""Small modelling and lighting vocabulary shared by the Cycles sets."""
import os, math, random, sys, bpy, bmesh
from pathlib import Path
from mathutils import Vector as V, Quaternion, Matrix
from math import sin,cos,pi,sqrt,tau,atan2,radians
ART=Path(__file__).resolve().parent
ROOT=ART.parent
CACHE=ROOT.parent/'rushes'
CACHE.mkdir(exist_ok=True)
seed=random.Random(4815)
U=seed.uniform
def clamp(v,a=0,b=1):return min(b,max(a,v))
def linear(h):
    if not isinstance(h,str):return (*h[:3],1)
    return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
def settings(samples=12,w=1600,h=1000,exposure=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.engine='CYCLES'
    sc.cycles.samples=int(os.environ.get('SPP',samples))
    sc.cycles.use_denoising=True
    sc.cycles.use_adaptive_sampling=True
    sc.cycles.adaptive_threshold=.055
    sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=2
    sc.cycles.transparent_max_bounces=4; sc.cycles.transmission_bounces=4
    sc.cycles.sample_clamp_indirect=4
    sc.cycles.seed=472
    sc.render.threads_mode='FIXED';sc.render.threads=int(os.environ.get('NTHREADS',11))
    sc.render.resolution_x=w;sc.render.resolution_y=h
    sc.render.resolution_percentage=int(os.environ.get('SIZE',100))
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGBA'
    sc.render.image_settings.color_depth='8'
    sc.render.film_transparent=False
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=exposure
    return sc
def node(n,k,**attrs):
    o=n.nodes.new('ShaderNode'+k)
    for k,v in attrs.items():setattr(o,k,v)
    return o
def link(n,a,i,b,j):n.links.new(a.outputs[i],b.inputs[j])
def mat(name,c,rough=.46,metal=0,**kw):
    ma=bpy.data.materials.new(name)
    ma.use_nodes=True
    p=ma.node_tree.nodes.get('Principled BSDF')
    p.inputs["Base Color"].default_value=linear(c)
    p.inputs["Roughness"].default_value=rough
    p.inputs['Metallic'].default_value=metal
    for k,v in kw.items():p.inputs[k.replace('_',' ')].default_value=v
    return ma
def emission(name,c,w):
    ma=mat(name,'010101',1,Specular_IOR_Level=0)
    p=ma.node_tree.nodes.get('Principled BSDF')
    p.inputs['Emission Color'].default_value=linear(c)
    p.inputs['Emission Strength'].default_value=w
    try:ma.cycles.emission_sampling='NONE'
    except:pass
    return ma
def coords(n,scale=(1,1,1),a='Generated'):
    t=node(n,'TexCoord')
    m=node(n,'VectorMath',operation='MULTIPLY')
    link(n,t,a,m,0);m.inputs[1].default_value=scale
    return m
def noise(n,g,scale,detail=4.0,dist=0):
    q=node(n,'TexNoise')
    link(n,g,0,q,'Vector')
    q.inputs['Scale'].default_value=scale;q.inputs['Detail'].default_value=detail
    q.inputs['Roughness'].default_value=.69;q.inputs['Distortion'].default_value=dist
    return q
def ramp(n,g,colors,shifts=None):
    a=node(n,'ValToRGB');link(n,g,0,a,0)
    cr=a.color_ramp
    for i,c in enumerate(colors):
        u=(i/(len(colors)-1) if shifts is None else shifts[i])
        e=cr.elements[i] if i<2 else cr.elements.new(u)
        e.position=u;e.color=linear(c)
    return a
def bump(n,q,p,f,dist):
    bp=node(n,'Bump')
    bp.inputs['Strength'].default_value=f;bp.inputs['Distance'].default_value=dist
    link(n,q,0,bp,'Height');link(n,bp,0,p,'Normal')
def surface(name,colors,scale=(4,4,1),freq=5,rough=.5,metal=0,relief=.23,dist=.021,**kwargs):
    ma=mat(name,colors[0],rough,metal,**kwargs)
    n=ma.node_tree;p=n.nodes['Principled BSDF'];g=coords(n,scale)
    q=noise(n,g,freq,4,.19)
    a=ramp(n,q,colors,[.21,.49,.72] if len(colors)==3 else [.26,.76])
    link(n,a,'Color',p,'Base Color')
    if relief:
        fine=noise(n,g,freq*3.8,3,.09)
        bump(n,fine,p,relief,dist)
    return ma
def obj(name,data,ma=None):
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o)
    if ma:o.data.materials.append(ma)
    return o
def mesh(name,v,f,ma,smooth=True):
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
    o=obj(name,m,ma)
    if smooth:m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    return o
def grid(name,fn,cols,rows,ma,loop=False,flip=False):
    k=cols if loop else cols+1
    pts=[fn(i/cols,j/rows) for j in range(rows+1) for i in range(k)]
    faces=[]
    for j in range(rows):
        for i in range(cols):
            a=i+j*k;b=(i+1)%k+j*k
            face=(a,b,b+k,a+k)
            faces.append(face[::-1] if flip else face)
    return mesh(name,pts,faces,ma)
def curves(name,lines,radius,ma,res=0,cyclic=False):
    cd=bpy.data.curves.new(name,'CURVE')
    cd.dimensions='3D';cd.resolution_u=1
    cd.bevel_depth=radius;cd.bevel_resolution=res;cd.use_fill_caps=True
    for pts in lines:
        if len(pts)<2:continue
        sp=cd.splines.new('POLY');sp.points.add(len(pts)-1)
        sp.points.foreach_set('co',[x for p in pts for x in (*p[0:3],1.0)])
        if len(pts[0])==4:sp.points.foreach_set('radius',[p[3] for p in pts])
        sp.use_cyclic_u=cyclic
    return obj(name,cd,ma)
def ellipse(name,center,sizes,ma,angle=(0,0,0),seg=28):
    m=bpy.data.meshes.new(name)
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=max(8,seg//2),radius=1)
    bm.to_mesh(m);bm.free()
    m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    o=obj(name,m,ma);o.location=center;o.scale=sizes;o.rotation_euler=angle
    return o
def cube(name,loc,size,ma,bevel=0,rot=(0,0,0)):
    m=bpy.data.meshes.new(name);bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.scale(bm,verts=list(bm.verts),vec=size)
    bm.to_mesh(m);bm.free()
    o=obj(name,m,ma);o.location=loc;o.rotation_euler=rot
    if bevel:
        mod=o.modifiers.new(name='Roundover',type='BEVEL');mod.width=min(bevel,min(size)*.43);mod.segments=3
        mod.harden_normals=True
        o.modifiers.new('Plane normals','WEIGHTED_NORMAL')
    return o
def between(name,a,b,r,ma,box=False,taper=1.0,bev=0,n=32):
    a,b=V(a),V(b)
    if box:
        o=cube(name,(a+b)*.5,(*r,(b-a).length),ma,bev)
    else:
        m=bpy.data.meshes.new(name);bm=bmesh.new()
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r*taper,depth=(b-a).length)
        bm.to_mesh(m);bm.free()
        for p in m.polygons:p.use_smooth=len(p.vertices)==4
        o=obj(name,m,ma);o.location=(a+b)*.5
        if bev:
            q=o.modifiers.new('Edge','BEVEL');q.width=bev;q.segments=3
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return o
def world(c,strength):
    w=bpy.data.worlds.new('Ambient');w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=linear(c)
    w.node_tree.nodes['Background'].inputs[1].default_value=strength
    bpy.context.scene.world=w
def lamp(loc,tar,power,size,c,kind='AREA',sy=0):
    l=bpy.data.lights.new('Studio',kind)
    l.energy=power;l.color=linear(c)[:3]
    if kind=='AREA':
        l.shape='DISK';l.size=size
        if sy:l.shape='RECTANGLE';l.size_y=sy
    elif kind=='SUN':l.angle=size
    else:l.shadow_soft_size=size
    o=obj('Light',l);o.location=loc
    o.rotation_euler=(V(tar)-V(loc)).to_track_quat('-Z','Y').to_euler()
    return o
def camera(eye,target,lens,focus=0,fstop=2,tilt=0):
    ca=bpy.data.cameras.new('Camera')
    o=obj('Camera',ca)
    o.location=eye;o.rotation_euler=((V(target)-V(eye)).to_track_quat('-Z','Y') @ Quaternion((0,0,1),tilt)).to_euler()
    bpy.context.scene.camera=o;ca.lens=lens;ca.sensor_width=36
    if focus:
        ca.dof.use_dof=True
        ca.dof.focus_distance=focus;ca.dof.aperture_fstop=fstop
        ca.dof.aperture_blades=9
    return o
def render(name,save=False):
    sc=bpy.context.scene
    if save or os.environ.get('SAVE_BLEND')=='1':
        bpy.ops.wm.save_as_mainfile(filepath=str(CACHE/(name+'.blend')),compress=True)
    sc.render.filepath=str(CACHE/(name+'.png'))
    bpy.ops.render.render(write_still=True)
    if os.environ.get('DEPTH')=='1':
        # First-hit depth measured along the local camera axis, in world units.
        # Binary 16-bit inverse depth map. Never include this scratch file in the player.
        from array import array
        import struct
        width=720;height=round(width*sc.render.resolution_y/sc.render.resolution_x)
        cam=sc.camera;fr=cam.data.view_frame(scene=sc)
        ox=max(abs(c.x/c.z) for c in fr);oy=max(abs(c.y/c.z) for c in fr)
        pos=cam.matrix_world.translation;rot=cam.matrix_world.to_quaternion()
        dg=bpy.context.evaluated_depsgraph_get()
        dst=array('H')
        # Cache a BVH here: for a densely modelled scene, per-ray scene.ray_cast is slow.
        from mathutils.bvhtree import BVHTree
        vv=[];ff=[]
        for ob in list(sc.objects):
            if ob.hide_render or ob.type!='MESH' or ob.name.startswith(('Blur','Air')):continue
            ob=ob.evaluated_get(dg)
            me=ob.to_mesh()
            it=len(vv);mat=ob.matrix_world
            vv.extend([tuple(mat@v.co) for v in me.vertices])
            ff.extend([tuple(i+it for i in p.vertices) for p in me.polygons])
            ob.to_mesh_clear()
        tree=BVHTree.FromPolygons(vv,ff)
        for j in range(height):
            y=(1-(j+.5)*2/height)*oy
            for i in range(width):
                v=V((((i+.5)*2/width-1)*ox,y,-1))
                hit=tree.ray_cast(pos,rot@v)
                z=hit[-1]/v.length if hit[0] is not None else 1e4
                dst.append(int(clamp(z*1000,0,65535)))
        with open(CACHE/(name+'.z16'),'wb') as f:
            f.write(struct.pack('<HH',width,height));dst.tofile(f)
