// Invitacion de muestra incluida en la pagina (?inv=muestra). No usa la nube: los nombres y datos
// son inventados y la fecha siempre queda unos meses adelante, en sabado, para que la cuenta
// regresiva funcione. Se puede ver en los 4 disenos (&p=noche) y con nombre de invitado (&i=familia).
export const MUESTRA_ID = 'muestra';
export const DISENOS = [['champana', 'Champaña'], ['noche', 'Noche'], ['jardin', 'Jardín'], ['rosa', 'Rosa']];

const pad = (n) => ('0' + n).slice(-2);
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

export function muestra(gid, diseno) {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + 110);
  d.setDate(d.getDate() + (6 - d.getDay() + 7) % 7);
  const limite = new Date(d.getTime() - 21 * 86400000);
  const plantilla = DISENOS.some((x) => x[0] === diseno) ? diseno : 'champana';
  const inv = {
    plantilla, titulo: '¡Nos casamos!', nombres: 'Mariana & Emiliano', fecha: ymd(d), hora: '17:00', publicada: true, sobre: true,
    frase: 'Desde que nos conocimos supimos que este día llegaría.\nNos encantaría que lo vivieras con nosotros.',
    padres: 'Rosa Elena Martínez y Jorge Ruiz\nLaura Gómez y Fernando Salas',
    padrinos: 'Ana Sofía Vega y Ricardo Mendoza',
    lugares: [
      { tipo: 'Ceremonia religiosa', hora: '17:00', nombre: 'Parroquia de San Bartolomé Apóstol', direccion: 'Centro, Capulhuac de Mirafuentes, Edo. Méx.', mapa: '' },
      { tipo: 'Recepción', hora: '19:30', nombre: 'Jardín Los Encinos', direccion: 'Capulhuac de Mirafuentes, Edo. Méx.', mapa: 'https://www.google.com/maps/search/?api=1&query=Capulhuac%20de%20Mirafuentes' }
    ],
    itinerario: [
      { hora: '17:00', texto: 'Ceremonia religiosa' }, { hora: '19:30', texto: 'Cóctel de bienvenida' }, { hora: '20:30', texto: 'Entrada de los novios' },
      { hora: '21:00', texto: 'Cena' }, { hora: '22:00', texto: '¡A bailar!' }
    ],
    vestimenta: 'Formal', vestimentaNota: 'Con cariño, te pedimos reservar el color blanco para la novia.', colores: ['#c9b79c', '#8a9a7b', '#2f3a4a', '#e7d3c3'],
    fotos: [],
    regalos: { texto: 'Tu presencia es nuestro mejor regalo. Si deseas tener un detalle con nosotros, habrá lluvia de sobres el día del evento o puedes usar estos datos:', enlaces: [],
      banco: { titular: 'Mariana Ruiz Martínez', banco: 'Banco de ejemplo', clabe: '123456789012345678', cuenta: '' } },
    hashtag: '#MarianaYEmiliano', eventoFotos: MUESTRA_ID,
    rsvp: { activo: true, limite: ymd(limite), maxPersonas: 4, whatsapp: '' },
    musica: 'muestra/cancion.mp3', muestra: true
  };
  const guest = gid ? { inv: MUESTRA_ID, nombre: 'Familia Hernández López', pases: 4, mesa: '7' } : null;
  return { inv, guest };
}
