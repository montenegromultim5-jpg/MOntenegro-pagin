// Mas invitaciones de muestra (boda, XV y otros eventos). Nombres, lugares y datos inventados. Ver muestra.js.
const LUGAR = 'Capulhuac de Mirafuentes, Edo. Méx.';
const mapa = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const AQUI = mapa('Capulhuac de Mirafuentes');
const misa = (tipo, hora) => ({ tipo, hora, nombre: 'Parroquia de San Bartolomé Apóstol', direccion: 'Centro, ' + LUGAR, mapa: '' });
const en = (tipo, hora, nombre, direccion, m) => ({ tipo, hora, nombre, direccion: direccion || LUGAR, mapa: m || AQUI });
const SOBRES = 'Tu presencia es nuestro mejor regalo. Si deseas tener un detalle con nosotros, habrá lluvia de sobres el día del evento.';
const BANCO = (titular) => ({ titular, banco: 'Banco de ejemplo', clabe: '123456789012345678' });

// ini: con cual de las fotos del portafolio empieza (para que las portadas no salgan todas iguales)
const boda = (id, ini, dias, dia, hora, fam, mesa, datos, musica) => ({ id: 'muestra-' + id, tipo: 'Boda', wa: 'boda', diseno: id, port: /boda/i, dib: 'botanica', musica: musica || 'cancion.mp3', ini, dias, dia, hora, invitado: { nombre: 'Familia ' + fam, pases: 4, mesa }, datos: Object.assign({ titulo: '¡Nos casamos!', vestimenta: 'Formal', maxPersonas: 4 }, datos) });
const xv = (id, ini, dias, dia, hora, fam, mesa, datos, musica) => ({ id: 'muestra-' + id, tipo: 'XV años', wa: 'XV años', diseno: id, port: /xv|quince/i, dib: 'gala', musica: musica || 'vals.mp3', ini, dias, dia, hora, invitado: { nombre: 'Familia ' + fam, pases: 3, mesa }, datos: Object.assign({ titulo: 'Mis XV años', sello: 'XV', padresTitulo: 'Con la bendición de mis papás', vestimenta: 'Formal', maxPersonas: 4, regalos: { texto: 'Tu presencia es mi mejor regalo. Si deseas tener un detalle conmigo, habrá lluvia de sobres el día de la fiesta.' } }, datos) });

