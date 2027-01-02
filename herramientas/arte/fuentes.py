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
    # --- Mas disenos (boda, XV y otros) ---
    'caprasimo': ('Caprasimo-Regular.ttf', None, None, TODO),
    'alegreya-sans': ('AlegreyaSans-Medium.ttf', None, None, TODO),
    'alegreya-sans-b': ('AlegreyaSans-ExtraBold.ttf', None, None, TODO),
    'mn-reja': ('Sevillana-Regular.ttf', None, 'MN Reja', TODO),
    'mn-placa': ('MarcellusSC-Regular.ttf', None, 'MN Placa', TODO),
    'b612-mono': ('B612Mono-Regular.ttf', None, None, TODO),
    'b612-mono-b': ('B612Mono-Bold.ttf', None, None, TODO),
    'mn-tablero': ('SairaExtraCondensed-SemiBold.ttf', None, 'MN Tablero', TODO),
    'manufacturing-consent': ('ManufacturingConsent-Regular.ttf', None, None, TODO),
    'mn-titular': ('PlayfairDisplaySC-Black.ttf', None, 'MN Titular', TODO),
    'old-standard': ('OldStandard-Regular.ttf', None, None, TODO),
    'old-standard-i': ('OldStandard-Italic.ttf', None, None, TODO),
    'old-standard-b': ('OldStandard-Bold.ttf', None, None, TODO),
    'instrument-serif': ('InstrumentSerif-Regular.ttf', None, None, TODO),
    'instrument-serif-i': ('InstrumentSerif-Italic.ttf', None, None, TODO),
    'mn-lino': ('TenorSans-Regular.ttf', None, 'MN Lino', TODO),
    'covered-by-your-grace': ('CoveredByYourGrace.ttf', None, None, TODO),
    'fraunces-i': ('Fraunces-Italic[SOFT,WONK,opsz,wght].ttf', dict(SOFT=60, WONK=1, opsz=110, wght=380), None, TODO),
    'shrikhand': ('Shrikhand-Regular.ttf', None, None, TODO),
    'archivo': ('Archivo[wdth,wght].ttf', dict(wdth=100, wght=(400, 700)), None, TODO),
    'archivo-c': ('Archivo[wdth,wght].ttf', dict(wdth=62, wght=(500, 900)), None, TODO),
    'mn-ritmo': ('Righteous-Regular.ttf', None, 'MN Ritmo', TODO),
    'mn-hechizo': ('MysteryQuest-Regular.ttf', None, 'MN Hechizo', TODO),
    'mn-cuento': ('ElsieSwashCaps-Regular.ttf', None, 'MN Cuento', TODO),
    'mn-pluma': ('Fondamento-Regular.ttf', None, 'MN Pluma', TODO),
    'mn-charra': ('OleoScriptSwashCaps-Bold.ttf', None, 'MN Charra', TODO),
    'sancreek': ('Sancreek-Regular.ttf', None, None, TODO),
    'mn-marea': ('Sail-Regular.ttf', None, 'MN Marea', TODO),
    'aboreto': ('Aboreto-Regular.ttf', None, None, TODO),
    'bellefair': ('Bellefair-Regular.ttf', None, None, TODO),
    'ballet': ('Ballet[opsz].ttf', dict(opsz=40), None, TODO),
    'mn-liston': ('PetitFormalScript-Regular.ttf', None, 'MN Liston', TODO),
    'mn-trazo': ('Sacramento-Regular.ttf', None, 'MN Trazo', TODO),
    'tilt-neon': ('TiltNeon[XROT,YROT].ttf', dict(XROT=0, YROT=0), None, TODO),
    'rozha-one': ('RozhaOne-Regular.ttf', None, None, TODO),
    'bagel-fat-one': ('BagelFatOne-Regular.ttf', None, None, TODO),
    'mn-cuna': ('Quicksand[wght].ttf', dict(wght=(500, 700)), 'MN Cuna', TODO),
    'fredoka': ('Fredoka[wdth,wght].ttf', dict(wdth=100, wght=(400, 600)), None, TODO),
    'mn-estambre': ('LilyScriptOne-Regular.ttf', None, 'MN Estambre', TODO),
    'cormorant-upright': ('CormorantUpright-Medium.ttf', None, None, TODO),
    'mn-marmol': ('Forum-Regular.ttf', None, 'MN Marmol', TODO),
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
