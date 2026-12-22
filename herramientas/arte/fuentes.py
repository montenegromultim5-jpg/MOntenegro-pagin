"""Recorta las tipografias (licencia SIL OFL o Apache) a los caracteres del espanol y las guarda como woff2.
Las que tienen nombre reservado salen con otro nombre, como pide la licencia para las versiones recortadas.
Uso: python fuentes.py <carpeta con los .ttf> <carpeta de salida> [nombre...]"""
import io
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

COMUN = list(range(0x20, 0x7f)) + [0xa1, 0xaa, 0xab, 0xb0, 0xb7, 0xba, 0xbb, 0xbf, 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2026]
ESPANOL = [ord(c) for c in 'áéíóúüñÁÉÍÓÚÜÑçÇèàòêâôëïöäÖ']
TODO = COMUN + list(range(0xc0, 0x100))
BASICO = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'clig', 'rlig', 'lnum', 'onum']
# archivo de salida: (archivo original, ejes, nombre nuevo si el original esta reservado, caracteres)
F = {
    'windsong': ('WindSong-Medium.ttf', None, None, COMUN + ESPANOL),
    'mn-fina': ('Italiana-Regular.ttf', None, 'MN Fina', [c for c in TODO if not 0x30 <= c <= 0x39]),  # su 1 parece una I: los numeros salen en Cormorant
    'bodoni-moda': ('BodoniModa[opsz,wght].ttf', dict(opsz=28, wght=500), None, TODO),
    'imperial-script': ('ImperialScript-Regular.ttf', None, None, TODO),
    'mn-rosal': ('Milonga-Regular.ttf', None, 'MN Rosal', TODO),
    'grenze-gotisch': ('GrenzeGotisch[wght].ttf', dict(wght=400), None, TODO),
    'dynapuff': ('DynaPuff[wdth,wght].ttf', dict(wdth=100, wght=600), None, TODO),
    'mn-losa': ('AlfaSlabOne-Regular.ttf', None, 'MN Losa', TODO),
    'bahiana': ('Bahiana-Regular.ttf', None, None, TODO),
    'mn-marquesina': ('Limelight-Regular.ttf', None, 'MN Marquesina', TODO),
    'poiret-one': ('PoiretOne-Regular.ttf', None, None, TODO),
    'mn-compas': ('JosefinSans[wght].ttf', dict(wght=(300, 600)), 'MN Compas', TODO),
    'homemade-apple': ('HomemadeApple-Regular.ttf', None, None, COMUN + ESPANOL),
    'courier-prime': ('CourierPrime-Regular.ttf', None, None, TODO),
    'mn-antigua': ('IMFeGPit28P.ttf', None, 'MN Antigua', COMUN + ESPANOL),
}

if __name__ == '__main__':
    src, out = sys.argv[1:3]
    os.makedirs(out, exist_ok=True)
    for n, (f, ejes, nuevo, chars) in F.items():
        if len(sys.argv) > 3 and n not in sys.argv[3:]:
            continue
        ft = TTFont(os.path.join(src, f))
        if ejes:
            ft = instancer.instantiateVariableFont(ft, ejes)
            b = io.BytesIO()
            ft.save(b)
            b.seek(0)
            ft = TTFont(b)
        o = subset.Options()
        o.flavor = 'woff2'
        o.layout_features = BASICO
        o.hinting = False
        o.desubroutinize = True
        o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14, 16]
        o.drop_tables += ['FFTM']
        s = subset.Subsetter(o)
        s.populate(unicodes=chars)
        s.subset(ft)
        if nuevo:
            for r in list(ft['name'].names):
                if r.nameID in (1, 4, 16):
                    r.string = nuevo
                elif r.nameID in (3, 6):
                    r.string = nuevo.replace(' ', '') + '-Regular'
        p = os.path.join(out, n + '.woff2')
        subset.save_font(ft, p, o)
        t = TTFont(p)['name']
        print('%-16s %3d KB | %s | %s' % (n, os.path.getsize(p) // 1024, t.getDebugName(1), str(t.getDebugName(0)).replace('\n', ' ')[:90]))
