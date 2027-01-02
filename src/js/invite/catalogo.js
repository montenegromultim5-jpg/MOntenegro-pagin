// Catalogo de disenos de invitacion. Lo usan la invitacion, la pagina de muestras y el panel.
// ev: eventos para los que queda bien (el primero es el suyo). m: su invitacion de muestra (muestra.js).
// colores: [id, nombre, papel, acento, segundo acento]. carrusel: estilo que usa si no se elige otro.
export const EVENTOS = [['boda', 'Boda'], ['xv', 'XV años'], ['bautizo', 'Bautizo y comunión'], ['bebe', 'Baby shower'], ['cumple', 'Cumpleaños'], ['gradua', 'Graduación'], ['aniversario', 'Aniversario']];
export const DISENOS = [
  // ---------- Boda ----------
  { id: 'botanica', nombre: 'Botánica', ev: 'boda bautizo aniversario', m: 'muestra', nota: 'Flores en acuarela y sobre con sello de lacre', carrusel: '3d',
    colores: [['salvia', 'Salvia y rosa', '#fbf8f2', '#5d7263', '#c98a80'], ['terracota', 'Terracota', '#fcf6ec', '#9a5232', '#c98a2f'], ['azul', 'Azul empolvado', '#f8f9fa', '#4a6688', '#9fb8d2'], ['vino', 'Vino', '#fcf6f3', '#7a2838', '#48685f']] },
  { id: 'tenango', nombre: 'Bordado', ev: 'boda cumple aniversario', m: 'muestra-tenango', nota: 'Animales y flores bordados a mano sobre manta', carrusel: 'tendedero',
    colores: [['color', 'De colores', '#efe6d2', '#c2203f', '#1f5fa8'], ['noche', 'Sobre negro', '#211c29', '#e8a92c', '#c2203f'], ['azul', 'Azul añil', '#f1eee4', '#1d4d8f', '#5c8fca'], ['rojo', 'Rojo carmín', '#f3e9d6', '#a3122c', '#dd6a78']] },
  { id: 'playa', nombre: 'Arena y mar', ev: 'boda aniversario', m: 'muestra-playa', nota: 'Nombres escritos en la arena y olas que se mueven', carrusel: 'baraja',
    colores: [['turquesa', 'Turquesa', '#ecd6ae', '#1f9aa6', '#e08f7c'], ['atardecer', 'Atardecer', '#f3cdb0', '#a8577a', '#d99a8f'], ['noche', 'Noche de luna', '#26324f', '#8fc4de', '#5f769f']] },
  // ---------- XV ----------
  { id: 'gala', nombre: 'Gala', ev: 'xv gradua', m: 'muestra-xv', nota: 'Satén, letras doradas y mariposas que vuelan', carrusel: '3d',
    colores: [['vino', 'Vino', '#3a0f1c', '#e9b99a', '#7a2338'], ['noche', 'Medianoche', '#101a33', '#e3c78f', '#2a3f73'], ['rosa', 'Rosa', '#f7e4e2', '#a4596a', '#d99aa2'], ['esmeralda', 'Esmeralda', '#07302b', '#e6cb8e', '#12594e']] },
  // ---------- Bautizo y comunion ----------
  { id: 'talavera', nombre: 'Talavera', ev: 'bautizo boda', m: 'muestra-bautizo', nota: 'Azulejos pintados a mano que se voltean', carrusel: '3d',
    colores: [['cobalto', 'Azul cobalto', '#f8f5ec', '#23449a', '#e0a32e'], ['verde', 'Verde olivo', '#f8f5e9', '#3f6a45', '#d8942c'], ['rosa', 'Rosa y gris', '#fbf5f1', '#a34f5f', '#8a9aa8']] },
  { id: 'vitral', nombre: 'Vitral', ev: 'bautizo boda', m: 'muestra-comunion', nota: 'Un vitral que se ilumina y se abre', carrusel: '3d',
    colores: [['luz', 'Clásico', '#f8f3e8', '#7b2f3f', '#2f5d9a'], ['azul', 'Azul y oro', '#f5f5f0', '#2d5488', '#c9982f'], ['rosa', 'Rosa y oro', '#fbf3ef', '#a34a66', '#c9982f']] },
  // ---------- Baby shower ----------
  { id: 'nubes', nombre: 'Nubes', ev: 'bebe bautizo cumple', m: 'muestra-babyshower', nota: 'Papel recortado, globo y banderines con el nombre', carrusel: 'tendedero',
    colores: [['rosa', 'Rosa', '#ffe9e4', '#c0566b', '#f2b84b'], ['cielo', 'Cielo', '#e2f0fa', '#3d74a3', '#f2b84b'], ['menta', 'Menta', '#e4f4ec', '#3d8068', '#f0a860'], ['lavanda', 'Lavanda', '#eee8f8', '#7a5bab', '#f2b84b']] },
  // ---------- Cumpleanos ----------
  { id: 'fiesta', nombre: 'Papel picado', ev: 'cumple boda', m: 'muestra-cumple', nota: 'Cartel de feria con papel picado que se mueve', carrusel: 'baraja',
    colores: [['mexicano', 'Mexicano', '#fdf0d8', '#d81e6b', '#0f8f8c'], ['noche', 'Noche de feria', '#1c1440', '#ff4f8b', '#ffc53a'], ['atardecer', 'Atardecer', '#fff0dc', '#c8431f', '#1d5f7a']] },
  // ---------- Graduacion ----------
  { id: 'deco', nombre: 'Art déco', ev: 'gradua boda xv aniversario', m: 'muestra-graduacion', nota: 'Puertas doradas de los años veinte', carrusel: 'cinta',
    colores: [['noche', 'Medianoche y oro', '#0b1426', '#dcb667', '#1a2c50'], ['esmeralda', 'Esmeralda y oro', '#06231f', '#dfbd72', '#0f4a40'], ['marfil', 'Marfil y negro', '#f6f0e2', '#8a6a25', '#1d1b18'], ['vino', 'Vino y oro', '#2a0a12', '#dfb36c', '#5d1626']] },
  // ---------- Aniversario ----------
  { id: 'album', nombre: 'Álbum', ev: 'aniversario boda', m: 'muestra-aniversario', nota: 'Álbum de piel con fotos y letra a mano', carrusel: 'album',
    colores: [['cafe', 'Piel café', '#1f1a17', '#e2c48d', '#5a2f1c'], ['vino', 'Piel vino', '#221617', '#e6c08f', '#5c1a24'], ['verde', 'Piel verde', '#171d19', '#e0c78f', '#1f4634'], ['kraft', 'Papel kraft', '#d9b98c', '#5a3417', '#8a2f2a']] }
];
export const CARRUSELES = [
  ['', 'El que va con el diseño'], ['3d', 'Carrusel 3D'], ['tendedero', 'Fotos colgadas'], ['baraja', 'Baraja de fotos'], ['album', 'Álbum de hojas'], ['cinta', 'Cinta de cine'], ['cuadricula', 'Cuadrícula (todas a la vez)']
];
export const MAX_FOTOS = 20;
export function disenoDe(id) { return DISENOS.find((d) => d.id === id) || null; }
export function colorDe(d, id) { return d.colores.find((c) => c[0] === id) || d.colores[0]; }

