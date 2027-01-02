// Invitaciones de muestra incluidas en la pagina. No usan la nube: los nombres y datos son inventados
// y la fecha siempre queda unos meses adelante para que la cuenta regresiva funcione.
// ?inv=muestras abre la pagina con todas; ?inv=<id> una muestra; &p=<color> y &i=familia la cambian.
import { disenoDe, colorDe } from './catalogo.js';
import { NUEVAS } from './muestras-nuevas.js';
const MN = window.MN;
export const GALERIA_ID = 'muestras';

const MAPA = 'https://www.google.com/maps/search/?api=1&query=Capulhuac%20de%20Mirafuentes';
const LUGAR = 'Capulhuac de Mirafuentes, Edo. Méx.';
const PARROQUIA = { nombre: 'Parroquia de San Bartolomé Apóstol', direccion: 'Centro, ' + LUGAR, mapa: '' };

// Cada muestra: tipo (para la lista), diseno (ver catalogo.js), musica, dias/dia/hora de la fecha,
// fotos (que fotos del portafolio le quedan), invitado de ejemplo y los datos de la invitacion. Las demas estan en muestras-nuevas.js.
const PRIMERAS = [
  {
    id: 'muestra', tipo: 'Boda', wa: 'boda', diseno: 'botanica', port: /boda/i, musica: 'cancion.mp3',
    dias: 110, dia: 6, hora: '17:00', invitado: { nombre: 'Familia Hernández López', pases: 4, mesa: '7' },
    datos: {
      titulo: '¡Nos casamos!', nombres: 'Mariana & Emiliano',
      frase: 'Desde que nos conocimos supimos que este día llegaría.\nNos encantaría que lo vivieras con nosotros.',
      padres: 'Rosa Elena Martínez y Jorge Ruiz\nLaura Gómez y Fernando Salas', padrinos: 'Ana Sofía Vega y Ricardo Mendoza',
      lugares: [Object.assign({ tipo: 'Ceremonia religiosa', hora: '17:00' }, PARROQUIA), { tipo: 'Recepción', hora: '19:30', nombre: 'Jardín Los Encinos', direccion: LUGAR, mapa: MAPA }],
      itinerario: [['17:00', 'Ceremonia religiosa'], ['19:30', 'Cóctel de bienvenida'], ['20:30', 'Entrada de los novios'], ['21:00', 'Cena'], ['22:00', '¡A bailar!']],
      vestimenta: 'Formal', vestimentaNota: 'Con cariño, te pedimos reservar el color blanco para la novia.', colores: ['#c9b79c', '#8a9a7b', '#2f3a4a', '#e7d3c3'],
      regalos: { texto: 'Tu presencia es nuestro mejor regalo. Si deseas tener un detalle con nosotros, habrá lluvia de sobres el día del evento o puedes usar estos datos:', banco: { titular: 'Mariana Ruiz Martínez', banco: 'Banco de ejemplo', clabe: '123456789012345678' } },
      hashtag: '#MarianaYEmiliano', maxPersonas: 4
    }
  },
  {
    id: 'muestra-xv', tipo: 'XV años', wa: 'XV años', diseno: 'gala', port: /xv|quince/i, musica: 'vals.mp3',
    dias: 80, dia: 6, hora: '18:00', invitado: { nombre: 'Familia Ramírez Ortega', pases: 3, mesa: '12' },
    datos: {
      titulo: 'Mis XV años', nombres: 'Valentina', sello: 'XV',
      frase: 'Hay momentos que se esperan toda la vida.\nQuiero compartir contigo la noche en que cumplo quince años.',
      padres: 'Laura Sánchez Ortiz\nRoberto Morales Díaz', padresTitulo: 'Con la bendición de mis padres', padrinos: 'Patricia Ortega y Luis Ramírez',
      lugares: [Object.assign({ tipo: 'Misa de acción de gracias', hora: '18:00' }, PARROQUIA), { tipo: 'Recepción', hora: '20:00', nombre: 'Salón Las Magnolias', direccion: LUGAR, mapa: MAPA }],
      itinerario: [['18:00', 'Misa de acción de gracias'], ['20:00', 'Recepción'], ['20:45', 'Vals con mis chambelanes'], ['21:30', 'Cena'], ['22:30', '¡A bailar!']],
      vestimenta: 'Formal', vestimentaNota: 'El color lila está reservado para la quinceañera.', colores: ['#c9c9d1', '#2f3a4a', '#e8c7c8', '#1f1f24'],
      regalos: { texto: 'Tu presencia es mi mejor regalo. Si deseas tener un detalle conmigo, habrá lluvia de sobres el día de la fiesta.' },
      hashtag: '#MisXVValentina', maxPersonas: 4
    }
  },
  {
    id: 'muestra-bautizo', tipo: 'Bautizo', wa: 'bautizo', diseno: 'talavera', port: /bauti/i, musica: 'cuna.mp3',
    dias: 45, dia: 6, hora: '12:00', invitado: { nombre: 'Familia Vázquez Reyes', pases: 4, mesa: '3' },
    datos: {
      titulo: 'Mi bautizo', nombres: 'Santiago', sello: 'S',
      frase: 'Con la bendición de Dios y el amor de mi familia\nrecibiré el sacramento del bautismo. ¡Acompáñame!',
      padres: 'Andrea López Reyes\nMiguel Torres Vega', padresTitulo: 'Mis papás', padrinos: 'Gabriela Torres y Daniel Vázquez',
      lugares: [Object.assign({ tipo: 'Ceremonia religiosa', hora: '12:00' }, PARROQUIA), { tipo: 'Comida', hora: '14:00', nombre: 'Jardín El Olivo', direccion: LUGAR, mapa: MAPA }],
      itinerario: [['12:00', 'Bautizo'], ['14:00', 'Comida'], ['16:00', 'Pastel'], ['16:30', 'Convivio familiar']],
      vestimenta: 'Casual elegante', vestimentaNota: 'Si gustas, acompáñanos con colores claros.', colores: ['#dfe9f2', '#f4efe6', '#c9d6c3', '#e9dcc9'],
      regalos: { texto: 'Tu cariño es mi mejor regalo. Si quieres tener un detalle conmigo, habrá una mesa para recibir tus sobres.' },
      hashtag: '#BautizoDeSantiago', maxPersonas: 5
    }
  },
  {
    id: 'muestra-comunion', tipo: 'Primera Comunión', wa: 'primera comunión', diseno: 'vitral', port: /comuni/i, musica: 'cancion.mp3',
    dias: 60, dia: 6, hora: '11:00', invitado: { nombre: 'Familia Gil Moreno', pases: 2, mesa: '5' },
    datos: {
      titulo: 'Mi Primera Comunión', nombres: 'Daniela', sello: 'D',
      frase: 'Recibiré a Jesús por primera vez en mi corazón.\nMe hará muy feliz que me acompañes a dar gracias.',
      padres: 'Claudia Mejía Rojas\nArturo Flores Gil', padresTitulo: 'Mis papás', padrinos: 'Mónica Rojas y Fernando Gil',
      lugares: [Object.assign({ tipo: 'Misa', hora: '11:00' }, PARROQUIA), { tipo: 'Recepción', hora: '13:30', nombre: 'Jardín Los Encinos', direccion: LUGAR, mapa: MAPA }],
      itinerario: [['11:00', 'Misa de Primera Comunión'], ['13:30', 'Comida'], ['15:30', 'Pastel y convivio']],
      vestimenta: 'Casual elegante', colores: ['#f4efe6', '#e2cfa6', '#c9d6c3', '#dfe9f2'],
      regalos: { texto: 'Tu compañía es mi mejor regalo.' },
      hashtag: '#MiPrimeraComunionDaniela', maxPersonas: 4
    }
  },
  {
    id: 'muestra-babyshower', tipo: 'Baby shower', wa: 'baby shower', diseno: 'nubes', port: /baby|embaraz|maternidad/i, musica: 'cuna.mp3',
    dias: 30, dia: 6, hora: '16:00', invitado: { nombre: 'Familia Morales Cruz', pases: 2 },
    datos: {
      titulo: 'Baby shower', nombres: 'Emma', sello: 'E',
      frase: 'Muy pronto llegará a llenar nuestra casa de alegría.\nVen a celebrar con nosotros la dulce espera.',
      padres: 'Karla Méndez y Jorge Castillo', padresTitulo: 'Sus papás',
      lugares: [{ tipo: 'Celebración', hora: '16:00', nombre: 'Terraza Los Girasoles', direccion: LUGAR, mapa: MAPA }],
      itinerario: [['16:00', 'Bienvenida'], ['16:30', 'Juegos y dinámicas'], ['17:30', 'Merienda'], ['18:30', 'Abrimos los regalos']],
      vestimenta: 'Casual', vestimentaNota: 'Ven cómodo y con muchas ganas de celebrar.', colores: ['#f3c9cf', '#fbe7d9', '#e9dcc9', '#dfe9f2'],
      regalos: { texto: 'Si deseas consentir a Emma, aquí van algunas ideas: pañales etapa 2, toallitas y ropita de 3 a 6 meses.' },
      hashtag: '#LaDulceEsperaDeEmma', maxPersonas: 3
    }
  },
  {
    id: 'muestra-cumple', tipo: 'Cumpleaños', wa: 'cumpleaños', diseno: 'fiesta', port: /cumple/i, musica: 'fiesta.mp3',
    dias: 25, dia: 6, hora: '15:00', invitado: { nombre: 'Familia Domínguez', pases: 4, mesa: '2' },
    datos: {
      titulo: '¡Celebremos mis 50!', nombres: 'Ernesto', sello: '50',
      frase: 'Medio siglo de vida, de amigos y de buenas historias.\nQuiero celebrarlo contigo como se debe.',
      lugares: [{ tipo: 'Fiesta', hora: '15:00', nombre: 'Quinta Los Arcos', direccion: LUGAR, mapa: MAPA }],
      itinerario: [['15:00', 'Bienvenida'], ['16:00', 'Comida'], ['18:00', 'Pastel y brindis'], ['19:00', '¡A bailar!']],
      vestimenta: 'Casual', vestimentaNota: 'Ven cómodo y listo para bailar.',
      hashtag: '#Los50DeErnesto', maxPersonas: 4
    }
  },
  {
    id: 'muestra-graduacion', tipo: 'Graduación', wa: 'graduación', diseno: 'deco', port: /gradua/i, musica: 'fiesta.mp3',
    dias: 70, dia: 5, hora: '17:00', invitado: { nombre: 'Familia Castañeda Ruiz', pases: 3, mesa: '9' },
    datos: {
      titulo: '¡Me gradúo!', nombres: 'Alejandro', sello: 'A',
      frase: 'Después de años de esfuerzo, por fin llegó el día.\nGracias por ser parte del camino; me encantaría celebrarlo contigo.',
      padres: 'María Elena Ruiz\nJavier Castañeda', padresTitulo: 'Con el orgullo de mis papás',
      lugares: [{ tipo: 'Ceremonia de graduación', hora: '17:00', nombre: 'Auditorio Municipal', direccion: 'Centro, ' + LUGAR, mapa: MAPA }, { tipo: 'Fiesta', hora: '20:00', nombre: 'Salón Las Magnolias', direccion: LUGAR, mapa: MAPA }],
      itinerario: [['17:00', 'Ceremonia de graduación'], ['20:00', 'Recepción'], ['21:00', 'Cena'], ['22:00', '¡A celebrar!']],
      vestimenta: 'Formal',
      hashtag: '#AlejandroSeGradua', maxPersonas: 4
    }
  },
  {
    id: 'muestra-aniversario', tipo: 'Aniversario', wa: 'aniversario', diseno: 'album', port: /aniversario/i, musica: 'vals.mp3',
    dias: 90, dia: 6, hora: '13:00', invitado: { nombre: 'Familia Salinas Martínez', pases: 4, mesa: '4' },
    datos: {
      titulo: 'Nuestras bodas de oro', nombres: 'Carmen & José',
      frase: 'Cincuenta años después, seguimos eligiéndonos cada día.\nQueremos celebrarlo con quienes han sido parte de nuestra historia.',
      padres: 'Rosa, Javier, Teresa y Manuel', padresTitulo: 'Con el cariño de nuestros hijos',
      lugares: [Object.assign({ tipo: 'Misa de acción de gracias', hora: '13:00' }, PARROQUIA), { tipo: 'Comida', hora: '15:00', nombre: 'Jardín Los Encinos', direccion: LUGAR, mapa: MAPA }],
      itinerario: [['13:00', 'Misa de acción de gracias'], ['15:00', 'Comida'], ['17:00', 'Nuestro vals'], ['18:00', 'Brindis y pastel']],
      vestimenta: 'Formal', vestimentaNota: 'Si gustas, agrega un detalle dorado.', colores: ['#d9bb82', '#f4efe6', '#2f3a4a'],
      regalos: { texto: 'Su presencia es nuestro mejor regalo.' },
      hashtag: '#BodasDeOroCarmenYJose', maxPersonas: 4
    }
  }
];

