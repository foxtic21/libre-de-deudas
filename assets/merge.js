// Cambios relativos: en lugar de subir todo el estado, cada dispositivo sube solo lo que cambió.
// Así uno con una copia vieja no puede pisar lo que otro ya guardó.
//   diff(antes, después) → lista de cambios     apply(estado, cambios) → estado actualizado
// Cambio: { o: operación, p: camino, v: valor }. En el camino, "@x" es el elemento de una lista con clave x.

// Saldos que suben y bajan: se suman entre dispositivos. El resto de los valores se reemplaza.
const SUMA = /^(xp|initialTotal|baseCuotas|funds\/[^/]+|cards\/@[^/]+\/(saldo|extracto)|goals\/@[^/]+\/saved)$/;
// Se recalcula a partir de los demás datos: no hace falta sincronizarlo
const DERIVADO = new Set(['hist']);

const clone = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isObj(a) || !isObj(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every(k => k in b && same(a[k], b[k]));
};
// Clave de un elemento de lista: id (deudas, cuentas…), n (cuotas), d (fechas) o el propio valor
const keyOf = x => String(isObj(x) ? x.id ?? x.n ?? x.d : x);
const keyed = a => {
  if (!a.every(x => isObj(x) ? (x.id ?? x.n ?? x.d) != null : x !== null && typeof x !== 'object')) return false;
  return new Set(a.map(keyOf)).size === a.length;
};

export function diff(prev, next, { abs = false } = {}) {
  const out = [];
  const walk = (a, b, p) => {
    if (same(a, b)) return;
    if (isObj(a) && isObj(b)) {
      new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => {
        if (!p.length && DERIVADO.has(k)) return;
        if (!(k in b)) out.push({ o: 'quitar', p: [...p, k] });
        else if (!(k in a)) out.push({ o: 'poner', p: [...p, k], v: b[k] });
        else walk(a[k], b[k], [...p, k]);
      });
      return;
    }
    if (Array.isArray(a) && Array.isArray(b) && keyed(a) && keyed(b)) {
      const ma = new Map(a.map(x => [keyOf(x), x])), mb = new Map(b.map(x => [keyOf(x), x]));
      ma.forEach((x, k) => { if (!mb.has(k)) out.push({ o: 'sacar', p, v: k }); });
      mb.forEach((x, k) => {
        if (!ma.has(k)) out.push({ o: 'agregar', p, v: x });
        else if (isObj(x) && isObj(ma.get(k))) walk(ma.get(k), x, [...p, '@' + k]);
      });
      const queda = [...ma.keys()].filter(k => mb.has(k)).concat([...mb.keys()].filter(k => !ma.has(k))), quiero = [...mb.keys()];
      if (!same(queda, quiero)) out.push({ o: 'ordenar', p, v: quiero });
      return;
    }
    if (typeof a === 'number' && typeof b === 'number' && !abs && SUMA.test(p.join('/'))) out.push({ o: 'sumar', p, v: b - a });
    else out.push({ o: 'poner', p, v: b });
  };
  walk(clone(prev), clone(next), []);
  return out;
}

// Todo el estado de una vez (importar una copia, empezar de cero)
export const whole = state => [{ o: 'todo', p: [], v: clone(state) }];

export function apply(state, changes) {
  let s = clone(state) || {};
  // Llega hasta el contenedor del cambio; si el elemento ya no existe (se borró en otro dispositivo), no hay nada que hacer
  const reach = path => {
    let x = s;
    for (const k of path) {
      if (Array.isArray(x)) x = x.find(y => '@' + keyOf(y) === k);
      else if (isObj(x)) { if (x[k] == null) x[k] = {}; x = x[k]; }
      else return null;
      if (x == null) return null;
    }
    return x;
  };
  changes.forEach(({ o, p, v }) => {
    if (o === 'todo') { s = clone(v); return; }
    const last = p[p.length - 1];
    if (o === 'poner' || o === 'sumar' || o === 'quitar') {
      const box = reach(p.slice(0, -1)); if (!isObj(box)) return;
      if (o === 'quitar') delete box[last];
      else if (o === 'sumar') box[last] = (box[last] || 0) + v;
      else box[last] = clone(v);
      return;
    }
    const box = reach(p.slice(0, -1)); if (!isObj(box)) return;
    let list = Array.isArray(box[last]) ? box[last] : [];
    if (o === 'agregar') { const k = keyOf(v), i = list.findIndex(x => keyOf(x) === k); if (i < 0) list.push(clone(v)); else if (isObj(v)) list[i] = clone(v); }
    if (o === 'sacar') list = list.filter(x => keyOf(x) !== v);
    if (o === 'ordenar') { const pos = x => { const i = v.indexOf(keyOf(x)); return i < 0 ? v.length : i; }; list = list.map((x, i) => [x, i]).sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1]).map(x => x[0]); }
    box[last] = list;
  });
  return s;
}
