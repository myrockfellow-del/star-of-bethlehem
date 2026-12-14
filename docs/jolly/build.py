"""Blender 4.3.2. Builds Jolly.blend in the working directory."""
import bpy as b
if not b.app.background: raise RuntimeError("Use background mode")
import bpy as b,random as R,math,os
from math import *
from mathutils import Vector as V
R.seed(33)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.use_denoising=True;s.cycles.max_bounces=3;s.cycles.diffuse_bounces=1;s.cycles.use_light_tree=True
s.world=b.data.worlds.new('Noel');s.world.color=(.012,.022,.065)
def mat(name,col,metal=0,rough=.55,light=0,fuzz=False):
 m=b.data.materials.new(name);m.use_nodes=True;n=m.node_tree;bs=n.nodes.get('Principled BSDF');c=tuple((x/255)**2.2 for x in bytes.fromhex(col))+(1,)
 def setv(k,v):bs.inputs[k].default_value=v
 setv('Base Color',c);setv('Metallic',metal);setv('Roughness',rough);m.diffuse_color=c
 if light:setv('Emission Color',c);setv('Emission Strength',light);m.cycles.emission_sampling='NONE'
 if fuzz:
  setv('Sheen Weight',.23)
  t=n.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=96
  q=n.nodes.new('ShaderNodeBump');q.inputs['Strength'].default_value=.48;q.inputs['Distance'].default_value=.022;n.links.new(t.outputs[0],q.inputs['Height']);n.links.new(q.outputs[0],bs.inputs['Normal'])
 return m
def wool(c):return mat('Cashmere '+c,c,fuzz=True)
red=wool('ad1127');white=wool('fffaef');brown=wool('af7246');dark=wool('311f23');sand=wool('d9aa79');skin=wool('ffc8a6');pink=wool('ff8681');green=wool('18543b');gold=mat('Foil','edab49',.78,.26);black=mat('Bead','100b16',.1,.18);ink=mat('Thread','180d13');paper=wool('f2dbab');navy=mat('Indigo','101b47',0,.8,.4);ice=mat('Rink','7dbde3',.36,.2);shine=mat('Glow','ffbc53',.28,.25,6);tiny=mat('Starlight','ffdf9f',0,.3,2);iron=mat('Iron','232235',.5);wine=wool('74051c')
def put(o,m):
 o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def geo(name,vs,fs,m):
 d=b.data.meshes.new(name);d.from_pydata(vs,[],fs);d.update();o=b.data.objects.new(name,d);s.collection.objects.link(o);return put(o,m)
def fur(o,h,density=16000):
 d=o.data;vs=[];fs=[];P=[v.co.copy() for v in d.vertices];N=[v.normal.copy() for v in d.vertices];rand=R.random
 for tri in d.loop_triangles:
  i,j,k=tri.vertices;a=P[i];u=P[j]-a;v=P[k]-a;n=N[i];nu=N[j]-n;nv=N[k]-n
  for _ in range(int(tri.area*density+rand())):
   x,y=rand(),rand()
   if x+y>1:x,y=1-x,1-y
   p=a+x*u+y*v;z=n+x*nu+y*nv;r=V((rand()-.5,rand()-.5,rand()-.5));w=r.cross(z)*.005;t=len(vs);vs.extend((p-w,p+w,p+(z+r*.87)*h*(.45+.8*rand())));fs.append((t,t+1,t+2))
 if vs:
  f=geo('Velour',vs,fs,d.materials[0]);f.parent=o
 return o
def ball(p,r,m,h=0):
 b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=p);o=put(b.context.object,m);r=(r,)*3 if type(r)!=tuple else r
 for v in o.data.vertices:v.co=V([a*c for a,c in zip(v.co,r)])
 o.data.update()
 if h:fur(o,h)
 return o
def bevel(o,r):
 if r:
  a=o.modifiers.new('Soft edges','BEVEL');a.width=r;a.segments=5;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def box(p,size,m,r=.02):
 b.ops.mesh.primitive_cube_add(size=1,location=p);o=put(b.context.object,m)
 for v in o.data.vertices:v.co=V([a*c for a,c in zip(v.co,size)])
 return bevel(o,r)