// Lugar que ocupa un evento en los del diseno: 0 = es el suyo, 1 o mas = tambien le queda, -1 = no
export const esDe = (d, ev) => d.ev.split(' ').indexOf(ev);
export const eventoPropio = (d) => d.ev.split(' ')[0];
export const nombreEvento = (ev) => (EVENTOS.find((e) => e[0] === ev) || ['', ''])[1];
// Disenos para un evento: primero los suyos y luego los que tambien le quedan
export function disenosDe(ev) { return DISENOS.filter((d) => esDe(d, ev) === 0).concat(DISENOS.filter((d) => esDe(d, ev) > 0)); }
// Evento que se entiende de un encabezado como "Mis XV anos"
const PISTAS = [[/aniversario|bodas de|renovaci/i, 'aniversario'], [/cas(amos|an|ar)|boda/i, 'boda'], [/\bxv\b|quince|\b15\b/i, 'xv'], [/bautiz|presentaci|comuni|confirmaci/i, 'bautizo'], [/baby|beb|nacimiento/i, 'bebe'], [/gradu/i, 'gradua'], [/cumpl|celebr|fiesta|\b\d{1,2}\b/i, 'cumple']];
export function eventoDe(t) { const x = PISTAS.find((q) => q[0].test(t || '')); return x ? x[1] : ''; }
