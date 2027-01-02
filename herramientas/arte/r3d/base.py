"""Escena basica de Blender (Cycles por CPU) para el arte de las invitaciones."""
import math, os, sys, time
import bpy
import numpy as np
from mathutils import Vector, Matrix, Euler


def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception as e:
        print('sin denoiser', e)
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.max_bounces = 6
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('m'); sc.world = w
    return sc


def col(h, a=1.0):
    h = h.lstrip('#')
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (a,)


def mat(nombre, **kw):
    """Material principal; kw con los nombres de las entradas del nodo Principled (espacios como _)."""
    m = bpy.data.materials.new(nombre)
    try: m.use_nodes = True
    except Exception: pass
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for k, v in kw.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return m, b


def mundo(color='#ffffff', fuerza=0.6, arriba=None):
    w = bpy.context.scene.world
    try: w.use_nodes = True
    except Exception: pass
    nt = w.node_tree
    bg = next((n for n in nt.nodes if n.type == 'BACKGROUND'), None) or nt.nodes.new('ShaderNodeBackground')
    out = next((n for n in nt.nodes if n.type == 'OUTPUT_WORLD'), None) or nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(bg.outputs[0], out.inputs[0])
    bg.inputs[0].default_value = col(color); bg.inputs[1].default_value = fuerza
    if arriba:
        tc = nt.nodes.new('ShaderNodeTexCoord'); g = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB')
        nt.links.new(tc.outputs['Generated'], g.inputs[0]); nt.links.new(g.outputs['Z'], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0])
        r.color_ramp.elements[0].color = col(color); r.color_ramp.elements[1].color = col(arriba)
    return bg


def area(loc, mira=(0, 0, 0), tam=2.0, energia=100, color='#ffffff', tamy=None):
    l = bpy.data.lights.new('luz', 'AREA'); l.energy = energia; l.size = tam; l.color = col(color)[:3]
    if tamy: l.shape = 'RECTANGLE'; l.size_y = tamy
    o = bpy.data.objects.new('luz', l); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(mira) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def sol(hacia, energia=3.0, color='#ffffff', angulo=.03):
    """Luz de sol pareja; hacia = direccion en la que viaja la luz."""
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = energia; l.color = col(color)[:3]; l.angle = angulo
    o = bpy.data.objects.new('sol', l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector(hacia).to_track_quat('-Z', 'Y').to_euler(); return o


def camara(loc=(0, 0, 10), mira=(0, 0, 0), orto=None, lente=50, arriba='Y'):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(mira) - Vector(loc)).to_track_quat('-Z', arriba).to_euler()
    if orto: c.type = 'ORTHO'; c.ortho_scale = orto
    else: c.lens = lente
    bpy.context.scene.camera = o
    return o


def malla(nombre, V, F, m=None, suave=True):
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); me.update()
    if suave: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    return o


def rejilla(P, m=None, nombre='sup', cierra_u=False, cierra_v=False, suave=True, uv=True):
    """Superficie a partir de una rejilla de puntos P[u][v] = (x, y, z)."""
    P = np.asarray(P, float); nu, nv = P.shape[:2]
    V = P.reshape(-1, 3); F = []
    for i in range(nu if cierra_u else nu - 1):
        for j in range(nv if cierra_v else nv - 1):
            a, b = i * nv + j, ((i + 1) % nu) * nv + j; c, d = ((i + 1) % nu) * nv + (j + 1) % nv, i * nv + (j + 1) % nv
            F.append((a, b, c, d))
    o = malla(nombre, V, F, m, suave)
    if uv:
        u = o.data.uv_layers.new(name='uv'); k = 0
        for p in o.data.polygons:
            for li in p.loop_indices:
                vi = o.data.loops[li].vertex_index; u.data[li].uv = ((vi // nv) / max(1, nu - 1), (vi % nv) / max(1, nv - 1))
    return o


def grosor(o, t, despl=0.0):
    s = o.modifiers.new('g', 'SOLIDIFY'); s.thickness = t; s.offset = despl
    return o


def subdiv(o, n=2):
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = n; s.render_levels = n
    return o


def rinde(ruta, w, h, muestras=64):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = int(w), int(h), 100
    sc.cycles.samples = muestras; sc.render.filepath = ruta
    t = time.time(); bpy.ops.render.render(write_still=True); print('%s %dx%d %.1fs' % (os.path.basename(ruta), w, h, time.time() - t), flush=True)


def sombra(z=0.0, tam=30):
    """Piso invisible que solo recibe sombra (queda transparente en el dibujo)."""
    m, _ = mat('piso', Base_Color=(.5, .5, .5, 1), Roughness=1)
    o = malla('piso', [(-tam, -tam, z), (tam, -tam, z), (tam, tam, z), (-tam, tam, z)], [(0, 1, 2, 3)], m, False)
    o.is_shadow_catcher = True
    return o


def esfera(c, r, m, seg=48, esc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=c, scale=esc)
    o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o


def cilindro(c, r, h, m, seg=64, rot=(0, 0, 0), bisel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=c, rotation=rot)
    o = bpy.context.object; o.data.materials.append(m)
    if bisel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = 4; b.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40)); return o