def cone(p,lo,hi,h,m,r=.01):
 b.ops.mesh.primitive_cone_add(vertices=80,radius1=lo,radius2=hi,depth=h,location=p);return bevel(put(b.context.object,m),r)
def line(pts,r,m):
 d=b.data.curves.new('Stitch','CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=3;sp=d.splines.new('POLY');sp.points.add(len(pts)-1)
 for a,p in zip(sp.points,pts):a.co=(*p,1)
 o=b.data.objects.new(m.name,d);s.collection.objects.link(o);d.materials.append(m);return o
def face(x,y,z,a,blush=True):
 for i in [-1,1]:
  ball((x+i*a,y,z),a*.204,black)
  if blush:ball((x+i*a*1.48,y+.009,z-.38*a),(.32*a,.013,.19*a),pink)
 line([(x+a*t*.5,y-.026,z-a*(.38-.23*t*t)) for t in [j/10 for j in range(-10,11)]],a*.063,ink)
def star(x,y,z,r,m,n=4):
 vs=[(x,y-r*.25,z),(x,y+.05,z)]+[(x+sin(pi*i/n)*r*(.24 if i%2 else 1),y,z+cos(pi*i/n)*r*(.24 if i%2 else 1)) for i in range(2*n)]
 o=geo('Foil star',vs,[(k,i+2,(i+1)%(2*n)+2) for i in range(2*n) for k in [0,1]],m)
 for p in o.data.polygons:p.use_smooth=False
box((0,0,-.16),(9.5,6.85,.25),wine,.09);box((0,0,-.058),(9.41,6.74,.125),gold,.04);box((0,0,0),(9.34,6.68,.10),paper,.04)
box((0,3.32,3.15),(9.5,.26,6.56),wine,.1);box((0,3.17,3.2),(9.32,.12,6.35),paper,.045)
def panel(path,y,m):
 d=b.data.curves.new('Die cut','CURVE');d.dimensions='2D';d.fill_mode='BOTH';d.extrude=.025;d.bevel_depth=.009;sp=d.splines.new('POLY');sp.points.add(len(path)-1)
 for a,p in zip(sp.points,path):a.co=(*p,0,1)
 sp.use_cyclic_u=True;o=b.data.objects.new('Paper',d);s.collection.objects.link(o);o.rotation_euler.x=pi/2;o.location.y=y;d.materials.append(m)
def arch(r):return [(-r,.1)]+[(-r*cos(i*pi/120),2.75+(r-.95)*sin(i*pi/120)) for i in range(121)]+[(r,.1)]
panel(arch(4.22),3.04,navy)
for r in [4.26,4.36]:line([(x,3.042,z) for x,z in arch(r)],.018,gold)
for i in [-1,1]:
 star(4.04*i,2.98,5.75,.29,gold);star(3.62*i,2.98,5.96,.10,gold)
for j,m in enumerate([wool('495d92'),wool('98afd1'),white]):
 panel([(-4.22,.06)]+[(x,1.74-.42*j+.26*cos(1.4*x+2*j)+.07*sin(3*x)) for x in [i*.0422 for i in range(-100,101)]]+[(4.22,.06)],2.85-j*.24,m)
for i in range(160):
 x=R.uniform(-4,4);z=R.uniform(1.6,5.9)
 if (x/4.2)**2+((z-2.75)/3.22)**2<.98:star(x,2.94,z,R.choice([.022,.028,.038,.087]),tiny)
panel([(-2.27+.35*cos(t),4.64+.35*sin(t)) for t in [1.15+i*(2*pi-2.30)/60 for i in range(61)]]+[(-2.10+.32*cos(t),4.64+.32*sin(t)) for t in [4.62-i*3/60 for i in range(61)]],2.89,tiny)
ball((0,0,.042),(4.53,3.21,.156),white)
cone((0,0,.171),2.72,2.72,.102,gold);cone((0,0,.205),2.66,2.66,.07,ice)
for i in range(16):
 a=R.random()*6;r=R.uniform(1.86,2.62);line([(r*cos(a+t/50),r*sin(a+t/50),.241) for t in range(48)],.003,white)
lamps=[mat('Gem',c,0,.3,5) for c in ['ff112f','ff6008','ffbf0a','08e66c','0c88ff','903aff','ff2497']]
def beads(vs,fs,p,r):
 i=len(vs);x,y,z=p;vs.extend([(x,y,z+r),(x,y,z-r)]+[(x+r*cos(t*pi/3),y+r*sin(t*pi/3),z) for t in range(6)]);fs.extend([(i+k,i+2+j,i+2+(j+1)%6) for k in range(2) for j in range(6)])
B=[([],[]) for m in lamps]
for idx,(lo,hi,lobes,count) in enumerate([(1.83,1.16,14,580),(1.59,.98,12,480),(1.36,.77,11,390),(1.12,.54,10,300),(.87,.33,9,230),(.57,.01,8,170)]):
 def pos(t,a,extra=0):
  r=(lo*(1-t)+hi*t+.105*sin(pi*t)-.147*exp(-t*22)+.047*cos(lobes*a)*(1-t)+extra)
  return (r*sin(a),.27-r*cos(a),.31+idx*.62+t*.85-.083*cos(a*lobes)*(1-t))
 vs=[pos(j/32,i*pi/96) for j in range(33) for i in range(192)];fs=[(i+j*192,(i+1)%192+j*192,(i+1)%192+(j+1)*192,i+(j+1)*192) for j in range(32) for i in range(192)]
 fs+=[tuple(reversed(range(192))),tuple(range(6144,6336))]
 o=geo('Evergreen %d'%(idx+1),vs,fs,[wool('13482e'),wool('195038'),green,wool('206044'),wool('24664a'),wool('296949')][idx]);fur(o,.043,9000)
 for j in range(count):
  while True:
   t=R.uniform(.068,.81);a=R.random()*tau;p=pos(t,a,.044)
   if idx!=2 or abs((a+pi)%tau-pi)>.38:break
  beads(*R.choice(B),p,R.uniform(.016,.037))
for m,(v,f) in zip(lamps,B):geo('Fairy lights',v,f,m)
face(0,-1.048,1.86,.226)
for i in range(16):
 a=i*pi/8;r=[.84,.405,.61,.405][i%4];r*=1.22 if i==0 else 1
 v=[(0,.27,4.62),(sin(a)*r,.27,4.62+cos(a)*r),(.14*sin(a-.49),.27,4.62+.14*cos(a-.49)),(.14*sin(a+.49),.27,4.62+.14*cos(a+.49)),(.16*sin(a),.105,4.62+.16*cos(a))]
 o=geo('Crystal',v,[(0,2,4),(2,1,4),(4,1,3),(4,3,0)],gold);o.data.materials.append(shine);o.data.polygons[1].material_index=1
 for p in o.data.polygons:p.use_smooth=False
ball((0,.048,4.62),(.206,.13,.206),wool('ffbf45'),.013);face(0,-.079,4.62,.068,False)
for x,z,k in [(-3.15,3.65,.88),(.0,5.79,.69),(2.96,4.29,1)]:
 for j in [-1,1]:ball((x+j*.4*k,1.93,z-.06),(.32*k,.22*k,.24*k),white,.026)
 ball((x,1.88,z),(.44*k,.32*k,.35*k),white,.027);face(x,1.88-.31*k,z-.04,.125*k)
# Santa
x=-1.89;y=-1.86
ball((x,y,.77),(.56,.48,.57),red,.03);ball((x,y,.633),(.561,.486,.114),dark);box((x,y-.49,.63),(.22,.054,.15),gold);box((x,y-.52,.63),(.13,.02,.08),dark)
for i in [-1,1]:
 ball((x+i*.228,y-.32,.367),(.188,.263,.178),dark,.012)
 ball((x+i*.518,y-.08,.84+i*.125),(.164,.16,.235),red,.019)
 ball((x+i*.61,y-.175,.88+i*.246),.137,white,.024)
 ball((x+i*.662,y-.22,.9+i*.35),.128,red,.02)
ball((x,y-.216,1.103),(.48,.34,.383),white,.036)
for j in range(9):
 a=j*pi/8;ball((x+.349*cos(a),y-.431,1.18-.31*sin(a)),.123,white,.021)
ball((x,y-.39,1.227),(.377,.224,.232),skin);face(x,y-.602,1.245,.126);ball((x,y-.65,1.18),.071,pink)
cone((x,y-.166,1.574),.46,.084,.49,red,.048)
for j in range(24):ball((x+.407*cos(j*pi/12),y-.174+.384*sin(j*pi/12),1.403),.104,white,.022)
line([(x+.4*t,y-.18,1.705+.063*sin(t*pi)-.207*t*t) for t in [i/20 for i in range(21)]],.115,red);ball((x+.437,y-.215,1.453),.153,white,.028)
# Mail
x=-2.99;y=-1.72
for i in [-1,1]:ball((x+.151*i,y,.24),(.078,.135,.142),brown)
box((x,y,.804),(.716,.632,1.013),red,.17);ball((x,y,1.268),(.38,.342,.148),white,.025);box((x,y-.317,1.053),(.51,.058,.124),gold);box((x,y-.353,1.053),(.42,.03,.064),dark);face(x,y-.322,.743,.136);star(x,y-.34,.484,.104,gold)
# snowman
x=.19;y=-2.085
ball((x,y,.593),(.337,.3,.366),white,.017);ball((x,y,.986),(.294,.278,.277),white,.016);face(x,y-.264,1.02,.105);ball((x+.014,y-.295,.969),(.05,.084,.045),wool('ff6505'))
for i in [-1,1]:
 ball((x+i*.076,y-.264,.805),(.085,.043,.064),black)
 for h in [-1,0,1]:line([(x+.24*i,y,.628),(x+.45*i,y,.777),(x+(.56-.045*abs(h))*i,y,.844+h*.104)],.029,brown)
for j in range(3):ball((x,y-.298,.66-j*.092),.024,ink)
# deer
x=2.31;y=-1.14
ball((x,y,.72),(.379,.36,.502),brown,.061)
for i in [-1,1]:
 ball((x+.268*i,y-.32,.373),(.124,.41,.138),brown,.046);ball((x+.285*i,y-.679,.367),(.153,.172,.16),dark,.015)
 ball((x+.35*i,y-.16,.752),(.11,.135,.319),brown,.051);ball((x+.35*i,y-.195,.492),.124,dark)
 ball((x+i*.416,y,1.476),(.213,.109,.106),brown,.031).rotation_euler.y=-i*.4
 for j in [-1,0,1]:
  tip=(x+i*(.36+j*.176),y,1.991-.106*abs(j))
  line([(x+i*.19,y,1.534),(x+i*.34,y,1.782),tip],.068,sand);ball(tip,.068,sand)
ball((x,y-.1,1.31),(.438,.39,.402),brown,.055);ball((x,y-.39,1.212),(.285,.217,.196),sand,.024)
for i in [-1,1]:ball((x+.102*i,y-.512,1.415),.034,black)
ball((x,y-.609,1.301),.116,red,.012);line([(x+t*.084,y-.616,1.161+.031*t*t) for t in [j/10 for j in range(-10,11)]],.009,ink)
def light(p,power,c,r,target=None):
 d=b.data.lights.new('Studio','AREA' if target else 'POINT');d.energy=power;d.color=c;o=b.data.objects.new('Light',d);s.collection.objects.link(o);o.location=p
 if target:d.shape='DISK';d.size=r;o.rotation_euler=(V(target)-V(p)).to_track_quat('-Z','Y').to_euler()
 else:d.shadow_soft_size=r
for i in [-1,1]:
 for x,y in [(3.59,-2.05),(2.78,1.12)]:
  x*=i;cone((x,y,.256),.208,.134,.26,iron);cone((x,y,1.04),.056,.035,1.43,iron)
  for z in [.417,1.47,1.58,1.678]:cone((x,y,z),.082,.079,.047,gold)
  cone((x,y,1.734),.1,.212,.128,iron);cone((x,y,2),.145,.199,.4,shine)
  for j in range(6):line([(x+r*cos(j*pi/3),y+r*sin(j*pi/3),z) for r,z in [(.15,1.78),(.207,2.2)]],.017,iron)
  cone((x,y,2.27),.284,.042,.17,iron);ball((x,y,2.37),.057,gold);light((x,y-.21,1.995),11,(1,.45,.136),.27)
  for j in [-1,1]:ball((x+j*.088,y-.061,1.539),(.1,.052,.07),red)
 for j in range(9):
  y=-1.4+j*.41;x=i*3.91;cone((x,y,.359),.078,.078,.503,brown);ball((x,y,.61),(.094,.097,.071),white)
 for z in [.29,.483]:box((x,0,z),(.08,3.71,.062),brown)
for x,y,m in [(-1,-2.29,red),(1.31,-2.2,wool('71dbbd')),(3.019,-1.901,wool('733671')),(-2.32,.36,paper)]:
 box((x,y,.458),(.51,.478,.482),m,.072);box((x,y,.457),(.061,.49,.494),gold);box((x,y,.457),(.52,.063,.496),gold)
 for i in [-1,1]:
  line([(x+i*.093*(1+cos(t)),y+.028*sin(t),.765+.064*cos(t)+.059*sin(t)) for t in [j*pi/20 for j in range(41)]],.02,gold)
  ball((x+i*.088,y-.25,.492),.019,black)
light((4,-5,8),720,(1,.79,.61),5,(0,0,1));light((-5,1,6),490,(.43,.62,1),3,(0,0,2));light((-3,-4,3),175,(1,.61,.36),3,(0,0,1));light((0,-.64,4.74),32,(1,.6,.21),.56)
for j in range(9):
 a=R.uniform(-1.28,1.28);z=.6+j*.373;r=2.05-z*.31;light((sin(a)*r,.24-cos(a)*r,z),3,R.choice([(1,.13,.04),(.12,.34,1),(1,.56,.06)]),.23)
vs=[];fs=[]
for j in range(1950):
 x=R.uniform(-14,14);y=R.uniform(-3.5,12);z=R.uniform(-5,11)
 if abs(x)>4.65 or y>4 or z>6.6:beads(vs,fs,(x,y,z),.005+.029*R.random()**4)
geo('Snow',vs,fs,tiny)
b.ops.object.camera_add(location=(3.55,-16.7,6.68));cam=s.camera=b.context.object;cam.rotation_euler=(V((0,0,2.61))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=47
s.use_nodes=True;n=s.node_tree;n.nodes.clear();a=n.nodes.new('CompositorNodeRLayers');g=n.nodes.new('CompositorNodeGlare');g.glare_type='FOG_GLOW';g.quality='HIGH';g.threshold=1.8;g.size=7;c=n.nodes.new('CompositorNodeComposite');n.links.new(a.outputs[0],g.inputs[0]);n.links.new(g.outputs[0],c.inputs[0])
s.render.resolution_x=900;s.render.resolution_y=600;s.render.resolution_percentage=100;s.render.filepath=os.path.abspath('test.png')
import bpy as b,os
from mathutils import Vector as V
s=b.context.scene;s.cycles.use_denoising=False;s.cycles.samples=24
cam=s.camera;cam.data.lens=44;cam.rotation_euler=(V((0,0,2.38))-cam.location).to_track_quat('-Z','Y').to_euler()
s.world.color=(.003,.006,.022)
for o in list(s.objects):
 x,y,z=o.location
 if abs(x)<.45 and abs(y+1.048)<.014 and 1.7<z<2:o.location.y-=.105
 if o.type=='CURVE' and o.data.bevel_depth>.01:
  p=o.data.splines[0].points[0].co
  if abs(p.y+1.074)<.005:o.location.y-=.105
 if abs(y+.079)<.001 and z>4.5:o.location.y-=.02
 if o.name.startswith('Crystal'):
  for v in o.data.vertices:
   if v.co.y<.2:v.co.y+=.08
 if o.name.startswith('Fairy'):
  for f in o.data.polygons:f.use_smooth=False
for m in b.data.materials:
 if m.name.startswith('Gem'):
  bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Strength'].default_value=3.6
from math import *
import random as R
R.seed(2)
for o in list(s.objects):
 x,y,z=o.location
 if abs(x)<.45 and abs(y+1.15)<.02 and 1.7<z<2:
  o.location.y=-1.215 if x>0 else -1.154
  if abs(x)<.25:o.scale*=1.24
 if o.name.startswith('Fairy'):
  a=o.modifiers.new('Round lights','SUBSURF');a.levels=1;a.render_levels=1
  for f in o.data.polygons:f.use_smooth=True
 if o.type=='LIGHT' and o.data.energy==32:o.data.energy=10
 if o.type=='MESH' and abs(y+.099)<.002 and z>4.5:o.location.y=-.108;o.scale*=1.4
 if o.type=='MESH' and o.name.startswith('Sphere') and abs(x)<.42 and z>5.6:o.location.z+=.086
cam.location=(3.02,-16.7,7.65);cam.rotation_euler=(V((0,0,2.27))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=44
# flying letter and sparkles
gold=b.data.materials['Foil'];paper=b.data.materials['Cashmere f2dbab'];red=b.data.materials['Cashmere ad1127']
vs=[];fs=[]
def arc(t):return V((-3+2.91*t**1.55,-1.85+1.94*t,1.46+3.18*(1-(1-t)**1.6)))
for j in range(380):
 t=R.random();p=arc(t)+V([R.gauss(0,.057) for _ in range(3)]);beads(vs,fs,p,.004+.015*R.random()**3)
geo('Wish trail',vs,fs,b.data.materials['Glow'])
p=arc(.48);e=box(p,(.446,.041,.286),paper,.013)
for obj in [line([(-.217,-.024,.134),(0,-.026,-.022),(.217,-.024,.134)],.009,gold),ball((0,-.038,-.02),(.041,.016,.041),red)]:obj.parent=e
e.rotation_euler=(0,-.47,.23)
s.render.resolution_x=1620;s.render.resolution_y=1080;s.cycles.samples=96;s.cycles.adaptive_threshold=.026;s.cycles.sample_clamp_indirect=2
s.render.filepath='//Bethlehem.png'
R.seed(72)
white,red,black,ink,skin,pink=[b.data.materials[k] for k in ['Cashmere fffaef','Cashmere ad1127','Bead','Thread','Cashmere ffc8a6','Cashmere ff8681']]
caramel=wool('b77c4c');oat=wool('e8ba83');cocoa=wool('57352a');boot=wool('241720');ruby=wool('d31330');suede=wool('96633d')
kill=[]
for o in list(s.objects):
 if o.type not in ['MESH','CURVE'] or o.parent:continue
 x,y,z=o.location if o.type=='MESH' else o.data.splines[0].points[0].co.xyz
 if (-2.64<x<-1.17 and -2.64<y<-1.47 and .27<z<2) or (1.65<x<2.99 and -1.84<y<-.96 and .27<z<2.2):
  kill.extend(o.children);kill.append(o)
b.data.batch_remove(kill)
def path(points,r,m):
 d=b.data.curves.new('Seam','CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=5;d.resolution_u=8;d.use_fill_caps=True
 sp=d.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
 for a,p in zip(sp.bezier_points,points):
  a.co=p[:3];a.handle_left_type=a.handle_right_type='AUTO';a.radius=p[3] if len(p)>3 else 1
 o=b.data.objects.new('Plush',d);s.collection.objects.link(o);d.materials.append(m);return o
def rig(name):
 a=b.data.objects.new(name,None);s.collection.objects.link(a);return a,set(s.objects)
def move(a,prev,p,angle):
 for o in set(s.objects)-prev:
  if not o.parent:o.parent=a
 a.location=p;a.rotation_euler.z=angle

caramel=wool('cca27c');ecru=wool('e3bf9c');nose=wool('f5c4a1');char=wool('352c31');mitt=wool('19151e');claret=wool('9e0821');bark=wool('c49f80');gold=b.data.materials['Foil']
def limbs(deer):
 for i in [-1,1]:
  m=caramel if deer else claret
  end=(i*.812,-.373,.345+.048*i)
  o=path([(i*.52,-.023,1.068,.89),(i*.704,-.135,.867),(i*.794,-.26,.573),end],.15,m)
  if deer:
   b.context.view_layer.objects.active=o;o.select_set(True);b.ops.object.convert(target='MESH');fur(o,.04);o.select_set(False)
  else:ball((i*.802,-.316,.49+.048*i),(.171,.169,.12),white,.026)
  ball(end,(.16,.162,.194),mitt if deer else char,.013)
  n=.065*i*(-1 if deer else 1)
  thigh=ball((i*.327,-.487,.184+n),(.193,.392,.183),caramel if deer else green,.047 if deer else .014)
  thigh.rotation_euler.x=.32
  ball((i*.347,-.748,.014+n),(.18,.179,.238),caramel if deer else green,.037 if deer else .012)
  if not deer:ball((i*.347,-.799,-.053+n),(.196,.19,.089),white,.021)
  foot=ball((i*.352,-.872,-.183+n),(.21,.245,.208),mitt if deer else char,.015)
  foot.rotation_euler.z=i*.13
green=wool('0c3029')
a,old=rig('Jolly - round Santa')
limbs(False)
ball((0,0,.798),(.792,.671,.741),claret,.024)
ball((0,-.006,.634),(.793,.67,.116),boot)
box((0,-.679,.634),(.218,.034,.136),gold,.018);box((0,-.704,.634),(.146,.014,.078),boot,.008)
ball((0,-.284,1.362),(.49,.391,.422),skin,.012)
for i in [-1,1]:
 ball((i*.146,-.66,1.46),.037,black)
 ball((i*.414,-.362,1.257),(.132,.207,.224),white,.042)
ball((0,-.668,1.372),(.088,.068,.078),nose,.01)
# sculpted beard, top edge parted around the nose
def beard(u,v):
 x=u*(.558-.244*v**2);y=-.804+.29*u*u+.086*(v-.58)**2+.052*v*v;z=1.307+.112*sin(abs(u)*2.18)-v*(.597-.086*u*u)
 return V((x,y,z))
vs=[];fs=[]
for i in range(81):
 for j in range(41):
  u=i/40-1;v=j/40;x,y,z=beard(u,v)
  vs.append((x,y+.088,z))
  if i*j:
   k=i*41+j;fs.append((k-42,k-41,k,k-1))
o=geo('Beard base',vs,fs,white);sol=o.modifiers.new('Soft volume','SOLIDIFY');sol.thickness=.147;sol.offset=1
vs=[];fs=[]
for j in range(29000):
 u=R.uniform(-1,1);v=R.random()**1.1
 p=beard(u,v);p.y+=R.uniform(-.018,.065)
 phase=R.uniform(0,tau);length=R.uniform(.07,.16);rr=R.uniform(.002,.011);w=R.uniform(.001,.0028)
 if v<.2:length*=.84
 for k in range(8):
  t=k/7;idx=len(vs);x=p.x+(.097*t*u*(1-v)-.14*t*u*v)+rr*sin(phase+t*4);y=p.y-.038*sin(t*2.6)+rr*cos(phase+t*5);z=p.z-length*t+.03*sin(phase)*(1-v)*t
  vs.extend([(x-w*(1-t),y,z),(x+w*(1-t),y,z)])
  if k:fs.append((idx-2,idx-1,idx+1,idx))
geo('Beard - brushed ivory fibers',vs,fs,white)
path([(0,-.106,1.574,1),(-.011,-.082,1.731,.91),(-.124,-.04,1.882,.64),(-.384,-.034,1.91,.37),(-.636,-.107,1.621,.077)],.493,claret)
for j in range(40):
 t=j*tau/40;ball((.482*cos(t),-.119+.435*sin(t),1.637+.043*cos(t)),(.112,.126,.11),white,.031)
ball((-.669,-.154,1.542),.148,white,.041)
move(a,old,(-1.846,-2.831,0),.104)
a,old=rig('Cinnamon - round reindeer')
limbs(True)
ball((0,0,.79),(.785,.681,.732),caramel,.067)
head,pr=rig('Reindeer - tilt')
ball((0,0,0),(.443,.395,.464),caramel,.056)
for i in [-1,1]:
 ball((i*.499,-.027,.159),(.243,.123,.133),caramel,.042).rotation_euler.y=-i*.46
 ball((i*.519,-.132,.172),(.176,.039,.072),bark,.013).rotation_euler.y=-i*.46
 pts=[(i*.165,.026,.336),(i*.204,.034,.53),(i*.244,.035,.693),(i*.192,.033,.84)]
 path(pts,.082,bark);ball(pts[-1],.082,bark)
 for origin,tip in [(pts[1],(i*.424,.017,.598)),(pts[2],(i*.377,.025,.816))]:
  path([origin,tip],.071,bark);ball(tip,.071,bark)
 ball((i*.131,-.41,.084),.039,black)
ball((0,-.317,-.15),(.346,.27,.283),caramel,.044)
ball((0,-.606,-.058),(.097,.095,.096),ruby,.015)
path([(-.09,-.613,-.2),(0,-.61,-.244),(.086,-.61,-.214)],.011,ink)
move(head,pr,(.021,-.351,1.399),-.08);head.rotation_euler.y=.102
move(a,old,(1.95,-2.83,0),-.07)

# Raise framing margin under the swinging feet
cam=s.camera;cam.name='Open card';cam.location=(2,-18.9,6.22);cam.rotation_euler=(V((0,0,2.14))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=44
b.ops.object.camera_add(location=(.5,-13.75,2.88));c=s.camera=b.context.object;c.name='Friends';c.rotation_euler=(V((.04,-2.85,.92))-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=55
c.data.dof.use_dof=True;c.data.dof.focus_distance=(c.location-V((0,-3.36,.85))).length;c.data.dof.aperture_fstop=.47
d=b.data.lights.new('Front silk','AREA');d.energy=136;d.color=(1,.84,.72);o=b.data.objects.new('Front silk',d);s.collection.objects.link(o);o.location=(1,-6.5,1.2);d.size=4;o.rotation_euler=(V((0,-3,.65))-o.location).to_track_quat('-Z','Y').to_euler()
s.render.resolution_x=1800;s.render.resolution_y=900;s.cycles.samples=112;s.render.filepath='//Friends.png'
s.camera.data.lens=52;s.camera.data.dof.aperture_fstop=.32
import bpy as b,os
s=b.context.scene
for o in list(s.objects):
 if o.name.startswith('Beard base'):
  o.modifiers[0].offset=-1
  for v in o.data.vertices:
   v.co.x*=.92;v.co.z=.96+.88*(v.co.z-.96)
 if o.parent and o.parent.name.startswith("Jolly") and abs(o.location.z-1.372)<.001:o.location.y-=.102
 if o.parent:continue
 x,y,z=o.location
 if o.type=='CURVE' and len(o.data.splines[0].points):x,y,z=o.data.splines[0].points[0].co.xyz
 if 2.53<abs(x)<3.04 and .8<y<1.4 and .16<z<2.48:o.location.x+=.78 if x>0 else -.78
s.render.filepath='//December.png';s.cycles.samples=66;s.cycles.adaptive_threshold=.031;s.render.resolution_x=1600;s.render.resolution_y=880
import bpy as b,os
s=b.context.scene
for o in s.objects:
 if o.parent and o.parent.name.startswith("Reindeer - tilt") and abs(o.location.z-.084)<.001:
  o.location.y-=.025;o.scale*=1.08
 if o.name.startswith('Beard - brushed'):o.visible_shadow=False
s.render.filepath='//Jolly.png'
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Jolly.blend'),compress=True)