export const MUESTRAS = PRIMERAS.concat(NUEVAS.filter((m) => disenoDe(m.diseno)));

const pad = (n) => ('0' + n).slice(-2);
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

export function muestraDe(id) { return MUESTRAS.find((m) => m.id === id) || null; }

// Fecha de la muestra: unos meses adelante, en el dia de la semana indicado
export function fechaDe(m) {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + m.dias);
  d.setDate(d.getDate() + (m.dia - d.getDay() + 7) % 7);
  return d;
}

// Fotos: las que el estudio eligio para esa muestra (Ajustes del panel) o las de su portafolio con ese tipo de evento.
// Si no alcanzan, se completan con dibujos que dicen "Aqui va tu foto".
let web = null;
async function fotosDe(m) {
  try {
    const S = MN.data.S.site;
    if (!web) web = S || await Promise.race([MN.fs.getDoc('web_data/fvm_data', ['portfolio', 'settings.muestraFotos', 'settings.muestraPortafolio', 'settings.waNumber']), new Promise((ok) => setTimeout(() => ok(null), 3500))]);
  } catch (e) { web = null; }
  const st = (web && web.settings) || {}, eleg = (st.muestraFotos || {})[m.id], port = st.muestraPortafolio === false ? [] : (web && web.portfolio) || [];
  const suyas = port.filter((x) => x && x.src && x.type !== 'video' && m.port.test(x.label || '')).map((x) => x.src), k = suyas.length ? (m.ini || 0) % suyas.length : 0;
  const reales = Array.isArray(eleg) && eleg.length ? eleg.slice(0, 12) : suyas.slice(k).concat(suyas.slice(0, k)).slice(0, 8);
  const dib = [1, 2, 3, 4, 5].map((n) => 'arte/foto-' + (m.dib || m.diseno) + '-' + n + '.webp');
  return reales.length >= 4 ? reales : reales.concat(dib.slice(0, 5 - reales.length));
}

// Datos completos de la invitacion de muestra (y del invitado de ejemplo si se pide)
export async function muestra(id, gid, color) {
  const m = muestraDe(id);
  if (!m) return null;
  const d = fechaDe(m), D = m.datos, dis = disenoDe(m.diseno);
  const inv = Object.assign({}, D, {
    plantilla: m.diseno, color: colorDe(dis, color)[0], carrusel: '', fecha: ymd(d), hora: m.hora, publicada: true, sobre: true,
    lugares: D.lugares || [], itinerario: (D.itinerario || []).map((x) => ({ hora: x[0], texto: x[1] })), fotos: await fotosDe(m),
    regalos: D.regalos ? { texto: D.regalos.texto, enlaces: [], banco: Object.assign({ titular: '', banco: '', clabe: '', cuenta: '' }, D.regalos.banco || {}) } : null,
    eventoFotos: id, rsvp: { activo: true, limite: ymd(new Date(d.getTime() - 14 * 86400000)), maxPersonas: D.maxPersonas || 4, whatsapp: '' },
    musica: 'muestra/' + m.musica
  });
  delete inv.maxPersonas;
  return { inv, guest: gid ? Object.assign({ inv: id }, m.invitado) : null };
}