export const NUEVAS = [
  // ---------- Boda ----------
  boda('tenango', 1, 130, 6, '13:00', 'Cruz Mendoza', '5', {
    nombres: 'Citlali & Rodrigo', frase: 'Puntada a puntada hicimos nuestra historia.\nVen a bordar con nosotros el día más bonito.',
    padres: 'Guadalupe Reyes y Tomás Cruz\nMarta Salinas y Luis Ángel Mendoza', padrinos: 'Xóchitl Reyes y Ramiro Ortega',
    lugares: [misa('Ceremonia religiosa', '13:00'), en('Recepción', '15:00', 'Jardín Xochicalli')],
    itinerario: [['13:00', 'Ceremonia religiosa'], ['15:00', 'Mole, mezcal y mariachi'], ['17:30', 'Nuestro primer baile'], ['18:00', 'Víbora de la mar'], ['20:00', '¡Que siga la fiesta!']],
    vestimenta: 'Formal con un toque mexicano', vestimentaNota: 'Un rebozo, un bordado o una guayabera nos harán muy felices.', colores: ['#c8254b', '#e0762a', '#2f6f4f', '#1f4e8c', '#e3a72f'],
    regalos: { texto: SOBRES }, hashtag: '#CitlaliYRodrigo'
  }, 'fiesta.mp3'),
  boda('hacienda', 2, 145, 6, '17:30', 'Del Valle Ríos', '8', {
    nombres: 'Ana Lucía & Tomás', frase: 'Entre muros que guardan historias\nvamos a empezar la nuestra.',
    padres: 'Beatriz Arizmendi y Ernesto Del Valle\nCarmen Ugalde y Pablo Rivas', padrinos: 'Elisa Arizmendi y Hugo Peralta',
    lugares: [en('Ceremonia religiosa', '17:30', 'Capilla de la hacienda', 'Hacienda San Jacinto, ' + LUGAR), en('Recepción', '19:30', 'Patio de los Arcos', 'Hacienda San Jacinto, ' + LUGAR)],
    itinerario: [['17:30', 'Ceremonia en la capilla'], ['18:45', 'Cóctel en el jardín'], ['19:30', 'Cena en el patio'], ['21:30', 'Vals y mariachi'], ['23:00', 'Callejoneada']],
    vestimenta: 'Etiqueta', vestimentaNota: 'Habrá piso de piedra: te recomendamos tacón ancho.', colores: ['#8e3b2f', '#d9a441', '#39514e', '#e9d8bf'],
    regalos: { texto: SOBRES, banco: BANCO('Ana Lucía Del Valle') }, hashtag: '#AnaLuciaYTomas'
  }),
  boda('viaje', 3, 160, 6, '18:00', 'Lozano Vera', '11', {
    nombres: 'Camila & Andrés', frase: 'Después de tantos viajes juntos,\nllegó el vuelo más importante. ¿Nos acompañas?',
    padres: 'Silvia Navarro y Óscar Lozano\nTeresa Gil y Mauricio Vera', padrinos: 'Julia Navarro y Esteban Cano',
    lugares: [en('Ceremonia', '18:00', 'Mirador del Lago', 'Valle de Bravo, Edo. Méx.', mapa('Valle de Bravo, Estado de México')), en('Recepción', '19:30', 'Terraza Velero', 'Valle de Bravo, Edo. Méx.', mapa('Valle de Bravo, Estado de México'))],
    itinerario: [['18:00', 'Ceremonia frente al lago'], ['19:00', 'Cóctel al atardecer'], ['20:30', 'Cena'], ['22:00', 'Primer baile'], ['22:30', '¡A bailar!']],
    vestimenta: 'Cóctel', vestimentaNota: 'Lleva algo abrigador: en la noche refresca.', colores: ['#e8745a', '#f2b56b', '#2c4f6e', '#dfe7ea'],
    regalos: { texto: 'El mejor regalo es tenerte ahí. Si quieres sumarte a nuestra luna de miel, puedes hacerlo aquí:', banco: BANCO('Camila Lozano Navarro') }, hashtag: '#CamilaYAndres'
  }),
  boda('periodico', 4, 120, 6, '16:00', 'Ibarra Luna', '3', {
    titulo: '¡Se casan!', nombres: 'Regina & Mateo', frase: 'Fuentes muy cercanas lo confirman:\nhabrá boda, habrá baile y estás en la lista.',
    padres: 'Lorena Castro y Felipe Ibarra\nAdriana Solís y Raúl Luna', padrinos: 'Paulina Castro y Diego Neri',
    lugares: [misa('Ceremonia religiosa', '16:00'), en('Recepción', '18:00', 'Casino del Centro')],
    itinerario: [['16:00', 'Ceremonia religiosa'], ['18:00', 'Brindis de bienvenida'], ['19:30', 'Cena'], ['21:00', 'Primer baile'], ['21:30', 'Baile general']],
    vestimentaNota: 'Se agradecen sombreros, tirantes y buen humor.', colores: ['#1f1d1a', '#b9a88a', '#8c2f2b', '#efe6d3'],
    regalos: { texto: 'Tu presencia es la mejor noticia. Si deseas tener un detalle, habrá lluvia de sobres.' }, hashtag: '#ReginaYMateo'
  }, 'vals.mp3'),
  boda('lino', 5, 100, 6, '17:00', 'Arce Beltrán', '6', {
    nombres: 'Inés & Gael', frase: 'Sin prisa, con las personas que queremos.',
    padres: 'Elena Montaño y Joaquín Arce\nSara Quiroz y Daniel Beltrán',
    lugares: [en('Ceremonia civil', '17:00', 'Casa Olivo'), en('Cena', '19:00', 'Jardín de Casa Olivo')],
    itinerario: [['17:00', 'Ceremonia'], ['18:00', 'Vino y aperitivos'], ['19:00', 'Cena larga'], ['21:30', 'Música']],
    vestimenta: 'Elegante y cómodo', vestimentaNota: 'Tonos neutros, telas naturales.', colores: ['#e8e2d6', '#b8b09f', '#6b6f5c', '#2b2a27'],
    regalos: { texto: 'Que estés ahí es suficiente.' }, hashtag: '#InesYGael'
  }),
  boda('playa', 6, 150, 6, '17:30', 'Montiel Ríos', '9', {
    nombres: 'Paola & Iván', frase: 'Descalzos, con el mar de testigo\ny con ustedes cerca.',
    padres: 'Norma Esquivel y Jaime Montiel\nRocío Duarte y Alfredo Ríos', padrinos: 'Karen Esquivel y Omar Tapia',
    lugares: [en('Ceremonia', '17:30', 'Playa La Ropa', 'Zihuatanejo, Guerrero', mapa('Playa La Ropa, Zihuatanejo, Guerrero')), en('Recepción', '19:00', 'Palapa Coral', 'Zihuatanejo, Guerrero', mapa('Zihuatanejo, Guerrero'))],
    itinerario: [['17:30', 'Ceremonia en la arena'], ['18:40', 'Brindis con la puesta de sol'], ['19:30', 'Cena'], ['21:00', 'Fogata y baile']],
    vestimenta: 'Lino y sandalias', vestimentaNota: 'La ceremonia es en la arena: deja los tacones en casa.', colores: ['#f6efe0', '#7cc4c0', '#f0a07c', '#2f6f86'],
    regalos: { texto: 'Su viaje hasta acá es nuestro regalo.' }, hashtag: '#PaolaEIvan'
  }),
  boda('boho', 7, 135, 6, '17:00', 'Zamora Peña', '4', {
    nombres: 'Renata & Joaquín', frase: 'Que nos encuentre el atardecer\nrodeados de la gente que queremos.',
    padres: 'Alicia Fuentes y Mario Zamora\nDolores Ibáñez y Héctor Peña', padrinos: 'Sofía Fuentes y Alan Robles',
    lugares: [en('Ceremonia al aire libre', '17:00', 'Rancho El Mezquite'), en('Recepción', '19:00', 'Granero El Mezquite')],
    itinerario: [['17:00', 'Ceremonia al atardecer'], ['18:15', 'Limonada, mezcal y fotos'], ['19:30', 'Cena en mesa larga'], ['21:00', 'Baile bajo las luces']],
    vestimenta: 'Campestre elegante', vestimentaNota: 'Piensa en botas, sombrero y telas ligeras.', colores: ['#c4714a', '#e2b48c', '#8c8f6b', '#f3e7d6', '#7b3f2b'],
    regalos: { texto: SOBRES }, hashtag: '#RenataYJoaquin'
  }),
  boda('vinilo', 8, 115, 6, '18:00', 'Aguilar Soto', '2', {
    nombres: 'Lucía & Bruno', frase: 'Toda historia de amor tiene su canción.\nLa nuestra suena mejor si tú también la bailas.',
    padres: 'Gloria Medina y Arturo Aguilar\nPatricia León y Sergio Soto', padrinos: 'Fernanda Medina y Iván Trejo',
    lugares: [en('Ceremonia civil', '18:00', 'Foro Central'), en('Fiesta', '19:30', 'Foro Central, planta alta')],
    itinerario: [['18:00', 'Ceremonia'], ['19:00', 'Brindis'], ['20:00', 'Cena'], ['21:30', 'Nuestra canción'], ['22:00', 'Pista abierta']],
    vestimenta: 'Cóctel con ritmo', vestimentaNota: 'Zapatos cómodos: la pista no se va a quedar vacía.', colores: ['#c9532f', '#e2a63a', '#33504a', '#f1e3c8'],
    regalos: { texto: 'Mándanos la canción que no puede faltar. Eso, y tu presencia, es todo lo que pedimos.' }, hashtag: '#LuciaYBruno'
  }, 'fiesta.mp3'),
  // ---------- XV anos ----------
  xv('bosque', 1, 95, 6, '18:00', 'Olvera Rangel', '7', {
    nombres: 'Ximena', frase: 'Hay un lugar donde las luciérnagas encienden el camino.\nTe espero ahí la noche en que cumplo quince.',
    padres: 'Maribel Rangel\nÉdgar Olvera', padrinos: 'Leticia Rangel y Joel Marín',
    lugares: [misa('Misa de acción de gracias', '18:00'), en('Recepción', '20:00', 'Jardín Los Encinos')],
    itinerario: [['18:00', 'Misa de acción de gracias'], ['20:00', 'Recepción'], ['20:45', 'Vals entre luces'], ['21:30', 'Cena'], ['22:30', '¡A bailar!']],
    vestimentaNota: 'El verde está reservado para la quinceañera.', colores: ['#c9b8d8', '#8fa9a0', '#d8c7a0', '#39485c'], hashtag: '#ElBosqueDeXimena'
  }),
  xv('castillo', 2, 88, 6, '17:00', 'Cisneros Vidal', '1', {
    nombres: 'Isabella', frase: 'Había una vez una niña que soñaba con este día.\nHoy quiero que seas parte del cuento.',
    padres: 'Verónica Vidal\nRamón Cisneros', padrinos: 'Daniela Vidal y Marcos Lira',
    lugares: [misa('Misa de acción de gracias', '17:00'), en('El gran baile', '19:30', 'Salón Las Magnolias')],
    itinerario: [['17:00', 'Misa de acción de gracias'], ['19:30', 'Llegada al salón'], ['20:30', 'Vals con mis chambelanes'], ['21:00', 'Última muñeca'], ['21:30', 'Cena'], ['22:30', 'Baile']],
    vestimentaNota: 'El color rosa está reservado para la quinceañera.', colores: ['#b9c6e6', '#e6d9b8', '#9aa3b8', '#3d4a73'], hashtag: '#ElCuentoDeIsabella'
  }),
  xv('charra', 3, 105, 6, '13:00', 'Villaseñor Ruiz', '10', {
    nombres: 'María José', frase: 'Con el orgullo de mi tierra y el cariño de mi gente,\nte invito a celebrar mis quince años.',
    padres: 'Irma Ruiz\nDon Gustavo Villaseñor', padrinos: 'Rosalba Ruiz y Efraín Cordero',
    lugares: [misa('Misa de acción de gracias', '13:00'), en('Comida y baile', '15:00', 'Lienzo Charro El Relicario')],
    itinerario: [['13:00', 'Misa de acción de gracias'], ['15:00', 'Comida con mariachi'], ['16:30', 'Entrada a caballo'], ['17:00', 'Vals'], ['18:00', 'Baile con banda']],
    vestimenta: 'Traje charro o formal', vestimentaNota: 'Botas y sombrero, más que bienvenidos.', colores: ['#1c1a1a', '#8c1f2f', '#c9c9cf', '#e8dcc6'], hashtag: '#LosXVDeMaJose'
  }, 'fiesta.mp3'),
  xv('mar', 4, 92, 6, '18:00', 'Peralta Ochoa', '5', {
    nombres: 'Marina', frase: 'Desde el fondo de mi corazón\nsube como burbuja este deseo: que estés conmigo.',
    padres: 'Claudia Ochoa\nRicardo Peralta', padrinos: 'Mireya Ochoa y Saúl Franco',
    lugares: [misa('Misa de acción de gracias', '18:00'), en('Recepción', '20:00', 'Salón Coral')],
    itinerario: [['18:00', 'Misa de acción de gracias'], ['20:00', 'Recepción'], ['20:45', 'Vals'], ['21:30', 'Cena'], ['22:30', '¡A bailar!']],
    vestimentaNota: 'El turquesa está reservado para la quinceañera.', colores: ['#d9c8ea', '#f1c8c0', '#c9d3dd', '#2f4a66'], hashtag: '#LosXVDeMarina'
  }),
  xv('estrellas', 5, 98, 6, '19:00', 'Nava Corral', '12', {
    nombres: 'Luna', frase: 'Así va a estar el cielo la noche de mis quince.\nFalta que tú estés debajo de él.',
    padres: 'Rebeca Corral\nIsaac Nava', padrinos: 'Miriam Corral y Teo Salas',
    lugares: [misa('Misa de acción de gracias', '19:00'), en('Recepción', '20:30', 'Terraza Mirador')],
    itinerario: [['19:00', 'Misa de acción de gracias'], ['20:30', 'Recepción'], ['21:15', 'Vals bajo las estrellas'], ['21:45', 'Cena'], ['22:45', '¡A bailar!']],
    vestimentaNota: 'Un detalle plateado o dorado combina perfecto.', colores: ['#1b2547', '#c9a961', '#8d93ad', '#e9e4d4'], hashtag: '#LaNocheDeLuna'
  }),
  xv('monos', 6, 84, 6, '17:00', 'Serrano Lugo', '4', {
    nombres: 'Victoria', frase: 'Entre listones, perlas y un vals,\nquiero guardar contigo el recuerdo de mis quince.',
    padres: 'Diana Lugo\nFrancisco Serrano', padrinos: 'Erika Lugo y Mauricio Paz',
    lugares: [misa('Misa de acción de gracias', '17:00'), en('Recepción', '19:00', 'Salón Las Magnolias')],
    itinerario: [['17:00', 'Misa de acción de gracias'], ['19:00', 'Té y bocadillos'], ['20:00', 'Vals'], ['20:45', 'Cena'], ['22:00', '¡A bailar!']],
    vestimentaNota: 'Si puedes, trae un moño o un listón.', colores: ['#f6d5da', '#cfe0ee', '#f7ecc9', '#e9e4de'], hashtag: '#LosXVDeVictoria'
  }),
  xv('neon', 7, 76, 6, '20:00', 'Téllez Mora', '9', {
    nombres: 'Danna', frase: 'Sube el volumen, apaga la luz\ny ven a brillar conmigo.',
    padres: 'Yadira Mora\nCarlos Téllez',
    lugares: [en('Fiesta', '20:00', 'Foro Central')],
    itinerario: [['20:00', 'Puertas abiertas'], ['20:45', 'Entrada de la quinceañera'], ['21:15', 'Vals y baile sorpresa'], ['22:00', 'Cena'], ['22:45', 'DJ y cabina de fotos']],
    vestimenta: 'Blanco o neón', vestimentaNota: 'Habrá luz negra: entre más brilles, mejor.', colores: ['#ff3fa4', '#27e1ff', '#c6ff3d', '#ffffff'], hashtag: '#DannaXV'
  }, 'fiesta.mp3'),
  xv('revista', 8, 90, 6, '18:30', 'Garza Leal', '3', {
    nombres: 'Natalia', frase: 'Una noche, una edición única\ny tú en la lista de invitados.',
    padres: 'Mónica Leal\nAdrián Garza', padrinos: 'Brenda Leal y Rodolfo Haro',
    lugares: [misa('Misa de acción de gracias', '18:30'), en('Fiesta', '20:30', 'Salón Galería')],
    itinerario: [['18:30', 'Misa de acción de gracias'], ['20:30', 'Alfombra y fotos'], ['21:15', 'Vals'], ['21:45', 'Cena'], ['22:45', 'Pista de baile']],
    vestimenta: 'Noche de gala', vestimentaNota: 'Ven como si fueras a salir en portada.', colores: ['#111111', '#c8102e', '#d9d4cc', '#8b8b90'], hashtag: '#NataliaEnPortada'
  }, 'fiesta.mp3'),
  // ---------- Otros eventos ----------
  {
    id: 'muestra-espacio', tipo: 'Cumpleaños infantil', wa: 'cumpleaños infantil', diseno: 'espacio', port: /cumple|infantil/i, dib: 'fiesta', musica: 'fiesta.mp3', ini: 0, dias: 28, dia: 6, hora: '14:00', invitado: { nombre: 'Familia Rosales Díaz', pases: 4 },
    datos: {
      titulo: '¡Cumplo 6 años!', nombres: 'Leo', sello: '6', frase: 'Tripulación: la misión es jugar, comer pastel\ny llegar hasta la luna.',
      padres: 'Andrea Díaz y Memo Rosales', padresTitulo: 'Te esperan mis papás',
      lugares: [en('Base de lanzamiento', '14:00', 'Jardín de Juegos Cometa')],
      itinerario: [['14:00', 'Llegada de la tripulación'], ['14:30', 'Juegos y brincolín'], ['16:00', 'Comida'], ['17:00', 'Piñata y pastel']],
      vestimenta: 'Cómodo para jugar', vestimentaNota: 'Si tienes traje de astronauta, ¡póntelo!', regalos: { texto: 'A Leo le gustan los libros, los bloques y todo lo que tenga planetas.' }, hashtag: '#MisionLeo6', maxPersonas: 5
    }
  },
  {
    id: 'muestra-tejido', tipo: 'Baby shower', wa: 'baby shower', diseno: 'tejido', port: /baby|embaraz|maternidad/i, dib: 'nubes', musica: 'cuna.mp3', ini: 0, dias: 34, dia: 6, hora: '16:00', invitado: { nombre: 'Familia Campos Gil', pases: 2 },
    datos: {
      titulo: 'Baby shower', nombres: 'Julieta', sello: 'J', frase: 'Punto por punto, con mucho amor,\nestamos tejiendo su llegada.',
      padres: 'Marisol Gil y Beto Campos', padresTitulo: 'Sus papás',
      lugares: [en('Celebración', '16:00', 'Terraza Los Girasoles')],
      itinerario: [['16:00', 'Bienvenida'], ['16:30', 'Juegos'], ['17:30', 'Merienda'], ['18:30', 'Abrimos los regalos']],
      vestimenta: 'Casual', vestimentaNota: 'Colores suaves y muchas ganas de celebrar.', colores: ['#f0d3c4', '#cfe0d2', '#f3e6c6', '#c9d6e4'], regalos: { texto: 'Si deseas consentir a Julieta: pañales etapa 2, cuentos y ropita de 3 a 6 meses.' }, hashtag: '#EsperandoAJulieta', maxPersonas: 3
    }
  },
  {
    id: 'muestra-yeso', tipo: 'Bautizo', wa: 'bautizo', diseno: 'yeso', port: /bauti|comuni/i, dib: 'talavera', musica: 'cuna.mp3', ini: 0, dias: 52, dia: 0, hora: '12:00', invitado: { nombre: 'Familia Bravo Lara', pases: 4, mesa: '2' },
    datos: {
      titulo: 'Mi bautizo', nombres: 'Elena', sello: 'E', frase: 'Hoy empieza mi camino en la fe.\nAcompáñame a dar el primer paso.',
      padres: 'Paloma Lara\nRodrigo Bravo', padresTitulo: 'Mis papás', padrinos: 'Sandra Lara y Emilio Cortés',
      lugares: [misa('Ceremonia religiosa', '12:00'), en('Comida', '14:00', 'Jardín El Olivo')],
      itinerario: [['12:00', 'Bautizo'], ['14:00', 'Comida'], ['16:00', 'Pastel y convivio']],
      vestimenta: 'Casual elegante', vestimentaNota: 'Colores claros, si te es posible.', colores: ['#f2eee6', '#d9dfe3', '#cdd6c8', '#e6d8c6'], regalos: { texto: 'Tu cariño y tus oraciones son el mejor regalo.' }, hashtag: '#BautizoDeElena', maxPersonas: 5
    }
  }
];
