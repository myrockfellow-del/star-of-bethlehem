"""Blender 4.3 background export from Jolly.blend. Never save the simplified scene."""
import bpy as b, os
from mathutils import Vector, Matrix
from collections import defaultdict
s=b.context.scene
dest=os.path.dirname(os.path.realpath(__file__))
def export(name,objs,origin):
    parts=defaultdict(list)
    dg=b.context.evaluated_depsgraph_get()
    for o in objs:
        if o.type not in {'CURVE','MESH'} or o.name.startswith(('Velour','Beard - brushed')):continue
        mesh=b.data.meshes.new_from_object(o.evaluated_get(dg))
        mesh.transform(origin @ o.matrix_world)
        obj=b.data.objects.new('temp',mesh);s.collection.objects.link(obj)
        mat=mesh.materials[0]
        c=sum((v.co for v in mesh.vertices),Vector())/len(mesh.vertices)
        label='Torso'
        if name=='Santa':
            if abs(c.x)>.63 and c.z<1.2:label='ArmR' if c.x<0 else 'ArmL'
            elif c.x<-.6 and c.z>1.4:label='Pom'
            elif o.name.startswith('Beard'):label='Beard'
        if name=='Reindeer':
            if abs(c.x)<.12 and c.y<-.85:label='Nose'
            elif c.z>1.8:label='Antlers'
            elif c.z<.41 and abs(c.x)<.6:label='BootL' if c.x>0 else 'BootR'
        parts[(label,mat.name)].append(obj)
    done=[]
    for (label,mat),group in parts.items():
        b.ops.object.select_all(action='DESELECT')
        for ob in group:ob.select_set(True)
        ob=group[0];b.context.view_layer.objects.active=ob
        if len(group)>1:b.ops.object.join()
        ob.name=name+'_'+label+'_'+mat
        if len(ob.data.polygons)>200:
            mod=ob.modifiers.new('LOD','DECIMATE');mod.ratio=.055 if len(group)>15 else .16
            b.ops.object.modifier_apply(modifier=mod.name)
        m=b.data.materials[mat];ob.data.materials.clear();ob.data.materials.append(m)
        for f in ob.data.polygons:f.material_index=0
        done.append(ob)
    b.ops.object.select_all(action='DESELECT')
    for ob in done:ob.select_set(True)
    b.ops.export_scene.gltf(filepath=os.path.join(dest,name+'.glb'),use_selection=True,export_format='GLB',export_yup=True,export_attributes=False,export_texcoords=False)
    b.data.batch_remove(done)
for m in b.data.materials:
    if m.use_nodes:
        for n in list(m.node_tree.nodes):
            if n.type in {'BUMP','TEX_NOISE'}:m.node_tree.nodes.remove(n)
for name,key in [('Santa','Jolly - round Santa'),('Reindeer','Cinnamon - round reindeer')]:
    root=s.objects[key]
    export(name,list(root.children_recursive),root.matrix_world.inverted())
snow=[s.objects['Sphere.%03d'%j] for j in range(87,99)]+[o for o in s.objects if o.name.startswith('Cashmere af7246') and o.type=='CURVE']+[s.objects['Thread.007']]
export('Snowman',snow,Matrix.Translation((-.19,2.085,-.227)))
