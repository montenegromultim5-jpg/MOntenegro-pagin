// Lo que se esta mostrando. I = invitacion, G = invitado, D = diseno nuevo (null en los clasicos),
// DEMO = muestra abierta (datos de muestra.js) o null si es una invitacion real.
export const E = { I: null, G: null, ID: '', GID: '', D: null, color: '', DEMO: null, demoDone: null, timer: 0 };
// Titulo de seccion segun el diseno (un diseno puede cambiar las palabras en D.titulos)
export function tit(t) { if (E.D && E.D.titulos && E.D.titulos[t]) t = E.D.titulos[t]; return E.D ? '<h2 class="tit rv"><span>' + t + '</span></h2>' : '<h2 class="script rv">' + t + '</h2>'; }