def caja(c, t, m, bisel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot, scale=t)
    o = bpy.context.object; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if bisel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = 4; b.limit_method = 'ANGLE'
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return o


def tubo(pts, r, m, cerrado=False, res=6, radios=None, suave=True):
    """Hilo, cuerda o tubo que sigue los puntos."""
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True
    s = c.splines.new('NURBS' if suave else 'POLY'); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        s.points[i].co = (float(p[0]), float(p[1]), float(p[2]), 1)
        if radios is not None: s.points[i].radius = float(radios[i])
    s.use_cyclic_u = cerrado; s.use_endpoint_u = True; s.order_u = min(4, len(pts)) if suave else 2
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o


def hilos(tiras, r, m, res=2):
    """Muchos hilos en un solo objeto (bordado, pasto, pampas). tiras = lista de listas de puntos (x, y, z[, radio])."""
    c = bpy.data.curves.new('h', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.resolution_u = 2; c.use_fill_caps = True
    for pts in tiras:
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            s.points[i].co = (float(p[0]), float(p[1]), float(p[2]), 1)
            if len(p) > 3: s.points[i].radius = float(p[3])
        s.use_smooth = True
    o = bpy.data.objects.new('h', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o


def ruido_mat(m, b, entrada='Base Color', escala=5.0, c1='#888888', c2='#ffffff', det=6.0, dist=0.0, p0=.35, p1=.65, coord='Object', estira=(1, 1, 1)):
    """Mancha un material con ruido entre dos colores."""
    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexNoise'); r = nt.nodes.new('ShaderNodeValToRGB'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    n.inputs['Scale'].default_value = escala; n.inputs['Detail'].default_value = det; n.inputs['Distortion'].default_value = dist; mp.inputs['Scale'].default_value = estira
    r.color_ramp.elements[0].position = p0; r.color_ramp.elements[1].position = p1; r.color_ramp.elements[0].color = col(c1); r.color_ramp.elements[1].color = col(c2)
    nt.links.new(tc.outputs[coord], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector']); nt.links.new(n.outputs['Fac' if 'Fac' in n.outputs else 0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs[entrada])
    return n, r


def relieve_mat(m, b, escala=40.0, fuerza=.3, dist=.02, det=8.0, coord='Object', tipo='NOISE', estira=(1, 1, 1)):
    """Textura con relieve (piel, yeso, gamuza, arena)."""
    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexNoise' if tipo == 'NOISE' else 'ShaderNodeTexVoronoi'); bu = nt.nodes.new('ShaderNodeBump'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    n.inputs['Scale'].default_value = escala; mp.inputs['Scale'].default_value = estira
    if tipo == 'NOISE': n.inputs['Detail'].default_value = det
    bu.inputs['Strength'].default_value = fuerza; bu.inputs['Distance'].default_value = dist
    prev = b.inputs['Normal'].links[0].from_socket if b.inputs['Normal'].links else None
    nt.links.new(tc.outputs[coord], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector']); nt.links.new(n.outputs[0], bu.inputs['Height'])
    if prev: nt.links.new(prev, bu.inputs['Normal'])
    nt.links.new(bu.outputs[0], b.inputs['Normal']); return bu


def tejido_mat(m, b, periodo=.05, fuerza=.5, dist=.012, coord='Object', irregular=1.2):
    """Relieve de tela tejida (trama y urdimbre) con hilos de grueso disparejo."""
    nt = m.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); prev = None; su = nt.nodes.new('ShaderNodeMath'); su.operation = 'MAXIMUM'
    for i, eje in enumerate('XY'):
        w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = eje; w.inputs['Scale'].default_value = 2 * math.pi / (20 * periodo); w.inputs['Distortion'].default_value = irregular; w.inputs['Detail'].default_value = 2; w.inputs['Detail Scale'].default_value = .6
        nt.links.new(tc.outputs[coord], w.inputs['Vector']); nt.links.new(w.outputs['Fac' if 'Fac' in w.outputs else 1], su.inputs[i])
    bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = fuerza; bu.inputs['Distance'].default_value = dist; nt.links.new(su.outputs[0], bu.inputs['Height'])
    if b.inputs['Normal'].links: nt.links.new(b.inputs['Normal'].links[0].from_socket, bu.inputs['Normal'])
    nt.links.new(bu.outputs[0], b.inputs['Normal']); return su


def metal(nombre, c, rug=.22, **kw):
    return mat(nombre, Base_Color=col(c), Metallic=1.0, Roughness=rug, **kw)[0]


def estudio(fuerza=1.0, color='#ffffff', fondo='#8b8f98', f_fondo=.35):
    """Luces de estudio: cajas blancas que se reflejan en el metal, las perlas y el saten."""
    mundo(fondo, f_fondo, '#ffffff')
    area((-5, 5, 7), tam=3.2, energia=520 * fuerza, color=color); area((6, 2, 5), tam=1.6, energia=170 * fuerza, tamy=5); area((0, -7, 6), tam=5, energia=130 * fuerza, tamy=1.6)


def orilla(im, f=.12, tope=235):
    """Desvanece la sombra antes de la orilla (si no, se nota un rectangulo). Lo solido no se toca."""
    a = np.asarray(im.convert('RGBA')).copy(); h, w = a.shape[:2]; m = max(2, f * min(w, h)); x = np.minimum(np.arange(w), np.arange(w)[::-1]) / m; y = np.minimum(np.arange(h), np.arange(h)[::-1]) / m
    r = np.clip(x, 0, 1)[None] * np.clip(y, 0, 1)[:, None]; r = r * r * (3 - 2 * r); al = a[..., 3].astype(float); a[..., 3] = np.where(al < tope, al * r, al).round().astype('uint8')
    from PIL import Image
    return Image.fromarray(a, 'RGBA')


def empareja(png, oscuro=105):
    """Iguala la luz de las orillas izquierda y derecha de una tira que se repite, para que no se vea la union (se fija solo en el fondo, no en el bordado)."""
    from PIL import Image
    im = Image.open(png).convert('RGBA'); A = np.asarray(im).astype(float); w = A.shape[1]; k = max(3, round(w * .012)); iz, de = A[:, :k, :3].mean(1), A[:, -k:, :3].mean(1); ok = (iz.mean(1) < oscuro) & (de.mean(1) < oscuro) & (A[:, 0, 3] > 250)
    d = np.median((iz - de)[ok], axis=0); A[..., :3] = np.clip(A[..., :3] + d * np.linspace(-.5, .5, w)[None, :, None], 0, 255); print('union', d.round(1)); Image.fromarray(A.round().astype('uint8'), 'RGBA').save(png)


def webp(png, out, w=None, h=None, q=82, qa=85, recorta=False, margen=2, fin=0):
    """PNG del render -> webp para la pagina. recorta: quita lo transparente de las orillas."""
    from PIL import Image
    im = Image.open(png).convert('RGBA')
    if fin: im = orilla(im, fin)
    if recorta:
        b = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox(); b = (max(0, b[0] - margen), max(0, b[1] - margen), min(im.width, b[2] + margen), min(im.height, b[3] + margen)); im = im.crop(b)
    if w or h:
        h = h or round(im.height * w / im.width); w = w or round(im.width * h / im.height); im = im.resize((int(w), int(h)), Image.LANCZOS)
    if im.getchannel('A').getextrema()[0] == 255: im = im.convert('RGB')
    im.save(out, quality=q, alpha_quality=qa, method=6, exact=False); print(os.path.basename(out), im.size, os.path.getsize(out) // 1024, 'KB', flush=True); return im


ARTE = os.environ.get('R3D_ARTE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/arte')
TMP = os.environ.get('R3D_TMP', '/tmp')
