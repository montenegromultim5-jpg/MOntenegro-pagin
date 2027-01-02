"""Boda "Vinilo": tornamesa vista desde arriba. Uso: python vinilo.py disco|brazo|madera|funda [color] [escala]"""
import sys
from formas import *


def hace(p, c='', esc=1.0):
    limpia(); png = os.path.join(TMP, 'vn-%s-%s.png' % (p, c)); S = lambda n: os.path.join(ARTE, 'vinilo-' + n + '.webp'); al = metal('al', '#c9ccd2', .26); ne = mat('ne', Base_Color=col('#17171a'), Roughness=.42)[0]
    if p == 'disco':                                                          # plato con puntos, disco negro con surcos: el reflejo se queda quieto y solo gira la etiqueta
        torno([(0, 0), (2.02, 0), (2.10, .02), (2.12, .07), (2.12, .20), (2.09, .245), (2.0, .25), (0, .25)], al, 200, recto=True)
        for f in range(2):
            for k in range(150): a = 2 * math.pi * (k + .5 * f) / 150; esfera((2.122 * math.cos(a), 2.122 * math.sin(a), .09 + .075 * f), .022, ne, 8)
        m, b = mat('vinil', Base_Color=col('#0c0c0e'), Roughness=.20, Specular_IOR_Level=.7, Coat_Weight=.35, Coat_Roughness=.12); nt = m.node_tree; tx = nt.nodes.new('ShaderNodeTexCoord'); w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.rings_direction = 'Z'; w.inputs['Scale'].default_value = 21; w.inputs['Distortion'].default_value = 0; bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .42; bu.inputs['Distance'].default_value = .010
        nt.links.new(tx.outputs['Object'], w.inputs['Vector']); nt.links.new(w.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
        surcos = [1.93, 1.66, 1.42, 1.17, .93]; pf = [(0, .262), (.68, .262)]; r = .70
        while r < 1.97: pf.append((r, .262 + (-.010 if min(abs(r - q) for q in surcos) < .012 else 0))); r += .006
        torno(pf + [(1.985, .262), (2.0, .256), (2.0, .25)], m, 256, recto=True); torno([(0, .264), (.685, .264), (.69, .262)], mat('et', Base_Color=col('#efe6d4'), Roughness=.7)[0], 128, recto=True); cilindro((0, 0, .33), .045, .18, al, bisel=.02)
        mundo('#60646e', .35, '#cfd6e6'); area((-4.5, 4.5, 7), (0, 0, 0), 1.6, 900, '#fff4e4', 5.5); area((5, -5, 6), (0, 0, 0), 1.2, 360, '#dfe8ff', 5); area((0, 0, 9), (0, 0, 0), 4, 90); camara((0, 0, 12), (0, 0, 0), orto=4.32); rinde(png, 1000 * esc, 1000 * esc, 48); webp(png, S('disco'), w=900, q=80)
    elif p == 'brazo':                                                        # pivote en el centro de la base; el tubo baja en S hasta la capsula
        torno([(0, 0), (.42, 0), (.44, .03), (.43, .10), (.33, .13), (.32, .30), (.29, .34), (0, .34)], al, recto=True); torno([(0, .34), (.17, .34), (.17, .58), (.14, .61), (0, .61)], ne, recto=True); pts = cm([(0, .95, .56), (0, .4, .57), (0, -.6, .58), (-.02, -1.7, .57), (-.16, -2.5, .55), (-.36, -3.05, .53), (-.40, -3.30, .52)], 90); tubo(pts, .058, al)
        cilindro((0, .98, .56), .25, .52, metal('cp', '#8f939b', .32), rot=(math.pi / 2, 0, 0), bisel=.03); cilindro((0, .70, .56), .17, .10, ne, rot=(math.pi / 2, 0, 0), bisel=.01); cp = junta([caja((0, -.22, 0), (.25, .46, .10), ne, .03), caja((0, -.28, -.08), (.17, .26, .10), metal('q', '#b8473a', .4), .02), tubo([(.12, -.38, .02), (.24, -.46, .03), (.34, -.45, .05)], .022, al)]); pone(cp, (-.40, -3.28, .50), (0, 0, math.radians(-14)))
        mundo('#70747e', .5, '#dfe5f0'); area((-4.5, 4.5, 7), (0, -1, 0), 2, 760, '#fff4e4'); area((5, -4, 5), (0, -1, 0), 1.6, 220, '#dfe8ff', 5); camara((-.02, -1.27, 12), (-.02, -1.27, 0), orto=5.2); rinde(png, 400 * esc, 1300 * esc, 40); webp(png, S('brazo'), w=300, q=82)
    elif p == 'madera':
        m, b = mat('nogal', Roughness=.38, Specular_IOR_Level=.5, Coat_Weight=.35, Coat_Roughness=.22); ruido_mat(m, b, 'Base Color', 1.9, '#331809', '#a2602f', 14, 1.1, p0=.28, p1=.74, estira=(1.7, .07, 1)); relieve_mat(m, b, 11, .16, .012, 12, estira=(7, .16, 1)); caja((0, 0, -.5), (14, 20, 1), m); mundo('#8f8a86', .55, '#ffffff'); area((-6, 7, 8), (0, 0, 0), 3, 1500, '#fff0dc'); area((5, -8, 6), (0, 0, 0), 4, 260, '#dfe6ff'); camara((0, 0, 12), (0, 0, 0), orto=9.5); rinde(png, 1000 * esc, 1500 * esc, 32); webp(png, S('madera'), w=900, q=62)


if __name__ == '__main__':
    a = sys.argv; e = [x for x in a[2:] if x.replace('.', '').isdigit()]; hace(a[1], ''.join(x for x in a[2:] if x not in e), float(e[0]) if e else 1.0)
