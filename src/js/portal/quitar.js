// Fotos que el cliente pide eliminar. Nada se borra solo: las marca en su galeria, quedan guardadas en su telefono y en
// la nube, y el fotografo decide en el panel. En la nube van en visitStats.quitar (fvm_live_<codigo>) porque las reglas
// de Firebase ya dejan escribir ese campo: funciona sin cambiarlas. Cada foto es una clave aparte, asi dos telefonos
// que marcan a la vez no se borran lo del otro.
import { fotoId } from '../core/fotoid.js';
const { store, debounce } = window.MN.util;
const { patchDoc } = window.MN.fs;
const { safeDocKey } = window.MN.data;

let abierta = null;   // sigue viva al ir al menu y volver
export function solicitudes(code, c) {
  if (!abierta || abierta.code !== code) abierta = crea(code);
  // Lo que se acaba de leer de la nube; si no se pudo leer, manda lo de este telefono
  if (c.pide) { abierta.pon(c.pide); delete c.pide; }
  abierta.sube();
  return abierta;
}

function crea(code) {
  const clave = 'mn_quitar_' + code, ruta = 'web_data/fvm_live_' + safeDocKey(code), l = store.get(clave, null) || {};
  const pend = l.pend || {};   // cambios que aun no llegan a la nube (0 = ya no la pide)
  let fotos = l.fotos || {}, aviso = l.aviso || 0;   // fotos: { id: cuando la marco }; aviso: cuando lo mando por WhatsApp
  const guarda = () => store.set(clave, { fotos, pend, aviso });

  // Un envio a la vez, para que marcar y desmarcar rapido llegue en orden. Si falla (sin internet) queda en el telefono y
  // se reintenta al volver
  let cola = Promise.resolve();
  async function envia() {
    for (let ids; (ids = Object.keys(pend).slice(0, 50)).length;) {
      const van = {}, marcas = {};
      ids.forEach((id) => { van[id] = pend[id]; if (pend[id]) marcas[id] = pend[id]; });
      try { await patchDoc(ruta, { visitStats: { quitar: marcas } }, ids.map((id) => 'visitStats.quitar.' + id)); } catch (e) { return; }
      ids.forEach((id) => { if (pend[id] === van[id]) delete pend[id]; });
      guarda();
    }
  }
  const sube = () => (cola = cola.then(envia)), luego = debounce(sube, 600);

  return {
    code, sube,
    tiene: (p) => !!fotos[fotoId(p)],
    porAvisar: (p) => fotos[fotoId(p)] > aviso,
    // Manda lo de la nube (el fotografo pudo resolverlas) mas lo que este telefono no ha podido subir
    pon(n) {
      fotos = Object.assign({}, n.fotos); aviso = Math.max(aviso, n.aviso || 0);
      Object.keys(pend).forEach((id) => { if (pend[id]) fotos[id] = pend[id]; else delete fotos[id]; });
      guarda();
    },
    alterna(p) {
      const id = fotoId(p), t = fotos[id] ? 0 : Date.now();
      if (t) fotos[id] = t; else delete fotos[id];
      pend[id] = t; guarda(); luego();
    },
    // Ya lo mando por WhatsApp (o cerro el aviso: solo se deja de recordar en este telefono)
    avisado(mando) {
      aviso = Date.now(); guarda();
      if (mando) patchDoc(ruta, { visitStats: { avisoQuitar: aviso } }, ['visitStats.avisoQuitar']).catch(() => {});
    }
  };
}
