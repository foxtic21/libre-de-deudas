// Libre · matá la deuda como en un juego, emprendé y desbloqueá tus viajes.
import * as Store from './store.js?v=3.4.0';
import * as Merge from './merge.js?v=3.4.0';

/* =========================================================================
   Utilidades
   ========================================================================= */
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const fmt = n => { n = Math.round(n || 0); const s = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (n < 0 ? '-' : '') + s; };
const gs = n => 'Gs ' + fmt(n);
const gsK = n => {
  n = Math.round(n || 0); const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (a >= 1e6) return s + (Math.round(a / 1e5) / 10).toString().replace('.', ',') + 'M';
  if (a >= 1e4) return s + Math.round(a / 1e3) + 'k';
  return s + fmt(a);
};
const parseN = s => parseInt(String(s ?? '').replace(/[^\d]/g, ''), 10) || 0;
const pad = n => String(n).padStart(2, '0');
const dStr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dStr(new Date());
const ym = s => String(s || '').slice(0, 7);
const ymLabel = k => { if (!k) return '—'; const [y, m] = k.split('-'); return MESES_L[+m - 1] + ' ' + y; };
const dLabel = s => { if (!s) return '—'; const [y, m, d] = s.split('-'); return (+d) + ' ' + MESES[+m - 1] + (y !== String(new Date().getFullYear()) ? ' ' + y : ''); };
const addMonth = (k, n) => { let [y, m] = k.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return y + '-' + pad(m); };
const monthsDiff = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
const lastDay = k => new Date(+k.slice(0, 4), +k.slice(5, 7), 0).getDate();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sum = (arr, f = x => x) => arr.reduce((a, x) => a + (+f(x) || 0), 0);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const haptic = (p = 8) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
const stable = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v))
  ? Object.keys(v).sort().reduce((r, kk) => { r[kk] = v[kk]; return r; }, {}) : v);
const byDateDesc = (a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0);

/* =========================================================================
   Íconos: set propio de líneas al estilo SF Symbols
   (los SF Symbols de Apple no se pueden usar en la web por licencia)
   ========================================================================= */
const dot = (x, y, r = 1.25) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const gearPath = (() => {
  const pts = []; const R1 = 9.6, R2 = 7.4;
  for (let i = 0; i < 8; i++) {
    const t = i * Math.PI / 4;
    [[-0.27, R2], [-0.15, R1], [0.15, R1], [0.27, R2]].forEach(([da, r]) => pts.push([12 + r * Math.sin(t + da), 12 - r * Math.cos(t + da)]));
  }
  return 'M' + pts.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';
})();
const P = {
  house: '<path d="M4 10.2 12 3.8l8 6.4v9.3a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/>' + dot(4.5, 6) + dot(4.5, 12) + dot(4.5, 18),
  flame: '<path d="M12 21.5c3.9 0 6.8-2.7 6.8-6.6 0-3.8-2.6-6.1-4.2-9.1-.5 2.1-1.6 3.4-2.9 3.9.1-2.5-.7-5.3-2.8-6.9.1 3.1-2.1 5.4-3.7 7.8-.9 1.4-2 2.9-2 4.6 0 3.7 2.9 6.3 6.8 6.3z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7M3 12.5h18"/>',
  map: '<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5zM9 4.5v13M15 6.5v13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  xmark: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  cart: '<path d="M2.5 4h2.4l2.3 10.4a1.5 1.5 0 0 0 1.5 1.1h8.6a1.5 1.5 0 0 0 1.4-1.1L20.6 8H5.9"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  fork: '<path d="M7 3v18M4.5 3v5.2a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.2 1-3.7 3.6-3.7 7.3V13H17"/>',
  car: '<path d="M5 15.5v-4l2-5A2 2 0 0 1 8.9 5h6.2a2 2 0 0 1 1.9 1.5l2 5v4M3.5 15.5h17v3a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V18h-9v.5a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1zM5 11.5h14"/>',
  tennis: '<circle cx="12" cy="12" r="9"/><path d="M5.7 5.6c3.2 3.4 3.2 9.4 0 12.8M18.3 5.6c-3.2 3.4-3.2 9.4 0 12.8"/>',
  heart: '<path d="M12 20.3s-7.8-4.7-7.8-10.4A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.8 2.9c0 5.7-7.8 10.4-7.8 10.4z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  ellipsis: '<circle cx="12" cy="12" r="9"/>' + dot(8, 12) + dot(12, 12) + dot(16, 12),
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  creditcard: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
  banknote: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>' + dot(6, 9.5, 1) + dot(18, 14.5, 1),
  bank: '<path d="M3 9.5 12 4l9 5.5M4.5 19.5h15M3 21.5h18M6 11v6M10 11v6M14 11v6M18 11v6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8S10.6 3.6 8.2 4.5 9 8 12 8zM12 8s1.4-4.4 3.8-3.5S15 8 12 8z"/>',
  sparkles: '<path d="M11 3.5 12.8 8.7 18 10.5 12.8 12.3 11 17.5 9.2 12.3 4 10.5 9.2 8.7z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  bag: '<path d="M5 8h14l-1 12.4a1 1 0 0 1-1 .9H7a1 1 0 0 1-1-.9z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  shield: '<path d="M12 3 5 6v5.5c0 4.4 3 8.2 7 9.5 4-1.3 7-5.1 7-9.5V6z"/>',
  airplane: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>',
  mountain: '<path d="M2.5 20 9 8.5l4 6.5 2.5-3.5 6 8.5z"/><path d="m7.4 11.3 1.6 1.7 1.6-1.7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  building: '<path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h7A1.5 1.5 0 0 1 14 5.5V21M14 10h4.5a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19M7.5 8h3M7.5 12h3M7.5 16h3"/>',
  bolt: '<path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>' + dot(12, 12, 1.4),
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16 9.5"/>',
  arrows: '<path d="M4 8h15M15.5 4.5 19 8l-3.5 3.5M20 16H5M8.5 12.5 5 16l3.5 3.5"/>',
  arrowDown: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  arrowUp: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19c3-4 6-6.5 9-8"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a2.5 2.5 0 0 0 3 4M16 6h3a2.5 2.5 0 0 1-3 4M12 13v4M9.5 17h5v3.5h-5zM8 20.5h8"/>',
  crown: '<path d="M4 18 3 7.5l5 4 4-6.5 4 6.5 5-4L20 18zM4 21h16"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  chart: '<path d="M3.5 20.5h17M6.5 17v-5M11 17V7M15.5 17v-8M20 17V4"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  gear: `<path d="${gearPath}"/><circle cx="12" cy="12" r="3"/>`,
  cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.6 1.6 3.6 3.6 0 0 1-.4 7.4z"/>',
  bubble: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M8 8h8M8 11.5h5"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13v-4"/>',
  download: '<path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4.5 15v4.5A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  envelope: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  tag: '<path d="M3.5 12.5v-8a1 1 0 0 1 1-1h8l8.5 8.5-9 9z"/>' + dot(8, 8, 1.4),
  walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2-6 2.5 2.5V21M8 12l1.5-4.5L13 8l2 3 3 1M9.5 7.5 6.5 9 5.5 12"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7M9 14v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.6-2.4-2.9-5.5-3"/>',
  wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="8" width="16.5" height="12" rx="2.5"/><circle cx="16" cy="14" r="1.3"/>',
  ant: '<circle cx="12" cy="5.8" r="1.9"/><ellipse cx="12" cy="11.3" rx="2" ry="2.4"/><ellipse cx="12" cy="17.6" rx="2.7" ry="3.2"/><path d="M10 10.5 6.5 8.5M14 10.5l3.5-2M10 12.5 6.5 14M14 12.5l3.5 1.5M9.6 16.5 6.8 19.5M14.4 16.5l2.8 3M11 4.2 9.6 2.2M13 4.2l1.4-2"/>',
  faceid: '<path d="M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3h2.5A2.5 2.5 0 0 1 21 5.5V8M21 16v2.5a2.5 2.5 0 0 1-2.5 2.5H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16M9 9v1.5M15 9v1.5M12 9v4h-1M9 15.5c1.8 1.4 4.2 1.4 6 0"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 15.8a5 5 0 0 1 6.8 0"/>' + dot(12, 19, 1.4),
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'
};
const sym = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[k] || P.tag}</svg>`;
const CHEV = '<svg class="chev" viewBox="0 0 9 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5 7 7l-5.5 5.5"/></svg>';
const COLORS = ['red', 'orange', 'yellow', 'green', 'mint', 'teal', 'cyan', 'blue', 'indigo', 'purple', 'pink', 'brown'];
const SYM_CHOICES = ['tag', 'cart', 'fork', 'car', 'heart', 'phone', 'house', 'gift', 'book', 'airplane', 'tennis', 'bag', 'person', 'calendar', 'sparkles', 'box'];

/* =========================================================================
   Modelo de datos
   ========================================================================= */
const BUDGET_META = {
  alquiler: { color: 'blue', tipo: 'nec', sym: 'house' }, servicios: { color: 'yellow', tipo: 'nec', sym: 'bolt' }, cuotas: { color: 'red', tipo: 'deuda', sym: 'link' }, super: { color: 'green', tipo: 'nec', sym: 'cart' },
  afuera: { color: 'orange', tipo: 'deseo', sym: 'fork' }, combustible: { color: 'purple', tipo: 'nec', sym: 'car' }, padel: { color: 'mint', tipo: 'deseo', sym: 'tennis' },
  personal: { color: 'pink', tipo: 'nec', sym: 'heart' }, digital: { color: 'cyan', tipo: 'deseo', sym: 'phone' }, otros: { color: 'gray', tipo: 'nec', sym: 'ellipsis' }
};
const GOAL_META = { colchon: { sym: 'shield', color: 'teal' }, emprender: { sym: 'briefcase', color: 'indigo' }, inversion: { sym: 'chart', color: 'purple' }, aportes: { sym: 'coins', color: 'green' }, aguinaldo2: { sym: 'gift', color: 'green' }, rio: { sym: 'sun', color: 'green' }, bariloche: { sym: 'mountain', color: 'blue' }, bsas: { sym: 'building', color: 'cyan' } };
function SERVICIOS() { return { id: 'servicios', name: 'Servicios (luz, agua, internet, celular)', amt: 0, fijo: true, why: 'ANDE, agua, internet y plan de celular. Se pagan el día de cobro, junto con el alquiler: cortar la luz o el celular sale más caro.' }; }
const DEFAULT_BUDGET = () => [
  { id: 'alquiler', name: 'Vivienda / alquiler', amt: 0, fijo: true, why: 'Tu techo. Se paga primero, el día que cobrás. Zona sana: menos del 30% del ingreso.' },
  SERVICIOS(),
  { id: 'cuotas', name: 'Cuotas de préstamos', amt: 0, fijo: true, auto: true, why: 'Cada préstamo que derrotás libera su cuota, y esa cuota NO se gasta: pasa a atacar al siguiente (bola de nieve). Por eso el monto total para deudas se mantiene fijo aunque las cuotas bajen.' },
  { id: 'super', name: 'Supermercado', amt: 0, why: 'Una compra grande por semana con lista evita el goteo diario de compras chicas. Comida de casa = la palanca más fuerte del plan.' },
  { id: 'afuera', name: 'Comida afuera y delivery', amt: 0, why: 'Suele ser la mayor fuga. No es prohibir: es elegir 1–2 salidas buenas por semana.' },
  { id: 'combustible', name: 'Combustible y transporte', amt: 0, why: 'Las apps de transporte salen del mismo sobre. Agrupá trámites para hacer menos viajes.' },
  { id: 'padel', name: 'Deporte y ocio', amt: 0, why: 'Salud y vida social: no se elimina, se le pone techo mientras dure el modo batalla.' },
  { id: 'personal', name: 'Salud y cuidado personal', amt: 0, why: 'Farmacia y cuidado personal. Tratamientos grandes: planificalos como gasto puntual, nunca financiados con la tarjeta.' },
  { id: 'digital', name: 'Suscripciones y online', amt: 0, why: 'Las compras al exterior pagan IVA a servicios digitales y cargo internacional. Regla: si no te genera ingreso o ahorro, esperá a ser libre.' },
  { id: 'otros', name: 'Imprevistos y otros', amt: 0, why: 'Margen para que lo inesperado no rompa el plan. Lo que sobre a fin de mes va al cofre.' }
];
const DEFAULT_GOALS = () => [
  { id: 'colchon', name: 'Colchón de emergencia', target: 1500000, saved: 0, kind: 'base', why: 'Tu escudo. Sin colchón, el primer imprevisto vuelve a la tarjeta y borra meses de progreso. Guardalo en una cuenta aparte, no en la tarjeta.' },
  { id: 'emprender', name: 'Caja del negocio', target: 2000000, saved: 0, kind: 'base', why: 'Capital de trabajo: con esto comprás mercadería, herramientas y publicidad. Cuando vendés, el costo vuelve acá para comprar el siguiente producto. El negocio se financia con sus ventas, nunca con la tarjeta.' },
  { id: 'inversion', name: 'Inversión (trading)', target: 0, saved: 0, kind: 'inversion', why: 'Se invierte solo plata propia que no necesitás para vivir ni para tus deudas: nunca con préstamos ni con la tarjeta. Primero el colchón completo. El trading es de alto riesgo: poné solo lo que podrías perder sin que te afecte. Esto no es asesoramiento financiero: consultá con un profesional antes de operar.' },
  { id: 'rio', name: 'Río de Janeiro', target: 9000000, saved: 0, kind: 'viaje' },
  { id: 'bariloche', name: 'Bariloche', target: 10000000, saved: 0, kind: 'viaje' },
  { id: 'bsas', name: 'Buenos Aires', target: 6000000, saved: 0, kind: 'viaje' }
];
// Meta que se crea sola al cargar un aporte de cooperativa como gasto fijo de ahorro
const APORTES_GOAL = () => ({ id: 'aportes', name: 'Aportes en la cooperativa', target: 0, saved: 0, kind: 'base', why: 'Capital que vas sumando con cada aporte mensual. No es gasto: es plata tuya dentro de la cooperativa (suma a tu patrimonio y puede generar excedentes).' });
const DEFAULT_SETTINGS = () => ({ base: 0, extra: 0, ataqueMensual: 0, pctVenta: 50, metaFacturacion: 5000000, ivaAuto: true, lump: 0, lumpMes: '', lumpRecibido: false, lumpTarget: '', diaCobro: 0, viajesAntes: false, hormiga: 50000, sinPrestamosDesde: '' });
function blankState() {
  return {
    v: 2, created: today(), profile: { nombre: '', contexto: '' }, settings: DEFAULT_SETTINGS(),
    baseCuotas: 0, cards: [], loans: [], budget: DEFAULT_BUDGET(), funds: { cofre: 0, iva: 0 }, goals: DEFAULT_GOALS(),
    tasks: {}, ach: {}, xp: 0, checkins: [], initialTotal: 0,
    payables: [], // deudas con proveedores (compras a crédito): { id, prov, desc, amt, iva, date, venc, venta, pagos: [{ id, d, amt, venta | mov }] }
    hist: [],     // foto diaria de la deuda: { d, m (préstamos + tarjetas), p (proveedores pendientes) }
    accounts: []  // dónde está la plata: { id, name, kind: banco|efectivo|billetera, color, ini, iniTs, iniD, conc }
  };
}
function normalize(raw) {
  const s = Object.assign(blankState(), raw || {});
  s.settings = Object.assign(DEFAULT_SETTINGS(), s.settings || {});
  s.profile = Object.assign({ nombre: '', contexto: '' }, s.profile || {});
  s.funds = Object.assign({ cofre: 0, iva: 0 }, s.funds || {});
  s.cards = s.cards || []; s.loans = s.loans || [];
  if (!s.budget || !s.budget.length) s.budget = DEFAULT_BUDGET();
  if (!s.budget.some(b => b.id === 'servicios')) { const i = s.budget.findIndex(b => b.id === 'alquiler'); s.budget.splice(i + 1, 0, SERVICIOS()); }
  s.fijos = s.fijos || []; // gastos fijos: { id, name, amt, dia, prio (1–3), amb, cat, cuenta, iva, sym, color }
  s.budget.forEach(b => { const d = BUDGET_META[b.id] || {}; b.color = b.color || d.color || 'gray'; b.tipo = b.tipo || d.tipo || 'nec'; b.sym = b.sym || d.sym || 'tag'; });
  // Comida afuera viene con sectores de fábrica; se cambian en el sobre
  s.budget.forEach(b => { if (b.id === 'afuera' && b.subs === undefined) b.subs = ['Desayuno', 'Almuerzo', 'Cena']; });
  s.goals = s.goals || [];
  DEFAULT_GOALS().forEach((g, i) => { if (!s.goals.find(x => x.id === g.id)) s.goals.splice(Math.min(i, s.goals.length), 0, g); });
  s.goals.forEach(g => { const d = GOAL_META[g.id] || {}; g.sym = g.sym || d.sym || 'star'; g.color = g.color || d.color || 'blue'; });
  s.loans.forEach((l, i) => { l.color = l.color || ['red', 'orange', 'purple', 'pink', 'indigo', 'teal'][i % 6]; });
  s.tasks = s.tasks || {}; s.ach = s.ach || {}; s.checkins = s.checkins || []; s.xp = s.xp || 0;
  s.payables = (s.payables || []).map(p => Object.assign({ pagos: [] }, p));
  s.hist = s.hist || [];
  s.accounts = s.accounts || [];
  return s;
}
// Copias de la versión 1 (archivo libre-de-deudas.html)
function fromV1(d) {
  const s = blankState();
  Object.assign(s.settings, {
    base: d.settings.base || 0, extra: d.settings.extra || 0, ataqueMensual: d.settings.ataqueMensual || 0,
    pctVenta: d.settings.pctVenta ?? 50, lump: d.settings.lump || 0, lumpMes: d.settings.lumpMes || '', lumpRecibido: !!d.settings.lumpRecibido
  });
  if (d.settings.metaFacturacion) s.settings.metaFacturacion = d.settings.metaFacturacion;
  if (d.profile) s.profile = Object.assign(s.profile, d.profile);
  s.created = d.created || s.created;
  s.baseCuotas = d.baseCuotas || sum(d.loans || [], l => l.cuota);
  s.cards = d.card ? [Object.assign({ id: 'tc1', name: d.card.name || 'Tarjeta de crédito' }, d.card)] : [];
  s.loans = d.loans || [];
  s.budget = (d.budget || DEFAULT_BUDGET()).map(b => Object.assign({}, b));
  s.funds.cofre = d.cofre || 0;
  const col = s.goals.find(g => g.id === 'colchon'), emp = s.goals.find(g => g.id === 'emprender');
  col.saved = d.colchon || 0; if (d.settings.colchonMeta) col.target = d.settings.colchonMeta;
  emp.saved = d.emprender || 0;
  Object.assign(s, { tasks: d.tasks || {}, ach: d.ach || {}, xp: d.xp || 0, checkins: d.checkins || [] });
  const movs = (d.log || []).map(e => {
    const m = Object.assign({}, e);
    if (m.t === 'gasto') { m.ambito = 'personal'; if (m.medio === 'tc') m.card = 'tc1'; }
    if (m.t === 'pagotc') m.card = 'tc1';
    if (m.t === 'ingreso') { m.split = {}; if (e.toCofre) m.split.cofre = e.toCofre; if (e.toColchon) m.split.colchon = e.toColchon; if (e.toEmp) m.split.emprender = e.toEmp; }
    if (m.t === 'venta') { m.iva = 'ex'; m.ivaAmt = 0; m.ivaRes = 0; m.neto = e.ganancia ?? e.amt; m.ganancia = e.ganancia ?? e.amt; m.toEmp = e.toEmp || 0; m.toCofre = e.toCofre || 0; }
    return m;
  });
  const st = normalize(s);
  st.initialTotal = d.initialTotal || totalDebt(st);
  return { state: st, movs };
}
// Archivos importados: los textos libres (nombres, notas) pueden traer cualquier cosa porque se escapan al mostrarse;
// todo lo demás (ids, colores, fechas, tipos) se limpia para que un archivo armado a propósito no pueda meter código.
const FREE_TEXT = new Set(['name', 'note', 'cliente', 'prov', 'desc', 'entidad', 'nombre', 'contexto', 'why']);
function cleanImport(o, k = '') {
  if (typeof o === 'string') return FREE_TEXT.has(k) ? o.slice(0, 2000) : o.replace(/[^\w .,:;%+\-\/()@áéíóúñÁÉÍÓÚÑüÜ·→]/g, '').slice(0, 200);
  if (Array.isArray(o)) return o.slice(0, 50000).map(x => cleanImport(x, k));
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).filter(([kk]) => /^[\w-]{1,60}$/.test(kk) && kk !== '__proto__').map(([kk, v]) => [kk, cleanImport(v, kk)]));
  return typeof o === 'number' && !isFinite(o) ? 0 : o;
}
function importAny(raw) {
  const o = cleanImport(raw);
  const r = o && o.app === 'libre' && o.state ? { state: normalize(o.state), movs: o.movs || [] } : o && o.loans && o.budget && o.settings ? fromV1(o) : null;
  if (!r) throw new Error('formato');
  const okDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || ''), list = x => Array.isArray(x);
  if (!list(r.movs) || !['loans', 'cards', 'goals', 'budget', 'fijos', 'accounts', 'payables'].every(k => list(r.state[k]))) throw new Error('formato');
  if (!r.state.loans.every(l => l.id && list(l.cuotas) && l.cuotas.every(c => okDate(c.d) && typeof c.a === 'number'))) throw new Error('préstamos');
  if (!r.movs.every(m => m && typeof m.id === 'string' && m.id && okDate(m.date) && typeof m.amt === 'number' && typeof m.t === 'string')) throw new Error('movimientos');
  if (new Set(r.movs.map(m => m.id)).size !== r.movs.length) throw new Error('movimientos repetidos');
  return r;
}

/* =========================================================================
   Estado en memoria y persistencia
   ========================================================================= */
let S = null, M = [], BK = null, STOP = null, USER = null;
let LAST = '', firstData = true, pendingRender = false, APP_ON = false;
let PREV = null, SYNCED = false; // PREV: el estado tal como quedó en el último guardado o lectura (para saber qué cambió)
let TAB = 'hoy', MK = ym(today()), MF = 'todos';

const movSig = ms => ms.map(stable).sort().join('|');
const copy = o => JSON.parse(JSON.stringify(o));
// Estado de la nube + cambios que todavía no se sumaron
function fold(state, ops) {
  const s = normalize(ops.reduce((st, x) => Merge.apply(st, JSON.parse(x.j)), normalize(state && copy(state))));
  snapDebt(s); return s;
}
function setSync(s) { $$('.syncdot').forEach(d => { d.className = 'sync syncdot ' + s; }); }
// Guarda: en la nube sube solo lo que cambió. abs: los saldos escritos a mano se reemplazan en lugar de sumarse. all: reemplaza todo.
function commit({ add = [], del = [], abs = false, all = false } = {}) {
  snapDebt();
  const changes = all ? Merge.whole(S) : Merge.diff(PREV || {}, S, { abs }); PREV = copy(S);
  add.forEach(m => { M = M.filter(x => x.id !== m.id); M.push(m); });
  if (del.length) M = M.filter(m => !del.includes(m.id));
  LAST = stable(S) + '|' + movSig(M);
  if (!BK) return;
  const kind = BK.kind;
  setSync(kind === 'local' ? 'local' : 'saving');
  Promise.resolve(BK.write({ state: S, changes, add, del, movs: M }))
    .then(() => setSync(kind === 'local' ? 'local' : 'ok'))
    .catch(e => { console.error(e); setSync('error'); toast('No se pudo guardar: ' + (e.code || e.message)); });
}
function replaceAll(state, movs) {
  const ids = new Set(movs.map(m => m.id));
  const del = M.map(m => m.id).filter(id => !ids.has(id));
  S = normalize(state); M = [];
  commit({ add: movs, del, all: true });
}
function onData({ state, movs, synced = true }) {
  if (!state) { if (firstData) { firstData = false; showOnboarding(); } return; }
  const sig = stable(state) + '|' + movSig(movs || []);
  if (firstData || sig !== LAST) {
    firstData = false; LAST = sig;
    S = normalize(state); M = (movs || []).slice(); PREV = copy(S); SIM = null;
    if (!APP_ON) showApp(); else safeRender();
  }
  // Los logros se revisan recién con los datos al día de la nube, nunca con la copia guardada en el dispositivo
  if (synced && !SYNCED) { SYNCED = true; const before = stable(S); checkAch();
    if (!S.settings.metaLibre && totalDebt() > 0 && !sim().never) S.settings.metaLibre = projection();
    if (!S.settings.plan0 && totalDebt() > 0 && !sim().never) S.settings.plan0 = makePlan0();
    if (stable(S) !== before) { commit(); safeRender(); } }
}

/* =========================================================================
   Cálculos
   ========================================================================= */
const loan = id => S.loans.find(l => l.id === id);
const card = id => S.cards.find(c => c.id === id);
const goal = id => S.goals.find(g => g.id === id);
const loanSaldo = l => sum(l.cuotas.filter(c => !c.paid), c => c.a);
const loanTotal = l => sum(l.cuotas, c => c.o);
// Compras con una tarjeta en un ciclo de cobro (para el tope)
const tcSpent = (id, k = curCycle()) => sum(M.filter(m => m.t === 'gasto' && m.medio === 'tc' && m.card === id && mCycle(m) === k), m => m.amt);
const cardDebt = (s = S) => sum(s.cards, c => Math.max(0, c.saldo));
const totalDebt = (s = S) => sum(s.loans, loanSaldo) + cardDebt(s);
const activeLoans = () => S.loans.filter(l => loanSaldo(l) > 0);
const nextCuota = l => l.cuotas.find(c => !c.paid);
const lastDate = l => { const u = l.cuotas.filter(c => !c.paid); return u.length ? u[u.length - 1].d : null; };
const taeN = l => parseFloat(String(l.tae || '').replace(',', '.')) || 0;
const debtBudget = () => S.baseCuotas + S.settings.ataqueMensual;
const budAmt = b => b.id === 'cuotas' ? S.baseCuotas : b.amt;
const isFree = () => (S.loans.length > 0 || S.cards.length > 0) && activeLoans().length === 0 && cardDebt() <= 0;
const travelOpen = () => isFree() || S.settings.viajesAntes;
// Invertir se habilita con el colchón completo (la base para no volver a endeudarse)
const investOpen = () => { const c = goal('colchon'); return !!c && c.target > 0 && c.saved >= c.target; };
const goalLocked = g => (g.kind === 'viaje' && !travelOpen()) || (g.kind === 'inversion' && !investOpen());
const pctFree = () => S.initialTotal > 0 ? clamp((1 - totalDebt() / S.initialTotal) * 100, 0, 100) : 0;
const ivaOf = (amt, iva) => iva === '10' ? Math.round(amt / 11) : iva === '5' ? Math.round(amt / 21) : 0;

// Entidades (a quién le debés) y proveedores
const entOf = x => String(x.entidad || '').trim();
const debtName = l => entOf(l) ? entOf(l) + ' · ' + l.name : l.name;
const BANKS = ['Banco Itaú', 'Banco Continental', 'Cooperativa Universitaria', 'Sudameris Bank', 'Banco Familiar', 'ueno bank', 'Banco GNB', 'Banco Basa', 'Banco Atlas', 'Interfisa Banco', 'Bancop', 'Banco Nacional de Fomento', 'Banco Río', 'Zeta Banco', 'Tu Financiera', 'Financiera FIC'];
const uniq = a => [...new Set(a.filter(Boolean))];
const entOptions = () => uniq(S.loans.concat(S.cards).map(entOf).concat((S.accounts || []).map(a => a.name), BANKS));
const dlist = (id, items) => `<datalist id="${id}">${items.map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist>`;
const payable = id => S.payables.find(p => p.id === id);
const payPaid = p => sum(p.pagos, x => x.amt);
const payPend = p => Math.max(0, p.amt - payPaid(p));
const provDebt = (s = S) => sum(s.payables || [], payPend);
const knownProvs = () => uniq(S.payables.map(p => p.prov));
const pendPayables = () => S.payables.filter(p => payPend(p) > 0);

// Cuentas (bancos, efectivo): el saldo sale del saldo inicial + los movimientos registrados después de cargarlo
const acct = id => S.accounts.find(a => a.id === id);
const acctName = id => id ? ((acct(id) || {}).name || 'cuenta eliminada') : '';
const acctIcon = a => a.kind === 'efectivo' ? 'banknote' : a.kind === 'billetera' ? 'wallet' : 'bank';
// Cada movimiento → [[cuenta, +entra / −sale, momento]]
function acctFlows(m) {
  const ts = m.ts || 0, out = [];
  switch (m.t) {
    case 'ingreso': if (m.cuenta) out.push([m.cuenta, m.amt, ts]); break;
    case 'venta':
      if (m.cobrada !== false) {
        const t2 = m.cobTs || ts;
        if (m.cuenta) out.push([m.cuenta, m.amt, t2]);
        const cp = m.cuentaProv || m.cuenta;
        if (m.provPaid && m.payable && cp) out.push([cp, -(m.payAmt || m.costo || 0), t2]);
      }
      break;
    case 'gasto': if (m.medio !== 'tc' && m.cuenta) out.push([m.cuenta, -m.amt, ts]); break;
    case 'cuota': case 'ataque': case 'precancel': case 'pagotc': case 'pagoiva': case 'pagoprov': case 'aporte':
      if (m.cuenta) out.push([m.cuenta, -m.amt, ts]); break;
    case 'transf': out.push([m.from, -(m.amt + (m.fee || 0)), ts], [m.to, m.amt, ts]); break;
    case 'ajuste': out.push([m.cuenta, (m.dir || 1) * m.amt, ts]); break;
  }
  return out;
}
const acctBal = a => (a.ini || 0) + sum(M, m => sum(acctFlows(m).filter(f => f[0] === a.id && f[2] > (a.iniTs || 0)), f => f[1]));
const acctDefault = () => { const l = lsGet('libre-acct'); return acct(l) ? l : (S.accounts[0] || {}).id || ''; };
// Selector de cuenta para las hojas de pago (input oculto + chips)
function acctPicker(id, label = 'Pagado desde', cur = acctDefault()) {
  if (!S.accounts.length) return '';
  return `<div class="gh">${label}</div><input type="hidden" id="${id}" value="${esc(cur)}"><div class="chips">${S.accounts.map(a =>
    `<button class="chip ${a.id === cur ? 'on' : ''}" data-act="pick" data-target="${id}" data-v="${a.id}" style="--c:var(--${a.color})"><span class="chip-ic">${sym(acctIcon(a))}</span>${esc(a.name)}</button>`).join('')}<button class="chip ${cur ? '' : 'on'}" data-act="pick" data-target="${id}" data-v="" style="--c:var(--gray)"><span class="chip-ic">${sym('minus')}</span>Ninguna</button></div>`;
}
const pickedAcct = id => { const e = $('#' + id), v = e ? e.value : ''; if (v) lsSet('libre-acct', v); return v; };
// De dónde sale un gasto: de una cuenta (la plata sale ahora) o de una tarjeta de crédito (se paga después).
// Van en un solo selector, separadas y con su tipo a la vista, para no confundir la cuenta con la tarjeta del mismo banco.
const srcOf = m => m.medio === 'tc' ? 'c:' + (m.card || '') : m.cuenta ? 'a:' + m.cuenta : m.medio === 'efectivo' ? 'e' : '';
const acctTag = a => a.name + (a.kind && a.kind !== 'banco' ? '' : ' · débito');
function srcLabel(m) {
  if (m.medio === 'tc') { const c = card(m.card) || S.cards[0]; return (c ? c.name : 'Tarjeta') + ' · crédito'; }
  const a = m.cuenta && acct(m.cuenta);
  return a ? acctTag(a) : MEDIO_L[m.medio] || 'Sin cuenta';
}
function srcChips(cur, attrs) {
  const chip = (v, label, icon, color) => `<button class="chip ${v === cur ? 'on' : ''}" ${attrs} data-v="${v}" style="--c:var(--${color})"><span class="chip-ic">${sym(icon)}</span>${esc(label)}</button>`;
  return `<div class="chips srcs"><span class="srcl">Cuenta o efectivo · la plata sale ahora</span>
    ${S.accounts.map(a => chip('a:' + a.id, acctTag(a), acctIcon(a), a.color)).join('')}${S.accounts.some(a => a.kind === 'efectivo') ? '' : chip('e', 'Efectivo', 'banknote', 'green')}${chip('', 'Sin cuenta', 'minus', 'gray')}
    ${S.cards.length ? `<span class="srcl">Tarjeta de crédito · se paga después</span>${S.cards.map(c => chip('c:' + c.id, c.name + ' · crédito', 'creditcard', 'indigo')).join('')}` : ''}</div>`;
}
// Aplica el origen elegido a un gasto (o al formulario de registro)
function setSrc(m, v) {
  if (v[0] === 'c') { m.medio = 'tc'; m.card = v.slice(2); return; }
  const a = v[0] === 'a' ? acct(v.slice(2)) : null, neg = (m.ambito || m.amb) === 'negocio';
  m.medio = neg ? (m.medio === 'caja' ? 'caja' : 'debito') : (a && a.kind === 'efectivo') || v === 'e' ? 'efectivo' : 'debito';
  m.cuenta = a ? a.id : '';
}
function srcNote(m) {
  if (m.medio === 'tc') { const c = card(m.card) || S.cards[0];
    return c ? `Va a la tarjeta <b>${esc(c.name)}</b>${entOf(c) ? ' de ' + esc(entOf(c)) : ''}: sube lo que debés en la tarjeta y no toca tus cuentas.` : 'No tenés tarjetas cargadas: agregala en Batalla.'; }
  const a = m.cuenta && acct(m.cuenta);
  return a ? `Sale de <b>${esc(a.name)}</b>: baja el saldo de esa cuenta.` : 'Sin cuenta: no mueve el saldo de ninguna cuenta.';
}
/* Retiro de cajero: la plata pasa del banco a la cuenta Efectivo. No es un gasto: el gasto se anota al usarla. */
const isCash = a => !!a && a.kind === 'efectivo';
const cashAcct = () => S.accounts.find(isCash);
function ensureCash() {
  let a = cashAcct();
  if (!a) { a = { id: uid(), name: 'Efectivo', kind: 'efectivo', color: 'green', ini: 0, iniTs: Date.now() - 1000, iniD: today(), conc: '' }; S.accounts.push(a); }
  else if (a.ini == null) Object.assign(a, { ini: 0, iniTs: Date.now() - 1000, iniD: today() });
  return a;
}
// Sobre donde cae lo que no tiene detalle (comisiones, efectivo sin explicar)
const otrosCat = () => (S.budget.find(b => b.id === 'otros') || S.budget.find(b => !b.fijo && b.id !== 'cuotas') || S.budget[0]).id;
const gastoSuelto = (amt, cuenta, medio, note, date) => ({ id: uid(), ts: Date.now() + 1, date, amt, note, t: 'gasto', ambito: 'personal', medio, cat: otrosCat(), iva: 'none', ivaAmt: 0, cuenta });
function cajeroHtml() {
  const bk = S.accounts.filter(a => !isCash(a)), c = cashAcct();
  if (!bk.length) return '<p class="note mt">Primero agregá tu banco en Hoy → Tus cuentas.</p>';
  if (!bk.some(a => a.id === REG.cuenta)) REG.cuenta = bk[0].id;
  return `<div class="chips" style="justify-content:center">${[50000, 100000, 200000, 500000].map(v => `<button class="chip plain" data-act="amtPick" data-v="${v}">${fmt(v)}</button>`).join('')}</div>
    <div class="gh">¿De qué cuenta sacaste?</div><div class="chips">${bk.map(a => regChip('cuenta', a.id, a.name, acctIcon(a), a.color, REG.cuenta === a.id)).join('')}</div>
    <div class="group mt">${field('Comisión del cajero', `<input id="fFee" data-money inputmode="numeric" placeholder="Si te cobró" autocomplete="off" value="${esc(REG.d.fee || '')}">`)}</div>
    <p class="gf">Pasa de tu banco a <b>Efectivo</b>: todavía no es un gasto. Cuando lo uses, anotá el gasto y elegí Efectivo en “¿Con qué pagaste?”.${c ? ' Hoy tenés ' + gs(acctBal(c)) + ' en efectivo.' : ''}</p>`;
}
function saveCajero(amt, date, note) {
  const from = acct(REG.cuenta); if (!from || isCash(from)) return toast('Elegí de qué cuenta sacaste la plata');
  const twin = M.find(x => x.t === 'transf' && x.cajero && x.amt === amt && x.from === from.id && Math.abs(daysBetween(x.date, date)) <= 1);
  if (twin && !REG.dupOk) {
    REG.dupOk = true; haptic(30);
    const w = $('#dupWarn'); if (w) w.innerHTML = `<div class="note" style="background:color-mix(in srgb,var(--orange) 14%,transparent)"><b>Ojo: ya hay un retiro igual</b> (${dLabel(twin.date)} · ${gs(twin.amt)}). Si es otro, tocá Guardar de nuevo.</div>`;
    return toast('Parece un retiro repetido: revisalo antes de guardar');
  }
  const fee = parseN(($('#fFee') || {}).value), to = ensureCash(), m = { id: uid(), ts: Date.now(), date, amt, note, t: 'transf', cajero: 1, from: from.id, to: to.id, fee: 0 }, add = [m];
  if (fee) { const g = gastoSuelto(fee, from.id, 'debito', 'Comisión del cajero', date); applyMov(g); add.push(g); }
  M.push(...add); lsSet('libre-acct', from.id); checkin(); haptic(12); checkAch(); commit({ add }); render(); verifySheet(m.id);
  toast('Retiro guardado · tenés ' + gs(acctBal(to)) + ' en efectivo');
}
// Sectores de un sobre (ej.: desayuno, almuerzo y cena dentro de comida): para ver en qué se va la plata
const subsOf = id => { const b = S.budget.find(x => x.id === id); return b && b.subs ? b.subs : []; };
function guessSub(cat) {
  const ss = subsOf(cat), d = new Date(), h = d.getHours() + d.getMinutes() / 60, pick = re => ss.find(s => re.test(s)) || '';
  return h < 10.5 ? pick(/desayun/i) : h >= 11 && h < 16 ? pick(/almuerz/i) : h >= 19 ? pick(/cena/i) : '';
}
function subBreak(b, k) {
  const ss = subsOf(b.id); if (!ss.length) return '';
  const ms = M.filter(m => m.t === 'gasto' && m.ambito !== 'negocio' && m.cat === b.id && mCycle(m) === k), tot = sum(ms, m => m.amt);
  if (!tot) return `<div class="gh">Por sector</div><div class="card"><p class="s2" style="font-size:15px">Todavía no hay gastos en este ciclo. Al anotar uno, elegí el sector: ${ss.map(s => esc(s.toLowerCase())).join(', ')}.</p></div>`;
  const rows = ss.concat(['']).map(s => { const xs = ms.filter(m => s ? m.sub === s : !ss.includes(m.sub)); return { s, n: xs.length, a: sum(xs, m => m.amt) }; }).filter(r => r.n).sort((a, b) => b.a - a.a);
  const top = rows[0];
  return `<div class="gh">Por sector · este ciclo</div><div class="group">${rows.map(r => `<div class="cell"><div class="tx"><div class="row between"><span class="t">${r.s ? esc(r.s) : 'Sin sector'}</span><span class="num" style="font-size:15px;flex:none">${gsK(r.a)} <span class="s2">${(r.a / tot * 100).toFixed(0)}%</span></span></div>
      <div style="margin-top:7px">${bar(r.a / tot * 100, '', `var(--${b.color})`)}</div><div class="s" style="margin-top:5px">${r.n} ${r.n === 1 ? 'vez' : 'veces'} · promedio ${gsK(r.a / r.n)}</div></div></div>`).join('')}</div>
    <p class="gf">${!top.s ? 'Elegí el sector al anotar cada gasto para ver en qué se va este sobre.' : `Lo que más pesa es <b>${esc(top.s.toLowerCase())}</b>: ${gs(top.a)} en ${top.n} ${top.n === 1 ? 'vez' : 'veces'}.${top.n >= 3 ? ` Si bajás una de cada tres, te quedan unos ${gsK(top.a / 3)} más en el ciclo.` : ''}`}</p>`;
}
// Movimientos de una cuenta registrados antes de cargar su saldo (ya incluidos en ese saldo)
const acctBefore = a => { const out = []; M.forEach(m => acctFlows(m).forEach(f => { if (f[0] === a.id && f[2] <= (a.iniTs || 0)) out.push({ m, d: f[1] }); })); return out; };
const acctAll = id => { const out = []; M.forEach(m => acctFlows(m).forEach(f => { if (f[0] === id) out.push({ m, d: f[1] }); })); return out; };

// Plata de un préstamo: lo que te quedó guardado y en qué se fue usando (movimientos con origen = id del préstamo)
const loanUses = l => M.filter(m => m.origen === l.id).sort(byDateDesc);
const fondoUsado = l => sum(loanUses(l), m => m.amt);
const fondoQueda = l => l.guardado ? Math.max(0, l.guardado.amt - fondoUsado(l)) : 0;
const fondoLoans = () => S.loans.filter(l => l.guardado && l.guardado.amt > 0);
// Selector "¿Con qué plata?" (propia o del préstamo); solo aparece si hay plata de préstamo guardada
function origPicker(id, cur = '') {
  const ls = fondoLoans().filter(l => fondoQueda(l) > 0 || l.id === cur); if (!ls.length) return '';
  return `<div class="gh">¿Con qué plata?</div><input type="hidden" id="${id}" value="${esc(cur)}"><div class="chips">
    <button class="chip ${cur ? '' : 'on'}" data-act="pick" data-target="${id}" data-v="" style="--c:var(--green)"><span class="chip-ic">${sym('wallet')}</span>Propia</button>
    ${ls.map(l => `<button class="chip ${l.id === cur ? 'on' : ''}" data-act="pick" data-target="${id}" data-v="${l.id}" style="--c:var(--${l.color})"><span class="chip-ic">${sym('bank')}</span>Préstamo ${esc(entOf(l) || l.name)} · queda ${gsK(fondoQueda(l))}</button>`).join('')}</div>`;
}
const pickedOrig = id => { const e = $('#' + id); return e ? e.value : ''; };

// Gastos fijos (alquiler, contadora, ANDE…): un pago por mes, con prioridad
const fijo = id => S.fijos.find(f => f.id === id);
const dueDate = (k, dia) => k + '-' + pad(Math.min(dia || 1, lastDay(k)));
// Ciclo de cobro: del día de cobro de un mes al día anterior del siguiente (ej.: 25 nov → 24 dic).
// Lo que pagás con el sueldo del 25 cubre lo que vence hasta el próximo cobro.
// Sin día de cobro configurado, el ciclo es el mes calendario (día 1).
const dcDay = () => S.settings.diaCobro || 1;
const cycleOf = d => { const k = ym(d); return +d.slice(8) >= Math.min(dcDay(), lastDay(k)) ? k : addMonth(k, -1); };
const cycleStart = k => dueDate(k, dcDay());
const cycleNext = k => cycleStart(addMonth(k, 1));                                        // el próximo cobro
const cycleLast = k => dStr(new Date(new Date(cycleNext(k) + 'T12:00') - 864e5));         // último día del ciclo
const cycleLen = k => daysBetween(cycleStart(k), cycleNext(k));
const cycleLabel = k => dcDay() === 1 ? ymLabel(k) : dLabel(cycleStart(k)) + ' – ' + dLabel(cycleLast(k));
const curCycle = () => cycleOf(today());
const mCycle = m => m.ciclo || cycleOf(m.date);                                           // ciclo al que pertenece un movimiento
const dueInCycle = (k, dia) => (dia || 1) >= dcDay() ? dueDate(k, dia) : dueDate(addMonth(k, 1), dia);
// Ciclo que le toca a un gasto fijo (si lo creaste después de su vencimiento, arranca en el siguiente)
const fijoCycle = (f, base = curCycle()) => { let k = base; if (f.desde && dueInCycle(k, f.dia) < f.desde) k = addMonth(k, 1); return k; };
const fijoPaid = (f, k = fijoCycle(f)) => M.find(m => (m.t === 'gasto' || m.t === 'aporte') && m.fijo === f.id && mCycle(m) === k);
const fijosOf = cat => S.fijos.filter(f => f.amb === 'personal' && f.cat === cat);

// Gastos hormiga: compras personales chicas (no fijas) que se repiten y se comen el sueldo sin que se note
const hormigaMax = () => S.settings.hormiga || 50000;
const esHormiga = m => m.t === 'gasto' && m.ambito !== 'negocio' && !m.fijo && m.amt <= hormigaMax();
const hormigas = (k = curCycle()) => M.filter(m => esHormiga(m) && mCycle(m) === k);
function hormigaStats(k = curCycle()) {
  const hs = hormigas(k), tot = sum(hs, m => m.amt), cur = k === curCycle();
  const len = cycleLen(k), days = cur ? clamp(daysBetween(cycleStart(k), today()) + 1, 1, len) : len, proj = cur ? Math.round(tot / days * len) : tot;
  const by = {}; hs.forEach(m => { by[m.cat] = by[m.cat] || { n: 0, a: 0 }; by[m.cat].n++; by[m.cat].a += m.amt; });
  const cats = Object.entries(by).map(([id, v]) => Object.assign({ id, b: S.budget.find(x => x.id === id) }, v)).sort((a, b) => b.a - a.a);
  return { hs, tot, n: hs.length, proj, cats, prev: sum(hormigas(addMonth(k, -1)), m => m.amt) };
}
// Colchón: gastos esenciales de un mes (vivienda, servicios, súper, transporte, salud; sin cuotas).
// Mientras atacás deudas, la meta mínima es 1 mes; cuando seas libre, 3 a 6 meses.
const esencialesMes = () => sum(S.budget.filter(b => b.id !== 'cuotas' && (b.tipo === 'nec' || b.fijo)), budAmt);
const redondeo = v => Math.round(v / 100000) * 100000;
const PRIO_L = { 1: 'Primero', 2: 'Importante', 3: 'Puede esperar' };
const fijosSorted = () => S.fijos.slice().sort((a, b) => (a.prio || 2) - (b.prio || 2) || (a.dia || 0) - (b.dia || 0));
// El sobre de un fijo personal (alquiler, servicios) toma como monto la suma de sus gastos fijos
function syncFijoSobres() {
  S.budget.forEach(b => {
    if (!b.fijo || b.id === 'cuotas') return;
    const fs = S.fijos.filter(f => f.amb !== 'negocio' && f.cat === b.id);
    if (fs.length) b.amt = sum(fs, f => f.amt);
  });
}
// Ventana de un ciclo: desde su cobro hasta el cobro siguiente
function payWindow(k = curCycle()) { return { dc: dcDay(), pay: cycleStart(k), next: cycleNext(k), mk: k }; }
// Ventas que todavía no te pagaron (cuentas por cobrar)
const receivables = () => M.filter(m => m.t === 'venta' && m.cobrada === false).sort(byDateDesc);

// Foto diaria de la deuda para el gráfico "Cómo baja tu deuda"
function snapDebt(s = S) {
  if (!s) return;
  const t = today(), m = totalDebt(s), p = provDebt(s), h = s.hist;
  if (!h.length && s.initialTotal > 0 && s.created && s.created < t) h.push({ d: s.created, m: s.initialTotal, p: 0 });
  const last = h[h.length - 1];
  if (last && last.d === t) { last.m = m; last.p = p; }
  else if (!last || last.m !== m || last.p !== p) h.push({ d: t, m, p });
  if (h.length > 900) s.hist = h.slice(-900);
}
// Valor de la deuda en una fecha (la última foto hasta ese día)
function debtAt(d) { let v = null; for (const x of S.hist) { if (x.d <= d) v = x.m; else break; } return v; }

function attackOrder() {
  const act = activeLoans();
  const allTae = act.length > 0 && act.every(l => taeN(l) > 0);
  const list = act.slice().sort((a, b) => allTae ? taeN(b) - taeN(a) : (b.cuota / loanSaldo(b)) - (a.cuota / loanSaldo(a)));
  return { list, mode: allTae ? 'tae' : 'flujo' };
}
/* Plan mes a mes: las horas extra se pueden cambiar por mes y el segundo aguinaldo aparta 1/12 de cada sueldo.
   Las dos cosas bajan lo que ese mes va a deudas; primero se usa la parte del ingreso que no tenía destino. */
const extraFor = k => { const o = S.settings.extraMes || {}; return k in o ? o[k] : S.settings.extra; };
const incomeFor = k => S.settings.base + extraFor(k);
const a13Desde = () => S.settings.ahorro13Desde || '';
const save13For = (k, on = S.settings.ahorro13) => on && k >= a13Desde() ? Math.round(incomeFor(k) / 12) : 0;
// Los meses que se juntan este año (o el primero, si todavía no empezó): hasta diciembre
function a13Months() {
  const cur = curCycle(), d = a13Desde() || cur, y = (d > cur ? d : cur).slice(0, 4), out = [];
  for (let k = d > y + '-01' ? d : y + '-01'; k <= y + '-12'; k = addMonth(k, 1)) out.push(k);
  return out;
}
const a13Total = () => sum(a13Months(), k => Math.round(incomeFor(k) / 12));
const a13Rango = () => { const ms = a13Months(), a = MESES_L[+ms[0].slice(5) - 1], y = ms[0].slice(0, 4); return ms.length > 1 ? `de ${a} a diciembre de ${y}` : `${a} de ${y}`; };
// Lo que cambia tus ingresos cambia también la meta, salvo que le hayas puesto un monto tuyo
function a13Sync(f) {
  const g = S.settings.ahorro13 && goal('aguinaldo2'), b = g ? a13Total() : 0;
  f(); if (g && g.target === b) g.target = a13Total();
}
// En un ciclo: lo que toca apartar, lo que ya apartaste y lo que falta. "est" es el cobro que todavía no anotaste.
function a13Cycle(k, est = 0) {
  if (!S.settings.ahorro13 || !goal('aguinaldo2') || k < a13Desde()) return { toca: 0, split: 0, aporte: 0, falta: 0, cobrado: 0 };
  const ms = M.filter(m => mCycle(m) === k), ins = ms.filter(m => m.t === 'ingreso');
  const cobrado = est || sum(ins.filter(m => m.tipo === 'sueldo' || m.tipo === 'extra'), m => m.amt), toca = Math.round(cobrado / 12);
  const split = sum(ins, m => (m.split || {}).aguinaldo2 || 0), aporte = sum(ms.filter(m => m.t === 'aporte' && m.goal === 'aguinaldo2'), m => m.amt);
  return { toca, split, aporte, falta: Math.max(0, toca - split - aporte), cobrado };
}
const fijosExtra = () => S.fijos.filter(f => (f.amb || 'personal') !== 'personal' && f.amt > 0); // contadora, aportes: no salen de un sobre
const fijosExtraTot = () => sum(fijosExtra(), f => f.amt);
const vivirPlan = () => sum(S.budget.filter(b => b.id !== 'cuotas'), b => b.amt || 0);
function debtBudgetFor(k, m13) {
  const st = S.settings, slack = Math.max(0, st.base + st.extra - vivirPlan() - fijosExtraTot() - debtBudget());
  const menos = st.extra - extraFor(k), ahorro = save13For(k, m13 == null ? st.ahorro13 : m13);
  return Math.max(0, debtBudget() + Math.max(0, -menos) - Math.max(0, Math.max(0, menos) + ahorro - slack));
}
/* Hoja de ruta: simulación mes a mes desde tu situación REAL (lo que ya aplicaste).
   Monto fijo para deudas cada mes; primero la tarjeta (tasa alta), después los préstamos en orden de ataque.
   Lo que libera cada préstamo pasa al siguiente (bola de nieve). */
function simulate(m13) {
  const loans = S.loans.map(l => ({ id: l.id, name: debtName(l), cs: l.cuotas.filter(c => !c.paid).map(c => ({ d: c.d, a: c.a })) }));
  let cd = cardDebt();
  const left = () => sum(loans, l => sum(l.cs, c => c.a)) + cd;
  const k0 = ym(today()), months = [];
  if (left() <= 0) return { fin: k0, months };
  const order = attackOrder().list.map(l => l.id);
  let k = k0;
  for (let i = 0; i < 132; i++) {
    // Mes actual: el sueldo ya está comprometido; cuenta lo que hay en el cofre. Meses siguientes: el monto fijo del plan.
    let budget = i === 0 ? sum(loans, l => sum(l.cs.filter(c => ym(c.d) <= k), c => c.a)) + Math.max(0, S.funds.cofre) : debtBudgetFor(k, m13);
    let lump = 0, lumpTo = null;
    const kills = [], killIds = [], cu = []; let cuotas = 0;
    const kill = l => { kills.push(l.name); killIds.push(l.id); };
    if (!S.settings.lumpRecibido && S.settings.lumpMes === k && S.settings.lump) {
      lump = S.settings.lump;
      // Aguinaldo con destino fijo: primero precancela ese préstamo (desde la última cuota); lo que sobra sigue el plan
      const lt = S.settings.lumpTarget && loans.find(x => x.id === S.settings.lumpTarget);
      let rem = lump;
      if (lt && lt.cs.length) {
        lumpTo = lt.name;
        while (rem > 0 && lt.cs.length) { const c = lt.cs[lt.cs.length - 1]; if (c.a <= rem) { rem -= c.a; lt.cs.pop(); if (!lt.cs.length) kill(lt); } else { c.a -= rem; rem = 0; } }
      }
      budget += rem;
    }
    loans.forEach(l => { while (l.cs.length && ym(l.cs[0].d) <= k) { budget -= l.cs[0].a; cuotas += l.cs[0].a; cu.push({ id: l.id, name: l.name, a: l.cs[0].a, d: l.cs[0].d }); l.cs.shift(); if (!l.cs.length) kill(l); } });
    let extra = Math.max(0, budget), tarjeta = 0, ataque = 0, target = null;
    if (cd > 0 && extra > 0) { tarjeta = Math.min(cd, extra); cd -= tarjeta; extra -= tarjeta; }
    for (const id of order) {
      const l = loans.find(x => x.id === id);
      while (extra > 0 && l.cs.length) {
        if (!target) target = l.name;
        const c = l.cs[l.cs.length - 1];
        if (c.a <= extra) { extra -= c.a; ataque += c.a; l.cs.pop(); if (!l.cs.length) kill(l); } else { c.a -= extra; ataque += extra; extra = 0; }
      }
    }
    months.push({ k, cuotas, tarjeta, cardDone: tarjeta > 0 && cd <= 0, ataque, target, lump, lumpTo, kills, killIds, cu, left: left() });
    if (left() <= 0) return { fin: k, months };
    k = addMonth(k, 1);
  }
  return { fin: k, months, never: true };
}
// Sin plan: solo pagar las cuotas según el cronograma del banco
function noPlanEnd() {
  const e = S.loans.reduce((m, l) => { const d = lastDate(l); return d && d > m ? d : m; }, ''), k = e ? ym(e) : ym(today());
  return cardDebt() > 0 && projection() > k ? projection() : k;
}
let SIM = null;
const sim = () => SIM || (SIM = simulate());
const projection = () => sim().fin;
// Mes en que cae cada préstamo / la tarjeta según la hoja de ruta
const loanFreeMonth = id => { const m = sim().months.find(x => x.killIds.includes(id)); return m ? m.k : null; };
const cardFreeMonth = () => { if (cardDebt() <= 0) return null; const m = sim().months.find(x => x.cardDone); return m ? m.k : null; };
const inMonth = (k, types) => M.filter(m => ym(m.date) === k && (!types || types.includes(m.t)));
// Gastado en un sobre durante un ciclo de cobro (del día de cobro al anterior del siguiente)
function monthSpent(cat, k = curCycle()) {
  if (cat === 'cuotas') return sum(M.filter(m => m.t === 'cuota' && mCycle(m) === k), m => m.amt);
  return sum(M.filter(m => m.t === 'gasto' && m.ambito !== 'negocio' && m.cat === cat && mCycle(m) === k), m => m.amt);
}
const factMonth = k => sum(inMonth(k, ['venta']), m => m.amt);
const ganancia = m => m.ganancia ?? m.neto ?? m.amt;
function bestMonthFact() { const by = {}; M.filter(m => m.t === 'venta').forEach(m => { const k = ym(m.date); by[k] = (by[k] || 0) + m.amt; }); return Math.max(0, ...Object.values(by)); }
// Resumen de un grupo de movimientos (un mes o un día): qué entró, qué salió y en qué
const monthSummary = k => summaryOf(M.filter(m => ym(m.date) === k));
function summaryOf(ms) {
  const f = t => ms.filter(t);
  const ingresos = sum(f(m => m.t === 'ingreso' || (m.t === 'venta' && m.cobrada !== false)), m => m.amt);
  const gPers = sum(f(m => m.t === 'gasto' && m.ambito !== 'negocio'), m => m.amt);
  // Negocio: gastos + costo pagado al proveedor con la venta + pagos directos a proveedores (los "con la venta" ya están en el costo)
  const gNeg = sum(f(m => m.t === 'gasto' && m.ambito === 'negocio'), m => m.amt)
    + sum(f(m => m.t === 'venta' && m.cobrada !== false && (m.costoA || 'proveedor') === 'proveedor'), m => m.costo || 0)
    + sum(f(m => m.t === 'pagoprov' && m.src !== 'venta'), m => m.amt);
  const deudas = sum(f(m => ['cuota', 'ataque', 'precancel'].includes(m.t)), m => m.amt);
  const iva = sum(f(m => m.t === 'pagoiva'), m => m.amt);
  const ahorro = sum(f(m => m.t === 'aporte'), m => m.amt);
  const hormiga = sum(f(esHormiga), m => m.amt);
  const gFijo = sum(f(m => m.t === 'gasto' && m.ambito !== 'negocio' && m.fijo), m => m.amt);
  const tc = sum(f(m => m.t === 'gasto' && m.medio === 'tc'), m => m.amt);
  const pagotc = sum(f(m => m.t === 'pagotc'), m => m.amt);
  const comis = sum(f(m => m.t === 'transf'), m => m.fee || 0);
  const egresos = gPers + gNeg + deudas + iva + comis;
  return { ingresos, gPers, gFijo, gDia: gPers - gFijo + comis, gNeg, deudas, iva, tc, pagotc, egresos, ahorro, hormiga, neto: ingresos - egresos };
}
function ivaMonth(k) {
  const ms = M.filter(m => ym(m.date) === k);
  return {
    deb: sum(ms.filter(m => m.t === 'venta'), m => m.ivaAmt),
    cred: sum(ms.filter(m => m.t === 'gasto' && m.ambito === 'negocio'), m => m.ivaAmt) + sum(ms.filter(m => m.t === 'venta'), m => m.ivaCosto),
    pers: sum(ms.filter(m => m.t === 'gasto' && m.ambito !== 'negocio'), m => m.ivaAmt),
    pagado: sum(ms.filter(m => m.t === 'pagoiva'), m => m.amt)
  };
}
function ivaDue(per) { const v = ivaMonth(per); return Math.max(0, v.deb - v.cred - sum(M.filter(m => m.t === 'pagoiva' && m.periodo === per), m => m.amt)); }
// Lo que queda en los sobres del día a día hasta el próximo cobro
function varLeft() {
  const k = curCycle();
  const left = sum(S.budget.filter(b => !b.fijo), b => Math.max(0, b.amt - monthSpent(b.id, k)));
  const daysLeft = Math.max(1, daysBetween(today(), cycleNext(k)));
  return { left, perDay: left / daysLeft, daysLeft };
}
function streak() {
  const set = new Set(S.checkins); const d = new Date(); let n = 0;
  if (!set.has(dStr(d))) d.setDate(d.getDate() - 1);
  while (set.has(dStr(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
// Lo que vos aplicaste a deudas en el ciclo de cobro vs. lo que pide el plan
// (cuotas que vencen antes del próximo cobro + ataque mensual + aguinaldo si cae en este ciclo)
function appliedMonth(k = curCycle()) {
  const a = cycleStart(k), b = cycleNext(k), st = S.settings;
  const due = sum(S.loans, l => sum(l.cuotas.filter(c => c.d >= a && c.d < b && !(c.paid && c.pd && c.pd < a)), c => c.o));
  const lump = st.lump && st.lumpMes && cycleOf(st.lumpMes + '-20') === k ? st.lump : 0;
  const tc = sum(M.filter(m => m.t === 'pagotc' && mCycle(m) === k), m => m.amt) + sum(S.cards.filter(c => c.extracto > 0 && c.vence && c.vence >= a && c.vence < b), c => c.extracto);
  return { done: sum(M.filter(m => ['cuota', 'ataque', 'precancel', 'pagotc'].includes(m.t) && mCycle(m) === k), m => m.amt), target: due + tc + st.ataqueMensual + lump };
}
function rings(k = ym(today())) {
  const ap = appliedMonth(), fact = factMonth(k), meta = S.settings.metaFacturacion;
  const days = k === ym(today()) ? new Date().getDate() : lastDay(k);
  const reg = S.checkins.filter(c => ym(c) === k).length, mes = MESES_L[+k.slice(5) - 1];
  return [
    { name: 'Ataque a la deuda', per: 'este ciclo', color: '#fa114f', p: ap.target ? ap.done / ap.target : 0, a: gsK(ap.done), b: gsK(ap.target) },
    { name: 'Facturación', per: mes, color: '#a6ff00', p: meta ? fact / meta : 0, a: gsK(fact), b: gsK(meta) },
    { name: 'Hábito de anotar', per: mes, color: '#00e5ff', p: days ? reg / days : 0, a: reg, b: days + ' días' }
  ];
}
function travelPlan() {
  const capM = debtBudget() * 0.3; let k = isFree() ? ym(today()) : projection();
  return S.goals.filter(g => g.kind === 'viaje').map(g => {
    const falta = Math.max(0, g.target - g.saved); const n = capM > 0 ? Math.ceil(falta / capM) : null;
    const done = n != null ? addMonth(k, n) : null; if (done) k = done; return { g, n, done };
  });
}

/* =========================================================================
   Gamificación
   ========================================================================= */
const RANKS = [[0, 'Endeudado valiente', 'shield'], [10, 'Aprendiz de finanzas', 'book'], [25, 'Estratega', 'target'], [50, 'Guerrero sin cuotas', 'flame'], [75, 'Casi libre', 'star'], [100, 'Libre', 'crown']];
const rank = () => { const p = isFree() ? 100 : pctFree(); let r = RANKS[0]; RANKS.forEach(x => { if (p >= x[0]) r = x; }); return r; };
const level = () => 1 + Math.floor(S.xp / 250);
const ACH = [
  ['primer', 'walk', 'Primer paso', 'Registraste tu primer movimiento'],
  ['racha3', 'flame', 'Racha 3', '3 días seguidos registrando'],
  ['racha7', 'flame', 'Racha 7', 'Una semana sin fallar'],
  ['racha30', 'flame', 'Racha 30', 'Un mes entero de disciplina'],
  ['cero', 'leaf', 'Día cero', 'Un día sin gastar nada'],
  ['tc', 'creditcard', 'Tarjeta domada', 'Pagaste el total del extracto'],
  ['jefe', 'trophy', 'Jefe caído', 'Derrotaste tu primer préstamo'],
  ['critico', 'bolt', 'Golpe crítico', 'Precancelaste un préstamo'],
  ['venta', 'bag', 'Primera venta', 'Registraste tu primera venta'],
  ['meta', 'chart', 'Meta cumplida', 'Llegaste a tu meta de facturación del mes'],
  ['iva', 'receipt', 'IVA al día', 'Pagaste el IVA desde su sobre'],
  ['anillos', 'target', 'Anillos cerrados', 'Cerraste los 3 anillos en un mes'],
  ['colchon', 'shield', 'Colchón listo', 'Tu fondo de emergencia está completo'],
  ['sobre', 'envelope', 'Sobre intacto', 'Terminaste un mes dentro del presupuesto variable'],
  ['asesor', 'map', 'Plan en marcha', 'Completaste la Fase 0'],
  ['p25', 'star', '25% libre', 'Eliminaste un cuarto de la deuda'],
  ['p50', 'star', '50% libre', 'La mitad ya no existe'],
  ['p75', 'star', '75% libre', 'Ya se ve la salida'],
  ['p100', 'crown', 'Libre', 'Cero deudas: se desbloquean los viajes'],
  ['viajero', 'airplane', 'Viajero', 'Completaste una meta de viaje']
];
const ACH_COLOR = { primer: 'blue', racha3: 'orange', racha7: 'orange', racha30: 'red', cero: 'teal', tc: 'indigo', jefe: 'yellow', critico: 'yellow', venta: 'green', meta: 'green', iva: 'gray', anillos: 'pink', colchon: 'teal', sobre: 'blue', asesor: 'purple', p25: 'brown', p50: 'gray', p75: 'yellow', p100: 'yellow', viajero: 'cyan' };
function addXP(n) { const before = level(); S.xp = Math.max(0, S.xp + n); if (level() > before) { toast('Subiste a nivel ' + level()); confetti(); } }
function unlock(id) {
  if (S.ach[id]) return;
  S.ach[id] = today(); const a = ACH.find(x => x[0] === id);
  toast('Logro desbloqueado: ' + a[2] + ' · +100 XP'); addXP(100); confetti(); haptic(30);
}
function checkAch() {
  if (!S) return;
  SIM = null;
  if (M.length) unlock('primer');
  const st = streak(); if (st >= 3) unlock('racha3'); if (st >= 7) unlock('racha7'); if (st >= 30) unlock('racha30');
  if (M.some(m => m.t === 'venta')) unlock('venta');
  if (M.some(m => m.t === 'pagoiva')) unlock('iva');
  if (S.settings.metaFacturacion && factMonth(ym(today())) >= S.settings.metaFacturacion) unlock('meta');
  if (S.loans.some(l => loanSaldo(l) <= 0)) unlock('jefe');
  const col = goal('colchon'); if (col.target && col.saved >= col.target) unlock('colchon');
  if (S.initialTotal > 0) { const p = pctFree(); if (p >= 25) unlock('p25'); if (p >= 50) unlock('p50'); if (p >= 75) unlock('p75'); }
  if (isFree()) unlock('p100');
  if (['t1', 't2', 't3'].every(t => S.tasks[t])) unlock('asesor');
  if (debtBudget() > 0 && rings().every(r => r.p >= 1)) unlock('anillos');
  if (S.goals.some(g => g.kind === 'viaje' && g.target && g.saved >= g.target)) unlock('viajero');
  const prev = addMonth(curCycle(), -1);
  const vars = S.budget.filter(b => !b.fijo && b.amt > 0);
  if (vars.length && M.some(m => m.t === 'gasto' && mCycle(m) === prev) && !vars.some(b => monthSpent(b.id, prev) > b.amt)) unlock('sobre');
}
function checkin() { const t = today(); if (!S.checkins.includes(t)) S.checkins.push(t); if (S.checkins.length > 500) S.checkins = S.checkins.slice(-500); }

/* =========================================================================
   Efectos de cada movimiento (aplicar / revertir)
   ========================================================================= */
function addTo(k, v) { if (!v) return; if (k === 'cofre' || k === 'iva') S.funds[k] += v; else { const g = goal(k); if (g) g.saved += v; } }
// Reparto de una venta cobrada: ganancia → cofre y caja, costo recuperado → caja, IVA → sobre
function ventaFunds(m, sign) { addTo('cofre', sign * (m.toCofre || 0)); addTo('emprender', sign * ((m.toEmp || 0) + (m.costoRet || 0))); addTo('iva', sign * (m.ivaRes || 0)); }
// Match venta ↔ deuda con el proveedor: la venta queda vinculada y, si ya le pagaste, cancela la deuda
function linkPay(m) {
  const p = m.payable && payable(m.payable); if (!p) return;
  p.venta = m.id;
  if (m.provPaid && !p.pagos.some(x => x.venta === m.id)) p.pagos.push({ id: m.id, d: m.date, amt: m.payAmt || m.costo, venta: m.id });
}
function unlinkPay(m) {
  const p = m.payable && payable(m.payable); if (!p) return;
  if (m.payNew && !p.pagos.some(x => x.venta !== m.id)) { S.payables = S.payables.filter(x => x.id !== p.id); return; }
  p.pagos = p.pagos.filter(x => x.venta !== m.id);
  if (p.venta === m.id) p.venta = null;
}
function applyMov(m) {
  switch (m.t) {
    case 'gasto':
      if (m.medio === 'tc') { const c = card(m.card); if (c) c.saldo += m.amt; }
      if (m.ambito === 'negocio' && m.medio === 'caja') addTo('emprender', -m.amt);
      break;
    case 'ingreso': Object.entries(m.split || {}).forEach(([k, v]) => addTo(k, v)); if (m.tipo === 'aguinaldo') S.settings.lumpRecibido = true; break;
    case 'venta': if (m.cobrada !== false) ventaFunds(m, 1); linkPay(m); break;
    case 'aporte': addTo(m.goal, m.amt); break;
    case 'retiro': addTo(m.goal, -m.amt); break;
    case 'mover': addTo(m.from, -m.amt); addTo(m.to, m.amt); break;
    case 'pagoiva': addTo('iva', -m.fromRes); break;
    case 'ajuste': if (m.card) { const c = card(m.card); if (c) c.saldo += (m.dir || 1) * m.amt; } break;
    case 'pagoprov': {
      const p = payable(m.payable);
      if (p && !p.pagos.some(x => x.id === m.id)) p.pagos.push({ id: m.id, d: m.date, amt: m.amt, mov: m.id });
      if (m.src === 'caja') addTo('emprender', -m.amt);
      break;
    }
  }
  SIM = null;
}
function revertMov(m) {
  switch (m.t) {
    case 'gasto':
      if (m.medio === 'tc') { const c = card(m.card); if (c) c.saldo -= m.amt; }
      if (m.ambito === 'negocio' && m.medio === 'caja') addTo('emprender', m.amt);
      break;
    case 'ingreso': Object.entries(m.split || {}).forEach(([k, v]) => addTo(k, -v)); if (m.tipo === 'aguinaldo') S.settings.lumpRecibido = false; break;
    case 'venta': if (m.cobrada !== false) ventaFunds(m, -1); unlinkPay(m); break;
    case 'pagoprov': {
      const p = payable(m.payable); if (p) p.pagos = p.pagos.filter(x => x.id !== m.id);
      if (m.src === 'caja') addTo('emprender', m.amt);
      break;
    }
    case 'ajuste': if (m.card) { const c = card(m.card); if (c) c.saldo -= (m.dir || 1) * m.amt; } break;
    case 'aporte': addTo(m.goal, -m.amt); break;
    case 'retiro': addTo(m.goal, m.amt); break;
    case 'mover': addTo(m.from, m.amt); addTo(m.to, -m.amt); break;
    case 'pagoiva': addTo('iva', m.fromRes); break;
    case 'cuota': { const l = loan(m.loan); const c = l && l.cuotas.find(x => x.n === m.n); if (c) { c.paid = false; c.pd = null; } break; }
    case 'ataque': case 'precancel': {
      const l = loan(m.loan);
      if (l && m.undo) m.undo.forEach(u => { l.cuotas[u.i] = Object.assign({}, u.c); });
      if (l && m.t === 'precancel') delete l.precancel;
      S.funds.cofre += m.fromCofre || 0;
      if (!m.undo) toast('Movimiento de la versión anterior: el cronograma no se pudo revertir.');
      break;
    }
    case 'pagotc': { const c = card(m.card); if (c) { c.saldo += m.prevSaldo != null ? Math.min(m.amt, Math.max(0, m.prevSaldo)) : m.amt; c.extracto += m.exPaid != null ? m.exPaid : m.prevExtracto != null && m.amt >= m.prevExtracto ? m.prevExtracto : 0; } break; }
  }
  SIM = null;
}

/* =========================================================================
   UI: helpers
   ========================================================================= */
let toastQ = Promise.resolve();
function toast(msg) {
  toastQ = toastQ.then(() => new Promise(res => {
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => { t.remove(); res(); }, 2300);
  }));
}
function confetti() {
  const cols = ['#ff375f', '#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2'];
  for (let i = 0; i < 44; i++) {
    const c = document.createElement('i'); c.className = 'conf';
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
    c.style.animationDuration = (1.4 + Math.random() * 1.6) + 's'; c.style.animationDelay = (Math.random() * .3) + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 3500);
  }
}
function openSheet(html) { const sh = $('#sheet'); sh.innerHTML = '<div class="grab"></div>' + html; sh.scrollTop = 0; $('#sheetBg').classList.add('on'); document.body.classList.add('sheet-open'); }
function closeSheet() {
  RETURN_TO = null;
  const bg = $('#sheetBg'); if (!bg.classList.contains('on')) return;
  bg.classList.remove('on'); document.body.classList.remove('sheet-open');
  setTimeout(() => { if (!bg.classList.contains('on')) $('#sheet').innerHTML = ''; }, 380);
  if (pendingRender) render();
}
const sheetOpen = () => $('#sheetBg').classList.contains('on');
function armed(el) {
  if (el.dataset.armed) return true;
  el.dataset.armed = '1'; const html = el.innerHTML; el.textContent = 'Tocá de nuevo para confirmar';
  setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.innerHTML = html; } }, 3500);
  return false;
}
const head = (title, right = '', left = '<button class="link" data-act="close">Cerrar</button>') =>
  `<div class="sh-head">${left}<h3>${title}</h3>${right || '<span></span>'}</div>`;
const lt = (title, sub = '', right = '') => `<div class="lt"><div>${sub ? `<div class="sub">${sub}</div>` : ''}<h1>${title}</h1></div>${right}</div>`;
const sh = (title, right = '') => `<div class="sh"><h2>${title}</h2>${right}</div>`;
const pc1 = n => (Math.round((n || 0) * 10) / 10).toString().replace('.', ',');
const bar = (pct, cls = '', color = '') => `<div class="bar ${cls}"${color ? ` style="--c:${color}"` : ''}><i style="width:${clamp(pct || 0, 0, 100).toFixed(1)}%"></i></div>`;
const icoBox = (k, color, cls = '') => `<span class="ico ${cls}" style="--c:var(--${color || 'gray'})">${sym(k)}</span>`;
const vu = (n, unit = 'Gs') => `${n}<span class="u">${unit}</span>`;
const big = (n, cls = '') => `<div class="bignum num ${cls}">${n}</div>`;
const field = (label, input) => `<label class="cell fieldc"><span>${label}</span>${input}</label>`;
const money = (id, val = '', ph = '0') => `<input id="${id}" data-money inputmode="numeric" placeholder="${ph}" value="${val ? fmt(val) : ''}" autocomplete="off">`;
const segBtns = (act, k, opts, cur) => opts.map(([v, l]) => `<button class="${v === cur ? 'on' : ''}" data-act="${act}" data-k="${k}" data-v="${v}">${l}</button>`).join('');
const tile = ({ k, icon, color, value, unit = 'Gs', foot = '', act = '', id = '', vcolor = '', extra = '' }) =>
  `<${act ? 'button' : 'div'} class="tile"${act ? ` data-act="${act}" data-id="${id}"${extra}` : ''}><div class="k"><span>${k}</span><i class="tic" style="--c:var(--${color})">${sym(icon)}</i></div>
   <div class="n"${vcolor ? ` style="color:${vcolor}"` : ''}>${vu(value, unit)}</div>${foot ? `<div class="f">${foot}</div>` : ''}</${act ? 'button' : 'div'}>`;
const cellLink = (act, icon, color, t, s = '', extra = '') => `<button class="cell" data-act="${act}"${extra}>${icoBox(icon, color)}<div class="tx"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div>${CHEV}</button>`;
const colorPicker = (id, cur) => `<input type="hidden" id="${id}" value="${cur}"><div class="swatches">${COLORS.map(c => `<button class="sw-dot ${c === cur ? 'on' : ''}" data-act="pick" data-target="${id}" data-v="${c}" style="--c:var(--${c})" aria-label="${c}"></button>`).join('')}</div>`;
const symPicker = (id, cur, color) => `<input type="hidden" id="${id}" value="${cur}"><div class="symgrid">${SYM_CHOICES.map(s => `<button class="symbtn ${s === cur ? 'on' : ''}" data-act="pick" data-target="${id}" data-v="${s}" style="--c:var(--${color})">${sym(s)}</button>`).join('')}</div>`;
function ringsSvg(rs) {
  return `<svg viewBox="0 0 128 128" aria-hidden="true">${rs.map((r, i) => {
    const rad = [57, 43, 29][i], C = 2 * Math.PI * rad, p = clamp(r.p, 0, 1);
    return `<circle cx="64" cy="64" r="${rad}" fill="none" stroke="${r.color}" stroke-opacity=".2" stroke-width="12"/>` +
      `<circle class="ringarc" cx="64" cy="64" r="${rad}" fill="none" stroke="${r.color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 64 64)"/>`;
  }).join('')}</svg>`;
}

/* =========================================================================
   Render y navegación
   ========================================================================= */
const TITLES = { hoy: 'Hoy', movs: 'Movimientos', batalla: 'Batalla', negocio: 'Negocio', plan: 'Plan' };
const VIEWS = { hoy: () => vHoy(), movs: () => vMovs(), batalla: () => vBatalla(), negocio: () => vNegocio(), plan: () => vPlan() };
function render(resetScroll = false) {
  if (!S || !APP_ON) return;
  SIM = null;
  $$('#tabbar button, #side .snav button').forEach(b => b.classList.toggle('on', b.dataset.tab === TAB));
  $('#app').innerHTML = VIEWS[TAB]();
  $('#tbTitle').textContent = TITLES[TAB];
  $('#sideFoot').innerHTML = sideFoot();
  if (resetScroll) window.scrollTo(0, 0);
  pendingRender = false;
  if (BK) setSync(BK.kind === 'local' ? 'local' : 'ok');
}
function safeRender() {
  const a = document.activeElement;
  if (sheetOpen() || (a && a.closest && a.closest('#app') && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { pendingRender = true; return; }
  render();
}
// Pie de la barra lateral (PC): cómo va la batalla y la cuenta
function sideFoot() {
  const has = S.loans.length || S.cards.length, p = pctFree(), free = isFree(), cloud = BK && BK.kind === 'cloud', ini = initials();
  return `${has ? `<button class="sgoal" data-act="tab" data-tab="batalla"><span class="cap">Tu batalla</span><b>${free ? 'Libre de deudas' : 'Libre en ' + ymLabel(projection())}</b>${bar(p, '', 'var(--accent)')}<small>${pc1(p)}% eliminado${free ? '' : ' · faltan ' + gsK(totalDebt())}</small></button>` : ''}
  <button class="suser" data-act="account" title="Cuenta y datos"><span class="avatar">${ini ? esc(ini) : sym('person')}</span><span class="tx"><b>${esc(S.profile.nombre || 'Tu cuenta')}</b><small><span class="sync syncdot ${cloud ? 'ok' : 'local'}"></span>${cloud ? 'Guardado en la nube' : 'Solo en este dispositivo'}</small></span></button>`;
}
function go(tab) { if (!VIEWS[tab]) return; closeSheet(); TAB = tab; lsSet('libre-tab', tab); render(true); }
function showApp() {
  APP_ON = true; document.body.classList.remove('auth'); document.body.classList.add('app'); $('#dock').classList.remove('hide');
  TAB = VIEWS[lsGet('libre-tab')] ? lsGet('libre-tab') : 'hoy';
  render(true);
}

/* =========================================================================
   Pantalla: Hoy
   ========================================================================= */
function initials() { return (S.profile.nombre || '').trim().split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase(); }
function vHoy() {
  const tot = totalDebt(), p = pctFree(), r = rank(), st = streak(), lv = level();
  const fin = projection(), sinPlan = noPlanEnd(), gain = monthsDiff(fin, sinPlan);
  const vl = varLeft(), tgt = attackOrder().list[0], rs = rings(), d = new Date(), ini = initials();
  const hasDebt = S.loans.length || S.cards.length;
  const tGasto = tile({ k: 'Hoy podés gastar', icon: 'calendar', color: 'blue', value: fmt(vl.perDay), vcolor: vl.perDay < 30000 ? 'var(--red)' : '', foot: gsK(vl.left) + ' para ' + vl.daysLeft + (vl.daysLeft === 1 ? ' día' : ' días'), act: 'sobres' });
  const tCofre = tile({ k: 'Cofre de ataque', icon: 'coins', color: 'orange', value: fmt(S.funds.cofre), foot: 'Colchón ' + gsK(goal('colchon').saved) + ' · Caja ' + gsK(goal('emprender').saved), act: 'moveFund' });
  // En la PC, arriba van cuatro cifras; en el teléfono las dos primeras siguen debajo de las acciones rápidas
  const kpis = tGasto + tCofre + (hasDebt ? tile({ k: 'Deuda total', icon: 'flame', color: 'orange', value: fmt(tot), foot: pc1(p) + '% eliminado', act: 'tab', extra: ' data-tab="batalla"' })
    + tile({ k: 'Libre de deudas', icon: 'target', color: 'green', value: isFree() ? '¡Ya!' : cap(ymLabel(fin)), unit: '', foot: gain > 0 ? gain + (gain === 1 ? ' mes' : ' meses') + ' antes que sin el plan' : 'Según tu plan', act: 'tab', extra: ' data-tab="batalla"' }) : '');
  // Orden de la pantalla: 1) cómo va tu ciclo de cobro, 2) qué falta pagar, 3) anotar, 4) consejos, 5) dónde está la plata, 6) la deuda, 7) el juego
  return `
  ${lt('Hoy', DIAS_L[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES_L[d.getMonth()], `<button class="avatar" data-act="tab" data-tab="plan" aria-label="Plan y cuenta">${ini ? esc(ini) : sym('person')}</button>`)}
  ${setupCard()}
  <div class="kpis only-d">${kpis}</div>
  <div class="cols"><div class="ca">
  ${cycleCard()}
  ${nextCard()}
  ${nextCobroCard()}
  ${pagosSection()}
  </div><div class="cb">
  <div class="qa">
    <button data-act="add" data-t="gasto" style="--c:var(--red)"><span>${sym('minus')}</span>Gasto</button>
    <button data-act="add" data-t="ingreso" style="--c:var(--green)"><span>${sym('arrowDown')}</span>Ingreso</button>
    <button data-act="add" data-t="venta" style="--c:var(--indigo)"><span>${sym('bag')}</span>Venta</button>
    <button data-act="cajero" style="--c:var(--green)"><span>${sym('banknote')}</span>Cajero</button>
    <button data-act="cero" style="--c:var(--teal)"><span>${sym('leaf')}</span>No gasté</button>
  </div>
  <div class="g2 mt only-m">
    ${tGasto}
    ${tCofre}
  </div>
  ${coachSection()}
  ${acctSection()}
  ${hasDebt ? '<div class="only-m">' + sh('Tu deuda', '<button class="link" data-act="tab" data-tab="batalla">Ver batalla</button>') + `<button class="hp" data-act="tab" data-tab="batalla">
    <div class="k">Vida total de la deuda</div>
    <div class="n">${vu(fmt(tot))}</div>
    ${bar(100 - p, 'hpbar lg')}
    <div class="meta"><span><b>${pc1(p)}%</b> eliminado</span><span>inicio ${gsK(S.initialTotal)}</span></div>
    <hr>
    <div class="g2"><div><div class="k">Libre de deudas</div><div class="m">${isFree() ? '¡Ya!' : ymLabel(fin)}</div></div><div><div class="k">Sin el plan</div><div class="m" style="opacity:.6">${ymLabel(sinPlan)}</div></div></div>
    ${gain > 0 ? `<div class="gain">El plan te libera ${gain} ${gain === 1 ? 'mes' : 'meses'} antes · ver hoja de ruta</div>` : ''}
  </button></div>` : ''}
  ${tgt ? `<div class="gh">Jefe actual</div>` + bossCard(tgt, true)
    : (S.loans.length ? `<div class="card mt2 center"><span class="ico xl" style="--c:var(--yellow);margin:0 auto">${sym('crown')}</span><h3 class="mt">No quedan préstamos</h3><small>Los viajes están desbloqueados en Plan.</small></div>` : '')}
  </div></div>
  <div class="cols eq"><div class="ca">
  ${sh('Tu progreso', '<button class="link" data-act="guide">Cómo usar la app</button>')}
  <div class="card">
    <div class="rankrow" style="margin:0 0 8px"><div class="row"><span class="rkic">${sym(r[2])}</span><div><div class="rk">${r[1]}</div><small>Nivel ${lv} · ${fmt(S.xp)} XP · faltan ${250 - S.xp % 250} para el ${lv + 1}</small></div></div>
      <span class="pill lg" style="--c:var(--orange)" title="Días seguidos anotando">${sym('flame')}${st}</span></div>
    ${bar((S.xp % 250) / 2.5, 'xp')}
    <div class="rings" style="margin-bottom:0">${ringsSvg(rs)}<div class="leg">${rs.map(x => `<div><div class="t"><i class="rdot" style="background:${x.color}"></i>${x.name} <span class="s2">· ${x.per}</span></div><div class="v">${x.a}<small> de ${x.b}</small> <span class="s2">· ${Math.round(clamp(x.p, 0, 9.99) * 100)}%</span></div></div>`).join('')}</div></div>
  </div>
  </div><div class="cb">
  ${sh('Logros', `<small>${Object.keys(S.ach).length} de ${ACH.length}</small>`)}
  <div class="card"><div class="medals">${ACH.map(a => `<button class="medal ${S.ach[a[0]] ? 'on' : ''}" data-act="achInfo" data-id="${a[0]}" style="--c:var(--${ACH_COLOR[a[0]]})"><b>${sym(a[1])}</b>${esc(a[2])}</button>`).join('')}</div></div>
  </div></div>`;
}
/* ---------- Tu ciclo de cobro: de lo que cobraste, qué pagaste, qué falta y qué queda para vivir ---------- */
function cycleData(k = curCycle()) {
  const { w, items } = cobroItems(k), st = S.settings, inK = m => mCycle(m) === k;
  // Ingresos del ciclo: lo cobrado menos lo que mandaste a fondos (cofre, colchón, caja)
  const ins = M.filter(m => m.t === 'ingreso' && inK(m));
  const cobrado = sum(ins, m => m.amt - sum(Object.values(m.split || {})));
  // Mientras no anotes el sueldo del ciclo se usa tu sueldo base; lo demás que hayas cobrado se suma
  const estimado = !!st.base && !ins.some(m => m.tipo === 'sueldo'), income = (estimado ? st.base : 0) + cobrado;
  const fixedIds = new Set(S.budget.filter(b => b.fijo && b.id !== 'cuotas').map(b => b.id));
  // Fijos: lo gastado en sobres fijos (alquiler, servicios) + fijos del negocio y aportes
  const fijosDone = sum(M.filter(m => inK(m) && ((m.t === 'gasto' && m.ambito !== 'negocio' && fixedIds.has(m.cat)) || (m.fijo && (m.t === 'aporte' || m.ambito === 'negocio')))), m => m.amt);
  const fijosPend = sum(items.filter(x => x.grp === 'fijos'), x => x.a);
  const pays = M.filter(m => inK(m) && ['cuota', 'ataque', 'precancel', 'pagotc'].includes(m.t));
  const deudaDone = sum(pays, m => m.amt), cofreUsado = sum(pays, m => m.fromCofre || 0);
  const deudaPend = sum(items.filter(x => x.grp === 'deudas'), x => x.a);
  const vars = S.budget.filter(b => !b.fijo);
  const vivirDone = sum(vars, b => monthSpent(b.id, k)), vivirLeft = sum(vars, b => Math.max(0, b.amt - monthSpent(b.id, k)));
  // Gastos del negocio pagados con plata personal (no de la caja ni con tarjeta) y que no son fijos
  const otros = sum(M.filter(m => inK(m) && m.t === 'gasto' && m.ambito === 'negocio' && m.medio === 'debito' && !m.fijo), m => m.amt);
  const negPend = sum(items.filter(x => x.grp === 'neg'), x => x.a); // proveedores que vencen antes del próximo cobro
  const total = fijosDone + fijosPend + deudaDone + deudaPend + vivirDone + vivirLeft + otros + negPend, disp = income + cofreUsado;
  const len = cycleLen(k);
  return { k, w, items, income, estimado, cofreUsado, disp, fijosDone, fijosPend, deudaDone, deudaPend, vivirDone, vivirLeft, vivirBud: sum(vars, b => b.amt), otros, negPend, total, saldo: disp - total,
    len, day: clamp(daysBetween(w.pay, today()) + 1, 1, len), daysLeft: Math.max(0, daysBetween(today(), w.next)) };
}
function cycleCard() {
  if (!S.settings.base && !S.fijos.length && !M.length) return '';
  // Con cuentas cargadas, lo que sobra o falta sale de la plata que de verdad hay en ellas (no de lo cobrado menos lo repartido a fondos)
  const c = cycleData(), rf = realFree(c), saldo = rf ? rf.libre : c.saldo, falta = saldo < 0, cofre = Math.max(0, S.funds.cofre), scale = Math.max(c.total, rf ? 0 : c.disp, 1);
  const groups = [
    { id: 'fijo', name: 'Gastos fijos', done: c.fijosDone, pend: c.fijosPend, act: 'cobro' },
    { id: 'deuda', name: 'Cuotas y tarjeta', done: c.deudaDone, pend: c.deudaPend, act: 'cobro' },
    { id: 'vivir', name: 'Para vivir', done: c.vivirDone, pend: c.vivirLeft, act: 'sobres' }
  ].concat(c.otros || c.negPend ? [{ id: 'neg', name: c.negPend ? 'Negocio y proveedores' : 'Negocio, de tu bolsillo', done: c.otros, pend: c.negPend, act: 'tab', tab: 'negocio' }] : []);
  // Barra: cada bloque es una parte de lo comprometido (ancho) y se llena con lo ya pagado o gastado;
  // la marca muestra hasta dónde llega lo que cobraste
  const seg = g => { const v = g.done + g.pend, pc = v / scale * 100; return v > 0 ? `<i class="sg" style="width:${pc.toFixed(2)}%;--c:var(--c-${g.id})" title="${g.name}: ${gs(g.done)} de ${gs(v)}"><u style="width:${clamp(g.done / v * 100, 0, 100).toFixed(1)}%"></u></i>` : ''; };
  const libre = !rf && c.saldo > 0 ? `<i class="sg libre" style="width:${(c.saldo / scale * 100).toFixed(2)}%" title="Te sobra: ${gs(c.saldo)}"></i>` : '';
  const pendF = c.items.filter(x => x.grp === 'fijos'), pendD = c.items.filter(x => x.grp === 'deudas'), nF = S.fijos.filter(f => fijoCycle(f, c.k) === c.k).length;
  const perDay = c.daysLeft ? c.vivirLeft / c.daysLeft : c.vivirLeft;
  const note = {
    fijo: pendF.length ? 'Falta: ' + pendF.slice(0, 2).map(x => esc(x.t) + ' ' + gsK(x.a)).join(', ') + (pendF.length > 2 ? ' y ' + (pendF.length - 2) + ' más' : '') : nF ? 'Todos pagados' : 'Cargá tus gastos fijos en Plan',
    deuda: pendD.length ? 'Falta: ' + pendD.slice(0, 2).map(x => esc(x.t) + ' ' + gsK(x.a)).join(', ') + (pendD.length > 2 ? ' y ' + (pendD.length - 2) + ' más' : '') : 'Nada pendiente hasta el próximo cobro',
    vivir: c.vivirDone > c.vivirBud ? 'Te pasaste de tus sobres por ' + gs(c.vivirDone - c.vivirBud) : 'Te quedan ' + gs(c.vivirLeft) + ' · ' + gsK(perDay) + ' por día',
    neg: c.negPend ? 'Falta pagar a proveedores ' + gs(c.negPend) : 'Gastos del negocio que pagaste con tu plata'
  };
  const row = g => { const v = g.done + g.pend, pc = v ? g.done / v * 100 : 0;
    return `<button class="cyrow" data-act="${g.act}"${g.tab ? ` data-tab="${g.tab}"` : ''}><i class="swt sg-${g.id}"></i><div class="tx">
      <div class="row between"><span class="t">${g.name}</span><span class="num">${gsK(g.done)} <small>de ${gsK(v)}</small></span></div>
      <small>${g.id === 'vivir' ? 'Gastado' : 'Pagado'} ${pc.toFixed(0)}% · ${note[g.id]}</small></div>${CHEV}</button>`; };
  const sub = rf ? `En tus cuentas hay ${gs(rf.cuentas)}. Te falta pagar ${gs(rf.pend)}, te quedan ${gs(rf.vivir)} para vivir${rf.iva ? ' y ' + gs(rf.iva) + ' son del IVA' : ''}.`
    : c.estimado ? `Todavía no anotaste tu cobro de este ciclo: uso tu sueldo base (${gs(c.income)}).`
    : `Cobraste ${gs(c.income)}${c.cofreUsado ? ' + ' + gsK(c.cofreUsado) + ' del cofre' : ''} · comprometido ${gs(c.total)}.`;
  const tip = rf ? (falta ? 'Recortá sobres o sumá una venta para cubrirlo, sin usar la tarjeta.' : saldo > 0 ? 'Eso es lo que de verdad te sobra.' : 'Cubrís el ciclo justo.')
    : falta ? (cofre >= -c.saldo ? `Con el cofre (${gsK(cofre)}) lo cubrís y te quedan ${gs(cofre + c.saldo)}.` : cofre ? `Usando el cofre (${gsK(cofre)}) todavía faltan ${gs(-c.saldo - cofre)}: recortá sobres o sumá ventas.` : 'Recortá sobres o sumá ventas para cubrirlo.')
    : c.saldo > 0 ? 'Cubrís todo el ciclo. Lo que sobra va al cofre, no a gastos.' : 'Cubrís todo el ciclo justo.';
  return `<div class="card cycle">
    <div class="row between"><span class="cap">Tu ciclo · ${cycleLabel(c.k)}</span><span class="cap">Día ${c.day} de ${c.len}</span></div>
    <div class="cy-h">${falta ? 'Te faltan para cubrir el ciclo' : saldo > 0 ? (rf ? 'Te queda libre después de cubrir el ciclo' : 'Te sobran en este ciclo') : 'Ciclo cubierto'}</div>
    <div class="hero num ${falta ? 'neg' : saldo > 0 ? 'pos' : ''}">${vu(fmt(Math.abs(saldo)))}</div>
    <div class="segwrap"><div class="segbar meter" role="img" aria-label="${groups.map(g => g.name + ' ' + gs(g.done + g.pend)).join(', ')}${c.saldo > 0 ? ', sobra ' + gs(c.saldo) : ''}">${groups.map(seg).join('')}${libre}</div>
      ${!rf && falta && c.disp > 0 ? `<span class="segtick ${c.disp / scale > .75 ? 'r' : c.disp / scale < .25 ? 'l' : ''}" style="left:${(c.disp / scale * 100).toFixed(2)}%"><em>${c.estimado ? 'hasta acá llega tu sueldo' : 'hasta acá llega lo que cobraste'}</em></span>` : ''}</div>
    <div class="cyrows">${groups.map(row).join('')}</div>
    <p class="cy-foot">${sub} ${tip}</p>
    ${c.estimado ? `<button class="btn sm p mt" style="--c:var(--green)" data-act="add" data-t="ingreso">${sym('arrowDown')}Anotar mi cobro</button>` : ''}
  </div>`;
}
/* ---------- Tu próximo paso: qué hacer ahora, con la plata que de verdad hay en tus cuentas ---------- */
const acctsLoaded = () => S.accounts.filter(a => a.ini != null);
// Lo que queda libre después de cubrir el ciclo: cuentas − lo que falta pagar − lo que queda para vivir − el IVA apartado
function realFree(c = cycleData()) {
  const as = acctsLoaded(); if (!as.length) return null;
  const cuentas = sum(as, acctBal), pend = sum(c.items.filter(x => x.grp !== 'vivir'), x => x.a), iva = Math.max(0, S.funds.iva);
  return { cuentas, pend, vivir: c.vivirLeft, iva, libre: cuentas - pend - c.vivirLeft - iva };
}
// Cofre, colchón, caja, IVA y metas dicen para qué es la plata (los aportes están en la cooperativa, no en tus cuentas)
const fondosTotal = () => Math.max(0, S.funds.cofre) + Math.max(0, S.funds.iva) + sum(S.goals.filter(g => g.id !== 'aportes'), g => Math.max(0, g.saved));
function nextSteps() {
  const c = cycleData(), rf = realFree(c), t = today(), st = S.settings, out = [];
  const add = (p, icon, color, tt, sub, cta, attrs) => out.push({ p, icon, color, t: tt, s: sub, cta, attrs });
  const cuando = n => n === 0 ? 'hoy' : n === 1 ? 'mañana' : 'en ' + n + ' días';
  const lt = st.lumpTarget && loan(st.lumpTarget), agui = st.lump > 0 && !st.lumpRecibido && !!st.lumpMes && st.lumpMes >= ym(t);
  // 1) Lo vencido y lo que vence esta semana
  c.items.filter(x => x.act !== 'sobre').forEach(x => {
    const dd = daysBetween(t, x.d), at = `data-act="cobroPay" data-k="${x.act}" data-id="${x.id}" data-ck="${x.ck || ''}" data-ret="0"`;
    if (dd < 0) add(0, 'bolt', 'red', `Pagá ${x.t}: venció hace ${-dd} ${dd === -1 ? 'día' : 'días'}`, `Son ${gs(x.a)}. Cada día de atraso suma intereses y puede quedar anotado como mora.`, 'Pagar', at);
    else if (dd <= 7) add(1, 'clock', 'orange', `${x.t} vence ${cuando(dd)}`, `Tené listos ${gs(x.a)} para el ${dLabel(x.d)}.`, 'Pagar', at);
  });
  // 2) Cuotas que se debitan de una cuenta que hoy no alcanza (préstamo y cuenta de la misma entidad)
  S.loans.forEach(l => {
    const nc = nextCuota(l), ent = entOf(l).toLowerCase(); if (!nc || !ent) return;
    if (lt && lt.id === l.id && agui && st.lump >= loanSaldo(l)) return; // este se cancela con el aguinaldo
    const a = acctsLoaded().find(x => { const n = x.name.trim().toLowerCase(); return n && (ent.includes(n) || n.includes(ent)); }); if (!a) return;
    const dd = daysBetween(t, nc.d), bal = acctBal(a); if (dd < 0 || dd > 35 || bal >= nc.a) return;
    add(dd <= 7 ? 0 : 2, 'bank', 'orange', `Dejá ${gs(nc.a - bal)} más en ${a.name} antes del ${dLabel(nc.d)}`,
      `La cuota ${nc.n} de ${l.name} es de ${gs(nc.a)} y esa cuenta hoy tiene ${gs(bal)}. Si se debita sola y no alcanza, entra en mora.`, 'Ver la cuenta', `data-act="acct" data-id="${a.id}"`);
  });
  // 3) Tarjeta: el extracto se paga completo
  S.cards.filter(cd => cd.saldo > 0).forEach(cd => {
    if (cd.extracto > 0 && cd.vence) {
      if (daysBetween(t, cd.vence) > 7) add(2, 'creditcard', 'indigo', `Pagá el total del extracto de ${cd.name} antes del ${dLabel(cd.vence)}`,
        `Son ${gs(cd.extracto)}. Si pagás solo el mínimo (${gs(cd.minimo)}), el resto genera intereses${cd.tan ? ' al ' + cd.tan + '% anual' : ''}.`, 'Pagar', `data-act="payCard" data-id="${cd.id}"`);
    } else {
      const sp = tcSpent(cd.id), over = cd.tope > 0 && sp > cd.tope;
      add(over ? 1 : 4, 'creditcard', 'indigo', over ? `Te pasaste del tope de ${cd.name} por ${gs(sp - cd.tope)}` : `${cd.name}: debés ${gs(cd.saldo)}`,
        (cd.tope ? `En este ciclo compraste ${gs(sp)} con tarjeta, de un tope de ${gs(cd.tope)}. ` : 'Ponele un tope por ciclo para usarla sin que la deuda crezca. ') + 'Cuando cierre el extracto, pagalo completo: así no pagás intereses.',
        cd.tope ? 'Ver la tarjeta' : 'Poner un tope', cd.tope ? 'data-act="tab" data-tab="batalla"' : `data-act="editCard" data-id="${cd.id}"`);
    }
  });
  // 4) Aguinaldo: con destino decidido antes de cobrarlo
  if (agui && st.lumpMes <= addMonth(ym(t), 1)) {
    const mes = MESES_L[+st.lumpMes.slice(5) - 1];
    if (lt && loanSaldo(lt) > 0) {
      const sl = loanSaldo(lt), sobra = st.lump - sl, cd = cardDebt();
      add(st.lumpMes === ym(t) ? 1 : 3, 'gift', 'green', `Con el aguinaldo de ${mes}, cancelá ${lt.name}`,
        sl <= st.lump ? `Las cuotas que faltan suman ${gs(sl)}: pedí al banco el saldo para cancelar hoy, que suele ser menos. Te libera ${gs(lt.cuota)} por mes${sobra > 0 && cd > 0 ? ' y con lo que sobre (' + gs(sobra) + ') bajás la tarjeta' : ''}.`
          : `Faltan ${gs(sl)} y el aguinaldo es de ${gs(st.lump)}: adelantá cuotas desde la última con “Atacar”.`, 'Ver el préstamo', `data-act="loanDetail" data-id="${lt.id}"`);
    } else add(3, 'gift', 'green', `Elegí a qué deuda va tu aguinaldo de ${mes}`, 'Decidilo antes de cobrarlo: la plata sin destino se gasta sola.', 'Elegir', 'data-act="settings"');
  }
  // 5) Ventas sin cobrar: plata tuya que todavía no entró
  const rec = receivables();
  if (rec.length) add(2, 'bag', 'indigo', `Cobrá ${gs(sum(rec, m => m.amt))} que te deben`, `${rec.length === 1 ? 'Una venta' : rec.length + ' ventas'} sin cobrar. Escribiles hoy: la plata que no entra no paga deudas.`, 'Ver ventas', 'data-act="tab" data-tab="negocio"');
  if (rf) {
    // 6) Lo que sobra o falta de verdad en este ciclo
    const tgt = attackOrder().list.find(l => !(lt && lt.id === l.id && agui)), col = goal('colchon'), fCol = col && col.target ? Math.max(0, col.target - col.saved) : 0;
    if (rf.libre < 0) add(1, 'envelope', 'red', `Te faltan ${gs(-rf.libre)} para cubrir este ciclo`,
      `En tus cuentas hay ${gs(rf.cuentas)}; falta pagar ${gs(rf.pend)} y te quedan ${gs(rf.vivir)} de tus sobres para vivir. Recortá sobres o sumá una venta antes de tocar la tarjeta.`, 'Ver sobres', 'data-act="sobres"');
    else if (rf.libre >= 50000 && totalDebt() > 0) add(3, 'flame', 'orange', `Tenés ${gs(rf.libre)} libres después de cubrir el ciclo`,
      (agui && st.lumpMes === ym(t) ? 'Guardalos hasta cobrar el aguinaldo y decidí todo junto. ' : '') + (fCol > 0 ? `El orden que te protege: primero completar el colchón (faltan ${gs(fCol)}) y después atacar${tgt ? ' ' + tgt.name : ' la deuda'}.` : tgt ? `Con el colchón completo, lo que sobra va a ${tgt.name}: cada cuota que adelantás es una menos al final.` : 'Lo que sobra va a la deuda.'),
      tgt ? 'Ver el préstamo' : 'Ver la batalla', tgt ? `data-act="loanDetail" data-id="${tgt.id}"` : 'data-act="tab" data-tab="batalla"');
    // 7) Fondos que suman más que la plata que hay
    const fd = fondosTotal();
    if (fd > rf.cuentas + 1000) add(2, 'coins', 'yellow', `Tus fondos suman ${gs(fd)} y en tus cuentas hay ${gs(rf.cuentas)}`,
      'El cofre, el colchón y la caja dicen para qué es tu plata: no pueden sumar más de lo que tenés. Cuadralos para que el plan trabaje con números reales.', 'Cuadrar fondos', 'data-act="fondos"');
  }
  // Segundo aguinaldo: 1/12 de lo cobrado en este ciclo
  const a13 = a13Cycle(curCycle());
  if (a13.falta >= 1000) add(3, 'gift', 'green', `Apartá ${gs(a13.falta)} para tu segundo aguinaldo`, `Es 1/12 de los ${gs(a13.cobrado)} que cobraste en este ciclo. Pasalo a una cuenta aparte y anotalo en la meta.`, 'Aportar', 'data-act="goal" data-id="aguinaldo2"');
  return out.map((x, i) => [x, i]).sort((a, b) => a[0].p - b[0].p || a[1] - b[1]).map(x => x[0]);
}
function nextCard() {
  const steps = nextSteps(); if (!steps.length) return '';
  const x = steps[0];
  return `<div class="card nstep">
    <div class="row between"><span class="cap">Tu próximo paso</span>${steps.length > 1 ? `<span class="cap">1 de ${steps.length}</span>` : ''}</div>
    <div class="ns-t">${esc(x.t)}</div>
    <p class="hero-sub">${esc(x.s)}</p>
    <div class="caps"><button class="btn soft" ${x.attrs}>${x.cta}</button>${steps.length > 1 ? `<button class="btn soft" data-act="next">Ver los ${steps.length} pasos</button>` : ''}</div>
  </div>`;
}
function nextSheet() {
  const steps = nextSteps();
  openSheet(`${head('Qué hacer ahora')}
    <p class="gf" style="margin:0 4px 12px">En orden de urgencia, con la plata que hay hoy en tus cuentas, tus vencimientos y tu plan.</p>
    <div class="group ic">${steps.map((x, i) => `<button class="cell nsrow" ${x.attrs}><span class="ordn">${i + 1}</span><div class="tx"><div class="t">${esc(x.t)}</div><div class="s">${esc(x.s)}</div></div>${CHEV}</button>`).join('') || '<div class="cell"><div class="tx">Estás al día: no hay nada urgente.</div></div>'}</div>
    <p class="gf">Son cuentas hechas con tus datos y tu plan; no es asesoramiento financiero. Si un número no coincide con tu banco, primero conciliá esa cuenta.</p>`);
}
// Cuadrar fondos: repartir la plata real de las cuentas entre cofre, colchón, caja e IVA
function fondosSheet() {
  const rf = realFree(), col = goal('colchon'), caja = goal('emprender');
  openSheet(`${head('Cuadrar fondos', '<button class="link b" data-act="saveFondos">Guardar</button>', '<button class="link" data-act="close">Cancelar</button>')}
    <div class="note">En tus cuentas hay <b>${gs(rf ? rf.cuentas : 0)}</b>. Anotá cuánto de esa plata es para cada cosa. Lo que no asignes queda para pagar el ciclo y vivir.</div>
    <div class="group mt">${field('Cofre de ataque', money('fdCofre', Math.max(0, S.funds.cofre)))}${col ? field('Colchón de emergencia', money('fdCol', Math.max(0, col.saved))) : ''}${caja ? field('Caja del negocio', money('fdCaja', Math.max(0, caja.saved))) : ''}${field('Sobre IVA', money('fdIva', Math.max(0, S.funds.iva)))}</div>
    <div class="note mt" id="fdInfo"></div>
    <button class="btn p w mt2" data-act="saveFondos">Guardar</button>`);
  fondosLive();
}
function fondosLive() {
  const el = $('#fdInfo'); if (!el) return;
  const rf = realFree(), c = rf ? rf.cuentas : 0, tot = sum(['fdCofre', 'fdCol', 'fdCaja', 'fdIva'], id => $('#' + id) ? parseN($('#' + id).value) : 0);
  el.innerHTML = tot > c ? `<b class="neg">Asignaste ${gs(tot - c)} más de lo que hay en tus cuentas.</b>` : `Asignado ${gs(tot)} de ${gs(c)} · sin asignar <b>${gs(c - tot)}</b>`;
}
function saveFondos() {
  const v = id => $('#' + id) ? parseN($('#' + id).value) : null, col = goal('colchon'), caja = goal('emprender');
  S.funds.cofre = v('fdCofre') || 0; S.funds.iva = v('fdIva') || 0;
  if (col && v('fdCol') != null) col.saved = v('fdCol');
  if (caja && v('fdCaja') != null) caja.saved = v('fdCaja');
  SIM = null; commit({ abs: true }); closeSheet(); render(); toast('Fondos cuadrados con tus cuentas');
}
// Los últimos 5 días antes de cobrar: planificar el ciclo que viene
function nextCobroCard() {
  if (!S.settings.base && !S.fijos.length) return '';
  const k = curCycle(), dd = daysBetween(today(), cycleNext(k)); if (dd > 5) return '';
  return `<button class="card cobrocard" data-act="cobro" data-k="next">${icoBox('calendar', 'green', 'lg')}<div class="grow">
    <div class="k-head" style="color:var(--green)">Cobrás ${dd <= 0 ? 'hoy' : dd === 1 ? 'mañana' : 'en ' + dd + ' días'} · ${dLabel(cycleNext(k))}</div>
    <div class="t">Planificá el próximo ciclo</div><small>Qué vas a pagar con ese sueldo, en orden</small></div>${CHEV}</button>`;
}
// Lo pagado en un ciclo (fijos, cuotas, ataques y tarjeta)
const paidInCycle = k => M.filter(m => mCycle(m) === k && (m.fijo || ['cuota', 'ataque', 'precancel', 'pagotc'].includes(m.t))).sort(byDateDesc);
function pagosSection() {
  const k = curCycle(), { items } = cobroItems(k), paid = paidInCycle(k);
  if (!items.length && !paid.length) return '';
  const row = x => { const dd = daysBetween(today(), x.d), col = dd < 0 ? 'red' : dd <= 5 ? 'orange' : 'label2';
    const txt = dd < 0 ? 'vencido hace ' + (-dd) + (dd === -1 ? ' día' : ' días') : dd === 0 ? 'vence hoy' : dd === 1 ? 'vence mañana' : 'vence el ' + dLabel(x.d);
    const sinFecha = x.act === 'sobre'; // un sobre fijo no tiene vencimiento propio
    return `<button class="cell pago" data-act="cobroPay" data-k="${x.act}" data-id="${x.id}" data-ck="${x.ck || ''}" data-ret="0">${icoBox(x.icon, x.color)}<div class="tx"><div class="t">${esc(x.t)}</div><div class="s" style="color:var(--${sinFecha ? 'label2' : col})">${sinFecha ? 'Sobre fijo de este ciclo' : cap(txt)}</div></div>
      <div class="v"><span class="num">${fmt(x.a)}</span><small class="payl">Pagar</small></div></button>`; };
  return sh('Falta pagar en este ciclo', '<button class="link" data-act="cobro">Ver plan</button>') +
    `<div class="group ic">${items.length ? items.slice(0, 5).map(row).join('') : `<div class="cell">${icoBox('check', 'green')}<div class="tx"><div class="t">Todo pagado</div><div class="s">No te queda nada por pagar hasta el ${dLabel(cycleNext(k))}</div></div></div>`}
      ${items.length > 5 ? `<button class="cell" data-act="cobro"><div class="tx" style="color:var(--accent-t)">Ver los ${items.length} pagos pendientes</div>${CHEV}</button>` : ''}
      ${paid.length ? `<button class="cell" data-act="cobro">${icoBox('check', 'green')}<div class="tx"><div class="t">${paid.length} ${paid.length === 1 ? 'pago hecho' : 'pagos hechos'}</div><div class="s">${gs(sum(paid, m => m.amt))} en este ciclo</div></div>${CHEV}</button>` : ''}</div>`;
}
// Guía corta: qué anotar y cuándo, para que todo cuadre
function guideSheet() {
  const dc = dcDay(), k = curCycle();
  const blk = (t, items) => `<div class="gh">${t}</div><div class="group steps">${items.map(([a, b]) => `<div class="step"><span class="nb"></span><div><b>${a}</b><p>${b}</p></div></div>`).join('')}</div>`;
  openSheet(`${head('Cómo usar Libre')}
    <div class="note">Tu plata se ordena por <b>ciclo de cobro</b>${dc === 1 ? ' (mes calendario)' : `: del ${dc} al ${dc - 1} del mes siguiente`}. De cada sueldo salen tres cosas: <b>gastos fijos</b>, <b>cuotas y tarjeta</b>, y lo que queda <b>para vivir</b>. Lo que sobra va al cofre para atacar la deuda. Ciclo actual: ${cycleLabel(k)}.</div>
    ${blk('El día que cobrás · 5 minutos', [
      ['Anotá tu cobro', 'Botón + → Ingreso → Sueldo, y elegí la cuenta donde entró. Con eso la app sabe con cuánto contás.'],
      ['Pagá en orden', 'En Hoy, “Falta pagar en este ciclo” te lista todo por prioridad. Tocá <b>Pagar</b> en cada línea y elegí de qué cuenta salió.'],
      ['Confirmá que cuadra', 'Después de cada pago aparece “Todo correcto” con el saldo de la cuenta. Miralo en tu banco y tocá <b>Sí, coincide</b>.']])}
    ${blk('Cada día · 10 segundos por gasto', [
      ['Anotá cada gasto', 'Botón + → Gasto → monto → sobre → cuenta. Si pagaste con tarjeta, elegí Tarjeta: suma a la deuda de la tarjeta.'],
      ['Si es un gasto fijo', 'Elegí su sobre (por ejemplo Alquiler) y la app te pregunta “¿Qué estás pagando?”. Queda tachado en tus gastos fijos y en los pagos del ciclo: nunca se paga dos veces.'],
      ['Mirá tu tope', '“Hoy podés gastar” es lo que queda en tus sobres dividido por los días hasta el próximo cobro.'],
      ['¿No gastaste nada?', 'Tocá “No gasté”: mantiene tu racha y suma puntos.']])}
    ${blk('Cuando vendés', [
      ['Registrá la venta', 'Botón + → Venta: lo que cobraste, el costo y el proveedor. La app separa costo, IVA y ganancia, y manda tu parte al cofre.'],
      ['Si todavía no te pagaron', 'Elegí “Todavía me deben”. Cuando te paguen: Negocio → Te deben → <b>Ya me pagaron</b>.']])}
    ${blk('Cuando movés plata entre bancos', [
      ['No es gasto ni ingreso', 'Hoy → Tus cuentas → la cuenta de origen → <b>Transferir</b>. Si el banco cobró comisión, ponela ahí.']])}
    ${blk('Una vez por semana · 5 minutos', [
      ['Conciliá tus cuentas', 'Hoy → Tus cuentas → cada cuenta → <b>Conciliar</b> con el saldo real del banco. Si no coincide, casi siempre falta anotar algo.'],
      ['Leé a tu coach', 'Te avisa de gastos hormiga, sobres pasados y cuánto le falta al colchón.']])}
    ${blk('Si te equivocaste', [
      ['Editá o borrá', 'Tocá el movimiento → <b>Editar</b> (monto, fecha, sobre) o <b>Eliminar</b>. Se revierte solo en cuentas, sobres y deudas.'],
      ['Si la app te frena', '“Ya está pagado en este ciclo” quiere decir que ese pago ya existe: no lo guardes de nuevo.']])}`);
}
// Sobres del día a día: lo que queda en cada uno hasta el próximo cobro
function sobresSheet() {
  const k = curCycle(), vl = varLeft(), vars = S.budget.filter(b => !b.fijo);
  openSheet(`${head('Para vivir')}
    <div class="center" style="padding:4px 0 14px">${icoBox('cart', 'teal', 'xl')}${big(fmt(vl.perDay) + '<span class="u">Gs por día</span>')}<small>${gs(vl.left)} para ${vl.daysLeft} ${vl.daysLeft === 1 ? 'día' : 'días'} · hasta el ${dLabel(cycleNext(k))}</small></div>
    <div class="group ic">${vars.map(sobreRow).join('')}</div>
    <p class="gf">Cada gasto que anotás baja su sobre. Cuando un sobre llega a cero, frenás hasta el próximo cobro o lo sacás de otro sobre: nunca de la tarjeta.</p>
    <button class="btn w mt" data-act="tab" data-tab="plan">Ajustar montos en Plan</button>`);
}
/* ---------- Coach de finanzas personales: consejos según tus números del mes ---------- */
function coachTips() {
  const k = curCycle(), dim = cycleLen(k), day = clamp(daysBetween(cycleStart(k), today()) + 1, 1, dim), elapsed = day / dim, tips = [];
  // 1) Gastos hormiga
  const h = hormigaStats(k);
  if (h.n >= 3) tips.push({ p: h.proj > 300000 ? 1 : 3, icon: 'ant', color: 'yellow', act: 'hormigas',
    t: `Gastos hormiga: ${gs(h.tot)} en ${h.n} compras chicas`,
    s: `Al ritmo de hoy son ${gsK(h.proj)} en el ciclo${h.cats[0] && h.cats[0].b ? ', sobre todo en ' + esc(h.cats[0].b.name.toLowerCase()) : ''}. Cortando la mitad, ${gsK(h.proj / 2)} por mes van a tu colchón.` });
  // 2) Sobres pasados y ritmo de gasto
  const vars = S.budget.filter(b => !b.fijo && b.amt > 0), over = vars.filter(b => monthSpent(b.id, k) > b.amt);
  if (over.length) tips.push({ p: 0, icon: 'envelope', color: 'red', act: 'sobres',
    t: 'Te pasaste en ' + over.map(b => esc(b.name.toLowerCase())).join(', '),
    s: 'Por ' + gs(sum(over, b => monthSpent(b.id, k) - b.amt)) + '. Lo que sigas gastando ahí sale de otro sobre o del ataque: frená hasta el próximo cobro.' });
  const bud = sum(vars, b => b.amt), sp = sum(vars, b => Math.min(monthSpent(b.id, k), b.amt * 3));
  if (bud && sp / bud > elapsed + 0.12 && !over.length) tips.push({ p: 1, icon: 'clock', color: 'orange', act: 'sobres',
    t: `Vas rápido: gastaste el ${(sp / bud * 100).toFixed(0)}% de tus sobres con el ${(elapsed * 100).toFixed(0)}% del ciclo`,
    s: `Te quedan ${gs(Math.max(0, bud - sp))} para ${dim - day + 1} días: ${gsK(Math.max(0, bud - sp) / (dim - day + 1))} por día.` });
  // 3) Tarjeta
  const tc = sum(M.filter(m => m.t === 'gasto' && m.medio === 'tc' && mCycle(m) === k), m => m.amt);
  if (tc > 0) tips.push({ p: 2, icon: 'creditcard', color: 'indigo', act: 'tab', tab: 'batalla',
    t: `Compraste ${gs(tc)} con tarjeta en este ciclo`, s: 'Todo eso vuelve en el próximo extracto: pagalo completo. Si podés, usá débito: lo que no tenés no se gasta.' });
  // 4) Colchón e inversión
  const col = goal('colchon');
  if (col && col.target && col.saved < col.target) {
    const falta = col.target - col.saved, sem = Math.max(50000, Math.ceil(falta / 12 / 10000) * 10000);
    tips.push({ p: 2, icon: 'shield', color: 'teal', act: 'goal', id: 'colchon',
      t: `Colchón al ${(col.saved / col.target * 100).toFixed(0)}%: faltan ${gs(falta)}`,
      s: `Separá ${gsK(sem)} por semana y en unos 3 meses lo tenés. Es tu escudo para no volver a pedir préstamos y la base para invertir.` });
  } else if (col && col.target) {
    tips.push({ p: 3, icon: 'chart', color: 'purple', act: 'goal', id: 'inversion', t: 'Colchón completo: ya podés separar para invertir', s: 'Solo plata propia que no necesitás. Empezá de a poco y aprendé antes de arriesgar.' });
  }
  // 5) Cero préstamos nuevos
  const desde = S.settings.sinPrestamosDesde;
  tips.push(desde
    ? { p: 4, icon: 'trophy', color: 'green', act: 'tab', tab: 'plan', t: `${Math.max(0, daysBetween(desde, today()))} días sin préstamos nuevos`, s: 'Desde ahora se invierte solo de lo que ganás. Cada día suma.' }
    : { p: 1, icon: 'lock', color: 'green', act: 'commitNoLoans', t: 'Comprometete: cero préstamos nuevos', s: 'Tocá acá y empieza el contador. Desde hoy se invierte solo de lo que ganás.' });
  return tips.sort((a, b) => a.p - b.p).slice(0, 4);
}
function coachSection() {
  const tips = coachTips(); if (!tips.length) return '';
  return sh('Tu coach', '<button class="link" data-act="hormigas">Gastos hormiga</button>') +
    `<div class="group ic coach">${tips.map(x => `<button class="cell" data-act="${x.act}"${x.id ? ` data-id="${x.id}"` : ''}${x.tab ? ` data-tab="${x.tab}"` : ''}>${icoBox(x.icon, x.color)}<div class="tx"><div class="t">${x.t}</div><div class="s">${x.s}</div></div>${CHEV}</button>`).join('')}</div>`;
}
function hormigaSheet() {
  const k = curCycle(), h = hormigaStats(k), max = hormigaMax();
  openSheet(`${head('Gastos hormiga')}
    <div class="center" style="padding:4px 0 14px">${icoBox('ant', 'yellow', 'xl')}${big(fmt(h.tot) + '<span class="u">Gs</span>')}<small>${h.n} compras de hasta ${gs(max)} · ciclo ${cycleLabel(k)}</small></div>
    <div class="g3">
      <div class="kv"><div class="k">A fin del ciclo</div><div class="n">${gsK(h.proj)}</div></div>
      <div class="kv"><div class="k">Ciclo anterior</div><div class="n">${gsK(h.prev)}</div></div>
      <div class="kv"><div class="k">En un año</div><div class="n" style="color:var(--orange)">${gsK(h.proj * 12)}</div></div>
    </div>
    <div class="note mt">Son las compras chicas que no se sienten: café, delivery, snacks, apps, Bolt. Si las cortás a la mitad liberás <b>${gs(h.proj / 2)} por mes</b> (${gsK(h.proj * 6)} al año) para el colchón, tus viajes o invertir.</div>
    ${h.cats.length ? `<div class="gh">Dónde se van</div><div class="group ic">${h.cats.map(c => `<div class="cell">${icoBox(c.b ? c.b.sym : 'tag', c.b ? c.b.color : 'gray')}<div class="tx"><div class="t">${esc(c.b ? c.b.name : c.id)}</div><div class="s">${c.n} ${c.n === 1 ? 'compra' : 'compras'} · promedio ${gsK(c.a / c.n)}</div></div><div class="v num">${gsK(c.a)}</div></div>`).join('')}</div>` : '<p class="gf mt">En este ciclo todavía no hay gastos hormiga. Seguí así.</p>'}
    ${h.hs.length ? `<div class="gh">Las últimas</div><div class="group ic">${h.hs.slice().sort(byDateDesc).slice(0, 12).map(movRow).join('')}</div>` : ''}
    <div class="gh">Qué cuenta como hormiga</div>
    <div class="group">${field('Compras de hasta', money('hmMax', max))}</div>
    <button class="btn w mt" data-act="saveHormiga">Guardar</button>`);
}
function setupCard() {
  const needInc = !S.settings.base, needDebt = !S.loans.length && !S.cards.length;
  if (!needInc && !needDebt) return '';
  return `<div class="card" style="margin-bottom:18px"><h3 style="font-size:20px">Armá tu partida</h3><p class="s2" style="font-size:15px;margin-top:4px">Dos minutos y el juego arranca.</p>
    <div class="group ic mt" style="box-shadow:none;background:var(--fill)">
      ${cellLink('settings', 'banknote', 'green', (needInc ? '' : '✓ ') + 'Cargá tus ingresos')}
      ${cellLink('addDebt', 'flame', 'red', (needDebt ? '' : '✓ ') + 'Agregá tus deudas')}
      ${cellLink('account', 'download', 'blue', 'O importá tus datos (.json)')}
    </div></div>`;
}

/* =========================================================================
   Pantalla: Movimientos
   ========================================================================= */
const MF_FILTERS = {
  todos: () => true,
  gastos: m => m.t === 'gasto',
  ingresos: m => m.t === 'ingreso' || m.t === 'venta',
  deudas: m => ['cuota', 'ataque', 'precancel', 'pagotc', 'pagoiva', 'pagoprov'].includes(m.t)
};
const MEDIO_L = { debito: 'Débito', efectivo: 'Efectivo', tc: 'Tarjeta', caja: 'Caja del negocio' };
const FUND_L = { cofre: 'Cofre de ataque', iva: 'Sobre IVA' };
const fundName = k => FUND_L[k] || (goal(k) ? goal(k).name : k);
function movMeta(m) {
  const ln = id => (loan(id) || {}).name || 'préstamo';
  const lc = id => (loan(id) || {}).color || 'red';
  switch (m.t) {
    case 'gasto': {
      if (m.fijo && fijo(m.fijo)) { const f = fijo(m.fijo); return { icon: f.sym || 'pin', color: f.color || 'blue', title: f.name, sign: -1 }; }
      if (m.ambito === 'negocio') return { icon: 'briefcase', color: 'indigo', title: 'Gasto del negocio', sign: -1 };
      const b = S.budget.find(x => x.id === m.cat); return { icon: b ? b.sym : 'tag', color: b ? b.color : 'gray', title: b ? b.name : 'Gasto', sign: -1 };
    }
    case 'ingreso': return { icon: { sueldo: 'bank', extra: 'clock', aguinaldo: 'gift' }[m.tipo] || 'sparkles', color: 'green', title: { sueldo: 'Sueldo', extra: 'Horas extra', aguinaldo: 'Aguinaldo' }[m.tipo] || 'Ingreso', sign: 1 };
    case 'venta': return { icon: 'bag', color: 'indigo', title: 'Venta' + (m.cliente ? ' · ' + m.cliente : ''), sign: 1 };
    case 'cuota': return { icon: 'check', color: lc(m.loan), title: 'Cuota ' + m.n + ' · ' + ln(m.loan), sign: -1 };
    case 'ataque': return { icon: 'flame', color: 'orange', title: 'Ataque a ' + ln(m.loan), sign: -1 };
    case 'precancel': return { icon: 'bolt', color: 'yellow', title: 'Precancelación · ' + ln(m.loan), sign: -1 };
    case 'pagotc': return { icon: 'creditcard', color: 'indigo', title: 'Pago de ' + ((card(m.card) || {}).name || 'tarjeta'), sign: -1 };
    case 'pagoiva': return { icon: 'receipt', color: 'gray', title: 'Pago de IVA' + (m.periodo ? ' · ' + ymLabel(m.periodo) : ''), sign: -1 };
    case 'pagoprov': return { icon: 'box', color: 'indigo', title: 'Pago a ' + (m.prov || 'proveedor'), sign: -1 };
    case 'transf': if (m.cajero) return { icon: 'banknote', color: 'green', title: 'Retiro de cajero', sign: 0 };
      return { icon: 'arrows', color: 'blue', title: acctName(m.from) + ' → ' + acctName(m.to), sign: 0 };
    case 'ajuste': return { icon: 'check', color: 'gray', title: 'Ajuste · ' + (m.card ? (card(m.card) || {}).name || 'tarjeta' : acctName(m.cuenta)), sign: m.card ? -(m.dir || 1) : m.dir || 1 };
    case 'mover': return { icon: 'arrows', color: 'gray', title: fundName(m.from) + ' → ' + fundName(m.to), sign: 0 };
    case 'aporte': { const g = goal(m.goal) || {}; return { icon: g.sym || 'star', color: g.color || 'gray', title: 'Aporte a ' + (g.name || 'meta'), sign: 0 }; }
    case 'retiro': { const g = goal(m.goal) || {}; return { icon: 'arrowUp', color: 'gray', title: 'Retiro de ' + (g.name || 'meta'), sign: 0 }; }
    case 'cero': return { icon: 'leaf', color: 'teal', title: 'Día sin gastos', sign: 0 };
  }
  return { icon: 'tag', color: 'gray', title: 'Movimiento', sign: 0 };
}
// Fila de movimiento: título, una línea gris con lo esencial y el monto. Pastilla solo para lo que pide atención.
function movRow(m) {
  const mm = movMeta(m), bits = [], route = m.t === 'transf' || m.t === 'mover';
  const title = route ? (m.t === 'transf' ? (m.cajero ? mm.title : 'Transferencia') : 'Entre fondos') : mm.title;
  if (route) bits.push(esc(m.cajero ? acctName(m.from) + ' → ' + acctName(m.to) : mm.title));
  const pill = m.t === 'venta' && m.cobrada === false ? '<span class="pill" style="--c:var(--orange)">Por cobrar</span>'
    : m.medio === 'tc' ? '<span class="pill" style="--c:var(--indigo)">Crédito</span>' : '';
  if (m.cuenta && m.t !== 'ajuste' && acctFlows(m).length) { const a = acct(m.cuenta); bits.push(esc(m.t === 'gasto' && a ? acctTag(a) : acctName(m.cuenta))); }
  else if (m.t === 'gasto' && m.medio === 'tc' && card(m.card)) bits.push(esc(card(m.card).name));
  else if (m.t === 'gasto' && m.medio !== 'tc' && MEDIO_L[m.medio]) bits.push(MEDIO_L[m.medio]);
  if (m.sub) bits.push(esc(m.sub));
  if (m.t === 'venta' && m.costo) bits.push('ganancia ' + gsK(m.ganancia));
  if (m.t === 'venta' && m.prov) bits.push(esc(m.prov));
  if (m.t === 'transf' && m.fee) bits.push('comisión ' + gs(m.fee));
  if (m.origen && loan(m.origen)) bits.push('plata del préstamo');
  const showNote = m.note && m.note !== mm.title && !(m.fijo && fijo(m.fijo) && m.note === fijo(m.fijo).name) && !['cuota', 'ataque', 'precancel', 'pagotc'].includes(m.t);
  if (showNote) bits.push(esc(m.note));
  if (m.ivaAmt) bits.push('IVA ' + esc(m.iva) + '%');
  const sub = [pill, bits.join(' · ')].filter(Boolean).join(' ');
  const amt = m.t === 'cero' ? '' : (mm.sign < 0 ? '−' : mm.sign > 0 ? '+' : '') + fmt(m.amt);
  return `<button class="cell mov" data-act="movDetail" data-id="${m.id}">${icoBox(mm.icon, mm.color)}<div class="tx"><div class="t">${esc(title)}</div>
    ${sub ? `<div class="s">${sub}</div>` : ''}</div><div class="v num ${mm.sign > 0 ? 'pos' : mm.sign === 0 ? 'dim' : ''}">${amt}</div></button>`;
}
function vMovs() {
  const k = MK, all = M.filter(m => ym(m.date) === k), sm = summaryOf(all);
  const list = all.filter(MF_FILTERS[MF]).sort(byDateDesc);
  const days = {}; list.forEach(m => { (days[m.date] = days[m.date] || []).push(m); });
  const t = today(), y = dStr(new Date(Date.now() - 864e5));
  const dayL = d => d === t ? 'Hoy' : d === y ? 'Ayer' : DIAS_L[new Date(d + 'T12:00').getDay()] + ' ' + dLabel(d);
  // A la derecha de cada día: el neto del día (con "Todos") o la suma de lo filtrado
  const sgn = v => v ? (v > 0 ? '+' : '−') + fmt(Math.abs(v)) : '';
  const dayTot = (d, ms) => sgn(MF === 'todos' ? summaryOf(all.filter(m => m.date === d)).neto : (MF === 'ingresos' ? 1 : -1) * sum(ms, m => m.amt));
  const mx = Math.max(sm.ingresos, sm.egresos, 1);
  const parts = [['fijo', 'Gastos fijos', sm.gFijo, 'Alquiler, servicios y lo que se repite'], ['deuda', 'Cuotas y ataques', sm.deudas, 'Lo que fue a tus préstamos'],
    ['vivir', 'Día a día', sm.gDia, sm.hormiga ? 'Incluye ' + gs(sm.hormiga) + ' en gastos hormiga' : 'Súper, comida, transporte y gustos'], ['neg', 'Negocio e IVA', sm.gNeg + sm.iva, 'Proveedores, gastos del negocio e IVA']].filter(p => p[2] > 0);
  const notes = [sm.ahorro ? `Ahorro y aportes: <b>${gs(sm.ahorro)}</b>, no cuentan como gasto` : '',
    sm.tc ? `Compras con tarjeta: <b>${gs(sm.tc)}</b>, ya cuentan como gasto` : '', sm.pagotc ? `Pagos de tarjeta: <b>${gs(sm.pagotc)}</b>` : ''].filter(Boolean);
  return `${lt('Movimientos', ymLabel(k), `<span class="mnav"><button class="icbtn" data-act="mk" data-d="-1" aria-label="Mes anterior">${sym('left')}</button><button class="icbtn" data-act="mk" data-d="1" aria-label="Mes siguiente" ${k >= ym(today()) ? 'disabled' : ''}>${sym('right')}</button></span>`)}
  <div class="cols l stick"><div class="ca">
  <div class="card herocard">
    <div class="row between"><span class="cap">Balance del mes</span><span class="cap">${all.length} ${all.length === 1 ? 'movimiento' : 'movimientos'}</span></div>
    <div class="cy-h">${!all.length ? 'Todavía sin movimientos' : sm.neto >= 0 ? 'Quedó a favor' : 'Salió de más'}</div>
    <div class="hero num ${sm.neto < 0 ? 'neg' : ''}">${vu(fmt(Math.abs(sm.neto)))}</div>
    <div class="iopair">
      <div><div class="io"><span>Entró</span><b class="num">${gs(sm.ingresos)}</b></div>
        <div class="iobar"><i style="width:${(sm.ingresos / mx * 100).toFixed(1)}%"></i></div></div>
      <div><div class="io"><span>Salió</span><b class="num">${gs(sm.egresos)}</b></div>
        <div class="iobar">${sm.egresos > 0 ? `<div class="segbar" style="width:${Math.max(2, sm.egresos / mx * 100).toFixed(1)}%" role="img" aria-label="${parts.map(p => p[1] + ' ' + gs(p[2])).join(', ')}">${parts.map(p => `<i class="sg sg-${p[0]}" style="width:${(p[2] / sm.egresos * 100).toFixed(2)}%" title="${p[1]}: ${gs(p[2])}"></i>`).join('')}</div>` : ''}</div></div>
    </div>
    ${parts.length ? `<div class="cyrows" style="margin-top:16px">${parts.map(p => `<div class="cyrow" style="cursor:default"><i class="swt sg-${p[0]}"></i><div class="tx">
      <div class="row between"><span class="t">${p[1]}</span><span class="num">${gsK(p[2])} <small>${(p[2] / sm.egresos * 100).toFixed(0)}%</small></span></div><small>${p[3]}</small></div></div>`).join('')}</div>` : ''}
    <p class="cy-foot">${notes.length ? notes.join('. ') + '.' : dcDay() > 1 ? 'Acá se cuenta por mes calendario. Tus sobres y gastos fijos van por ciclo de cobro, en Hoy.' : 'Cada movimiento que anotás suma acá.'}</p>
  </div>
  </div><div class="cb">
  <div class="seg mt2">${segBtns('mf', 'mf', [['todos', 'Todos'], ['gastos', 'Gastos'], ['ingresos', 'Ingresos'], ['deudas', 'Deudas']], MF)}</div>
  ${Object.keys(days).length ? Object.entries(days).map(([d, ms]) => `<div class="gh dayh"><span>${cap(dayL(d))}</span><b class="num">${dayTot(d, ms)}</b></div><div class="group ic">${ms.map(movRow).join('')}</div>`).join('')
    : `<div class="card mt2 center"><p class="s2">Nada registrado${MF !== 'todos' ? ' con este filtro' : ''} en ${ymLabel(k)}.</p><div class="caps" style="justify-content:center;margin-top:12px"><button class="btn soft" data-act="add">Registrar ahora</button></div></div>`}
  </div></div>`;
}

/* =========================================================================
   Pantalla: Batalla (deudas, tarjetas y hoja de ruta)
   ========================================================================= */
// Entidad arriba del nombre (estilo "eyebrow" de iOS); si falta, un botón para cargarla
const entTag = (x, act, dead = false) => entOf(x) ? `<div class="eyebrow">${esc(entOf(x))}</div>`
  : dead ? '' : `<button class="eyebrow add" data-act="${act}" data-id="${x.id}">${sym('plus')}A quién le debés</button>`;
function bossCard(l, isTarget) {
  const s = loanSaldo(l), tot = loanTotal(l), dead = s <= 0, nc = nextCuota(l), rest = l.cuotas.filter(c => !c.paid).length;
  const pos = attackOrder().list.findIndex(x => x.id === l.id);
  // Tarjeta del jefe objetivo: una cifra, una barra de vida y acciones discretas
  return `<div class="card boss ${dead ? 'dead' : ''}">
    ${isTarget ? `<span class="pill tag" style="--c:var(--orange)">Objetivo</span>` : dead ? `<span class="pill tag" style="--c:var(--green)">Derrotado</span>` : `<span class="pill tag">${pos === 0 ? 'Siguiente' : '#' + (pos + 1)}</span>`}
    <div class="head"><span class="ico lg" style="--c:var(--${dead ? 'gray' : l.color})">${sym(dead ? 'check' : 'bank')}</span><div class="grow">${entTag(l, 'editLoan', dead)}<h3>${esc(l.name)}</h3>
      <small>${dead ? (l.precancel ? 'Precancelado · ahorro ' + gs(l.precancel.ahorro) : 'Pagado completo') : rest + (rest === 1 ? ' cuota' : ' cuotas') + ' · termina ' + dLabel(lastDate(l)) + (taeN(l) ? ' · TAE ' + esc(l.tae) + '%' : '')}</small></div></div>
    <div class="row between" style="margin-top:16px;align-items:baseline"><span class="hpn">${vu(fmt(s))}</span><small>de ${gsK(tot)} · queda el ${tot ? (s / tot * 100).toFixed(0) : 0}%</small></div>
    <div style="margin-top:8px">${bar(tot ? s / tot * 100 : 0, 'hpbar')}</div>
    <div class="caps">${dead ? `<button class="btn soft" data-act="loanDetail" data-id="${l.id}">Ver detalle</button>` : `
      <button class="btn soft" data-act="payCuota" data-id="${l.id}">Pagar cuota ${nc.n}</button>
      <button class="btn soft" data-act="attack" data-id="${l.id}">Atacar</button>
      <button class="btn soft" data-act="loanDetail" data-id="${l.id}">Detalle</button>`}</div>
  </div>`;
}
// Los demás jefes, en fila: nombre, cuándo cae y su barra de vida. Tocar abre el detalle.
function bossRow(l, n) {
  const s = loanSaldo(l), tot = loanTotal(l), dead = s <= 0, rest = l.cuotas.filter(c => !c.paid).length, fm = loanFreeMonth(l.id);
  const sub = dead ? (l.precancel ? 'Precancelado · ahorraste ' + gsK(l.precancel.ahorro) : 'Pagado completo')
    : (entOf(l) ? esc(entOf(l)) + ' · ' : '') + rest + (rest === 1 ? ' cuota' : ' cuotas') + (fm ? ' · cae en ' + mShort(fm) : '');
  return `<button class="cell bossrow" data-act="loanDetail" data-id="${l.id}">${dead || !n ? icoBox(dead ? 'check' : 'bank', dead ? 'gray' : l.color) : `<span class="ordn" aria-label="Puesto ${n}">${n}</span>`}<div class="tx">
    <div class="row between"><span class="t">${esc(l.name)}</span><span class="num" style="flex:none">${dead ? '<span class="pill" style="--c:var(--green)">Derrotado</span>' : gsK(s)}</span></div>
    <div class="s">${sub}</div>
    ${dead ? '' : `<div style="margin-top:7px">${bar(tot ? s / tot * 100 : 0, 'hpbar')}</div>`}</div>${CHEV}</button>`;
}
function cardBoss(c) {
  const used = c.linea ? c.saldo / c.linea * 100 : 0;
  return `<div class="card boss ${c.saldo > 0 ? '' : 'dead'}">
    ${c.saldo > 0 ? `<span class="pill tag" style="--c:var(--orange)">Primero</span>` : `<span class="pill tag" style="--c:var(--green)">Domada</span>`}
    <div class="head"><span class="ico lg card-art">${sym('creditcard')}</span><div class="grow">${entTag(c, 'editCard')}<h3>${esc(c.name)}</h3><small>TAN ${esc(c.tan || '—')}% · usás el ${used.toFixed(0)}% de la línea${c.conc ? ' · comparada el ' + dLabel(c.conc) : ''}</small></div></div>
    <div class="row between" style="margin-top:16px;align-items:baseline"><span class="hpn">${vu(fmt(c.saldo))}</span><small>línea ${gsK(c.linea)}</small></div>
    <div style="margin-top:8px">${bar(used, 'hpbar')}</div>
    ${c.extracto > 0 ? `<p class="boss-note">Extracto de <b>${gs(c.extracto)}</b>${c.vence ? ', vence el <b>' + dLabel(c.vence) + '</b>' : ''}. Pagá el total: con el mínimo (${gs(c.minimo)}) te cobran intereses sobre el resto.</p>` : ''}
    ${c.tope ? (() => { const sp = tcSpent(c.id), left = c.tope - sp; return `<p class="boss-note">Compras de este ciclo: <b>${gs(sp)}</b> de tu tope de ${gs(c.tope)}. ${left >= 0 ? 'Te quedan ' + gs(left) + '.' : '<b class="neg">Te pasaste por ' + gs(-left) + '.</b>'}</p>`; })() : ''}
    <div class="caps"><button class="btn soft" data-act="payCard" data-id="${c.id}">Pagar tarjeta</button><button class="btn soft" data-act="concCard" data-id="${c.id}">Comparar con el banco</button><button class="btn soft" data-act="editCard" data-id="${c.id}">${c.tope ? 'Datos' : 'Datos y tope'}</button></div>
  </div>`;
}
function roadmap() {
  const r = sim(), k0 = ym(today()), ap = appliedMonth();
  if (!r.months.length) return '';
  const rows = r.months.slice(0, 24).map((m, i) => {
    const [y, mo] = m.k.split('-');
    let icon = 'calendar', color = 'gray', title = 'Cuotas del mes';
    if (m.kills.length) { icon = 'trophy'; color = 'green'; title = 'Cae ' + m.kills.join(' y '); }
    else if (m.cardDone) { icon = 'creditcard'; color = 'indigo'; title = 'Tarjeta saldada'; }
    else if (m.ataque > 0 && m.target) { icon = 'flame'; color = 'orange'; title = 'Ataque a ' + m.target; }
    const parts = [];
    if (m.cuotas) parts.push('cuotas ' + gsK(m.cuotas));
    if (m.tarjeta) parts.push('tarjeta ' + gsK(m.tarjeta));
    if (m.ataque) parts.push('ataque ' + gsK(m.ataque));
    if (m.lump) parts.push(!m.lumpTo ? 'incluye aguinaldo ' + gsK(m.lump) : m.kills.includes(m.lumpTo) ? 'aguinaldo ' + gsK(m.lump) : 'aguinaldo ' + gsK(m.lump) + ' → precancela ' + esc(m.lumpTo));
    const cur = i === 0 && m.k === k0;
    return `<div class="cell road ${cur ? 'cur' : ''} ${m.left <= 0 ? 'free' : ''}">
      <div class="calb"><small>${y}</small><b>${cap(MESES[+mo - 1])}</b></div>
      <div class="tx"><div class="t row" style="gap:6px"><span style="color:var(--${color});display:inline-flex">${sym(icon)}</span><span class="grow" style="overflow:hidden;text-overflow:ellipsis">${esc(title)}</span></div>
        <div class="s">${parts.join(' · ') || 'sin pagos'}</div>
        ${cur ? `<div class="applied"><div class="row between"><small>Aplicado por vos en este ciclo de cobro</small><small class="num"><b>${gsK(ap.done)}</b> de ${gsK(ap.target)}</small></div>${bar(ap.target ? ap.done / ap.target * 100 : 0, '', 'var(--green)')}<small style="display:block;margin-top:4px">Meta del ciclo: cuotas que vencen antes del próximo cobro + ataque mensual.</small></div>` : ''}</div>
      <div class="v"><span class="num">${m.left <= 0 ? '<b class="pos">LIBRE</b>' : gsK(m.left)}</span><small>${m.left <= 0 ? '' : 'queda'}</small></div></div>`;
  }).join('');
  return sh('Hoja de ruta', `<small>libre en ${ymLabel(r.fin)}</small>`) +
    `<div class="group roadmap">${rows}</div>
    <p class="gf">Se recalcula con cada pago, ataque o venta. Supone ${gs(debtBudget())} por mes para deudas${S.settings.lump && !S.settings.lumpRecibido ? ' y el aguinaldo de ' + ymLabel(S.settings.lumpMes) : ''}${cardDebt() > 0 ? '; la tarjeta va primero porque tiene la tasa más alta' : ''}.</p>`;
}
/* ---------- Gráfico: cómo baja tu deuda (real + proyección) ---------- */
let DCH = null; // puntos del gráfico para el tooltip
const niceStep = raw => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1)))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
const dayN = s => Date.parse(s + 'T12:00:00') / 864e5;
// Meta de libertad: baja pareja desde tu primer día hasta cero en el mes elegido. Si tu deuda va por debajo, vas adelantado.
function metaInfo() {
  const k = S.settings.metaLibre; if (!/^\d{4}-\d{2}$/.test(k || '')) return null;
  const t = today(), h0 = S.hist[0] && S.hist[0].d < t ? S.hist[0] : null, now = totalDebt();
  const d0 = h0 ? h0.d : t, v0 = h0 ? h0.m : now, end = k + '-' + pad(lastDay(k)), span = dayN(end) - dayN(d0);
  if (!v0 || span <= 0) return null;
  const at = d => Math.max(0, Math.round(v0 * (1 - (dayN(d) - dayN(d0)) / span)));
  // diff > 0: debés menos de lo que marca la línea. dias: cuántos días de ventaja (o de atraso) es eso.
  return { k, d0, v0, end, at, diff: at(t) - now, dias: Math.round(dayN(d0) + (1 - now / v0) * span - dayN(t)) };
}
/* ---------- Gráfico de pagos: lo que ya pagaste contra lo que proyectaste pagar ----------
   La proyección se fija (settings.plan0) para poder compararla después con lo que pasó de verdad:
   { d: desde cuándo, p: pagado hasta ese día, u: última vez que se fijó, m: { 'YYYY-MM': pagado acumulado a fin de mes } } */
const PAGO_DEUDA = ['cuota', 'ataque', 'precancel', 'pagotc'];
const payStart = () => S.hist[0] && S.hist[0].d < today() ? S.hist[0].d : today();
const paidUntil = d => { const a = payStart(); return sum(M.filter(m => PAGO_DEUDA.includes(m.t) && m.date >= a && m.date <= d), m => m.amt); };
const monthEnd = k => k + '-' + pad(lastDay(k));
function makePlan0() {
  const t = today(), k0 = ym(t), old = S.settings.plan0, m = {}, p = paidUntil(t);
  // Al volver a fijarla se conservan los meses que ya pasaron: son los que sirven para comparar
  if (old && old.m) Object.keys(old.m).forEach(k => { if (k < k0) m[k] = old.m[k]; });
  let c = p, prev = totalDebt();
  SIM = null; sim().months.slice(0, 36).forEach(x => { c += Math.max(0, prev - x.left); prev = x.left; m[x.k] = Math.round(c); });
  return { d: old ? old.d : t, p: old ? old.p : p, u: t, m };
}
// Cambió el plan (ajustes, horas extra, una deuda): la proyección se vuelve a fijar
function rePlan() { if (S.settings.plan0) S.settings.plan0 = makePlan0(); }
const planBase = () => S.settings.plan0 && S.settings.plan0.m ? S.settings.plan0 : makePlan0();
function payInfo() {
  const t = today(), k = ym(t), b = planBase(), paid = paidUntil(t), ks = Object.keys(b.m).sort(), tot = ks.length ? b.m[ks[ks.length - 1]] : paid;
  const meta = b.m[k] != null ? b.m[k] : ks.length && k > ks[ks.length - 1] ? tot : paid;
  return { b, ks, paid, tot, k, mes: paid - paidUntil(monthEnd(addMonth(k, -1))), falta: meta - paid };
}
// Ejes compartidos por los dos gráficos: montos a la izquierda y meses abajo, sin pisarse
function chartFrame(d0, d1, vmax, head = 1.08) {
  const cw = document.documentElement.clientWidth || 360, pc = cw >= 1024;
  const W = Math.round(pc ? clamp((Math.min(cw - (cw >= 1280 ? 256 : 72), 1400) - 88) * 7 / 12 - 40, 320, 730) : Math.max(280, Math.min(720, cw) - 64)), H = pc ? 232 : 204, L = 46, R = 16, T = 14, B = 26;
  const x0 = dayN(d0), x1 = Math.max(dayN(d1), x0 + 30), step = niceStep(vmax / 2.5), ymax = vmax * head;
  const X = d => +(L + (dayN(d) - x0) / (x1 - x0) * (W - L - R)).toFixed(1);
  const Y = v => +(T + (1 - v / ymax) * (H - T - B)).toFixed(1);
  let grid = '', xl = '', lastX = -99;
  for (let v = 0; v <= ymax; v += step) grid += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v ? gsK(v) : '0'}</text>`;
  for (let k = ym(d0); k <= ym(d1); k = addMonth(k, 1)) {
    const x = X(k + '-01');
    if (x >= L && x - lastX >= 42 && x <= W - R - 10) { xl += `<text x="${x}" y="${H - 7}" text-anchor="middle">${MESES[+k.slice(5) - 1]}${k.endsWith('-01') || lastX < 0 ? ' ' + k.slice(2, 4) : ''}</text>`; lastX = x; }
  }
  return { W, H, L, R, T, B, X, Y, grid, xl };
}
// Escalones: la línea sube o baja el día en que pasó, no en el medio
const stepPath = (pts, X, Y) => pts.reduce((s, p, i) => s + (i ? `H${X(p.d)}V${Y(p.v)}` : `M${X(p.d)},${Y(p.v)}`), '');
function payChart() {
  const t = today(), i = payInfo(), d0 = payStart(), b = i.b;
  const days = uniq(M.filter(m => PAGO_DEUDA.includes(m.t) && m.date >= d0 && m.date <= t).map(m => m.date)).sort();
  const real = [{ d: d0, v: days[0] === d0 ? paidUntil(d0) : 0 }].concat(days.filter(d => d > d0).map(d => ({ d, v: paidUntil(d), n: 1 })));
  if (real[real.length - 1].d < t) real.push({ d: t, v: i.paid });
  const plan = [{ d: b.d, v: b.p }].concat(i.ks.filter(k => monthEnd(k) > b.d).map(k => ({ d: monthEnd(k), v: b.m[k], k })));
  const end = plan[plan.length - 1], F = chartFrame(d0, end.d > t ? end.d : t, Math.max(1, end.v, i.paid), 1.16), { W, H, T, B, X, Y } = F;
  const pr = stepPath(real, X, Y), prev = k => b.m[addMonth(k, -1)] != null ? b.m[addMonth(k, -1)] : paidUntil(monthEnd(addMonth(k, -1)));
  DCH = {
    W, H, i: -1, cls: 'g',
    pts: real.map((p, j) => ({ x: X(p.d), y: Y(p.v), v: p.v, key: 'g', lab: (p.d === t ? 'Hoy' : dLabel(p.d)) + ' · ya pagado', ex: j && p.v > real[j - 1].v ? 'Ese día pagaste ' + gs(p.v - real[j - 1].v) : '' }))
      .concat(plan.slice(1).map(p => ({ x: X(p.d), y: Y(p.v), v: p.v, key: 'b', lab: 'Fin de ' + MESES_L[+p.k.slice(5) - 1] + ' ' + p.k.slice(0, 4) + ' · proyectado',
        ex: p.d <= t ? 'Llevabas pagado ' + gs(paidUntil(p.d)) : (p.k === i.k ? 'En todo el mes pagás ' : 'Ese mes pagás ') + gs(Math.max(0, p.v - prev(p.k))) }))).sort((x, y) => x.x - y.x)
  };
  DCH.today = DCH.pts.findIndex(p => p.lab.startsWith('Hoy'));
  const xt = X(t), yt = Y(i.paid), izq = xt > W * 0.6, dots = plan.length <= 20 ? plan.slice(1).map(p => `<circle class="pdot" cx="${X(p.d)}" cy="${Y(p.v)}" r="3"/>`).join('') : '';
  const label = `Ya pagaste ${gs(i.paid)}. La proyección llega a ${gs(end.v)}${end.k ? ' en ' + ymLabel(end.k) : ''}. Usá las flechas para recorrer el gráfico.`;
  return `<div class="dchart">
    <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" tabindex="0" role="img" aria-label="${esc(label)}">
      <g class="grid">${F.grid}</g>${F.xl}
      <path class="wash g" d="${pr}V${Y(0)}H${X(d0)}Z"/>
      ${plan.length > 1 ? `<path class="plan" d="M${plan.map(p => X(p.d) + ',' + Y(p.v)).join('L')}"/>${dots}` : ''}
      <path class="real g" d="${pr}"/>
      ${end.k ? `<text x="${X(end.d)}" y="${Y(end.v) - 10}" text-anchor="end" class="lbl">Proyectado · ${gsK(end.v)} en ${MESES[+end.k.slice(5) - 1]} ${end.k.slice(2, 4)}</text>` : ''}
      <line class="xh" id="dcX" x1="0" x2="0" y1="${T}" y2="${H - B}"/>
      <circle class="dot g" cx="${xt}" cy="${yt}" r="4.5"/>
      <text x="${izq ? xt - 9 : xt + 9}" y="${izq ? yt - 9 : Math.min(H - B - 6, yt + 17)}" text-anchor="${izq ? 'end' : 'start'}" class="lbl">Pagaste ${gsK(i.paid)}</text>
      <circle class="dot g hov" id="dcP" cx="0" cy="0" r="4.5"/>
    </svg>
    <div class="tip" id="dcT" aria-hidden="true"></div>
  </div>`;
}
function debtChart() {
  const t = today(), now = totalDebt(), r = sim(), mt = metaInfo();
  const real = S.hist.filter(h => h.d < t).map(h => ({ d: h.d, v: h.m })).concat([{ d: t, v: now }]);
  const proj = [{ d: t, v: now }].concat(r.months.slice(0, 36).map(m => ({ d: m.k + '-' + pad(lastDay(m.k)), v: Math.max(0, m.left), k: m.k })));
  const vmax = Math.max(1, mt ? mt.v0 : 0, ...real.map(p => p.v), ...proj.map(p => p.v)), fin = proj[proj.length - 1].d;
  const F = chartFrame(real[0].d, mt && mt.end > fin ? mt.end : fin, vmax), { W, H, T, B, X, Y, grid, xl } = F;
  const pr = stepPath(real, X, Y);
  const area = pr + `V${Y(0)}H${X(real[0].d)}Z`;
  const pp = proj.length > 1 ? 'M' + proj.map(p => X(p.d) + ',' + Y(p.v)).join('L') : '';
  const end = proj[proj.length - 1], free = proj.length > 1 && end.v <= 0;
  const mv = d => mt && d >= mt.d0 ? mt.at(d) : null, dots = proj.length <= 20 ? proj.slice(1).map(p => `<circle class="pdot d" cx="${X(p.d)}" cy="${Y(p.v)}" r="3"/>`).join('') : '';
  DCH = {
    W, H, i: -1,
    pts: real.map((p, i) => ({ x: X(p.d), y: Y(p.v), v: p.v, mv: mv(p.d), key: '', lab: (p.d === t ? 'Hoy' : dLabel(p.d)) + ' · real' }))
      .concat(proj.slice(1).map((p, j) => ({ x: X(p.d), y: Y(p.v), v: p.v, mv: mv(p.d), key: 'd', lab: 'Fin de ' + MESES_L[+p.k.slice(5) - 1] + ' ' + p.k.slice(0, 4) + ' · proyección', ex: proj[j].v > p.v ? (j ? 'Ese mes pagás ' : 'Hasta fin de mes pagás ') + gs(proj[j].v - p.v) : '' })))
  };
  // Línea de la meta con su rótulo a mitad de camino, del lado donde no pasa tu línea
  let meta = '';
  if (mt) {
    const xa = X(mt.d0), ya = Y(mt.v0), xb = X(mt.end), yb = Y(0), xm = (xa + xb) / 2, ym2 = (ya + yb) / 2, dm = (dayN(mt.d0) + dayN(mt.end)) / 2;
    // tu deuda (real o proyectada) en esa fecha: si está por encima de la meta, el rótulo va por debajo
    const serie = dm <= dayN(t) ? (real.filter(p => dayN(p.d) <= dm).pop() || real[0]).v
      : (() => { for (let i = 1; i < proj.length; i++) { const a = dayN(proj[i - 1].d), b = dayN(proj[i].d); if (dm <= b) return proj[i - 1].v + (proj[i].v - proj[i - 1].v) * (dm - a) / Math.max(1, b - a); } return proj[proj.length - 1].v; })();
    const arriba = serie <= mt.at(dStr(new Date(dm * 864e5)));
    meta = `<path class="meta" d="M${xa},${ya}L${xb},${yb}"/><circle class="mdot" cx="${xb}" cy="${yb}" r="4"/>
      <text x="${arriba ? xm + 8 : xm - 8}" y="${arriba ? ym2 - 7 : ym2 + 16}" text-anchor="${arriba ? 'start' : 'end'}" class="lbl">Meta · ${MESES[+mt.k.slice(5) - 1]} ${mt.k.slice(2, 4)}</text>`;
  }
  DCH.today = real.length - 1;
  // El rótulo "Libre" va por encima de la línea punteada: se mide su altura donde empieza el texto
  let yLib = Y(0) - 8;
  if (free) { const xi = X(end.d) - 80; for (let i = 1; i < proj.length; i++) { const xa = X(proj[i - 1].d), xb = X(proj[i].d); if (xi >= xa && xi <= xb) yLib = Math.min(yLib, Y(proj[i - 1].v + (proj[i].v - proj[i - 1].v) * (xi - xa) / Math.max(1, xb - xa)) - 8); } }
  const label = `Deuda total: ${gs(now)} hoy. ${free ? 'A este ritmo llega a cero en ' + ymLabel(end.k) + '.' : ''}${mt ? ' Meta: ' + ymLabel(mt.k) + '; ' + (mt.diff >= 0 ? 'vas ' + gs(mt.diff) + ' por delante.' : 'vas ' + gs(-mt.diff) + ' por detrás.') : ''} Usá las flechas para recorrer el gráfico.`;
  return `<div class="dchart">
    <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" tabindex="0" role="img" aria-label="${esc(label)}">
      <g class="grid">${grid}</g>${xl}
      <path class="wash" d="${area}"/>
      ${meta}
      ${pp ? `<path class="proj" d="${pp}"/>${dots}` : ''}
      <path class="real" d="${pr}"/>
      ${free ? `<text x="${X(end.d)}" y="${yLib}" text-anchor="end" class="lbl">Libre · ${MESES[+end.k.slice(5) - 1]} ${end.k.slice(2, 4)}</text>` : ''}
      <line class="xh" id="dcX" x1="0" x2="0" y1="${T}" y2="${H - B}"/>
      <circle class="dot" cx="${X(t)}" cy="${Y(now)}" r="4.5"/>
      <text x="${X(t) > W * 0.6 ? X(t) - 9 : X(t) + 9}" y="${Math.max(T + 2, Y(now) - 9)}" text-anchor="${X(t) > W * 0.6 ? 'end' : 'start'}" class="lbl">Hoy · ${gsK(now)}</text>
      <circle class="dot hov" id="dcP" cx="0" cy="0" r="4.5"/>
    </svg>
    <div class="tip" id="dcT" aria-hidden="true"></div>
  </div>`;
}
function dchartShow(i) {
  if (!DCH || !DCH.pts[i]) return;
  const p = DCH.pts[i], svg = $('.dchart svg'), tip = $('#dcT'); if (!svg || !tip) return;
  DCH.i = i;
  const xh = $('#dcX'), dp = $('#dcP');
  xh.setAttribute('x1', p.x); xh.setAttribute('x2', p.x); xh.classList.add('on');
  dp.setAttribute('cx', p.x); dp.setAttribute('cy', p.y); dp.classList.add('on');
  dp.setAttribute('class', 'dot hov on ' + (p.key || ''));
  const line = (cls, txt) => { const e = document.createElement('span'); if (cls != null) { const q = document.createElement('i'); q.className = 'lk ' + cls; e.append(q); } e.append(document.createTextNode(txt)); return e; };
  const b = document.createElement('b'); b.textContent = gs(p.v);
  tip.replaceChildren(b, line(p.key || '', p.lab)); if (p.ex) tip.append(line(null, p.ex));
  if (p.mv != null) { const m = document.createElement('span'), km = document.createElement('i'); km.className = 'lk m'; m.append(km, document.createTextNode('Meta ' + gs(p.mv) + (p.v <= p.mv ? ' · por delante' : ' · por detrás'))); tip.append(m); }
  const w = svg.getBoundingClientRect().width, sc = w / DCH.W;
  tip.style.left = clamp(p.x * sc, 96, w - 96) + 'px';
  tip.style.top = (p.y < DCH.H * 0.45 ? (DCH.H - 26) * sc - 50 - (p.mv != null ? 20 : 0) - (p.ex ? 18 : 0) : 0) + 'px';
  tip.classList.add('on');
}
function dchartHide() {
  if (!DCH) return; DCH.i = -1;
  ['#dcX', '#dcP', '#dcT'].forEach(s => { const e = $(s); if (e) e.classList.remove('on'); });
}
function dchartPointer(e) {
  const c = e.target.closest && e.target.closest('.dchart');
  if (!c || !DCH) { if (DCH && DCH.i >= 0) dchartHide(); return; }
  const rc = c.querySelector('svg').getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * DCH.W;
  let bi = 0; DCH.pts.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(DCH.pts[bi].x - x)) bi = i; });
  if (bi !== DCH.i) dchartShow(bi);
}
function debtCard() {
  const tot = totalDebt(), ini = S.initialTotal, baj = ini - tot, k0 = ym(today());
  const prevEnd = dStr(new Date(+k0.slice(0, 4), +k0.slice(5, 7) - 1, 0));
  const first = S.hist.find(h => ym(h.d) === k0);
  const startM = debtAt(prevEnd) ?? (first ? first.m : tot), mes = startM - tot;
  const sg = v => v > 0 ? '−' + gsK(v) : v < 0 ? '+' + gsK(-v) : '0';
  const fin = projection(), gain = monthsDiff(fin, noPlanEnd()), free = isFree(), mt = free ? null : metaInfo();
  const seg = `<div class="seg dseg">${[['pagos', 'Lo que pagás'], ['deuda', 'Lo que debés']].map(([v, l]) => `<button class="${v === dchMode() ? 'on' : ''}" data-act="dchMode" data-v="${v}">${l}</button>`).join('')}</div>`;
  // Tarjeta protagonista de Batalla: cuánto debés, cuándo sos libre y cómo viene bajando
  return `<div class="card herocard">
    <div class="row between"><span class="cap">Tu deuda</span><span class="cap">${pc1(pctFree())}% eliminado</span></div>
    <div class="cy-h">${free ? 'Ya no debés nada' : 'Todavía debés'}</div>
    <div class="hero num">${vu(fmt(tot))}</div>
    ${dchMode() === 'pagos' ? seg + payView() : `<p class="hero-sub">${free ? 'Sos libre de deudas.' : mt
      ? `Tu meta: libre en <b>${ymLabel(mt.k)}</b>. ${mt.diff >= 0 ? `Vas <b>${gsK(mt.diff)}</b> por delante de la línea${mt.dias > 1 ? ', unos ' + mt.dias + ' días de ventaja' : ''}.` : `Vas <b class="neg">${gsK(-mt.diff)}</b> por detrás de la línea${mt.dias < -1 ? ', unos ' + (-mt.dias) + ' días de atraso' : ''}.`}${fin !== mt.k ? ` A este ritmo terminás en <b>${ymLabel(fin)}</b>.` : ''}`
      : `Libre en <b>${ymLabel(fin)}</b>${gain > 0 ? `, ${gain} ${gain === 1 ? 'mes' : 'meses'} antes que pagando solo las cuotas.` : '.'}`}</p>
    ${seg}${debtChart()}
    <div class="lkeys"><span><i></i>Tu deuda</span><span><i class="d"></i>A este ritmo</span>${mt ? '<span><i class="m"></i>Tu meta</span>' : ''}</div>
    <div class="stats ${mt ? 'four' : ''}">
      <div><div class="k">Al empezar</div><div class="n">${gsK(ini)}</div></div>
      <div><div class="k">Bajaste</div><div class="n ${baj > 0 ? 'pos' : ''}">${sg(baj)}</div></div>
      <div><div class="k">Este mes</div><div class="n ${mes > 0 ? 'pos' : mes < 0 ? 'neg' : ''}">${sg(mes)}</div></div>
      ${mt ? `<div><div class="k">${mt.diff >= 0 ? 'Ventaja' : 'Atraso'}</div><div class="n ${mt.diff >= 0 ? 'pos' : 'neg'}">${gsK(Math.abs(mt.diff))}</div></div>` : ''}
    </div>
    ${free ? '' : `<div class="caps"><button class="btn soft" data-act="metaSheet">${mt ? 'Cambiar meta' : 'Poner una meta'}</button></div>`}`}
  </div>`;
}
const dchMode = () => lsGet('libre-dch') === 'deuda' ? 'deuda' : 'pagos';
// Vista "Lo que pagás": cuánto llevás, cuánto falta este mes para cumplir lo proyectado y cuánto queda
function payView() {
  const i = payInfo(), mes = MESES_L[+i.k.slice(5) - 1], baj = S.initialTotal - totalDebt(), free = isFree(), falta = free ? 0 : Math.max(0, i.falta);
  return `<p class="hero-sub">Desde el ${dLabel(payStart())} ya pagaste <b>${gs(i.paid)}</b>. ${free ? 'No te queda nada por pagar.' : falta > 1000 ? `En ${mes} te faltan <b>${gs(falta)}</b> para cumplir lo proyectado.` : i.falta < -1000 ? `En ${mes} vas <b>${gs(-i.falta)}</b> por encima de lo proyectado.` : `En ${mes} ya cumpliste lo proyectado.`}</p>
    ${payChart()}
    <div class="lkeys"><span><i class="g"></i>Ya pagaste</span><span><i class="b"></i>Proyectado</span></div>
    <div class="stats four">
      <div><div class="k">Pagaste</div><div class="n pos">${gsK(i.paid)}</div></div>
      <div><div class="k">En ${mes}</div><div class="n">${gsK(i.mes)}</div></div>
      <div><div class="k">Falta en ${MESES[+i.k.slice(5) - 1]}</div><div class="n">${gsK(falta)}</div></div>
      <div><div class="k">Falta en total</div><div class="n">${gsK(totalDebt())}</div></div>
    </div>
    ${i.paid - baj > 50000 ? `<p class="boss-note">Tu deuda bajó ${gsK(baj)}. El resto de lo que pagaste cubrió compras nuevas con la tarjeta.</p>` : ''}
    ${free ? '' : `<div class="caps"><button class="btn soft" data-act="yearPlan">Ver mes a mes</button><button class="btn soft" data-act="rePlan">Actualizar proyección</button></div>
    <p class="boss-note">Proyección fijada el ${dLabel(i.b.u)}: queda quieta para que veas si la cumplís. Se actualiza sola si cambiás el plan.</p>`}`;
}
function metaSheet() {
  const fin = projection(), k = S.settings.metaLibre || fin;
  openSheet(`${head('Tu meta', '<button class="link b" data-act="saveMeta">Guardar</button>', '<button class="link" data-act="close">Cancelar</button>')}
    <p class="gf" style="margin:0 4px 12px">El mes en que te proponés no deber nada. En el gráfico, la línea gris baja pareja desde donde empezaste hasta ese mes: si tu deuda va por debajo, vas adelantado.</p>
    <div class="group">${field('Libre en', `<input id="mtK" type="month" value="${esc(k)}" min="${ym(today())}" placeholder="2027-04">`)}</div>
    <p class="gf">Con tu plan de hoy terminarías en <b>${ymLabel(fin)}</b>. Una meta sirve si es exigente pero posible.</p>
    <div class="caps"><button class="btn soft" data-act="saveMeta" data-k="${fin}">Usar ${ymLabel(fin)}</button></div>`);
}
function saveMeta(k) {
  const v = k || ($('#mtK') || {}).value || '';
  if (!/^\d{4}-\d{2}$/.test(v) || v < ym(today())) return toast('Elegí un mes de acá en adelante');
  S.settings.metaLibre = v; commit(); closeSheet(); render(); toast('Meta: libre en ' + ymLabel(v));
}

/* ---------- Deudas por entidad (a quién le debés) ---------- */
function entityRows() {
  const g = new Map(), grp = n => { if (!g.has(n)) g.set(n, { name: n, loans: [], cards: [] }); return g.get(n); };
  S.loans.forEach(l => grp(entOf(l)).loans.push(l));
  S.cards.forEach(c => grp(entOf(c)).cards.push(c));
  return [...g.values()].map(e => {
    const lv = e.loans.filter(l => loanSaldo(l) > 0), cv = e.cards.filter(c => c.saldo > 0);
    const orig = sum(e.loans, loanTotal), saldoL = sum(e.loans, loanSaldo);
    const fms = lv.map(l => loanFreeMonth(l.id)).concat(cv.length ? [cardFreeMonth()] : []);
    return Object.assign(e, {
      saldo: saldoL + sum(e.cards, c => Math.max(0, c.saldo)), pct: orig ? (1 - saldoL / orig) * 100 : null,
      free: fms.length && fms.every(Boolean) ? fms.sort()[fms.length - 1] : null, alive: lv.length + cv.length,
      color: (e.loans[0] || {}).color || 'indigo'
    });
  }).sort((a, b) => (b.saldo > 0) - (a.saldo > 0) || (a.free || '9999').localeCompare(b.free || '9999') || b.saldo - a.saldo);
}
const mShort = k => k ? MESES[+k.slice(5) - 1] + ' ' + k.slice(0, 4) : '—';
function entRow(e) {
  const dead = e.saldo <= 0, parts = [];
  if (e.loans.length) parts.push(e.loans.length + (e.loans.length === 1 ? ' préstamo' : ' préstamos'));
  if (e.cards.length) parts.push(e.cards.length === 1 ? '1 tarjeta' : e.cards.length + ' tarjetas');
  const sub = dead ? 'Ya no le debés nada' : (e.pct != null ? e.pct.toFixed(0) + '% pagado · ' : '') + parts.join(' + ') + (e.free ? ' · cae en ' + mShort(e.free) : '');
  const icon = dead ? 'check' : e.loans.length ? 'bank' : 'creditcard', color = dead ? 'green' : !e.name ? 'gray' : e.loans.length ? e.color : 'indigo';
  return `<button class="cell" data-act="entSheet" data-ent="${esc(e.name)}">${icoBox(icon, color)}<div class="tx">
    <div class="row between"><span class="t">${e.name ? esc(e.name) : '<span class="s2">Sin entidad</span>'}</span><span class="num" style="font-size:15px;flex:none">${dead ? `<span class="pill" style="--c:var(--green)">Libre</span>` : gsK(e.saldo)}</span></div>
    <div class="s">${sub}</div>
    ${!dead && e.pct != null ? `<div style="margin-top:7px">${bar(e.pct, '', 'var(--green)')}</div>` : ''}</div>${CHEV}</button>`;
}
function provGroups() {
  const g = new Map();
  S.payables.forEach(p => { if (!g.has(p.prov)) g.set(p.prov, []); g.get(p.prov).push(p); });
  return [...g.entries()].map(([prov, ps]) => ({ prov, ps, pend: sum(ps, payPend), n: ps.filter(p => payPend(p) > 0).length }))
    .sort((a, b) => b.pend - a.pend);
}
function provGroupRow(g) {
  const sub = g.pend > 0 ? g.n + (g.n === 1 ? ' compra a pagar' : ' compras a pagar') + ' · se paga con tus ventas' : 'Al día · ' + g.ps.length + (g.ps.length === 1 ? ' compra pagada' : ' compras pagadas');
  return `<button class="cell" data-act="provSheet" data-prov="${esc(g.prov)}">${icoBox(g.pend > 0 ? 'box' : 'check', g.pend > 0 ? 'indigo' : 'green')}<div class="tx"><div class="t">${esc(g.prov)}</div><div class="s">${sub}</div></div>
    <div class="v">${g.pend > 0 ? `<span class="num">${gsK(g.pend)}</span><small>a pagar</small>` : `<span class="pill" style="--c:var(--green)">${sym('check')}Al día</span>`}</div>${CHEV}</button>`;
}
function entSection() {
  if (!S.loans.length && !S.cards.length && !S.payables.length) return '';
  const rows = entityRows(), pg = provGroups();
  return sh('Por entidad', S.loans.length || S.cards.length ? '<button class="link" data-act="entFill">Editar</button>' : '') +
    (rows.length ? `<p class="gf" style="margin:-2px 2px 10px">A quién le debés, en el orden en que te las vas sacando de encima.</p><div class="group ic">${rows.map(entRow).join('')}</div>` : '') +
    (pg.length ? `<div class="gh">Proveedores · no es deuda mala</div><div class="group ic">${pg.map(provGroupRow).join('')}</div>
      <p class="gf">Compras a crédito que se cancelan con la venta (match). No suman a la deuda total ni mueven tu fecha de libertad.</p>` : '');
}

function vBatalla() {
  const ord = attackOrder(), k = ym(today()), dead = S.loans.filter(l => loanSaldo(l) <= 0);
  const sinEnt = S.loans.filter(l => loanSaldo(l) > 0 && !entOf(l)).length + S.cards.filter(c => !entOf(c)).length;
  const why = ord.mode === 'tae'
    ? 'Los préstamos van por <b>tasa (TAE) de mayor a menor</b>: el método avalancha, el que menos intereses te cobra en total.'
    : 'Los préstamos van por <b>flujo liberado</b>: primero el que te devuelve más cuota mensual por cada guaraní que pagás. Si cargás la TAE de cada uno, el orden pasa a ser por tasa.';
  const cards = S.cards.filter(c => c.saldo > 0), nDebt = cards.length + ord.list.length;
  const months = Array.from({ length: 12 }, (_, i) => addMonth(k, i));
  const vals = months.map(m => sum(S.loans, l => sum(l.cuotas.filter(c => !c.paid && ym(c.d) === m), c => c.a)));
  const mx = Math.max(1, ...vals);
  const hasDebt = S.loans.length || S.cards.length;
  return `${lt('Batalla', `${nDebt} ${nDebt === 1 ? 'deuda viva' : 'deudas vivas'}`, `<button class="icbtn" data-act="addDebt" aria-label="Agregar deuda">${sym('plus')}</button>`)}
  <div class="cols"><div class="ca">
  ${hasDebt ? debtCard() : ''}
  ${sinEnt ? `<div class="group ic mt">${cellLink('entFill', 'bank', 'blue', '¿A quién le debés?', `Poné la entidad de ${sinEnt === 1 ? '1 deuda' : sinEnt + ' deudas'} para ir sacándolas de a una`)}</div>` : ''}
  </div><div class="cb">
  ${nDebt ? sh('Orden de ataque', `<small>${nDebt} ${nDebt === 1 ? 'deuda' : 'deudas'}</small>`) : ''}
  ${cards.map(cardBoss).join('')}
  ${ord.list[0] ? bossCard(ord.list[0], !cards.length) : ''}
  ${ord.list.length > 1 ? `<div class="gh">Después</div><div class="group ic">${ord.list.slice(1).map((l, i) => bossRow(l, i + 2 + (cards.length ? 1 : 0))).join('')}</div>` : ''}
  ${nDebt ? `<p class="gf">${cards.length ? 'Primero la tarjeta: es la que más intereses cobra. ' : ''}${ord.list.length ? why : ''}</p>` : ''}
  ${!S.loans.length && !S.cards.length ? `<div class="card center"><span class="ico xl" style="--c:var(--red);margin:0 auto">${sym('flame')}</span><h3 class="mt">Cargá tus deudas</h3><p class="s2 mt" style="font-size:15px">Cada préstamo es un jefe con barra de vida. Cada pago le quita vida.</p><button class="btn p mt2" data-act="addDebt">Agregar deuda</button></div>` : ''}
  </div></div>
  <div class="cols"><div class="ca">
  ${roadmap()}
  </div><div class="cb">
  ${entSection()}
  ${vals.some(v => v) ? sh('Cuotas por mes', '<small>próximos 12 meses</small>') + `<div class="card herocard">
    <span class="cap">Lo que te debitan los préstamos</span>
    <div class="chart">${months.map((m, i) => { const chg = i === 0 || gsK(vals[i]) !== gsK(vals[i - 1]); // se rotula solo donde el monto cambia
      return `<button data-act="barInfo" data-t="${cap(ymLabel(m))}: ${gs(vals[i])} en cuotas" aria-label="${ymLabel(m)}: ${gs(vals[i])}"><em>${chg && vals[i] ? gsK(vals[i]) : ''}</em><i style="height:${(vals[i] / mx * 74).toFixed(1)}%"></i><small>${MESES[+m.slice(5) - 1]}</small></button>`; }).join('')}</div>
    <p class="gf" style="margin:10px 0 0">Si solo pagás las cuotas, sin atacar. Cada escalón que baja es un préstamo que termina: esa plata pasa al siguiente jefe, no a gastos. Tocá una barra para ver el monto.</p></div>` : ''}
  ${dead.length || S.cards.some(c => c.saldo <= 0) ? sh('Derrotados') + `<div class="group ic">${dead.map(l => bossRow(l)).join('')}${S.cards.filter(c => c.saldo <= 0).map(c =>
    `<button class="cell" data-act="editCard" data-id="${c.id}">${icoBox('check', 'gray')}<div class="tx"><div class="t">${esc(c.name)}</div><div class="s">Tarjeta al día: sin saldo</div></div><span class="pill" style="--c:var(--green)">Domada</span>${CHEV}</button>`).join('')}</div>` : ''}
  </div></div>`;
}

/* =========================================================================
   Pantalla: Negocio
   ========================================================================= */
const LADDER = [[1e6, 'Freelancer'], [2.5e6, 'Emprendedor'], [5e6, 'Negocio'], [10e6, 'Empresa'], [20e6, 'Imperio']];
function payRow(p) {
  const pend = payPend(p), paid = pend <= 0, v = p.venta && M.find(m => m.id === p.venta);
  const sub = [esc(p.desc || 'Compra'), dLabel(p.date)];
  if (paid) sub.push(p.pagos.some(x => x.venta) ? 'match con la venta' : 'pagado');
  else if (v) sub.push('vinculada a una venta');
  else if (p.venc) sub.push('vence ' + dLabel(p.venc));
  return `<button class="cell" data-act="payable" data-id="${p.id}">${icoBox(paid ? 'check' : 'box', paid ? 'green' : 'indigo')}<div class="tx"><div class="t">${esc(p.prov)}</div><div class="s">${sub.join(' · ')}</div></div>
    <div class="v">${paid ? `<span class="pill" style="--c:var(--green)">${sym('check')}Pagado</span>` : `<span class="num">${gsK(pend)}</span><small>a pagar</small>`}</div>${CHEV}</button>`;
}
function provSection() {
  const pend = pendPayables().sort((a, b) => (a.venc || a.date || '').localeCompare(b.venc || b.date || ''));
  const paid = S.payables.filter(p => payPend(p) <= 0).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5);
  const list = pend.concat(paid);
  return sh('Proveedores', '<button class="link" data-act="newPayable">Compra a crédito</button>') + (list.length
    ? `<div class="group ic">${list.map(payRow).join('')}</div>
      <p class="gf">${pend.length ? `Le debés <b>${gs(provDebt())}</b> a proveedores. ` : 'Estás al día con tus proveedores. '}Cuando cobrás una venta con el costo "Al proveedor", elegí la deuda y se cancela sola (match).</p>`
    : `<div class="card"><p class="why">¿Un proveedor te dio mercadería a crédito? Cargala como <b>compra a crédito</b>. Cuando cobrás la venta, la elegís y la deuda se cancela sola.</p><button class="btn sm mt" data-act="newPayable">Agregar compra a crédito</button></div>`);
}
function vNegocio() {
  const k = ym(today()), st = S.settings, mes = MESES_L[+k.slice(5) - 1];
  const ventas = inMonth(k, ['venta']);
  const fact = sum(ventas, m => m.amt), gan = sum(ventas, ganancia), cofre = sum(ventas.filter(m => m.cobrada !== false), m => m.toCofre);
  const meta = st.metaFacturacion || 1, pc = fact / meta * 100;
  const iva = ivaMonth(k), best = Math.max(bestMonthFact(), fact), caja = goal('emprender');
  const last = M.filter(m => m.t === 'venta' || m.t === 'pagoprov' || (m.t === 'gasto' && m.ambito === 'negocio')).sort(byDateDesc).slice(0, 8);
  return `${lt('Negocio', 'Emprender full', `<button class="icbtn" data-act="add" data-t="venta" aria-label="Nueva venta">${sym('plus')}</button>`)}
  <div class="cols"><div class="ca">
  <div class="card herocard">
    <div class="row between"><span class="cap">Facturación · ${mes}</span><span class="cap">${pc >= 100 ? 'Meta cumplida' : pc.toFixed(0) + '% de la meta'}</span></div>
    <div class="cy-h">Facturaste</div>
    <div class="hero num">${vu(fmt(fact))}</div>
    <p class="hero-sub">${fact >= meta ? `Superaste la meta de ${gs(meta)} por <b>${gs(fact - meta)}</b>` : `Te faltan <b>${gs(meta - fact)}</b> para la meta de ${gs(meta)}`}</p>
    <div style="margin-top:16px">${bar(pc, 'lg', 'var(--green)')}</div>
    <div class="stats four">
      <div><div class="k">Ventas</div><div class="n">${ventas.length}</div></div>
      <div><div class="k">Ganancia</div><div class="n">${gsK(gan)}</div></div>
      <div><div class="k">Margen</div><div class="n">${fact ? (gan / fact * 100).toFixed(0) + '%' : '—'}</div></div>
      <div><div class="k">Al cofre</div><div class="n">${gsK(cofre)}</div></div>
    </div>
  </div>
  <div class="card mt">
    <div class="row between"><span class="cap">Tu nivel</span><span class="cap">Mejor mes · ${gsK(best)}</span></div>
    <div class="ladder">${LADDER.map(([v, n]) => `<div class="${best >= v ? 'on' : ''}"><i></i>${n}<br><span class="s2">${gsK(v)}</span></div>`).join('')}</div>
  </div>
  <div class="g2 mt">
    ${tile({ k: 'Caja del negocio', icon: 'briefcase', color: 'indigo', value: fmt(caja.saved), vcolor: caja.saved < 0 ? 'var(--red)' : '', foot: 'capital para comprar', act: 'goal', id: 'emprender' })}
    ${tile({ k: 'Sobre IVA', icon: 'receipt', color: 'gray', value: fmt(S.funds.iva), foot: 'no es tuyo: es del fisco' })}
  </div>
  </div><div class="cb">
  ${cobrosSection()}
  ${provSection()}
  </div></div>
  <div class="cols"><div class="ca">
  ${sh('IVA de ' + mes)}
  <div class="group">
    <div class="cell"><div class="tx"><div class="t">IVA débito</div><div class="s">De tus ventas</div></div><div class="v num">${gs(iva.deb)}</div></div>
    <div class="cell"><div class="tx"><div class="t">IVA crédito</div><div class="s">De tus compras con factura</div></div><div class="v num">− ${gs(iva.cred)}</div></div>
    <div class="cell"><div class="tx"><div class="t" style="font-weight:600">A pagar (estimado)</div><div class="s">Se declara el mes que viene</div></div><div class="v num" style="font-weight:700">${gs(Math.max(0, iva.deb - iva.cred))}</div></div>
    ${iva.deb < iva.cred ? `<div class="cell"><div class="tx"><div class="t">Saldo a favor</div><div class="s">Se arrastra al mes siguiente</div></div><div class="v num pos">${gs(iva.cred - iva.deb)}</div></div>` : ''}
    <div class="cell"><div class="tx"><div class="t">IVA pagado como consumidor</div><div class="s">Tus gastos personales con IVA</div></div><div class="v num dim">${gs(iva.pers)}</div></div>
  </div>
  <div class="caps" style="margin-top:12px"><button class="btn soft" data-act="payIva">Registrar pago de IVA</button><button class="btn soft" data-act="moveFund" data-from="iva" data-to="cofre">Pasar el sobrante al cofre</button></div>
  <p class="gf">Pagás la diferencia entre el IVA de tus ventas y el de tus compras con factura a tu RUC. El IVA va incluido en el precio: 10% = total ÷ 11, 5% = total ÷ 21. Es un estimado: confirmá tu régimen (IVA, IRE, IRP) con tu contadora.</p>
  </div><div class="cb">
  ${sh('Últimos movimientos del negocio')}
  ${last.length ? `<div class="group ic">${last.map(movRow).join('')}</div>` : `<div class="card center"><p class="s2">Todavía no hay ventas. La primera desbloquea un logro.</p><button class="btn p mt" data-act="add" data-t="venta">Registrar venta</button></div>`}
  <div class="group ic mt2">${cellLink('planComSheet', 'briefcase', 'indigo', 'Plan comercial', '7 reglas para vender más y cobrar mejor')}</div>
  </div></div>`;
}
const PLAN_COM = [
    ['Una oferta, un precio', 'Empaquetá un producto o servicio concreto con precio cerrado.'],
    ['Solo se reparte la ganancia', 'De cada venta primero sale el costo (pago al proveedor o reposición de la caja) y el IVA neto. Lo que queda es ganancia: eso se reparte entre cofre y caja.'],
    ['10 contactos por semana', 'WhatsApp, LinkedIn, ex compañeros y referidos. Registrá cada venta acá.'],
    ['50% por adelantado', 'Y 50% contra entrega. Nunca financies a tu cliente.'],
    ['Factura siempre', 'Con factura de compra a tu RUC, el IVA que pagaste se descuenta del IVA de tu venta.'],
    ['Ingreso recurrente', 'Clientes que vuelven y servicios mensuales le ganan a las ventas sueltas.'],
    ['El negocio paga lo suyo', 'Mercadería, herramientas y publicidad salen de la caja del negocio, nunca de la tarjeta personal.']
  ];
function planComSheet() {
  openSheet(`${head('Plan comercial')}
    <div class="group steps">${PLAN_COM.map(([t, p]) => `<div class="step"><span class="nb"></span><div><b>${t}</b><p>${p}</p></div></div>`).join('')}</div>
    <button class="btn p w mt2" data-act="add" data-t="venta">Registrar una venta</button>`);
}

/* =========================================================================
   Pantalla: Plan
   ========================================================================= */
const REGLAS = [
  ['Viví con el base, atacá con lo extra.', 'Si tu vida depende de las horas extra, un mes flojo te hace volver a la tarjeta.'],
  ['La tarjeta es débito con otro nombre.', 'Solo pasás lo que ya tenés en la cuenta y pagás el total. Financiar el saldo te cobra intereses por nada.'],
  ['Atacá un jefe a la vez.', 'Concentrar el pago extra en uno lo elimina antes y libera su cuota completa. Repartir “un poco a cada uno” no libera nada.'],
  ['Primero la tasa más alta.', 'Método avalancha: matemáticamente el más barato. Sin TAE, el que libera más flujo.'],
  ['Cada guaraní liberado tiene destino.', 'Cuota que termina, sobre que sobra, venta que entra → cofre. Nada queda “suelto”.'],
  ['Colchón antes que velocidad.', 'Sin colchón, el primer imprevisto vuelve a la tarjeta y borrás meses de progreso.'],
  ['Registrar todo, todos los días.', 'Lo que se mide se controla. 10 segundos por gasto. La racha es el hábito.']
];
function fases() {
  const tc = S.cards.find(c => c.extracto > 0) || S.cards[0], tgt = attackOrder().list[0];
  return [
    ['Fase 0 · Frenar la sangría', [
      ['t1', tc ? `Pagar el <b>TOTAL</b> del extracto de ${esc(tc.name)} (${gs(tc.extracto)})${tc.vence ? ' antes del ' + dLabel(tc.vence) : ''}. El débito automático suele cubrir solo el mínimo.` : 'Si usás tarjeta: pagá siempre el TOTAL del extracto.'],
      ['t2', 'Pedir a cada banco: <b>TAE, saldo de precancelación y si cobran penalidad</b>. Cargá las TAE en Batalla.'],
      ['t3', 'Cero deudas nuevas: nada de adelantos en cuenta, compras en cuotas ni préstamos nuevos.'],
      ['t4', '(Opcional) Pedir que bajen la línea de la tarjeta: menos tentación.']]],
    ['Fase 1 · El golpe (aguinaldo o ingreso grande)', [
      ['t5', `Separar el <b>colchón</b> (${gs(goal('colchon').target)}) en una cuenta aparte.`],
      ['t6', `Separar la <b>caja del negocio</b> (${gs(goal('emprender').target)}). Tope duro: no se agrega más.`],
      ['t7', tgt ? `Con el resto${S.settings.lump ? ' (~' + gsK(S.settings.lump) + ')' : ''}, <b>precancelar</b> a ${esc(tgt.name)} → libera ${gs(tgt.cuota)}/mes.` : 'Con el resto, precancelar al jefe objetivo.']]],
    ['Fase 2 · Bola de nieve', [
      ['t8', 'Vivir con el sueldo base. Cada cobro de horas extra → cofre → ataque.'],
      ['t9', 'Cada venta: el costo vuelve a la caja, el IVA a su sobre y el % elegido de la ganancia al cofre.'],
      ['t10', 'Cuando cae un jefe, su cuota NO se gasta: se suma al ataque del siguiente.'],
      ['t11', 'Revisión: domingo 10 min acá · fin de mes, el prompt de revisión con Claude.']]],
    ['Fase 3 · Libre', [
      ['t12', `Mantener los ${gs(debtBudget())}/mes, ahora hacia: colchón de 6 meses, viajes, inversión y negocio.`]]]
  ];
}
function worlds() {
  const p = pctFree(), free = isFree(), fin = projection(), k = ym(today());
  const fact = factMonth(k), meta = S.settings.metaFacturacion || 1;
  const trips = S.goals.filter(g => g.kind === 'viaje'), tS = sum(trips, g => g.saved), tT = sum(trips, g => g.target);
  const w = (color, icon, title, subt, pct, foot, locked = false) => `<div class="world ${locked ? 'locked' : ''}"><span class="ico lg" style="--c:var(--${locked ? 'gray' : color})">${sym(locked ? 'lock' : icon)}</span><div class="tx"><h3>${title}</h3><small>${subt}</small><div class="mt">${bar(pct, '', `var(--${color})`)}</div><small>${foot}</small></div></div>`;
  return w('red', 'flame', 'Mundo 1 · Matar la deuda', free ? 'Completado' : 'Libre en ' + ymLabel(fin) + ' (estimado)', free ? 100 : p, pc1(free ? 100 : p) + '% eliminado')
    + w('green', 'briefcase', 'Mundo 2 · Emprender full', 'Facturar ' + gsK(meta) + '/mes de forma constante', fact / meta * 100, 'Este mes: ' + gsK(fact) + ' de ' + gsK(meta))
    + w('cyan', 'airplane', 'Mundo 3 · Viajes', trips.map(g => esc(g.name)).join(' · '), tT ? tS / tT * 100 : 0, travelOpen() ? gsK(tS) + ' de ' + gsK(tT) + ' ahorrados' : 'Se desbloquea al ser libre · ' + ymLabel(fin), !travelOpen())
    + (() => { const inv = goal('inversion'), col = goal('colchon'); if (!inv) return '';
      return w('purple', 'chart', 'Mundo 4 · Invertir', 'Solo con plata propia, nunca prestada', inv.target ? inv.saved / inv.target * 100 : (investOpen() ? 100 : 0),
        investOpen() ? gsK(inv.saved) + ' separados para invertir' : 'Se desbloquea con el colchón completo · ' + gsK(col.saved) + ' de ' + gsK(col.target), !investOpen()); })();
}
// Ahorro e inversión: el orden de la plata cuando sobra (colchón → aportes → inversión → viajes) y la plata para disfrutar
function ahorroSheet() {
  const col = goal('colchon'), ess = esencialesMes(), gustos = sum(S.budget.filter(b => b.tipo === 'deseo'), b => b.amt), ap = goal('aportes');
  const step = (t, p) => `<div class="step"><span class="nb"></span><div><b>${t}</b><p>${p}</p></div></div>`;
  openSheet(`${head('Orden para ahorrar e invertir')}
    <div class="group steps">
    ${step('Colchón de emergencia', `${gs(col.saved)} de ${gs(col.target)}. Tus gastos esenciales son ${gs(ess)} por mes: mientras atacás deudas apuntá a <b>1 mes (${gsK(redondeo(ess))})</b>; cuando seas libre, a <b>3–6 meses (${gsK(redondeo(ess * 3))}–${gsK(redondeo(ess * 6))})</b>. Guardalo en una cuenta aparte.`)}
    ${ap ? step('Aportes en la cooperativa', `${gs(ap.saved)} acumulados. Es ahorro obligatorio: suma a tu patrimonio, no es gasto.`) : ''}
    ${step('Inversión', investOpen() ? `Desbloqueada. Solo con plata propia que no necesitás para vivir ni para tus deudas; el trading es de alto riesgo: empezá de a poco y aprendé antes de arriesgar.` : `Se desbloquea con el colchón completo. Nunca con préstamos ni con la tarjeta.`)}
    ${step('Viajes', travelOpen() ? 'Desbloqueados: ahorrá con el 30% de lo que hoy va a deudas.' : 'Se desbloquean cuando seas libre de deudas (' + ymLabel(projection()) + ').')}
    ${step('Plata para disfrutar sin culpa', `${gs(gustos)} por mes en tus sobres de gustos (comida afuera, pádel, suscripciones). Es tuya: gastala tranquilo, pero que no pase el sobre.`)}
    </div>
    <p class="gf">No es asesoramiento financiero ni de inversión: para decidir en qué invertir, consultá con un profesional.</p>`);
}
// Compromiso de no pedir préstamos nuevos: una fila con su contador
function commitRow() {
  const desde = S.settings.sinPrestamosDesde;
  return desde ? `<div class="cell">${icoBox('trophy', 'green')}<div class="tx"><div class="t">Cero préstamos nuevos</div><div class="s">Desde el ${dLabel(desde)} · se invierte solo de lo que ganás</div></div><div class="v"><span class="num">${Math.max(0, daysBetween(desde, today()))}</span><small>días</small></div></div>`
    : `<button class="cell" data-act="commitNoLoans">${icoBox('lock', 'green')}<div class="tx"><div class="t">Comprometete: cero préstamos nuevos</div><div class="s">Tocá para empezar el contador</div></div>${CHEV}</button>`;
}
function stepsSheet() {
  openSheet(`${head('Tu plata, paso a paso')}
    <div class="group steps">${stepsHtml()}</div>
    <p class="gf">La regla clásica es 50/30/20 (necesidades, gustos, ahorro). Mientras tengas deudas se invierte: la mayor parte va a matarlas. Cuando seas libre pasás a 50/20/30, con viajes, colchón e inversión.</p>`);
}
// Tarjeta protagonista de Plan: con cuánto contás por mes y cómo se reparte en tres grupos
/* ---------- Plan del año: cada mes, qué se paga sí o sí, cuánto se ataca y cuánto se ahorra ---------- */
const AGUI2_GOAL = () => ({ id: 'aguinaldo2', name: 'Segundo aguinaldo', target: a13Total(), saved: 0, kind: 'base', sym: 'gift', color: 'green',
  why: 'Cada mes apartás 1/12 de lo que cobraste. En diciembre tenés el equivalente a un sueldo más. Guardalo en una cuenta aparte para no gastarlo.' });
// Un renglón por mes, desde hoy hasta diciembre del año que viene. Sale de la misma simulación que la hoja de ruta.
function planMonths() {
  const r = sim(), st = S.settings, k0 = ym(today()), end = (+k0.slice(0, 4) + 1) + '-12', out = [];
  const sobresF = sum(S.budget.filter(b => b.fijo && b.id !== 'cuotas'), b => b.amt || 0), vivir = vivirPlan() - sobresF, fijos = sobresF + fijosExtraTot();
  const c0 = cycleData(); // el mes en curso muestra solo lo que todavía falta pagar y gastar
  for (let k = k0, i = 0; k <= end && i < 30; k = addMonth(k, 1), i++) {
    const m = r.months.find(x => x.k === k), cuotas = m ? m.cuotas : 0;
    const extracto = sum(S.cards, c => c.extracto > 0 && c.vence && ym(c.vence) === k ? c.extracto : 0);
    const ataque = m ? m.ataque + Math.max(0, m.tarjeta - extracto) : 0, deuda = m ? m.cuotas + m.tarjeta + m.ataque : 0;
    const agui = !st.lumpRecibido && st.lumpMes === k ? st.lump : k.slice(5) === '12' && i ? st.base : 0;
    const ahorro = i ? save13For(k) : 0, done = !m || m.left <= 0;
    // Con la deuda terminada (o en el mes en que termina), lo que iba a deudas queda libre para ahorrar
    const libre = i && done ? Math.max(0, debtBudgetFor(k) - (m ? deuda : 0)) + (m ? 0 : agui) : 0;
    const fj = i ? fijos : c0.fijosPend;
    out.push({ k, i, m, done, ingreso: incomeFor(k), extra: extraFor(k), agui, fijos: fj, vivir: i ? vivir : c0.vivirLeft, ahorro, cuotas, extracto, ataque, deuda, libre, left: m ? m.left : 0, sioSi: fj + cuotas + extracto });
  }
  return out;
}
// Meses para elegir el inicio: desde el ciclo en curso (o el que ya elegiste) hasta diciembre del año que viene
function a13Opts() {
  const cur = curCycle(), d = a13Desde(), out = [], end = (+today().slice(0, 4) + 1) + '-12';
  for (let k = d && d < cur ? d : cur; k <= end; k = addMonth(k, 1)) out.push(k);
  return out;
}
let PLAN_Y = 0;
function yearSheet(y) {
  const all = planMonths(), k0 = ym(today()), y0 = +k0.slice(0, 4), st = S.settings;
  PLAN_Y = y = +y || PLAN_Y || (k0.slice(5) >= '11' ? y0 + 1 : y0);
  const ms = all.filter(x => +x.k.slice(0, 4) === y), tot = f => sum(ms, f);
  const ahorro = tot(x => x.ahorro), libre = tot(x => x.libre), deuda = tot(x => x.deuda), cobro = tot(x => x.ingreso + x.agui);
  const debe = totalDebt() > 0, fin = projection(), con = debe ? simulate(true).fin : '', sin = debe ? simulate(false).fin : '';
  const row = x => {
    const [yy, mo] = x.k.split('-'), paga = x.sioSi || x.ataque;
    const title = paga ? 'Sí o sí ' + gsK(x.sioSi) + (x.ataque ? ' · atacás ' + gsK(x.ataque) : '') : 'Ahorrás ' + gsK(x.libre + x.ahorro);
    const parts = ['cobrás ' + gsK(x.ingreso) + (x.agui ? ' + aguinaldo ' + gsK(x.agui) : ''), 'vivir ' + gsK(x.vivir)];
    if (x.ahorro) parts.push('2.º aguinaldo ' + gsK(x.ahorro));
    if (x.libre && paga) parts.push('libre ' + gsK(x.libre));
    if (x.extra !== st.extra) parts.push(x.extra ? 'horas extra ' + gsK(x.extra) : 'sin horas extra');
    if (x.m && x.m.kills.length) parts.push('cae ' + x.m.kills.map(esc).join(' y '));
    return `<button class="cell road ${x.i === 0 ? 'cur' : ''} ${x.done ? 'free' : ''}" data-act="monthPlan" data-k="${x.k}"><div class="calb"><small>${yy}</small><b>${cap(MESES[+mo - 1])}</b></div>
      <div class="tx"><div class="t">${title}</div><div class="s">${parts.join(' · ')}</div></div>
      <div class="v"><span class="num">${x.done ? '<b class="pos">LIBRE</b>' : gsK(x.left)}</span><small>${x.done ? '' : 'queda'}</small></div></button>`;
  };
  openSheet(`${head('Plan del año')}
    <div class="seg">${[y0, y0 + 1].map(v => `<button class="${v === y ? 'on' : ''}" data-act="yearPlan" data-y="${v}">${v === y0 ? 'Lo que queda de ' + v : v}</button>`).join('')}</div>
    <div class="card herocard mt">
      <div class="row between"><span class="cap">Plan ${y}</span><span class="cap">${!debe ? 'Sin deudas' : 'Libre en ' + ymLabel(fin)}</span></div>
      <div class="cy-h">${ahorro + libre > 0 ? 'En el año juntás' : 'En el año pagás de deuda'}</div>
      <div class="hero num">${vu(fmt(ahorro + libre > 0 ? ahorro + libre : deuda))}</div>
      <p class="hero-sub">${ahorro + libre > 0 ? [ahorro ? `<b>${gsK(ahorro)}</b> de segundo aguinaldo` : '', libre ? `<b>${gsK(libre)}</b> que quedan libres al terminar la deuda` : ''].filter(Boolean).join(' y ') + '.' : 'Todavía no queda plata libre: todo va a vivir y a la deuda.'} Son estimados con tu plan de hoy.</p>
      <div class="stats four">
        <div><div class="k">Cobrás</div><div class="n">${gsK(cobro)}</div></div>
        <div><div class="k">A deudas</div><div class="n">${gsK(deuda)}</div></div>
        <div><div class="k">2.º aguinaldo</div><div class="n">${gsK(ahorro)}</div></div>
        <div><div class="k">Queda libre</div><div class="n">${gsK(libre)}</div></div>
      </div>
    </div>
    <div class="group mt"><label class="cell"><div class="tx"><div class="t">Segundo aguinaldo</div><div class="s">${st.ahorro13 ? `${cap(a13Rango())}: ${gsK(a13Total())}` : `1/12 de cada sueldo: ${gsK((st.base + st.extra) / 12)} por mes`}</div></div><input type="checkbox" class="sw" data-change="ahorro13" ${st.ahorro13 ? 'checked' : ''}></label>
      ${st.ahorro13 ? field('Empieza en', `<select id="a13K" data-change="ahorro13Desde">${a13Opts().map(k => `<option value="${k}" ${k === (a13Desde() || curCycle()) ? 'selected' : ''}>${cap(ymLabel(k))}</option>`).join('')}</select>`) : ''}</div>
    <p class="gf">${!debe ? 'En diciembre tenés el equivalente a un sueldo más.' : con === sin ? 'Con tu plan de hoy, apartarlo no cambia el mes en que terminás de pagar.'
      : `Con el segundo aguinaldo terminás de pagar en <b>${ymLabel(con)}</b>; sin él, en <b>${ymLabel(sin)}</b>. Mientras debés, lo que ahorrás deja de bajar una deuda que cobra intereses: la decisión es tuya.`}</p>
    <div class="gh">Mes a mes</div>
    <div class="group roadmap">${ms.map(row).join('')}</div>
    <p class="gf">“Sí o sí” son tus gastos fijos, las cuotas del mes y el extracto de la tarjeta. Tocá un mes para ver el detalle y cambiar sus horas extra.</p>`);
}
function monthPlanSheet(k) {
  const x = planMonths().find(r => r.k === k); if (!x) return;
  const st = S.settings, m = x.m, cur = x.i === 0;
  const row = (a, s, v, cls = '') => `<div class="cell"><div class="tx"><div class="t">${a}</div>${s ? `<div class="s">${s}</div>` : ''}</div><div class="v num ${cls}">${v}</div></div>`;
  const fj = S.budget.filter(b => b.fijo && b.id !== 'cuotas' && b.amt > 0), cards = S.cards.filter(c => c.extracto > 0 && c.vence && ym(c.vence) === k);
  const tarjPlan = m ? Math.max(0, m.tarjeta - x.extracto) : 0, sale = x.sioSi + x.vivir + x.ahorro + x.ataque + x.libre, sobra = x.ingreso + x.agui - sale;
  openSheet(`${head(cap(ymLabel(k)), '', '<button class="link" data-act="yearPlan">Año</button>')}
    <div class="gh">Cobrás · ${gs(x.ingreso + x.agui)}</div>
    <div class="group">${row('Sueldo base', '', gs(st.base))}${row('Horas extra', x.extra !== st.extra ? 'Cambiado para este mes' : 'Tu promedio', gs(x.extra))}${x.agui ? row('Aguinaldo', st.lumpMes === k ? '' : 'Estimado: un sueldo base', gs(x.agui)) : ''}</div>
    <div class="gh">Pagás sí o sí · ${gs(x.sioSi)}</div>
    <div class="group">${cur ? cobroItems().items.filter(i => i.grp === 'fijos').map(i => row(esc(i.t), i.s, gs(i.a))).join('') : fj.map(b => row(esc(b.name), fijosOf(b.id).map(f => esc(f.name) + ' día ' + (f.dia || 1)).join(' · '), gs(b.amt))).join('') + fijosExtra().map(f => row(esc(f.name), AMB_L[f.amb] + ' · día ' + (f.dia || 1), gs(f.amt))).join('')}
      ${m ? m.cu.map(c => row(esc(c.name), 'Cuota · vence el ' + dLabel(c.d), gs(c.a))).join('') : ''}
      ${cards.map(c => row(esc(c.name), 'Extracto · vence el ' + dLabel(c.vence), gs(c.extracto))).join('')}
      ${!x.sioSi ? row('Nada obligatorio', cur ? 'Ya pagaste los gastos fijos y las cuotas del mes' : 'Sin cuotas ni gastos fijos cargados', gs(0)) : ''}</div>
    <div class="gh">Para vivir · ${gs(x.vivir)}</div>
    <div class="group"><button class="cell" data-act="sobres"><div class="tx"><div class="t">Tus sobres del día a día</div><div class="s">${cur ? 'Lo que te queda en este ciclo' : 'Súper, comida, transporte y gustos'}</div></div><div class="v num">${gs(x.vivir)}</div>${CHEV}</button></div>
    ${x.ahorro || x.ataque || x.libre ? `<div class="gh">Con lo que queda</div><div class="group">
      ${x.ahorro ? row('Segundo aguinaldo', '1/12 de lo que cobrás', gs(x.ahorro)) : ''}
      ${tarjPlan ? row('Atacar la tarjeta', 'Bajar el saldo que no entró en el extracto', gs(tarjPlan)) : ''}
      ${m && m.ataque ? row('Atacar ' + esc(m.target || 'la deuda'), 'Adelantar cuotas desde la última', gs(m.ataque)) : ''}
      ${x.libre ? row('Libre para ahorrar', x.done && m ? 'La deuda termina este mes' : 'Ya sin deudas', gs(x.libre), 'pos') : ''}</div>` : ''}
    ${m && m.lump ? `<p class="gf">El aguinaldo ${m.lumpTo ? 'precancela ' + esc(m.lumpTo) + ' y lo que sobra sigue el plan' : 'entra al plan de ataque'}.</p>` : ''}
    <div class="note mt">${cur ? 'Es el mes en curso: muestra solo lo que todavía falta. Los botones para pagar están en los pagos del ciclo.'
      : x.agui ? `Al cierre ${x.done ? 'quedás <b>sin deudas</b>' : 'debés <b>' + gs(x.left) + '</b>'}.`
      : sobra < -1000 ? `<b class="neg">Faltan ${gs(-sobra)}.</b> Las cuotas y los gastos fijos superan lo que cobrás: bajá sobres del día a día o sumá ventas ese mes. Al cierre debés ${gs(x.left)}.`
      : `${sobra > 1000 ? `Quedan <b>${gs(sobra)}</b> sin destino: van al cofre o al colchón. ` : 'Cada guaraní tiene destino. '}Al cierre ${x.done ? 'quedás <b>sin deudas</b>' : 'debés <b>' + gs(x.left) + '</b>'}.`}</div>
    ${x.i < 2 ? `<div class="caps"><button class="btn soft" data-act="cobro" data-k="${cur ? '' : 'next'}">${cur ? 'Ver lo que falta pagar en este ciclo' : 'Ver el plan del próximo cobro'}</button></div>` : ''}
    ${cur ? '' : `<div class="gh">Horas extra de ${ymLabel(k)}</div>
      <div class="group">${field('Monto', money('mpX', x.extra, '0'))}</div>
      <p class="gf">Tu promedio es ${gs(st.extra)}. Si ese mes no vas a hacer horas extra, dejalo en 0: el plan baja el ataque de ese mes y recalcula la fecha.</p>
      <button class="btn p w mt" data-act="saveMonthPlan" data-k="${k}">Guardar</button>`}`);
}
function saveMonthPlan(k) {
  const st = S.settings, v = parseN(($('#mpX') || {}).value), o = Object.assign({}, st.extraMes || {});
  if (v === st.extra) delete o[k]; else o[k] = v;
  a13Sync(() => { st.extraMes = o; }); SIM = null; rePlan(); commit(); render(); monthPlanSheet(k);
  toast(cap(ymLabel(k)) + ': ' + (v ? 'horas extra ' + gs(v) : 'sin horas extra') + ' · libre en ' + ymLabel(projection()));
}

/* ---------- Tarjeta: comparar con la app del banco, igual que las cuentas ---------- */
function concCardSheet(id) {
  const c = card(id); if (!c) return;
  const ms = M.filter(m => m.card === c.id && (m.t === 'pagotc' || m.t === 'ajuste' || (m.t === 'gasto' && m.medio === 'tc'))).sort(byDateDesc).slice(0, 30);
  openSheet(`${head('Comparar con el banco')}
    <p class="gf" style="margin:0 4px 10px">Abrí la app del banco y copiá la <b>deuda total</b> de ${esc(c.name)}. En Libre debés <b>${gs(c.saldo)}</b>.</p>
    <div class="group">${field('Deuda total en el banco', `<input id="ccA" data-money inputmode="numeric" placeholder="0" autocomplete="off" data-id="${c.id}">`)}</div>
    <div id="ccOut" class="mt"></div>
    ${ms.length ? `<div class="gh">Lo último anotado en esta tarjeta</div><div class="group ic">${ms.map(movRow).join('')}</div>
      <p class="gf">Comparalo línea por línea con las transacciones del banco. Si una compra no era con la tarjeta, tocala, elegí Editar y cambiá con qué pagaste.</p>` : ''}`);
}
function concCardLive() {
  const inp = $('#ccA'), out = $('#ccOut'); if (!inp || !out) return;
  const c = card(inp.dataset.id), diff = parseN(inp.value) - c.saldo;
  out.innerHTML = !inp.value.trim() ? '' : !diff ? `<div class="note"><b>Coincide.</b> Libre y el banco dicen lo mismo.</div><button class="btn p w mt" data-act="doConcCard" data-id="${c.id}">Marcar como comparada</button>`
    : `<div class="note">${diff > 0 ? `El banco dice <b>${gs(diff)} más</b>: te falta anotar compras hechas con la tarjeta.` : `El banco dice <b>${gs(-diff)} menos</b>: falta anotar un pago, o alguna compra de la lista no era con la tarjeta.`}</div>
      <div class="btns mt"><button class="btn" data-act="${diff > 0 ? 'addTc' : 'payCard'}" data-id="${c.id}">${diff > 0 ? 'Anotar una compra' : 'Anotar un pago'}</button><button class="btn p" data-act="doConcCard" data-id="${c.id}">Ajustar ${gs(Math.abs(diff))}</button></div>
      <p class="gf">Primero buscá qué falta. El ajuste deja Libre igual al banco y queda anotado como “Ajuste” para que lo puedas revisar o borrar.</p>`;
}
function doConcCard(id) {
  const c = card(id), inp = $('#ccA'); if (!c || !inp || !inp.value.trim()) return toast('Escribí la deuda total que muestra tu banco');
  const diff = parseN(inp.value) - c.saldo; c.conc = today();
  if (!diff) { commit(); closeSheet(); render(); haptic(15); return toast(c.name + ': coincide con el banco'); }
  const m = { id: uid(), ts: Date.now(), date: today(), amt: Math.abs(diff), dir: diff > 0 ? 1 : -1, t: 'ajuste', card: id, note: 'Comparación con el banco' };
  applyMov(m); M.push(m); commit({ add: [m] }); closeSheet(); render();
  toast('Ajuste de ' + (diff > 0 ? '+' : '−') + gs(Math.abs(diff)) + ' en ' + c.name);
}
function distCard() {
  const st = S.settings, ing = st.base + st.extra;
  if (!ing) return `<div class="card"><p class="why">Cargá tu sueldo y tus horas extra en <button class="link" data-act="settings">Ajustes del plan</button> para ver cómo repartir tu plata.</p></div>`;
  const by = t => sum(S.budget.filter(b => b.tipo === t), budAmt);
  const groups = [['fijo', 'Necesidades', by('nec') + fijosExtraTot(), 'Vivienda, servicios, súper y transporte' + (fijosExtra().length ? ', ' + fijosExtra().map(f => esc(f.name.toLowerCase())).join(' y ') : '')], ['deuda', 'Deudas', by('deuda') + st.ataqueMensual, 'Cuotas ' + gsK(by('deuda')) + ' + ataque ' + gsK(st.ataqueMensual)], ['vivir', 'Gustos', by('deseo'), 'Comida afuera, deporte y suscripciones']];
  const used = sum(groups, g => g[2]), libre = ing - used, scale = Math.max(ing, used, 1);
  return `<div class="card herocard">
    <div class="row between"><span class="cap">Tu plan mensual</span><button class="link" style="font-size:15px" data-act="settings">Editar</button></div>
    <div class="cy-h">Contás con</div>
    <div class="hero num">${vu(fmt(ing))}</div>
    <p class="hero-sub">Sueldo base ${gsK(st.base)} + horas extra ${gsK(st.extra)}</p>
    <div class="segwrap" style="margin-bottom:${libre < 0 ? 30 : 14}px"><div class="segbar" role="img" aria-label="${groups.map(g => g[1] + ' ' + gs(g[2])).join(', ')}">${groups.map(g => g[2] > 0 ? `<i class="sg sg-${g[0]}" style="width:${(g[2] / scale * 100).toFixed(2)}%" title="${g[1]}: ${gs(g[2])}"></i>` : '').join('')}${libre > 0 ? `<i class="sg sg-libre" style="width:${(libre / scale * 100).toFixed(2)}%" title="Sin asignar: ${gs(libre)}"></i>` : ''}</div>
      ${libre < 0 ? `<span class="segtick ${ing / scale > .75 ? 'r' : ''}" style="left:${(ing / scale * 100).toFixed(2)}%"><em>hasta acá llega tu ingreso</em></span>` : ''}</div>
    <div class="cyrows">${groups.map(g => `<div class="cyrow" style="cursor:default"><i class="swt sg-${g[0]}"></i><div class="tx">
      <div class="row between"><span class="t">${g[1]}</span><span class="num">${gsK(g[2])} <small>${(g[2] / ing * 100).toFixed(0)}%</small></span></div><small>${g[3]}</small></div></div>`).join('')}</div>
    <p class="cy-foot">${libre < 0 ? `<b class="neg">Asignaste ${gs(-libre)} más de lo que ganás.</b> Bajá algún sobre o el ataque mensual.` : libre > 0 ? `Te quedan <b>${gs(libre)}</b> sin asignar: mandalos al colchón o al cofre.` : 'Cada guaraní de tu ingreso tiene destino.'}</p>
    <div class="caps"><button class="btn soft" data-act="stepsSheet">Ver el reparto paso a paso</button></div>
  </div>`;
}
function stepsHtml() {
  const st = S.settings, fijos = sum(S.budget.filter(b => b.fijo && b.id !== 'cuotas'), b => b.amt);
  const vars = sum(S.budget.filter(b => !b.fijo), b => b.amt), libreBase = st.base - fijos - S.baseCuotas - vars;
  const tgt = attackOrder().list[0];
  return [
    ['Día de cobro: lo fijo primero', `Vivienda ${gs(fijos)} + cuotas ${gs(S.baseCuotas)} = <b>${gs(fijos + S.baseCuotas)}</b>${st.base ? ' (' + ((fijos + S.baseCuotas) / st.base * 100).toFixed(0) + '% del sueldo base)' : ''}. Se paga el mismo día, antes de gastar nada.`],
    ['Cargá los sobres', `${gs(vars)} para vivir el mes. “Hoy podés gastar” te dice cuánto te toca por día.`],
    libreBase >= 0 ? ['Lo que sobra del base → cofre', `Te quedan ${gs(libreBase)} del sueldo base: van al cofre o al colchón, no al aire.`]
      : ['El sueldo base no alcanza', `Fijos + sobres superan el base por ${gs(-libreBase)}. Recortá sobres para no depender de las horas extra.`],
    ['Horas extra = munición', `${gs(st.ataqueMensual)}/mes al cofre${tgt ? ' → atacá a <b>' + esc(tgt.name) + '</b>' : ''}. Si un mes no hay extras, tu vida no se cae: solo atacás más lento.`],
    ['Cada venta', `Primero pagás al proveedor (el costo), el IVA (venta menos compra) va a su sobre y de la ganancia, ${st.pctVenta}% al cofre.`],
    ['Cuando cae un jefe', 'Su cuota NO se gasta: se suma al ataque del siguiente. El monto mensual para deudas queda fijo hasta ser libre.'],
    ['Cuando seas libre', `Los ${gs(debtBudget())}/mes que hoy van a deudas se reparten: 40% colchón de 6 meses e inversión · 30% viajes · 30% negocio.`]
  ].map(([t, p]) => `<div class="step"><span class="nb"></span><div><b>${t}</b><p>${p}</p></div></div>`).join('');
}
// Un sobre: lo gastado en el ciclo contra su monto. Los sobres fijos muestran además cuáles de sus gastos fijos ya pagaste.
function sobreRow(b) {
  const k = curCycle(), amt = budAmt(b), sp = monthSpent(b.id, k), pc = amt ? sp / amt * 100 : 0;
  const fs = fijosOf(b.id).filter(f => fijoCycle(f, k) === k), pend = fs.filter(f => !fijoPaid(f, k));
  const col = b.fijo ? (fs.length && !pend.length ? 'var(--green)' : 'var(--c-fijo)') : pc > 100 ? 'var(--red)' : pc > 80 ? 'var(--orange)' : `var(--${b.color})`;
  const note = fs.length ? (pend.length ? `${fs.length - pend.length} de ${fs.length} pagados · falta ${pend.map(f => esc(f.name)).join(', ')}` : (fs.length === 1 ? 'Pagado' : 'Los ' + fs.length + ' pagados') + ' en este ciclo')
    : b.fijo ? '' : amt ? (sp > amt ? 'Te pasaste por ' + gsK(sp - amt) : 'Quedan ' + gsK(amt - sp)) : '';
  return `<button class="cell" data-act="budget" data-id="${b.id}">${icoBox(fs.length && !pend.length ? 'check' : b.sym, fs.length && !pend.length ? 'green' : b.color)}<div class="tx">
    <div class="row between"><span class="t">${esc(b.name)}</span><span class="num" style="font-size:15px;flex:none">${gsK(sp)} <span class="s2">/ ${gsK(amt)}</span></span></div>
    <div style="margin-top:7px">${bar(pc, '', col)}</div>${note ? `<div class="s" style="margin-top:5px">${note}</div>` : ''}</div>${CHEV}</button>`;
}
function goalRow(g) {
  const pc = g.target ? g.saved / g.target * 100 : 0, locked = goalLocked(g);
  return `<button class="cell" data-act="goal" data-id="${g.id}">${icoBox(locked ? 'lock' : g.sym, locked ? 'gray' : g.color)}<div class="tx">
    <div class="row between"><span class="t">${esc(g.name)}</span><span class="num" style="font-size:15px;flex:none">${gsK(g.saved)} <span class="s2">/ ${g.target ? gsK(g.target) : 'sin meta'}</span></span></div>
    ${locked ? `<div class="s">${g.kind === 'viaje' ? 'Se abre al quedar libre de deudas' : 'Se abre con el colchón completo'}</div>` : `<div style="margin-top:7px">${bar(pc, '', `var(--${g.color})`)}</div>${g.id === 'aguinaldo2' && S.settings.ahorro13 ? `<div class="s" style="margin-top:5px">${cap(a13Rango())}</div>` : ''}`}</div>${CHEV}</button>`;
}
function vPlan() {
  const F = fases(), total = sum(F, f => f[1].length), done = F.reduce((a, f) => a + f[1].filter(t => S.tasks[t[0]]).length, 0);
  const cloud = BK && BK.kind === 'cloud';
  return `${lt('Plan', 'Tu estrategia', `<button class="icbtn" data-act="settings" aria-label="Ajustes">${sym('gear')}</button>`)}
  <div class="cols"><div class="ca">
  ${distCard()}
  <div class="group ic mt">${cellLink('yearPlan', 'calendar', 'blue', 'Plan del año, mes a mes', 'Qué pagar sí o sí, cuánto atacar y cuánto ahorrar')}</div>
  ${fijosSection()}
  </div><div class="cb">
  ${sh('Sobres del ciclo', '<button class="link" data-act="newBudget">Agregar</button>')}
  <div class="group ic">${S.budget.map(sobreRow).join('')}</div>
  <p class="gf">${cycleLabel(curCycle())}. Se reinician el día que cobrás.</p>
  </div></div>
  <div class="cols"><div class="ca">
  ${sh('Ahorro e inversión', '<button class="link" data-act="ahorroSheet">En qué orden</button>')}
  <div class="group ic">${S.goals.map(goalRow).join('')}${commitRow()}</div>
  <p class="gf">Primero el colchón, después invertir y viajar. Los viajes se desbloquean al vencer la deuda y la inversión, con el colchón completo. Los montos son estimados: ajustalos cuando cotices.</p>
  </div><div class="cb">
  ${sh('Tu camino')}
  <div class="card">${worlds()}</div>
  </div></div>
  <div class="cols"><div class="ca">
  ${sh('Misiones', `<small>${done} de ${total}</small>`)}
  ${F.map(f => `<div class="gh">${f[0]}</div><div class="group">${f[1].map(t => `<label class="task ${S.tasks[t[0]] ? 'done' : ''}"><input type="checkbox" ${S.tasks[t[0]] ? 'checked' : ''} data-change="task" data-id="${t[0]}"><span>${t[1]}</span></label>`).join('')}</div>`).join('')}
  </div><div class="cb">
  ${sh('Más')}
  <div class="group ic">
    ${cellLink('guide', 'sparkles', 'green', 'Cómo usar Libre', 'Qué anotar cada día y el día de cobro')}
    ${cellLink('stepsSheet', 'banknote', 'blue', 'Tu plata, paso a paso', 'Cómo repartir cada sueldo')}
    ${cellLink('rules', 'book', 'yellow', 'Las 7 reglas del juego')}
    ${cellLink('prompt', 'bubble', 'purple', 'Revisión mensual con Claude', 'Prompt con tus datos actualizados')}
    ${cellLink('settings', 'gear', 'gray', 'Ingresos y ajustes del plan')}
    <button class="cell" data-act="account">${icoBox('cloud', 'blue')}<div class="tx"><div class="t">Cuenta y datos</div><div class="s"><span class="sync syncdot ${cloud ? 'ok' : 'local'}"></span>${cloud ? esc(USER && USER.email) : 'Solo en este dispositivo'}</div></div>${CHEV}</button>
  </div>
  </div></div>
  <p class="gf center" style="margin-top:26px">Libre · v3.4.0</p>`;
}

/* =========================================================================
   Hoja: registrar movimiento
   ========================================================================= */
let REG = { t: 'gasto', amb: 'personal', cat: 'super', medio: 'debito', card: '', iva: 'none', ivaV: '10', ivaC: '10', costoA: 'proveedor', pay: 'new', provPaid: 'si', cob: 'si', cuenta: '', cuentaProv: '', tipo: 'extra', touched: false, pct: null, d: {} };
function openAdd(t, o = {}) {
  if (t) REG.t = t; else if (REG.t === 'cajero') REG.t = 'gasto'; // el botón + siempre vuelve a lo más común
  REG.touched = false; REG.pct = null; REG.d = { date: today() }; REG.pay = 'new'; REG.provPaid = 'si';
  REG.cob = 'si'; REG.cuenta = acctDefault(); REG.cuentaProv = ''; REG.origen = ''; REG.dupOk = false;
  if (!S.cards.find(c => c.id === REG.card)) REG.card = S.cards[0] ? S.cards[0].id : '';
  if (!S.budget.find(b => b.id === REG.cat && b.id !== 'cuotas')) REG.cat = (S.budget.find(b => b.id !== 'cuotas') || {}).id;
  REG.sub = guessSub(REG.cat);
  REG.fijo = defFijo(REG.cat);
  if (o.cuenta && acct(o.cuenta)) REG.cuenta = o.cuenta;
  const p = o.pay && payable(o.pay);
  if (p) { REG.t = 'venta'; REG.costoA = 'proveedor'; REG.pay = p.id; REG.ivaC = p.iva || 'none'; REG.d.costo = fmt(payPend(p)); }
  openSheet(addHtml()); mountAdd();
}
// Gastos fijos de un sobre que todavía no pagaste en este ciclo
const fijosPend = cat => fijosOf(cat).filter(f => { const k = fijoCycle(f); return k === curCycle() && !fijoPaid(f, k); });
// En un sobre fijo (alquiler, servicios) lo normal es estar pagando uno de sus gastos fijos: viene elegido
const defFijo = cat => { const b = S.budget.find(x => x.id === cat), p = fijosPend(cat); return b && b.fijo && p.length ? p[0].id : ''; };
function saveDraft() {
  const v = id => { const e = $('#' + id); return e ? e.value : undefined; };
  const d = { amt: v('fAmt'), date: v('fDate'), note: v('fNote'), cli: v('fCli'), costo: v('fCosto'), prov: v('fProv'), fee: v('fFee') };
  $$('#sheet [data-split]').forEach(i => { d[i.id] = i.value; });
  const p = $('#fPct'); if (p) REG.pct = +p.value;
  REG.d = d;
}
function rerenderAdd() { saveDraft(); const sc = $('#sheet').scrollTop; $('#sheet').innerHTML = '<div class="grab"></div>' + addHtml(); $('#sheet').scrollTop = sc; mountAdd(false); }
const regChip = (k, v, label, icon, color, on) => `<button class="chip ${on ? 'on' : ''}" data-act="reg" data-k="${k}" data-v="${v}" style="--c:var(--${color})"><span class="chip-ic">${sym(icon)}</span>${esc(label)}</button>`;
// Chips de cuenta dentro del formulario de registro
const regAcct = (k, label, cur) => S.accounts.length ? `<div class="gh">${label}</div><div class="chips">${S.accounts.map(a => regChip(k, a.id, a.name, acctIcon(a), a.color, cur === a.id)).join('')}${regChip(k, '', 'Ninguna', 'minus', 'gray', !cur)}</div>` : '';
const regOrig = () => { const ls = fondoLoans().filter(l => fondoQueda(l) > 0); if (!ls.length) return '';
  return `<div class="gh">¿Con qué plata?</div><div class="chips">${regChip('origen', '', 'Propia', 'wallet', 'green', !REG.origen)}${ls.map(l => regChip('origen', l.id, 'Préstamo ' + (entOf(l) || l.name) + ' · queda ' + gsK(fondoQueda(l)), 'bank', l.color, REG.origen === l.id)).join('')}</div>`; };
function addHtml() {
  const t = REG.t, d = REG.d;
  let body = '';
  if (t === 'gasto') {
    const neg = REG.amb === 'negocio';
    const cats = S.budget.filter(b => b.id !== 'cuotas');
    body = `
    <div class="seg mt">${segBtns('reg', 'amb', [['personal', 'Personal'], ['negocio', 'Negocio']], REG.amb)}</div>
    ${neg ? '' : `<div class="gh">Sobre</div><div class="chips">${cats.map(c => regChip('cat', c.id, c.name, c.sym, c.color, REG.cat === c.id)).join('')}</div>`}
    ${neg || !fijosOf(REG.cat).length ? '' : (() => { const pend = fijosPend(REG.cat);
      return `<div class="gh">¿Qué estás pagando?</div><div class="chips">${pend.map(f => regChip('fijo', f.id, f.name + ' · ' + gsK(f.amt), f.sym || 'pin', f.color || 'blue', REG.fijo === f.id)).join('')}${regChip('fijo', '', 'Otro gasto', 'tag', 'gray', !REG.fijo)}</div>
        <p class="gf">${!pend.length ? 'Los gastos fijos de este sobre ya están pagados en este ciclo.' : REG.fijo ? 'Queda tachado en tus gastos fijos y en los pagos del ciclo.' : 'Si es uno de tus gastos fijos, elegilo: así no lo pagás dos veces.'}</p>`; })()}
    ${neg ? '' : (() => { const ss = subsOf(REG.cat), b = S.budget.find(x => x.id === REG.cat); return ss.length ? `<div class="gh">¿Qué fue?</div><div class="chips">${ss.map(x => regChip('sub', esc(x), x, b.sym, b.color, REG.sub === x)).join('')}${regChip('sub', '', 'Otro', 'minus', 'gray', !REG.sub)}</div>` : ''; })()}
    <div class="gh">¿Con qué pagaste?</div>
    ${srcChips(srcOf(REG), 'data-act="regSrc"')}
    <p class="gf">${srcNote(REG)}${REG.medio === 'tc' && S.cards.length ? ' Usala solo si vas a pagar el total del extracto.' : ''}</p>
    ${REG.medio === 'tc' ? '' : (neg ? `<div class="seg">${segBtns('reg', 'medio', [['caja', 'De la caja del negocio'], ['debito', 'De tu bolsillo']], REG.medio === 'caja' ? 'caja' : 'debito')}</div>` : '') + regOrig()}
    <div class="gh">IVA incluido</div>
    <div class="seg">${segBtns('reg', 'iva', [['none', 'Sin dato'], ['10', '10%'], ['5', '5%'], ['ex', 'Exento']], REG.iva)}</div>
    <p class="gf">${neg ? 'Con factura a tu RUC, este IVA es <b>crédito fiscal</b>: se descuenta del IVA de tus ventas.' : 'Informativo: cuánto IVA pagás como consumidor.'}</p>`;
  } else if (t === 'cajero') body = cajeroHtml();
  else if (t === 'ingreso') {
    const why = {
      sueldo: 'El sueldo base cubre la vida y las cuotas: vive en tus sobres. No hace falta repartirlo.',
      extra: 'Regla del plan: las horas extra son munición. Van al cofre de ataque (y un poco al colchón si no está completo).',
      aguinaldo: 'El golpe del año: completá colchón y caja del negocio; todo el resto al cofre para precancelar.',
      otro: 'Ingreso extraordinario: idealmente, la mayor parte al cofre.'
    }[REG.tipo];
    const rows = [['cofre', 'Al cofre'], ['colchon', 'Al colchón'], ['emprender', 'A la caja del negocio']].concat(S.settings.ahorro13 && goal('aguinaldo2') && cycleOf(d.date || today()) >= a13Desde() ? [['aguinaldo2', 'Al segundo aguinaldo']] : []).concat(investOpen() && goal('inversion') ? [['inversion', 'A inversión']] : [])
      .concat(travelOpen() ? S.goals.filter(g => g.kind === 'viaje').map(g => [g.id, g.name]) : []);
    body = `
    <div class="gh">Tipo</div>
    <div class="chips">${[['sueldo', 'Sueldo', 'bank'], ['extra', 'Horas extra', 'clock'], ['aguinaldo', 'Aguinaldo', 'gift'], ['otro', 'Otro', 'sparkles']].map(([v, l, ic]) => regChip('tipo', v, l, ic, 'green', REG.tipo === v)).join('')}</div>
    <p class="note mt">${why}</p>
    ${regAcct('cuenta', 'Entró en', REG.cuenta)}
    <div class="gh">Repartir</div>
    <div class="group">${rows.map(([k, l]) => field(l, `<input id="sp_${k}" data-money data-split inputmode="numeric" placeholder="0" value="${esc(d['sp_' + k] || '')}">`)).join('')}</div>
    <p class="gf" id="splitInfo">Lo que no repartas queda para vivir.</p>`;
  } else {
    const pct = REG.pct ?? S.settings.pctVenta;
    body = `
    <div class="group mt">${field('Cliente', `<input id="fCli" placeholder="Opcional" value="${esc(d.cli || '')}">`)}</div>
    <div class="gh">¿Ya te pagaron?</div>
    <div class="seg">${segBtns('reg', 'cob', [['si', 'Sí, cobrado'], ['no', 'Todavía me deben']], REG.cob)}</div>
    ${REG.cob === 'si' ? regAcct('cuenta', 'Cobrado en', REG.cuenta) : '<p class="gf">Queda en <b>Te deben</b>. El reparto al cofre, la caja y el IVA se hace cuando marcás que te pagaron.</p>'}
    <div class="gh">IVA de la venta</div>
    <div class="seg">${segBtns('reg', 'ivaV', [['10', '10%'], ['5', '5%'], ['ex', 'Exento']], REG.ivaV)}</div>
    <div class="gh">Lo que te costó (la compra)</div>
    <div class="group">${field('Costo del producto', `<input id="fCosto" data-money inputmode="numeric" placeholder="0" value="${esc(d.costo || '')}">`)}</div>
    <div class="gh">IVA de la compra</div>
    <div class="seg">${segBtns('reg', 'ivaC', [['10', '10%'], ['5', '5%'], ['ex', 'Exento'], ['none', 'Sin factura']], REG.ivaC)}</div>
    <div class="gh">¿A dónde va el costo?</div>
    <div class="seg">${segBtns('reg', 'costoA', [['proveedor', 'Al proveedor'], ['caja', 'A la caja'], ['bolsillo', 'A mí']], REG.costoA)}</div>
    <p class="gf">${{
      proveedor: '<b>Pago al proveedor:</b> te dio la mercadería a crédito y le pagás con la plata de esta venta. El costo sale y no vuelve a ningún fondo.',
      caja: '<b>Vuelve a la caja:</b> la compra salió de la caja del negocio; el costo vuelve ahí para comprar el próximo producto.',
      bolsillo: '<b>Vuelve a mí:</b> la compraste con tu plata personal y la recuperás.'
    }[REG.costoA] || ''}</p>
    ${REG.costoA === 'proveedor' ? provBlock() : ''}
    <div class="gh">De la ganancia, al cofre de deuda: <b id="pctL">${pct}%</b></div>
    <div class="card" style="padding:12px 16px"><input id="fPct" type="range" min="0" max="100" step="5" value="${pct}" aria-label="Porcentaje al cofre"></div>
    <div class="group mt" id="ventaPrev"></div>`;
  }
  return `${head('Nuevo movimiento', '<button class="link b" data-act="saveAdd">Guardar</button>', '<button class="link" data-act="close">Cancelar</button>')}
  <div class="seg">${segBtns('reg', 't', [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['venta', 'Venta'], ['cajero', 'Cajero']], t)}</div>
  <div class="amount"><div class="cur">${t === 'venta' ? 'COBRADO (GS)' : 'GUARANÍES'}</div><input id="fAmt" data-money inputmode="numeric" placeholder="0" autocomplete="off" value="${esc(d.amt || '')}" aria-label="Monto"></div>
  ${body}
  <div class="group mt2">
    ${field('Fecha', `<input id="fDate" type="date" value="${esc(d.date || today())}">`)}
    ${field('Detalle', `<input id="fNote" list="dlNote" placeholder="${t === 'gasto' ? 'Ej: Biggie, nafta' : 'Opcional'}" autocomplete="off" value="${esc(d.note || '')}">`)}
  </div>${dlist('dlNote', lastNotes(t))}
  <div id="dupWarn" class="mt2"></div>
  <button class="btn p w mt2" data-act="saveAdd">Guardar ${t === 'gasto' ? 'gasto · ' + esc(srcLabel(REG)) : { ingreso: 'ingreso', venta: 'venta', cajero: 'retiro' }[t]}</button>`;
}
// Detalles que ya usaste, del más nuevo al más viejo, para no escribirlos de nuevo
const lastNotes = t => uniq(M.filter(m => m.t === t && m.note && !m.fijo).sort(byDateDesc).map(m => m.note)).slice(0, 40);
// Venta: a qué proveedor le pagás el costo (match con su deuda)
function provBlock() {
  const pend = pendPayables(), d = REG.d, sel = REG.pay !== 'new' ? payable(REG.pay) : null;
  return `<div class="gh">Proveedor</div>
    ${pend.length ? `<div class="chips">${pend.map(p => regChip('pay', p.id, p.prov + ' · ' + gsK(payPend(p)), 'box', 'indigo', REG.pay === p.id)).join('')}${regChip('pay', 'new', 'Otro', 'plus', 'gray', !sel)}</div>` : ''}
    ${sel ? `<p class="gf">${esc(sel.desc || 'Compra')} del ${dLabel(sel.date)} · le debés ${gs(payPend(sel))}. Con esta venta se hace el match.</p>`
      : `<div class="group${pend.length ? ' mt' : ''}">${field('Proveedor', `<input id="fProv" list="dlProv" placeholder="Ej: Distribuidora S.A" autocomplete="off" value="${esc(d.prov || '')}">`)}</div>${dlist('dlProv', knownProvs())}`}
    ${REG.cob === 'no' ? '<p class="gf">Cuando te paguen, le pagás al proveedor y se hace el match.</p>' : `
    <div class="seg mt">${segBtns('reg', 'provPaid', [['si', 'Ya le pagué'], ['no', 'Le pago después']], REG.provPaid)}</div>
    <p class="gf">${REG.provPaid === 'si' ? 'La deuda con el proveedor queda cancelada con esta venta.' : 'La deuda queda pendiente y vinculada a esta venta. Cuando le pagues, marcala en Negocio → Proveedores.'}</p>
    ${REG.provPaid === 'si' && S.accounts.length > 1 ? regAcct('cuentaProv', 'Le pagaste desde', REG.cuentaProv || REG.cuenta) : ''}`}`;
}
function mountAdd(focus = true) {
  addLive();
  if (focus && window.matchMedia('(pointer:fine)').matches) setTimeout(() => { const a = $('#fAmt'); if (a) a.focus(); }, 120);
}
function suggestSplit(amt, tipo) {
  const out = { cofre: 0, colchon: 0, emprender: 0 };
  if (!amt) return out;
  // Segundo aguinaldo: 1/12 de cada sueldo y de las horas extra
  const a13 = S.settings.ahorro13 && $('#sp_aguinaldo2') && cycleOf(($('#fDate') || {}).value || today()) >= a13Desde() && (tipo === 'sueldo' || tipo === 'extra') ? Math.round(amt / 12) : 0;
  if (a13) { out.aguinaldo2 = a13; amt -= a13; }
  if (tipo === 'sueldo') return out;
  const col = goal('colchon'), emp = goal('emprender');
  const fc = Math.max(0, col.target - col.saved), fe = Math.max(0, emp.target - emp.saved);
  if (tipo === 'aguinaldo') { out.colchon = Math.min(amt, fc); out.emprender = Math.min(amt - out.colchon, fe); out.cofre = amt - out.colchon - out.emprender; }
  else { out.colchon = Math.min(fc, Math.round(amt * 0.3)); out.cofre = amt - out.colchon; }
  return out;
}
// Venta con costo: IVA a pagar = IVA de la venta − IVA de la compra; ganancia = cobrado − costo − IVA a pagar
function ventaCalc(amt, iva, pct, costo = 0, ivaC = 'none') {
  const ivaV = ivaOf(amt, iva), ivaK = ivaOf(costo, ivaC);
  const ivaPagar = Math.max(0, ivaV - ivaK);
  const gan = amt - costo - ivaPagar;
  const cofre = gan > 0 ? Math.round(gan * pct / 100) : 0;
  return { ivaV, ivaK, ivaPagar, gan, cofre, emp: gan - cofre, neto: amt - ivaV };
}
function addLive(e) {
  const amt = parseN(($('#fAmt') || {}).value);
  if (REG.t === 'ingreso') {
    if (e && e.target && e.target.dataset && e.target.dataset.split !== undefined) REG.touched = true;
    if (!REG.touched) { const s = suggestSplit(amt, REG.tipo); $$('#sheet [data-split]').forEach(i => { const k = i.id.slice(3); i.value = s[k] ? fmt(s[k]) : ''; }); }
    const tot = sum($$('#sheet [data-split]'), i => parseN(i.value)), info = $('#splitInfo');
    if (info) info.innerHTML = !amt ? 'Lo que no repartas queda para vivir.' : tot > amt ? `<span class="neg">El reparto supera el monto por ${gs(tot - amt)}</span>` : `Queda para vivir: <b>${gs(amt - tot)}</b>`;
  }
  if (REG.t === 'venta') {
    const p = +($('#fPct') || {}).value || 0; const l = $('#pctL'); if (l) l.textContent = p + '%';
    const costo = parseN(($('#fCosto') || {}).value);
    const v = ventaCalc(amt, REG.ivaV, p, costo, REG.ivaC), box = $('#ventaPrev');
    const row = (a, b, cls = '') => `<div class="cell ${cls}"><div class="tx s2" style="font-size:15px">${a}</div><div class="v num">${b}</div></div>`;
    if (box) box.innerHTML = [
      row('Cobrado', gs(amt)),
      costo ? row('Costo del producto', '− ' + gs(costo)) : '',
      row('IVA de la venta (débito)', gs(v.ivaV)),
      costo && v.ivaK ? row('IVA de la compra (crédito)', '− ' + gs(v.ivaK)) : '',
      row('IVA a pagar → sobre IVA', `<b>${gs(v.ivaPagar)}</b>`),
      row('Ganancia real' + (amt ? ` (${(v.gan / amt * 100).toFixed(0)}%)` : ''), `<b class="${v.gan < 0 ? 'neg' : 'pos'}">${gs(v.gan)}</b>`),
      row(`Al cofre de ataque (${p}%)`, `<b style="color:var(--orange)">${gs(v.cofre)}</b>`),
      row('A la caja del negocio', gs(v.emp)),
      costo ? row({ proveedor: 'Costo → pagado al proveedor', caja: 'Costo recuperado → caja', bolsillo: 'Costo recuperado → vos' }[REG.costoA], gs(costo)) : ''
    ].join('');
  }
}
function saveAdd() {
  const amt = parseN($('#fAmt').value);
  if (!amt) { toast('Ingresá un monto'); $('#fAmt').focus(); return; }
  const date = $('#fDate').value || today(), note = $('#fNote').value.trim();
  if (REG.t === 'cajero') return saveCajero(amt, date, note);
  const m = { id: uid(), ts: Date.now(), date, amt, note, t: REG.t };
  let msg = '';
  if (REG.t === 'gasto') {
    m.ambito = REG.amb; m.medio = REG.medio; m.cat = REG.amb === 'negocio' ? 'negocio' : REG.cat;
    if (m.ambito !== 'negocio' && m.medio !== 'tc') { const a0 = acct(REG.cuenta); if (a0) m.medio = a0.kind === 'efectivo' ? 'efectivo' : 'debito'; }
    if (m.ambito !== 'negocio' && REG.sub && subsOf(m.cat).includes(REG.sub)) m.sub = REG.sub;
    if (m.medio === 'tc') { if (!S.cards.length) { toast('Primero agregá tu tarjeta en Batalla'); return; } m.card = REG.card || S.cards[0].id; }
    m.iva = REG.iva; m.ivaAmt = ivaOf(amt, REG.iva);
    if (m.medio !== 'tc' && REG.cuenta && acct(REG.cuenta)) { m.cuenta = REG.cuenta; lsSet('libre-acct', REG.cuenta); }
    if (m.medio !== 'tc' && REG.origen && loan(REG.origen)) m.origen = REG.origen;
    // Match con el gasto fijo elegido (ej.: alquiler) y freno a los pagos repetidos
    const pers = m.ambito === 'personal', f = pers && REG.fijo ? fijo(REG.fijo) : null;
    const kf = f ? fijoCycle(f, cycleOf(date)) : '', prev = f ? fijoPaid(f, kf) : null;
    const twin = M.find(x => x.t === 'gasto' && x.amt === amt && x.cat === m.cat && x.ambito === m.ambito && Math.abs(daysBetween(x.date, date)) <= 2);
    // "Otro gasto" en un sobre fijo cuyos fijos ya están todos pagados: suele ser un pago repetido
    const bfix = pers && !f && S.budget.find(b => b.id === m.cat && b.fijo), all = bfix ? fijosOf(m.cat) : [];
    const ya = all.length && all.every(x => fijoPaid(x, fijoCycle(x, cycleOf(date)))) ? fijoPaid(all[0], fijoCycle(all[0], cycleOf(date))) : null;
    const dup = prev || twin || ya;
    if (dup && !REG.dupOk) {
      REG.dupOk = true;
      const w = $('#dupWarn'); if (w) w.innerHTML = `<div class="note" style="background:color-mix(in srgb,var(--orange) 14%,transparent)"><b>Ojo: ${prev ? esc(f.name) + ' ya está pagado en este ciclo' : ya && !twin ? 'los gastos fijos de este sobre ya están pagados' : 'ya hay un gasto igual'}</b> (${dLabel(dup.date)} · ${gs(dup.amt)}). Si es otro pago distinto, tocá Guardar de nuevo.</div>`;
      haptic(30); return toast('Parece un pago repetido: revisalo antes de guardar');
    }
    if (f && !prev) { m.fijo = f.id; m.ciclo = kf; if (!m.note) m.note = f.name; }
    applyMov(m); addXP(5);
    if (m.ambito === 'personal') {
      const b = S.budget.find(x => x.id === m.cat), spent = monthSpent(m.cat, m.ciclo || cycleOf(date)) + amt;
      msg = b && b.amt ? (spent > b.amt ? `Te pasaste del sobre ${b.name} por ${gs(spent - b.amt)}` : `Quedan ${gs(b.amt - spent)} en ${b.name}`) : 'Gasto guardado';
      // Coach: aviso de gasto hormiga
      if (amt <= hormigaMax() && ym(date) === ym(today())) {
        const hs = hormigas(), n = hs.length + 1, tot = sum(hs, x => x.amt) + amt;
        if (n >= 3) msg += ` · Hormiga n.º ${n} del mes: ya van ${gsK(tot)}`;
      }
    } else msg = 'Gasto del negocio guardado';
    // Tope de la tarjeta: avisa cuánto llevás en el ciclo
    const tcd = m.medio === 'tc' ? card(m.card) : null;
    if (tcd && tcd.tope) { const sp = tcSpent(tcd.id, m.ciclo || cycleOf(date)) + amt; msg = sp > tcd.tope ? `Te pasaste del tope de la tarjeta por ${gs(sp - tcd.tope)}` : `Con tarjeta en este ciclo: ${gs(sp)} de ${gs(tcd.tope)}`; }
    msg += ' · ' + srcLabel(m);
  } else if (REG.t === 'ingreso') {
    m.tipo = REG.tipo; const split = {}; let tot = 0;
    $$('#sheet [data-split]').forEach(i => { const v = parseN(i.value); if (v) { split[i.id.slice(3)] = v; tot += v; } });
    if (tot > amt) { toast('El reparto supera el monto'); return; }
    if (REG.cuenta && acct(REG.cuenta)) { m.cuenta = REG.cuenta; lsSet('libre-acct', REG.cuenta); }
    m.split = split; applyMov(m); addXP(10 + Math.floor((split.cofre || 0) / 100000));
    msg = 'Ingreso guardado' + (split.cofre ? ' · +' + gsK(split.cofre) + ' al cofre' : '');
  } else {
    const p = +$('#fPct').value, costo = parseN($('#fCosto').value), v = ventaCalc(amt, REG.ivaV, p, costo, REG.ivaC);
    Object.assign(m, {
      cliente: $('#fCli').value.trim(), iva: REG.ivaV, ivaAmt: v.ivaV, costo, ivaC: costo ? REG.ivaC : 'none', ivaCosto: costo ? v.ivaK : 0,
      costoA: REG.costoA, costoRet: REG.costoA === 'caja' ? costo : 0, ivaRes: S.settings.ivaAuto ? v.ivaPagar : 0,
      neto: v.neto, ganancia: v.gan, toCofre: v.cofre, toEmp: v.emp, pct: p
    });
    // Match con la deuda del proveedor (una existente o una nueva con el nombre que escribiste)
    if (REG.costoA === 'proveedor' && costo) {
      let pv = REG.pay !== 'new' ? payable(REG.pay) : null, isNew = false;
      if (!pv) {
        const name = (($('#fProv') || {}).value || '').trim() || 'Proveedor';
        if (name) { pv = { id: uid(), prov: name, desc: note || m.cliente || 'Compra', amt: costo, iva: m.ivaC, date, venc: '', venta: null, pagos: [] }; S.payables.push(pv); isNew = true; }
      }
      if (pv) Object.assign(m, { payable: pv.id, prov: pv.prov, payNew: isNew, provPaid: REG.cob === 'si' && REG.provPaid === 'si', payAmt: isNew ? costo : Math.min(costo, payPend(pv)) });
    }
    // Cobro: en qué cuenta entró la plata (o queda en "Te deben")
    m.cobrada = REG.cob === 'si';
    if (m.cobrada) {
      m.cobD = date; m.cobTs = m.ts;
      if (REG.cuenta && acct(REG.cuenta)) { m.cuenta = REG.cuenta; lsSet('libre-acct', REG.cuenta); }
      if (m.provPaid && REG.cuentaProv && REG.cuentaProv !== REG.cuenta && acct(REG.cuentaProv)) m.cuentaProv = REG.cuentaProv;
    }
    S.settings.pctVenta = p; applyMov(m); addXP(30); confetti();
    msg = m.cobrada
      ? '¡Venta! Ganancia ' + gsK(v.gan) + ' · +' + gsK(v.cofre) + ' al cofre' + (m.payable ? (m.provPaid ? ' · ' + m.prov + ' pagado' : ' · ' + m.prov + ' pendiente') : '')
      : 'Venta registrada · te deben ' + gs(amt);
  }
  M.push(m); checkin(); toast(msg); haptic(12); checkAch();
  // Los pagos de gastos fijos muestran la verificación "todo correcto"
  if (m.fijo) { commit({ add: [m] }); render(); return verifySheet(m.id); }
  commit({ add: [m] }); closeSheet(); render();
}
function diaCero() {
  const t = today();
  if (M.some(e => e.date === t && e.t === 'gasto')) return toast('Hoy ya registraste gastos');
  if (M.some(e => e.date === t && e.t === 'cero')) return toast('Ya marcaste hoy');
  const m = { id: uid(), ts: Date.now(), date: t, amt: 0, t: 'cero' };
  M.push(m); checkin(); addXP(15); unlock('cero'); checkAch(); commit({ add: [m] }); render();
}
function movDetail(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  const mm = movMeta(m), rows = [['Fecha', dLabel(m.date)]];
  if (m.t === 'gasto') { rows.push(['Tipo', m.ambito === 'negocio' ? 'Negocio' : 'Personal'], ['Pagado con', `<button class="link" data-act="editMov" data-id="${m.id}">${esc(srcLabel(m))}</button>`]); if (m.sub) rows.push(['Sector', esc(m.sub)]); if (m.ivaAmt) rows.push(['IVA ' + esc(m.iva) + '%', gs(m.ivaAmt)]); }
  if (m.t === 'ingreso') Object.entries(m.split || {}).forEach(([k, v]) => rows.push([fundName(k), gs(v)]));
  if (m.t === 'venta') {
    if (m.costo) rows.push(['Costo del producto', '− ' + gs(m.costo)]);
    rows.push(['IVA venta ' + (m.iva === 'ex' ? 'exento' : esc(m.iva) + '%'), gs(m.ivaAmt)]);
    if (m.ivaCosto) rows.push(['IVA compra (crédito)', '− ' + gs(m.ivaCosto)]);
    rows.push(['IVA a pagar', gs((m.ivaAmt || 0) - (m.ivaCosto || 0))], ['Ganancia real', gs(ganancia(m))], ['Al cofre', gs(m.toCofre)], ['A la caja', gs(m.toEmp)]);
    if (m.costo) rows.push({ proveedor: [m.provPaid === false ? 'A pagar al proveedor' : 'Pagado al proveedor', gs(m.costo)], caja: ['Costo recuperado', gs(m.costo) + ' → caja'] }[m.costoA] || ['Costo recuperado', gs(m.costo) + ' → vos']);
    const pv = m.payable && payable(m.payable);
    if (pv) rows.push(['Proveedor', `<button class="link" data-act="payable" data-id="${pv.id}">${esc(pv.prov)} · ${payPend(pv) > 0 ? 'pendiente' : 'pagado'}</button>`]);
  }
  if (m.t === 'pagoprov') rows.push(['Sale de', { venta: 'Una venta (ya separado)', caja: 'Caja del negocio', personal: 'Tu bolsillo' }[m.src] || '—']);
  // Dónde entró o de dónde salió la plata (tocá para cambiar la cuenta)
  const acctBtn = (f, label, val) => rows.push([label, `<button class="link" data-act="movAcct" data-id="${m.id}" data-f="${f}">${val ? esc(acctName(val)) : 'Elegir cuenta'}</button>`]);
  if (m.t === 'venta') {
    if (m.cobrada === false) rows.push(['Cobro', '<span style="color:var(--orange);font-weight:600">Pendiente · te deben</span>']);
    else {
      rows.push(['Cobro', 'Cobrado el ' + dLabel(m.cobD || m.date)]);
      if (S.accounts.length) { acctBtn('cuenta', 'Cobrado en', m.cuenta); if (m.provPaid && m.payable) acctBtn('cuentaProv', 'Pago al proveedor desde', m.cuentaProv || m.cuenta); }
    }
  } else if (S.accounts.length && ['ingreso', 'cuota', 'ataque', 'precancel', 'pagotc', 'pagoiva', 'pagoprov'].includes(m.t))
    acctBtn('cuenta', m.t === 'ingreso' ? 'Entró en' : 'Pagado desde', m.cuenta);
  // Con qué plata se pagó (propia o la que te quedó de un préstamo)
  if ((['cuota', 'ataque', 'precancel', 'pagotc', 'pagoiva', 'pagoprov'].includes(m.t) || (m.t === 'gasto' && m.medio !== 'tc')) && (m.origen || fondoLoans().length)) {
    const ol = m.origen && loan(m.origen);
    rows.push(['Con plata de', `<button class="link" data-act="movOrig" data-id="${m.id}">${ol ? 'Préstamo ' + esc(entOf(ol) || ol.name) : 'Propia'}</button>`]);
  }
  if (m.t === 'transf') rows.push(['Desde', esc(acctName(m.from))], ['Hacia', esc(acctName(m.to))]);
  if (m.t === 'ajuste') rows.push(m.card ? ['Tarjeta', esc((card(m.card) || {}).name || '—')] : ['Cuenta', esc(acctName(m.cuenta))]);
  if (m.t === 'precancel' && m.ahorro) rows.push(['Ahorro en intereses', gs(m.ahorro)]);
  if (m.note) rows.push(['Detalle', esc(m.note)]);
  if (m.t === 'transf' && m.fee) rows.push(['Comisión del banco', gs(m.fee)]);
  if (m.fijo && fijo(m.fijo)) rows.push(['Gasto fijo', `<button class="link" data-act="fijo" data-id="${m.fijo}">${esc(fijo(m.fijo).name)} · ciclo del ${dLabel(cycleStart(m.ciclo || cycleOf(m.date)))}</button>`]);
  const fl = fijoFor(m);
  openSheet(`${head('Detalle', m.t === 'cero' ? '' : `<button class="link" data-act="editMov" data-id="${m.id}">Editar</button>`)}
    <div class="center" style="padding:6px 0 18px"><span class="ico xl" style="--c:var(--${mm.color});margin:0 auto">${sym(mm.icon)}</span>
      <div class="mt" style="font-size:17px;font-weight:600">${esc(mm.title)}</div>
      ${m.t === 'cero' ? '' : big((mm.sign < 0 ? '−' : mm.sign > 0 ? '+' : '') + fmt(m.amt) + '<span class="u">Gs</span>', mm.sign > 0 ? 'pos' : '')}</div>
    <div class="group">${rows.map(r => `<div class="cell"><div class="tx s2">${r[0]}</div><div class="v">${r[1]}</div></div>`).join('')}</div>
    ${m.t === 'venta' && m.costo && (m.costoA || 'proveedor') === 'proveedor' && !(m.payable && payable(m.payable))
      ? `<button class="btn p w mt2" style="--c:var(--indigo)" data-act="assignProv" data-id="${m.id}">${sym('box')}Asignar proveedor y hacer el match</button>` : ''}
    ${fl ? `<button class="btn p w mt2" style="--c:var(--${fl.color || 'blue'})" data-act="linkFijo" data-id="${m.id}">${sym('link')}Es el pago de ${esc(fl.name)} (match)</button>` : ''}
    ${m.t !== 'cero' ? `<button class="btn w mt2" style="--c:var(--green)" data-act="verify" data-id="${m.id}">${sym('check')}Verificar que esté todo correcto</button>` : ''}
    ${m.t === 'venta' && m.cobrada === false ? `<button class="btn p w mt2" style="--c:var(--green)" data-act="cobrar" data-id="${m.id}">${sym('check')}Ya me pagaron</button>` : ''}
    ${m.t === 'venta' && m.cobrada !== false ? `<button class="btn w mt2" style="--c:var(--orange)" data-act="undoCobro" data-id="${m.id}">Marcar como no cobrada</button>` : ''}
    <button class="btn w mt2" style="--c:var(--red)" data-act="delMov" data-id="${m.id}">Eliminar movimiento</button>
    <p class="gf center">Se revierte su efecto en cofre, metas, tarjeta y cronograma.</p>`);
}
function delMov(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  if (['ataque', 'precancel'].includes(m.t) && M.some(x => x.id !== m.id && x.loan === m.loan && ['cuota', 'ataque', 'precancel'].includes(x.t) && (x.ts || 0) > (m.ts || 0)))
    return toast('Primero borrá los pagos más nuevos de este préstamo: se deshacen en orden');
  revertMov(m); M = M.filter(x => x.id !== id);
  commit({ del: [id] }); closeSheet(); toast('Movimiento eliminado'); render();
}

/* =========================================================================
   Hojas: préstamos y tarjetas
   ========================================================================= */
const bossHead = (l, sub) => `<div class="lhead">${entOf(l) ? `<span class="cap">${esc(entOf(l))}</span>` : ''}<div class="lname">${esc(l.name)}</div><small>${sub}</small></div>`;
function payCuotaSheet(id) {
  const l = loan(id), c = nextCuota(l); if (!c) return;
  const rest = l.cuotas.filter(x => !x.paid).length - 1, late = daysBetween(c.d, today());
  openSheet(`${head('Pagar cuota')}${bossHead(l, 'Cuota ' + c.n + ' · ' + (late > 0 ? 'venció el ' : 'vence el ') + dLabel(c.d))}
    <div class="group">${field('Monto pagado', money('sAmt', c.a))}</div>
    <p class="gf">${rest > 0 ? `Después de este pago te quedan ${rest} ${rest === 1 ? 'cuota' : 'cuotas'}: ${gs(loanSaldo(l) - c.a)}.` : 'Con este pago terminás el préstamo.'} Si el banco te cobró otro monto, corregilo acá.</p>
    ${acctPicker('sCta')}${origPicker('sOrig')}
    <button class="btn p w mt2" style="--c:var(--green)" data-act="doPayCuota" data-id="${l.id}">Confirmar pago</button>`);
}
function doPayCuota(id) {
  const l = loan(id), c = nextCuota(l); if (!c) return;
  const amt = parseN($('#sAmt').value) || c.a;
  c.paid = true; c.pd = today(); SIM = null;
  const m = { id: uid(), ts: Date.now(), date: today(), amt, t: 'cuota', loan: l.id, n: c.n, note: l.name + ' · cuota ' + c.n, cuenta: pickedAcct('sCta'), origen: pickedOrig('sOrig') };
  M.push(m); addXP(20); checkin(); haptic(15);
  if (loanSaldo(l) <= 0) { toast(l.name + ' derrotado'); confetti(); } else toast('−' + gs(amt) + ' de vida a ' + l.name);
  checkAch(); commit({ add: [m] }); render(); verifySheet(m.id);
}
function attackSheet(id) {
  const l = loan(id), s = loanSaldo(l);
  openSheet(`${head('Atacar')}${bossHead(l, 'Vida: ' + gs(s))}
    <p class="note">Usalo cuando el banco te acepte un <b>pago anticipado</b> (adelanto de cuotas o amortización extraordinaria). Se descuenta desde la <b>última cuota</b> hacia atrás: así terminás antes.</p>
    <div class="group mt"><div class="cell">${icoBox('coins', 'orange')}<div class="tx">En el cofre</div><div class="v num" style="color:var(--orange)">${gs(S.funds.cofre)}</div></div>
      ${field('Monto del ataque', money('sAmt', Math.max(0, Math.min(S.funds.cofre, s))))}</div>
    ${acctPicker('sCta')}${origPicker('sOrig')}
    <button class="btn p w mt2" style="--c:var(--orange)" data-act="doAttack" data-id="${l.id}">Atacar</button>`);
}
const snapshot = l => l.cuotas.map(c => Object.assign({}, c));
const diffUndo = (before, l) => before.map((c, i) => ({ i, c })).filter(({ i, c }) => stable(c) !== stable(l.cuotas[i]));
function doAttack(id) {
  const l = loan(id), s = loanSaldo(l), amt = Math.min(parseN($('#sAmt').value), s);
  if (!amt) return toast('Ingresá un monto');
  const before = snapshot(l); let rem = amt;
  for (let i = l.cuotas.length - 1; i >= 0 && rem > 0; i--) {
    const c = l.cuotas[i]; if (c.paid) continue;
    if (c.a <= rem) { rem -= c.a; c.a = 0; c.paid = true; c.pd = today(); c.adel = true; } else { c.a -= rem; rem = 0; }
  }
  const fromCofre = Math.max(0, Math.min(S.funds.cofre, amt)); S.funds.cofre -= fromCofre; SIM = null;
  const m = { id: uid(), ts: Date.now(), date: today(), amt, t: 'ataque', loan: l.id, note: l.name, undo: diffUndo(before, l), fromCofre, cuenta: pickedAcct('sCta'), origen: pickedOrig('sOrig') };
  M.push(m); addXP(20 + Math.floor(amt / 100000)); checkin(); haptic(25); confetti();
  toast(loanSaldo(l) <= 0 ? l.name + ' derrotado' : 'Golpe de ' + gs(amt));
  checkAch(); commit({ add: [m] }); render(); verifySheet(m.id);
}
function precancelSheet(id) {
  const l = loan(id), s = loanSaldo(l);
  openSheet(`${head('Precancelar')}${bossHead(l, 'Suma de cuotas: ' + gs(s))}
    <p class="note">Pedí al banco el <b>saldo de precancelación</b>: suele ser menor que la suma de cuotas porque descuentan los intereses futuros. Ese descuento es tu premio.</p>
    <div class="group mt">${field('Monto real pagado', money('sAmt', '', fmt(s)))}</div>
    ${acctPicker('sCta')}${origPicker('sOrig')}
    <button class="btn p w mt2" style="--c:var(--orange)" data-act="doPrecancel" data-id="${l.id}">Precancelar</button>`);
}
function doPrecancel(id) {
  const l = loan(id), s = loanSaldo(l), paid = parseN($('#sAmt').value);
  if (!paid) return toast('Ingresá el monto pagado');
  const before = snapshot(l);
  l.cuotas.forEach(c => { if (!c.paid) { c.paid = true; c.pd = today(); c.pc = true; } });
  const ahorro = Math.max(0, s - paid);
  l.precancel = { fecha: today(), pagado: paid, ahorro };
  const fromCofre = Math.max(0, Math.min(S.funds.cofre, paid)); S.funds.cofre -= fromCofre; SIM = null;
  const m = { id: uid(), ts: Date.now(), date: today(), amt: paid, t: 'precancel', loan: l.id, note: l.name, ahorro, undo: diffUndo(before, l), fromCofre, cuenta: pickedAcct('sCta'), origen: pickedOrig('sOrig') };
  M.push(m); addXP(100); checkin(); haptic(40); confetti(); setTimeout(confetti, 600);
  toast('Golpe crítico: te ahorraste ' + gs(ahorro)); unlock('critico');
  checkAch(); commit({ add: [m] }); render(); verifySheet(m.id);
}
function loanDetail(id) {
  const l = loan(id); if (!l) return closeSheet();
  const s = loanSaldo(l), tot = loanTotal(l), dead = s <= 0, nc = nextCuota(l), rest = l.cuotas.filter(c => !c.paid).length;
  const fm = dead ? null : loanFreeMonth(l.id), late = nc ? daysBetween(nc.d, today()) : 0, en = nc ? -late : 0;
  const payOf = c => M.find(m => m.t === 'cuota' && m.loan === l.id && m.n === c.n);
  const sub = dead ? (l.precancel ? `Lo precancelaste el ${dLabel(l.precancel.fecha)} y te ahorraste <b>${gs(l.precancel.ahorro)}</b>.` : 'Lo terminaste de pagar.')
    : late > 0 ? `<b class="neg">La cuota ${nc.n} venció hace ${late} ${late === 1 ? 'día' : 'días'}.</b>`
    : `Próxima: cuota ${nc.n}, el <b>${dLabel(nc.d)}</b>${en === 0 ? ' (hoy)' : en <= 10 ? ` · en ${en} ${en === 1 ? 'día' : 'días'}` : ''}.`;
  // Cronograma: pagadas con su fecha y cuenta, la próxima marcada y el resto por venir
  const row = c => {
    const p = c.paid ? payOf(c) : null, isNext = !!nc && c.n === nc.n;
    const st = c.paid ? (c.pc ? 'Precancelada' : c.adel ? 'Adelantada' : 'Pagada') + (c.pd ? ' el ' + dLabel(c.pd) : '') + (p && p.cuenta ? ' · ' + esc(acctName(p.cuenta)) : '')
      : (isNext && late > 0 ? 'Venció el ' : 'Vence el ') + dLabel(c.d);
    return `<button class="cell cuo ${c.paid ? 'paid' : ''}" ${c.paid ? 'disabled' : `data-act="editCuota" data-id="${l.id}" data-n="${c.n}"`}>
      <span class="tdot ${c.paid ? 'ok' : isNext ? 'next' : ''}">${c.paid ? '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.3 4.3 8.7-9.3"/></svg>' : ''}</span>
      <div class="tx"><div class="t">Cuota ${c.n}${isNext ? ` <span class="pill" style="--c:var(--${late > 0 ? 'red' : 'orange'})">${late > 0 ? 'Vencida' : 'Próxima'}</span>` : ''}</div><div class="s">${st}</div></div>
      <div class="v num">${fmt(c.paid ? (p ? p.amt : c.o) : c.a)}${!c.paid && c.a !== c.o ? `<small>era ${gsK(c.o)}</small>` : ''}</div>${c.paid ? '' : CHEV}</button>`;
  };
  openSheet(`${head(esc(l.name), `<button class="link" data-act="editLoan" data-id="${l.id}">Editar</button>`)}
    <div class="card herocard">
      <div class="row between">${entOf(l) ? `<span class="cap">${esc(entOf(l))}</span>` : `<button class="eyebrow add" data-act="editLoan" data-id="${l.id}">${sym('plus')}A quién le debés</button>`}<span class="cap">${dead ? 'Derrotado' : rest + (rest === 1 ? ' cuota' : ' cuotas')}</span></div>
      <div class="cy-h">${dead ? 'Ya no debés nada' : 'Te falta pagar'}</div>
      <div class="hero num">${vu(fmt(s))}</div>
      <p class="hero-sub">${sub}</p>
      ${tot ? `<div style="margin-top:16px">${bar(s / tot * 100, 'hpbar')}</div>
      <div class="row between barcap"><span>Pagaste ${gsK(tot - s)} de ${gsK(tot)}</span><span>${dead ? 'terminado' : 'queda el ' + (s / tot * 100).toFixed(0) + '%'}</span></div>` : ''}
      ${dead ? '' : `<div class="stats">
        <div><div class="k">Próxima cuota</div><div class="n">${fmt(nc.a)}</div></div>
        <div><div class="k">Última cuota</div><div class="n">${mShort(ym(lastDate(l)))}</div></div>
        <div><div class="k">Cae con tu plan</div><div class="n ${fm && fm < ym(lastDate(l)) ? 'pos' : ''}">${mShort(fm)}</div></div>
      </div>`}
    </div>
    ${dead ? '' : `<button class="btn p w mt" style="--c:var(--green)" data-act="payCuota" data-id="${l.id}">Pagar cuota ${nc.n}</button>
      <div class="caps" style="margin-top:10px"><button class="btn soft" data-act="attack" data-id="${l.id}">Atacar</button><button class="btn soft" data-act="precancel" data-id="${l.id}">Precancelar</button></div>`}
    <div class="gh">Cronograma</div>
    <div class="group ic">${l.cuotas.map(row).join('')}</div>
    ${dead ? '' : '<p class="gf">Tocá una cuota pendiente para corregir su monto o su fecha con los datos del banco.</p>'}
    <div class="gh">Datos del préstamo</div>
    <div class="group">
      <button class="cell" data-act="editLoan" data-id="${l.id}"><div class="tx s2">Entidad</div><div class="v">${entOf(l) ? esc(entOf(l)) : '<span style="color:var(--accent-t)">Agregar</span>'}</div>${CHEV}</button>
      <div class="cell"><div class="tx s2">Cuota del plan</div><div class="v num">${gs(l.cuota)}</div></div>
      <button class="cell" data-act="editLoan" data-id="${l.id}"><div class="tx s2">TAE</div><div class="v">${l.tae ? esc(l.tae) + '%' : '<span style="color:var(--accent-t)">Agregar</span>'}</div>${CHEV}</button>
    </div>
    ${fondoCard(l)}
    <button class="btn w mt2" style="--c:var(--red)" data-act="delLoan" data-id="${l.id}">Eliminar deuda</button>
    <p class="gf center">Solo si la cargaste por error. Para pagarla usá Pagar, Atacar o Precancelar.</p>`);
}
// Plata que te quedó de este préstamo: dónde está y en qué la usaste
function fondoCard(l) {
  const g = l.guardado;
  if (!g || !g.amt) return `<div class="gh">Plata de este préstamo</div><div class="group ic">${cellLink('fondo', 'wallet', 'green', '¿Te quedó plata guardada de este préstamo?', 'Marcala y seguí en qué la usás', ` data-id="${l.id}"`)}</div>`;
  const used = fondoUsado(l), queda = fondoQueda(l), uses = loanUses(l);
  return `<div class="gh">Plata de este préstamo</div>
    <div class="card">
      <div class="g3">
        <div class="kv"><div class="k">Guardaste</div><div class="n">${gsK(g.amt)}</div></div>
        <div class="kv"><div class="k">Usaste</div><div class="n">${gsK(used)}</div></div>
        <div class="kv"><div class="k">Queda</div><div class="n pos">${gsK(queda)}</div></div>
      </div>
      <div class="mt">${bar(g.amt ? used / g.amt * 100 : 0, '', `var(--${l.color})`)}</div>
      <p class="gf" style="margin:8px 0 0">${g.cuenta ? 'Está en <b>' + esc(acctName(g.cuenta)) + '</b>' : 'Sin cuenta asignada'}${g.d ? ' · desde el ' + dLabel(g.d) : ''}. Cuando pagues algo con esta plata, elegí <b>“Préstamo”</b> en “¿Con qué plata?”.</p>
      <button class="btn sm plain mt" data-act="fondo" data-id="${l.id}">Editar</button>
    </div>
    ${uses.length ? `<div class="gh">En qué la usaste</div><div class="group ic">${uses.map(movRow).join('')}</div>` : ''}`;
}
function fondoSheet(id) {
  const l = loan(id), g = l.guardado || {};
  openSheet(`${head('Plata del préstamo', `<button class="link b" data-act="saveFondo" data-id="${id}">Guardar</button>`, `<button class="link" data-act="loanDetail" data-id="${id}">Atrás</button>`)}
    <p class="gf" style="margin:0 4px 12px">${esc(debtName(l))}. Poné cuánto te quedó guardado de lo que te prestaron. Cada pago que hagas con esa plata se descuenta y queda registrado en qué la usaste.</p>
    <div class="group">${field('Monto guardado', money('fgA', g.amt || ''))}${field('Desde', `<input id="fgD" type="date" value="${esc(g.d || today())}">`)}</div>
    ${acctPicker('fgC', 'Está en la cuenta', g.cuenta || acctDefault())}
    ${g.amt ? `<button class="btn w mt2" style="--c:var(--red)" data-act="delFondo" data-id="${id}">Quitar</button>` : ''}
    <button class="btn p w mt2" data-act="saveFondo" data-id="${id}">Guardar</button>`);
}
function saveFondo(id) {
  const l = loan(id), amt = parseN($('#fgA').value); if (!amt) return toast('Ingresá el monto');
  l.guardado = { amt, d: $('#fgD').value || today(), cuenta: pickedAcct('fgC') };
  commit(); render(); loanDetail(id); toast('Plata del préstamo registrada');
}
function delFondo(id) { const l = loan(id); delete l.guardado; commit(); render(); loanDetail(id); toast('Quitado'); }
function movOrigSheet(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  const ls = fondoLoans();
  openSheet(`${head('¿Con qué plata?', `<button class="link b" data-act="saveMovOrig" data-id="${id}">Guardar</button>`, `<button class="link" data-act="movDetail" data-id="${id}">Atrás</button>`)}
    <p class="gf" style="margin:0 4px 4px">${esc(movMeta(m).title)} · ${gs(m.amt)}</p>
    <input type="hidden" id="moO" value="${esc(m.origen || '')}">
    <div class="chips mt"><button class="chip ${m.origen ? '' : 'on'}" data-act="pick" data-target="moO" data-v="" style="--c:var(--green)"><span class="chip-ic">${sym('wallet')}</span>Propia</button>
      ${ls.map(l => `<button class="chip ${m.origen === l.id ? 'on' : ''}" data-act="pick" data-target="moO" data-v="${l.id}" style="--c:var(--${l.color})"><span class="chip-ic">${sym('bank')}</span>Préstamo ${esc(entOf(l) || l.name)} · queda ${gsK(fondoQueda(l) + (m.origen === l.id ? m.amt : 0))}</button>`).join('')}</div>
    <button class="btn p w mt2" data-act="saveMovOrig" data-id="${id}">Guardar</button>`);
}
function saveMovOrig(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  const v = pickedOrig('moO'); if (v) m.origen = v; else delete m.origen;
  commit({ add: [m] }); render(); movDetail(id); toast(v ? 'Pagado con plata del préstamo' : 'Pagado con plata propia');
}
function loanForm(id) {
  const l = id ? loan(id) : null, color = l ? l.color : ['red', 'orange', 'purple', 'pink', 'indigo', 'teal'][S.loans.length % 6];
  openSheet(`${head(l ? 'Editar deuda' : 'Nuevo préstamo', `<button class="link b" data-act="saveLoan" data-id="${id || ''}">Guardar</button>`, '<button class="link" data-act="close">Cancelar</button>')}
    <div class="group">
      ${field('Entidad', `<input id="lEnt" list="dlEnt" placeholder="Banco o financiera" autocomplete="off" value="${esc(l ? entOf(l) : '')}">`)}
      ${field('Nombre', `<input id="lName" placeholder="Ej: Préstamo de consumo" value="${esc(l ? l.name : '')}">`)}
      ${field('TAE %', `<input id="lTae" inputmode="decimal" placeholder="Opcional" value="${esc(l ? l.tae : '')}">`)}
      ${l ? '' : `${field('Cuota mensual', money('lCuota'))}
      ${field('Cuotas que faltan', '<input id="lN" inputmode="numeric" placeholder="Ej: 12">')}
      ${field('Nº próxima cuota', '<input id="lStart" inputmode="numeric" value="1">')}
      ${field('Vence la próxima', `<input id="lDate" type="date" value="${today()}">`)}`}
    </div>
    ${dlist('dlEnt', entOptions())}
    <div class="gh">Color</div>
    <div class="card" style="padding:14px">${colorPicker('lColor', color)}</div>
    ${l ? '' : `<div class="group mt"><label class="cell"><div class="tx"><div class="t">Es un préstamo nuevo</div><div class="s">Lo pediste ahora (no uno viejo que te faltaba cargar)</div></div><input type="checkbox" class="sw" id="lNuevo"></label></div>
      ${S.settings.sinPrestamosDesde ? `<div class="note mt">Llevás <b>${Math.max(0, daysBetween(S.settings.sinPrestamosDesde, today()))} días sin préstamos nuevos</b>. Antes de pedir otro: ¿se puede pagar con el colchón, con ventas o esperando? Se invierte de lo que ganás, no de lo prestado.</div>` : ''}`}
    <p class="gf">${l ? 'Para corregir montos o fechas, tocá cada cuota en el cronograma.' : 'La TAE la pedís al banco: con ella, el orden de ataque usa el método avalancha (el más barato).'}</p>`);
}
function genSchedule(first, n, startN, amt) {
  const [y, m, d] = first.split('-').map(Number), out = [];
  for (let i = 0; i < n; i++) { const k = addMonth(y + '-' + pad(m), i); out.push({ n: startN + i, d: k + '-' + pad(Math.min(d, lastDay(k))), a: amt, o: amt, paid: false, pd: null }); }
  return out;
}
function saveLoan(id) {
  const name = $('#lName').value.trim(); if (!name) return toast('Poné un nombre');
  const tae = $('#lTae').value.trim(), color = $('#lColor').value, entidad = $('#lEnt').value.trim();
  if (id) Object.assign(loan(id), { name, tae, color, entidad });
  else {
    const amt = parseN($('#lCuota').value), n = parseN($('#lN').value), start = parseN($('#lStart').value) || 1, date = $('#lDate').value;
    if (!amt || !n || !date) return toast('Completá cuota, cantidad y fecha');
    const l = { id: uid(), name, entidad, tae, color, cuota: amt, cuotas: genSchedule(date, Math.min(n, 120), start, amt) };
    S.loans.push(l); S.initialTotal += loanSaldo(l); S.baseCuotas += amt; addXP(10); SIM = null; rePlan();
    if ($('#lNuevo') && $('#lNuevo').checked && S.settings.sinPrestamosDesde) { S.settings.sinPrestamosDesde = today(); commit(); closeSheet(); render(); return toast('Préstamo nuevo: el contador sin préstamos vuelve a cero'); }
  }
  commit(); closeSheet(); render(); toast(id ? 'Deuda actualizada' : 'Nuevo jefe: ' + name);
}
function delLoan(id) {
  const l = loan(id), s = loanSaldo(l);
  if (s > 0) { S.initialTotal = Math.max(0, S.initialTotal - s); S.baseCuotas = Math.max(0, S.baseCuotas - l.cuota); }
  S.loans = S.loans.filter(x => x.id !== id); rePlan(); commit(); closeSheet(); render(); toast('Deuda eliminada');
}
function cuotaSheet(id, n) {
  const l = loan(id), c = l.cuotas.find(x => x.n === n);
  openSheet(`${head('Cuota ' + n, `<button class="link b" data-act="saveCuota" data-id="${id}" data-n="${n}">Guardar</button>`, `<button class="link" data-act="loanDetail" data-id="${id}">Atrás</button>`)}
    <div class="group">${field('Monto', money('cA', c.a))}${field('Vence', `<input id="cD" type="date" value="${c.d}">`)}</div>
    <p class="gf">Copiá el monto exacto del cronograma del banco.</p>`);
}
function saveCuota(id, n) {
  const l = loan(id), c = l.cuotas.find(x => x.n === n), a = parseN($('#cA').value), d = $('#cD').value;
  if (!a || !d) return toast('Completá monto y fecha');
  const before = loanSaldo(l);
  if (c.a === c.o) c.o = a;
  c.a = a; c.d = d; l.cuotas.sort((x, y) => x.d.localeCompare(y.d) || x.n - y.n);
  S.initialTotal = Math.max(0, S.initialTotal + loanSaldo(l) - before);
  commit(); loanDetail(id); render(); toast('Cuota actualizada');
}
function addDebtChooser() {
  openSheet(`${head('Agregar deuda')}
    <div class="group ic">
      ${cellLink('newLoan', 'bank', 'red', 'Préstamo', 'Con cuotas fijas: consumo, personal, auto…')}
      ${cellLink('newCard', 'creditcard', 'indigo', 'Tarjeta de crédito', 'Saldo, extracto y vencimiento')}
    </div>`);
}
function cardForm(id) {
  const c = id ? card(id) : null;
  openSheet(`${head(c ? 'Actualizar tarjeta' : 'Nueva tarjeta', `<button class="link b" data-act="saveCard" data-id="${id || ''}">Guardar</button>`, '<button class="link" data-act="close">Cancelar</button>')}
    <p class="gf" style="margin:0 4px 10px">Copiá los datos de la app del banco.</p>
    <div class="group">
      ${field('Banco emisor', `<input id="cEnt" list="dlEnt" placeholder="Ej: Banco…" autocomplete="off" value="${esc(c ? entOf(c) : '')}">`)}
      ${field('Nombre', `<input id="cN" placeholder="Ej: Mastercard" value="${esc(c ? c.name : '')}">`)}
      ${field('Deuda total actual', money('cS', c ? c.saldo : ''))}
      ${field('Línea de crédito', money('cL', c ? c.linea : ''))}
      ${field('Tope de compras por ciclo', money('cTope', c ? c.tope : '', 'Opcional'))}
      ${field('TAN %', `<input id="cT" inputmode="decimal" placeholder="Ej: 17,85" value="${esc(c ? c.tan : '')}">`)}
    </div>
    <div class="gh">Último extracto</div>
    <div class="group">
      ${field('Total a pagar', money('cE', c ? c.extracto : ''))}
      ${field('Pago mínimo', money('cM', c ? c.minimo : ''))}
      ${field('Vencimiento', `<input id="cV" type="date" value="${esc(c ? c.vence : '')}">`)}
    </div>
    ${dlist('dlEnt', entOptions())}
    ${c ? `<button class="btn w mt2" style="--c:var(--red)" data-act="delCard" data-id="${c.id}">Eliminar tarjeta</button>` : ''}`);
}
function saveCard(id) {
  const v = { name: $('#cN').value.trim() || 'Tarjeta', entidad: $('#cEnt').value.trim(), saldo: parseN($('#cS').value), linea: parseN($('#cL').value), tope: parseN($('#cTope').value), tan: $('#cT').value.trim(), extracto: parseN($('#cE').value), minimo: parseN($('#cM').value), vence: $('#cV').value };
  if (id) Object.assign(card(id), v);
  else { S.cards.push(Object.assign({ id: uid() }, v)); S.initialTotal += v.saldo; addXP(10); }
  commit({ abs: !!id }); closeSheet(); render(); toast(id ? 'Tarjeta actualizada' : 'Tarjeta agregada');
}
function delCard(id) { const c = card(id); S.initialTotal = Math.max(0, S.initialTotal - Math.max(0, c.saldo)); S.cards = S.cards.filter(x => x.id !== id); commit(); closeSheet(); render(); }
function payCardSheet(id) {
  const c = card(id);
  openSheet(`${head('Pagar tarjeta')}
    <div class="g2">${tile({ k: 'Extracto (total)', icon: 'creditcard', color: 'indigo', value: fmt(c.extracto) })}${tile({ k: 'Mínimo', icon: 'minus', color: 'red', value: fmt(c.minimo) })}</div>
    <div class="group mt">${field('Monto pagado', money('sAmt', c.extracto || c.saldo))}${field('Fecha del pago', `<input id="sDate" type="date" value="${today()}">`)}</div>
    ${acctPicker('sCta')}${origPicker('sOrig')}
    <button class="btn p w mt2" data-act="doPayCard" data-id="${c.id}">Confirmar pago</button>`);
}
function doPayCard(id) {
  const c = card(id), amt = parseN($('#sAmt').value); if (!amt) return toast('Ingresá un monto');
  const m = { id: uid(), ts: Date.now(), date: ($('#sDate') || {}).value || today(), amt, t: 'pagotc', card: c.id, note: c.name, prevSaldo: c.saldo, prevExtracto: c.extracto, cuenta: pickedAcct('sCta'), origen: pickedOrig('sOrig') };
  c.saldo = Math.max(0, c.saldo - amt); SIM = null;
  const full = amt >= c.extracto; M.push(m); addXP(full ? 40 : 10); checkin();
  m.exPaid = Math.min(amt, c.extracto); c.extracto -= m.exPaid;
  if (full) { unlock('tc'); toast('Extracto pagado completo'); } else toast('Pagaste menos que el total: habrá intereses sobre ' + gs(c.extracto));
  checkAch(); commit({ add: [m] }); render(); verifySheet(m.id);
}

/* =========================================================================
   Gastos fijos y plan del día de cobro
   ========================================================================= */
const FIJO_SUG = [
  { name: 'Alquiler', cat: 'alquiler', prio: 1, sym: 'house', color: 'blue' },
  { name: 'Contadora', amb: 'negocio', prio: 1, sym: 'receipt', color: 'indigo', iva: '10' },
  { name: 'ANDE (luz)', cat: 'servicios', prio: 1, sym: 'bolt', color: 'yellow' },
  { name: 'Internet', cat: 'servicios', prio: 2, sym: 'wifi', color: 'cyan' },
  { name: 'Plan de celular', cat: 'servicios', prio: 2, sym: 'phone', color: 'teal' },
  { name: 'Agua', cat: 'servicios', prio: 2, sym: 'leaf', color: 'mint' },
  { name: 'Combustible', cat: 'combustible', prio: 2, sym: 'car', color: 'purple' },
  { name: 'Aporte cooperativa', amb: 'ahorro', goal: 'aportes', prio: 1, sym: 'coins', color: 'green' },
  { name: 'Solidaridad cooperativa', cat: 'servicios', prio: 1, sym: 'heart', color: 'pink' }
];
const AMB_L = { personal: 'Personal', negocio: 'Del negocio', ahorro: 'Ahorro / aporte' };
function fijoRow(f) {
  const k = fijoCycle(f), paid = fijoPaid(f, k), due = dueInCycle(k, f.dia), dd = daysBetween(today(), due);
  const when = paid ? 'Pagado el ' + dLabel(paid.date) : dd < 0 ? 'Vencido hace ' + (-dd) + (dd === -1 ? ' día' : ' días') : dd === 0 ? 'Vence hoy' : 'Vence el ' + dLabel(due) + (dd <= 5 ? ' · en ' + dd + (dd === 1 ? ' día' : ' días') : '');
  return `<button class="cell" data-act="fijo" data-id="${f.id}">${icoBox(paid ? 'check' : f.sym || 'pin', paid ? 'green' : f.color || 'blue')}<div class="tx"><div class="t">${esc(f.name)}</div>
    <div class="s">${PRIO_L[f.prio || 2]} · ${when}</div></div>
    <div class="v">${paid ? `<span class="pill" style="--c:var(--green)">${sym('check')}Pagado</span>` : `<span class="num">${gsK(f.amt)}</span><small style="color:var(--${dd < 0 ? 'red' : dd <= 5 ? 'orange' : 'label2'})">a pagar</small>`}</div>${CHEV}</button>`;
}
function fijosSection() {
  const k = curCycle(), fs = fijosSorted(), paid = fs.filter(f => fijoPaid(f)), tot = sum(fs, f => f.amt), pp = sum(paid, f => fijoPaid(f).amt);
  return sh('Gastos fijos', '<button class="link" data-act="newFijo">Agregar</button>') +
    (fs.length ? `<div class="card" style="padding:14px 16px">
        <div class="row between"><b>${paid.length} de ${fs.length} pagados</b><span class="num s2">${gsK(pp)} de ${gsK(tot)}</span></div>
        <div class="mt">${bar(tot ? pp / tot * 100 : 0, '', 'var(--c-fijo)')}</div>
        <small style="display:block;margin-top:6px">Ciclo ${cycleLabel(k)} · faltan ${gs(Math.max(0, tot - pp))}</small></div>
      <div class="group ic mt">${fs.map(fijoRow).join('')}</div>
      <p class="gf">Se pagan primero, el día que cobrás. Al pagar uno (desde acá, desde Hoy o anotando un gasto en su sobre) queda tachado en todos lados y baja su sobre.</p>`
    : `<div class="group ic">${cellLink('newFijo', 'pin', 'blue', 'Cargá tus gastos fijos', 'Alquiler, contadora, ANDE, internet, celular…')}</div>`);
}
function fijoForm(id, sugI, pre = {}) {
  const f = id ? fijo(id) : Object.assign({ name: '', amt: 0, dia: 5, prio: 1, amb: 'personal', cat: 'servicios', sym: 'pin', color: 'blue', iva: '10' }, sugI != null ? FIJO_SUG[sugI] : {}, pre);
  const amb = f.amb || 'personal', cats = S.budget.filter(b => b.id !== 'cuotas');
  openSheet(`${head(id ? 'Editar gasto fijo' : 'Nuevo gasto fijo', `<button class="link b" data-act="saveFijo" data-id="${id || ''}">Guardar</button>`, '<button class="link" data-act="close">Cancelar</button>')}
    ${id ? '' : `<div class="chips" style="margin-bottom:14px">${FIJO_SUG.map((s, i) => `<button class="chip ${sugI === i ? 'on' : ''}" data-act="fijoSug" data-i="${i}" style="--c:var(--${s.color})"><span class="chip-ic">${sym(s.sym)}</span>${esc(s.name)}</button>`).join('')}</div>`}
    <div class="group">
      ${field('Nombre', `<input id="fjN" placeholder="Ej: Alquiler" value="${esc(f.name)}">`)}
      ${field('Monto mensual', money('fjA', f.amt || ''))}
      ${field('Vence el día', `<input id="fjD" inputmode="numeric" placeholder="1–31" value="${f.dia || ''}">`)}
    </div>
    <div class="gh">Prioridad</div><input type="hidden" id="fjP" value="${f.prio || 1}">
    <div class="seg">${[[1, '1 · Primero'], [2, '2 · Importante'], [3, '3 · Puede esperar']].map(([v, l]) => `<button class="${+(f.prio || 1) === v ? 'on' : ''}" data-act="pick" data-target="fjP" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="gh">Tipo</div><input type="hidden" id="fjM" value="${amb}">
    <div class="seg">${[['personal', 'Personal'], ['negocio', 'Del negocio'], ['ahorro', 'Ahorro / aporte']].map(([v, l]) => `<button class="${amb === v ? 'on' : ''}" data-act="pick" data-target="fjM" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="group mt">${field('Sobre (si es personal)', `<select id="fjC">${cats.map(b => `<option value="${b.id}" ${b.id === f.cat ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>`)}
      ${field('Suma a (si es ahorro)', `<select id="fjG"><option value="aportes" ${(f.goal || 'aportes') === 'aportes' ? 'selected' : ''}>Aportes en la cooperativa</option>${S.goals.filter(g => g.id !== 'aportes').map(g => `<option value="${g.id}" ${g.id === f.goal ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`)}</div>
    ${acctPicker('fjCta', 'Se paga desde', f.cuenta || acctDefault())}
    <input type="hidden" id="fjS" value="${esc(f.sym || 'pin')}"><input type="hidden" id="fjK" value="${esc(f.color || 'blue')}"><input type="hidden" id="fjI" value="${esc(f.iva || '10')}">
    <p class="gf"><b>Personal:</b> sale de un sobre. <b>Del negocio</b> (como la contadora): con factura a tu RUC suma IVA crédito. <b>Ahorro / aporte</b> (como el aporte de la cooperativa): no es gasto, suma a una meta tuya.</p>
    ${id ? `<button class="btn w mt2" style="--c:var(--red)" data-act="delFijo" data-id="${id}">Eliminar gasto fijo</button>` : ''}`);
}
function saveFijo(id) {
  const name = $('#fjN').value.trim(), amt = parseN($('#fjA').value), dia = clamp(parseN($('#fjD').value) || 1, 1, 31);
  if (!name || !amt) return toast('Completá nombre y monto');
  const amb = $('#fjM').value;
  const v = { name, amt, dia, prio: +$('#fjP').value || 2, amb, cat: amb === 'personal' ? $('#fjC').value : '', goal: amb === 'ahorro' ? $('#fjG').value : '', cuenta: pickedAcct('fjCta'), sym: $('#fjS').value, color: $('#fjK').value, iva: $('#fjI').value };
  if (v.goal === 'aportes' && !goal('aportes')) { const g = APORTES_GOAL(); Object.assign(g, GOAL_META.aportes); S.goals.splice(2, 0, g); }
  if (id) Object.assign(fijo(id), v); else { S.fijos.push(Object.assign({ id: uid(), desde: today() }, v)); addXP(5); }
  syncFijoSobres(); commit(); closeSheet(); render(); toast(id ? 'Gasto fijo actualizado' : name + ' agregado a tus gastos fijos');
}
function delFijo(id) { S.fijos = S.fijos.filter(f => f.id !== id); syncFijoSobres(); commit(); closeSheet(); render(); toast('Gasto fijo eliminado'); }
function fijoSheet(id) {
  const f = fijo(id); if (!f) return;
  const k = fijoCycle(f), paid = fijoPaid(f, k), due = dueInCycle(k, f.dia), hist = M.filter(m => (m.t === 'gasto' || m.t === 'aporte') && m.fijo === id).sort(byDateDesc).slice(0, 6);
  openSheet(`${head(esc(f.name), `<button class="link" data-act="editFijo" data-id="${id}">Editar</button>`)}
    <div class="center" style="padding:4px 0 14px">${icoBox(paid ? 'check' : f.sym || 'pin', paid ? 'green' : f.color || 'blue', 'xl')}${big(fmt(f.amt) + '<span class="u">Gs</span>')}<small>${PRIO_L[f.prio || 2]} · vence el ${f.dia} de cada mes${f.amb === 'negocio' ? ' · del negocio' : f.amb === 'ahorro' ? ' · suma a ' + esc((goal(f.goal) || {}).name || 'una meta') : ''}</small></div>
    ${paid ? `<div class="note">Ya está pagado el que vence el ${dLabel(due)}: <b>${gs(paid.amt)}</b> el ${dLabel(paid.date)}${paid.cuenta ? ' desde ' + esc(acctName(paid.cuenta)) : ''}.</div>`
      : `<button class="btn p w" style="--c:var(--green)" data-act="fijoPay" data-id="${id}">${sym('check')}Pagar el que vence el ${dLabel(due)}</button>`}
    ${hist.length ? `<div class="gh">Últimos pagos</div><div class="group ic">${hist.map(movRow).join('')}</div>` : ''}`);
}
function fijoPaySheet(id, ck) {
  const f = fijo(id); if (!f) return;
  const k = ck || fijoCycle(f), loose = f.amb === 'personal' && f.cat ? M.find(x => x.t === 'gasto' && !x.fijo && x.cat === f.cat && mCycle(x) === k && Math.abs(x.amt - f.amt) <= f.amt * 0.25) : null, paid = fijoPaid(f, k);
  openSheet(`${head('Pagar ' + esc(f.name), `<button class="link b" data-act="doFijoPay" data-id="${id}">Guardar</button>`, `<button class="link" data-act="fijo" data-id="${id}">Atrás</button>`)}
    <input type="hidden" id="fpK" value="${k}">
    <p class="gf" style="margin:0 4px 10px">El que vence el ${dLabel(dueInCycle(k, f.dia))} · ciclo ${cycleLabel(k)}</p>
    ${paid ? `<div class="note" style="margin-bottom:12px;background:color-mix(in srgb,var(--orange) 14%,transparent)"><b>Ya está pagado en este ciclo</b>: ${gs(paid.amt)} el ${dLabel(paid.date)}. Guardá solo si es otro pago distinto.</div>` : ''}
    ${loose && !paid ? `<div class="note" style="margin-bottom:12px;background:color-mix(in srgb,var(--orange) 14%,transparent)"><b>Ya cargaste ${gs(loose.amt)} en ${esc((S.budget.find(b => b.id === f.cat) || {}).name || 'este sobre')} el ${dLabel(loose.date)}.</b> Si es este mismo pago, no lo pagues de nuevo: unilo al gasto fijo.<br><button class="btn sm mt" style="--c:var(--${f.color || 'blue'})" data-act="linkFijo" data-id="${loose.id}">${sym('link')}Unir ese pago (match)</button></div>` : ''}
    <div class="group">${field('Monto pagado', money('fpA', f.amt))}${field('Fecha', `<input id="fpD" type="date" value="${today()}">`)}</div>
    ${acctPicker('fpCta', 'Pagado desde', f.cuenta && acct(f.cuenta) ? f.cuenta : acctDefault())}${origPicker('fpOrig')}
    <button class="btn p w mt2" style="--c:var(--green)" data-act="doFijoPay" data-id="${id}">Confirmar pago</button>`);
}
function doFijoPay(id) {
  const f = fijo(id), amt = parseN($('#fpA').value); if (!amt) return toast('Ingresá el monto');
  // Aporte (ahorro): no es gasto, suma a la meta elegida
  if (f.amb === 'ahorro') {
    if (!goal(f.goal)) { const g = APORTES_GOAL(); Object.assign(g, GOAL_META.aportes); S.goals.splice(2, 0, g); f.goal = 'aportes'; }
    const m = { id: uid(), ts: Date.now(), date: $('#fpD').value || today(), amt, t: 'aporte', goal: f.goal, cuenta: pickedAcct('fpCta'), origen: pickedOrig('fpOrig'), fijo: id, ciclo: ($('#fpK') || {}).value || fijoCycle(f), note: f.name };
    applyMov(m); M.push(m); addXP(15); checkin(); haptic(12); checkAch(); commit({ add: [m] }); render(); verifySheet(m.id);
    return toast(f.name + ' · +' + gs(amt) + ' a ' + goal(f.goal).name);
  }
  const neg = f.amb === 'negocio', iva = neg ? f.iva || '10' : 'none';
  const m = { id: uid(), ts: Date.now(), date: $('#fpD').value || today(), amt, t: 'gasto', ambito: neg ? 'negocio' : 'personal', medio: 'debito', cat: neg ? 'negocio' : f.cat,
    iva, ivaAmt: ivaOf(amt, iva), cuenta: pickedAcct('fpCta'), origen: pickedOrig('fpOrig'), fijo: id, ciclo: ($('#fpK') || {}).value || fijoCycle(f), note: f.name };
  applyMov(m); M.push(m); addXP(10); checkin(); haptic(12); checkAch(); commit({ add: [m] }); render(); verifySheet(m.id);
  toast(f.name + ' pagado · ' + gs(amt));
}
// Plan de pagos de un ciclo: lo que falta pagar con ese cobro, en orden de prioridad.
// grp: 'fijos' (sobres fijos, negocio, aportes) · 'deudas' (cuotas y tarjeta) · 'vivir' (un fijo que sale de un sobre del día a día)
function cobroItems(k = curCycle()) {
  const w = payWindow(k), items = [];
  const fixedIds = new Set(S.budget.filter(b => b.fijo && b.id !== 'cuotas').map(b => b.id));
  S.fijos.forEach(f => {
    const kk = fijoCycle(f, k); if (kk !== k || fijoPaid(f, kk)) return;
    const due = dueInCycle(kk, f.dia);
    items.push({ prio: f.prio || 2, d: due, t: f.name, s: 'Gasto fijo · vence el ' + dLabel(due), a: f.amt, act: 'fijoPay', id: f.id, ck: kk, icon: f.sym || 'pin', color: f.color || 'blue',
      grp: f.amb === 'personal' && !fixedIds.has(f.cat) ? 'vivir' : 'fijos' });
  });
  S.loans.forEach(l => l.cuotas.forEach(c => {
    if (c.paid || c.d >= w.next) return;
    const agui = S.settings.lumpTarget === l.id && !S.settings.lumpRecibido && S.settings.lumpMes && ym(c.d) >= S.settings.lumpMes && ym(today()) <= S.settings.lumpMes && S.settings.lump >= loanSaldo(l);
    if (!agui) items.push({ prio: 1, d: c.d, t: l.name, s: (entOf(l) ? esc(entOf(l)) + ' · ' : '') + 'Cuota ' + c.n + ' · vence ' + dLabel(c.d), a: c.a, act: 'payCuota', id: l.id, icon: 'bank', color: l.color, grp: 'deudas' });
  }));
  S.cards.forEach(c => { if (c.extracto > 0 && c.vence && c.vence < w.next) items.push({ prio: 1, d: c.vence, t: c.name, s: (entOf(c) ? esc(entOf(c)) + ' · ' : '') + 'Total del extracto · vence ' + dLabel(c.vence), a: c.extracto, act: 'payCard', id: c.id, icon: 'creditcard', color: 'indigo', grp: 'deudas' }); });
  // Sobres fijos (alquiler…) que todavía no cargaste como gasto fijo: igual entran al plan por lo que falte
  S.budget.filter(b => fixedIds.has(b.id) && b.amt > 0 && !fijosOf(b.id).length).forEach(b => {
    const falta = b.amt - monthSpent(b.id, k);
    if (falta > 0) items.push({ prio: 1, d: w.pay, t: b.name, s: 'Sobre fijo · tocá Pagar para cargarlo como gasto fijo', a: falta, act: 'sobre', id: b.id, icon: b.sym, color: b.color, grp: 'fijos' });
  });
  pendPayables().forEach(p => { if (p.venc && p.venc < w.next && !p.venta) items.push({ prio: 2, d: p.venc, t: p.prov, s: 'Proveedor · vence ' + dLabel(p.venc), a: payPend(p), act: 'payable', id: p.id, icon: 'box', color: 'indigo', grp: 'neg' }); });
  items.sort((a, b) => a.prio - b.prio || a.d.localeCompare(b.d));
  return { w, items };
}
function cobroList(k, ingreso, useCofre) {
  const c = cycleData(k), cofre = Math.max(0, S.funds.cofre);
  const gastado = c.fijosDone + c.deudaDone + c.vivirDone + c.otros;
  let left = ingreso + c.cofreUsado + (useCofre ? cofre : 0) - gastado;
  const q = () => `<div class="s ${left < 0 ? 'neg' : ''}">te queda ${left < 0 ? '−' : ''}${gs(Math.abs(left))}</div>`;
  const row = (x, n) => { left -= x.a; return `<div class="cell cobro">${icoBox(x.icon, x.color)}<div class="tx"><div class="t"><span class="nb2">${n}</span>${esc(x.t)}</div><div class="s">${x.s}</div>${q()}</div>
    <div class="v"><span class="num">${gsK(x.a)}</span><button class="btn sm" style="--c:var(--green);margin-top:4px;padding:5px 10px" data-act="cobroPay" data-k="${x.act}" data-id="${x.id}" data-ck="${x.ck || ''}">Pagar</button></div></div>`; };
  let n = 0, html = '';
  if (gastado) html += `<div class="group"><div class="cell"><div class="tx"><div class="t">Ya pagaste y gastaste</div><div class="s">Fijos ${gsK(c.fijosDone)} · deudas ${gsK(c.deudaDone)} · día a día ${gsK(c.vivirDone)}${c.otros ? ' · negocio ' + gsK(c.otros) : ''}</div></div><div class="v num">− ${gs(gastado)}</div></div>
    <div class="cell"><div class="tx" style="font-weight:600">Te queda para lo que falta</div><div class="v num" style="font-weight:700">${left < 0 ? '−' : ''}${gs(Math.abs(left))}</div></div></div>`;
  [[1, 'Falta pagar · primero, no se negocia'], [2, 'Falta pagar · después'], [3, 'Falta pagar · si alcanza']].forEach(([p, l]) => {
    const xs = c.items.filter(x => x.prio === p); if (xs.length) html += `<div class="gh">${l}</div><div class="group ic">${xs.map(x => row(x, ++n)).join('')}</div>`; });
  if (!c.items.length) html += `<div class="group ic mt"><div class="cell">${icoBox('check', 'green')}<div class="tx"><div class="t">No queda nada por pagar</div><div class="s">Hasta el próximo cobro, el ${dLabel(c.w.next)}</div></div></div></div>`;
  // Para vivir: lo que queda en los sobres del día a día (sin contar dos veces un fijo que sale de esos sobres)
  const viv = Math.max(0, c.vivirLeft - sum(c.items.filter(x => x.grp === 'vivir'), x => x.a));
  if (viv) { left -= viv; html += `<div class="gh">Para vivir hasta el ${dLabel(c.w.next)}</div><div class="group ic"><button class="cell cobro" data-act="sobres">${icoBox('cart', 'teal')}<div class="tx"><div class="t"><span class="nb2">${++n}</span>Lo que queda en tus sobres</div><div class="s">${c.daysLeft ? gsK(c.vivirLeft / Math.max(1, c.daysLeft)) + ' por día · ' + c.daysLeft + ' días' : 'Supermercado, comida, transporte…'}</div>${q()}</div><div class="v num">${gsK(viv)}</div></button></div>`; }
  const a13 = a13Cycle(k, c.estimado ? ingreso : 0); left -= a13.aporte;
  if (a13.falta >= 1000) { left -= a13.falta; html += `<div class="gh">Para ahorrar</div><div class="group ic"><button class="cell cobro" data-act="goal" data-id="aguinaldo2">${icoBox('gift', 'green')}<div class="tx"><div class="t"><span class="nb2">${++n}</span>Segundo aguinaldo</div><div class="s">1/12 de lo que cobrás</div>${q()}</div><div class="v num">${gsK(a13.falta)}</div></button></div>`; }
  html += left >= 0
    ? `<div class="note mt"><b>Te sobran ${gs(left)}</b>: van al cofre para atacar ${cardDebt() > 0 ? 'la tarjeta (el resto de su saldo)' : 'a ' + esc((attackOrder().list.find(l => l.id !== S.settings.lumpTarget) || {}).name || 'la deuda')}. No los dejes sueltos en la cuenta.</div>`
    : `<div class="note mt" style="background:color-mix(in srgb,var(--red) 12%,transparent)"><b style="color:var(--red)">Faltan ${gs(-left)}.</b> ${useCofre ? 'Recortá sobres del día a día (comida afuera, pádel), sumá ventas o esperá las horas extra.' : cofre ? 'Activá “Usar el cofre” (' + gsK(cofre) + '); si no alcanza, recortá sobres o sumá ventas.' : 'Recortá sobres del día a día, sumá ventas o esperá las horas extra.'}</div>`;
  return html;
}
let COBRO_K = null;
function cobroSheet(k = COBRO_K || curCycle()) {
  RETURN_TO = 'cobro'; COBRO_K = k;
  const c = cycleData(k), st = S.settings, cur = k === curCycle(), saved = +lsGet('libre-cobro-amt') || 0, paid = paidInCycle(k);
  const inc = c.estimado ? (saved || st.base) : c.income, lt = st.lumpTarget && loan(st.lumpTarget);
  openSheet(`${head(cur ? 'Pagos de este ciclo' : 'Plan del próximo ciclo')}
    <p class="gf" style="margin:0 4px 12px">Ciclo <b>${cycleLabel(k)}</b>: ${c.w.pay <= today() ? 'cobraste' : 'cobrás'} el ${dLabel(c.w.pay)} y con eso pagás todo lo que vence antes del ${dLabel(c.w.next)}.</p>
    <div class="group">${field(c.estimado ? 'Lo que vas a cobrar' : 'Lo que cobraste', money('cpA', inc))}
      <label class="cell"><div class="tx"><div class="t">Usar el cofre</div><div class="s">${gs(S.funds.cofre)} de tus ventas</div></div><input type="checkbox" class="sw" id="cpC" data-change="cobroLive"></label></div>
    <div id="cpList" class="mt">${cobroList(k, inc, false)}</div>
    ${lt && !st.lumpRecibido ? `<div class="note mt"><b>Aguinaldo${st.lumpMes ? ' (' + ymLabel(st.lumpMes) + ')' : ''}:</b> precancelás <b>${esc(debtName(lt))}</b> (${gs(loanSaldo(lt))} en cuotas; pedí el saldo de precancelación, suele ser menor). Sus cuotas desde ${ymLabel(st.lumpMes)} las cubre el aguinaldo.</div>` : ''}
    ${paid.length ? `<div class="gh">Ya pagado en este ciclo · ${gs(sum(paid, m => m.amt))}</div><div class="group ic">${paid.map(movRow).join('')}</div>` : ''}
    <p class="gf">Tocá <b>Pagar</b> en cada línea a medida que pagás: queda registrado con su cuenta, se descuenta de tus gastos fijos y te confirma que todo cuadra.</p>`);
}
function cobroLive() {
  const v = parseN(($('#cpA') || {}).value), box = $('#cpList'); if (!box) return;
  lsSet('libre-cobro-amt', String(v)); box.innerHTML = cobroList(COBRO_K || curCycle(), v, !!($('#cpC') || {}).checked);
}
let RETURN_TO = null;

/* =========================================================================
   Hojas: entidades (a quién le debés)
   ========================================================================= */
function entFillSheet() {
  const items = S.loans.filter(l => loanSaldo(l) > 0).map(l => ({ k: 'l:' + l.id, name: l.name, sub: gsK(loanSaldo(l)) + ' · ' + l.cuotas.filter(c => !c.paid).length + ' cuotas', ent: entOf(l) }))
    .concat(S.cards.map(c => ({ k: 'c:' + c.id, name: c.name, sub: 'Tarjeta · ' + gsK(c.saldo), ent: entOf(c) })));
  openSheet(`${head('¿A quién le debés?', '<button class="link b" data-act="saveEntFill">Guardar</button>', '<button class="link" data-act="close">Cancelar</button>')}
    <p class="gf" style="margin:0 4px 12px">Escribí el banco, financiera o persona de cada deuda. Si dos deudas son de la misma entidad, escribila igual y se agrupan.</p>
    <div class="group">${items.map(x => `<label class="cell fieldc entf"><span><span class="t">${esc(x.name)}</span><small>${x.sub}</small></span><input data-ent-id="${x.k}" list="dlEnt" placeholder="Entidad" autocomplete="off" value="${esc(x.ent)}"></label>`).join('')}</div>
    ${dlist('dlEnt', entOptions())}
    <button class="btn p w mt2" data-act="saveEntFill">Guardar</button>`);
}
function saveEntFill() {
  $$('#sheet [data-ent-id]').forEach(i => { const [k, id] = i.dataset.entId.split(':'); const o = k === 'l' ? loan(id) : card(id); if (o) o.entidad = i.value.trim(); });
  commit(); closeSheet(); render(); toast('Entidades guardadas');
}
function entSheet(name) {
  const e = entityRows().find(x => x.name === name); if (!e) return;
  if (!name) return entFillSheet();
  const cf = cardFreeMonth();
  openSheet(`${head(esc(name))}
    <div class="center" style="padding:4px 0 14px">${icoBox(e.saldo > 0 ? (e.loans.length ? 'bank' : 'creditcard') : 'check', e.saldo > 0 ? (e.loans.length ? e.color : 'indigo') : 'green', 'xl')}${big(fmt(e.saldo) + '<span class="u">Gs</span>')}<small>${e.saldo > 0 ? 'le debés' + (e.free ? ' · te liberás en ' + ymLabel(e.free) : '') : 'Ya no le debés nada'}</small></div>
    ${e.pct != null ? bar(e.pct, 'lg', 'var(--green)') + `<p class="gf center">${e.pct.toFixed(0)}% pagado de sus préstamos</p>` : ''}
    <div class="gh">Deudas</div>
    <div class="group ic">${e.loans.map(l => { const s = loanSaldo(l); return `<button class="cell" data-act="loanDetail" data-id="${l.id}">${icoBox(s > 0 ? 'bank' : 'check', s > 0 ? l.color : 'gray')}<div class="tx"><div class="t">${esc(l.name)}</div><div class="s">${s > 0 ? l.cuotas.filter(c => !c.paid).length + ' cuotas · cae en ' + ymLabel(loanFreeMonth(l.id)) : 'Pagado'}</div></div><div class="v num">${gsK(s)}</div>${CHEV}</button>`; }).join('')}
      ${e.cards.map(c => `<button class="cell" data-act="editCard" data-id="${c.id}">${icoBox('creditcard', 'indigo')}<div class="tx"><div class="t">${esc(c.name)}</div><div class="s">Tarjeta${c.saldo > 0 && cf ? ' · saldada en ' + ymLabel(cf) : ''}</div></div><div class="v num">${gsK(c.saldo)}</div>${CHEV}</button>`).join('')}</div>
    <div class="gh">Nombre de la entidad</div>
    <div class="group">${field('Nombre', `<input id="entName" list="dlEnt" autocomplete="off" value="${esc(name)}">`)}</div>${dlist('dlEnt', entOptions())}
    <button class="btn w mt" data-act="renameEnt" data-ent="${esc(name)}">Renombrar en todas sus deudas</button>`);
}
function renameEnt(old) {
  const nu = $('#entName').value.trim(); if (!nu || nu === old) return closeSheet();
  S.loans.concat(S.cards).forEach(x => { if (entOf(x) === old) x.entidad = nu; });
  commit(); closeSheet(); render(); toast('Entidad renombrada');
}

/* =========================================================================
   Hojas: proveedores (compras a crédito) y el match con las ventas
   ========================================================================= */
const ventaName = m => 'Venta' + (m.cliente ? ' · ' + m.cliente : '') + ' (' + gsK(m.amt) + ')';
function provSheet(prov) {
  const ps = S.payables.filter(p => p.prov === prov).sort((a, b) => payPend(b) - payPend(a) || (b.date || '').localeCompare(a.date || ''));
  if (!ps.length) return;
  const pend = sum(ps, payPend);
  openSheet(`${head(esc(prov))}
    <div class="center" style="padding:4px 0 14px">${icoBox(pend > 0 ? 'box' : 'check', pend > 0 ? 'indigo' : 'green', 'xl')}${big(fmt(pend) + '<span class="u">Gs</span>')}<small>${pend > 0 ? 'a pagar' : 'Al día: todas sus compras están pagadas'}</small></div>
    <div class="group ic">${ps.map(payRow).join('')}</div>
    <button class="btn w mt2" data-act="newPayable" data-prov="${esc(prov)}">${sym('plus')}Nueva compra a crédito</button>`);
}
function payableSheet(id) {
  const p = payable(id); if (!p) return closeSheet();
  const pend = payPend(p), v = p.venta && M.find(m => m.id === p.venta);
  const rows = [['Qué compraste', esc(p.desc || '—')], ['Fecha de compra', dLabel(p.date)], ['Monto', gs(p.amt)]];
  if (ivaOf(p.amt, p.iva)) rows.push(['IVA ' + p.iva + '% (crédito fiscal)', gs(ivaOf(p.amt, p.iva))]);
  if (p.venc) rows.push(['Vence', dLabel(p.venc)]);
  if (v) rows.push(['Venta vinculada', `<button class="link" data-act="movDetail" data-id="${v.id}">${esc(ventaName(v))}</button>`]);
  const SRC = { venta: 'con la plata de una venta', caja: 'desde la caja del negocio', personal: 'de tu bolsillo' };
  const pagos = p.pagos.map(x => {
    const vm = x.venta && M.find(m => m.id === x.venta), pm = x.mov && M.find(m => m.id === x.mov);
    return `<div class="cell">${icoBox(x.venta ? 'link' : 'check', 'green')}<div class="tx"><div class="t">${x.venta ? 'Match con ' + esc(vm ? ventaName(vm) : 'la venta') : 'Pago ' + (SRC[(pm || {}).src] || '')}</div><div class="s">${dLabel(x.d)} · <span class="num">${gs(x.amt)}</span></div></div>
      <button class="link" style="flex:none;font-size:15px" data-act="undoPago" data-id="${p.id}" data-pid="${x.id}">Deshacer</button></div>`;
  }).join('');
  openSheet(`${head(esc(p.prov), `<button class="link" data-act="editPayable" data-id="${p.id}">Editar</button>`)}
    <div class="center" style="padding:4px 0 14px">${icoBox(pend > 0 ? 'box' : 'check', pend > 0 ? 'indigo' : 'green', 'xl')}${big(fmt(pend) + '<span class="u">Gs</span>')}<small>${pend > 0 ? 'a pagar al proveedor' : 'Pagado · deuda cancelada'}</small></div>
    <div class="group">${rows.map(r => `<div class="cell"><div class="tx s2">${r[0]}</div><div class="v">${r[1]}</div></div>`).join('')}</div>
    ${p.pagos.length ? `<div class="gh">Pagos y match</div><div class="group ic">${pagos}</div>` : ''}
    ${pend > 0 ? `<div class="btns mt2">${v ? '' : `<button class="btn" style="--c:var(--indigo)" data-act="sellPayable" data-id="${p.id}">${sym('bag')}Cobrar con una venta</button>`}<button class="btn p" style="--c:var(--green)" data-act="payProv" data-id="${p.id}">${v ? 'Ya le pagué' : 'Registrar pago'}</button></div>
      <p class="gf">${v ? 'La plata para pagarle salió de la venta vinculada.' : '<b>Cobrar con una venta:</b> registrás la venta y la deuda se cancela con ella (match).'}</p>` : ''}
    ${p.pagos.length ? '' : `<button class="btn w mt2" style="--c:var(--red)" data-act="delPayable" data-id="${p.id}">Eliminar compra</button>`}`);
}
function payableForm(id, prov = '') {
  const p = id ? payable(id) : null, iva = p ? p.iva || 'none' : '10';
  openSheet(`${head(p ? 'Editar compra' : 'Compra a crédito', `<button class="link b" data-act="savePayable" data-id="${id || ''}">Guardar</button>`, '<button class="link" data-act="close">Cancelar</button>')}
    <p class="gf" style="margin:0 4px 10px">Mercadería que un proveedor te dio para pagar después. Se cancela con la venta (match) o con un pago.</p>
    <div class="group">
      ${field('Proveedor', `<input id="pfP" list="dlProv" placeholder="Ej: Distribuidora S.A" autocomplete="off" value="${esc(p ? p.prov : prov)}">`)}
      ${field('Qué compraste', `<input id="pfD" placeholder="Ej: Switch" value="${esc(p ? p.desc : '')}">`)}
      ${field('Monto', money('pfA', p ? p.amt : ''))}
      ${field('Fecha', `<input id="pfF" type="date" value="${esc(p ? p.date : today())}">`)}
      ${field('Vence (opcional)', `<input id="pfV" type="date" value="${esc(p ? p.venc || '' : '')}">`)}
    </div>${dlist('dlProv', knownProvs())}
    <div class="gh">IVA de la compra</div><input type="hidden" id="pfI" value="${iva}">
    <div class="seg">${[['10', '10%'], ['5', '5%'], ['ex', 'Exento'], ['none', 'Sin factura']].map(([v, l]) => `<button class="${v === iva ? 'on' : ''}" data-act="pick" data-target="pfI" data-v="${v}">${l}</button>`).join('')}</div>
    <p class="gf">El IVA de la compra se descuenta del IVA de la venta cuando hacés el match.</p>`);
}
function savePayable(id) {
  const v = { prov: $('#pfP').value.trim(), desc: $('#pfD').value.trim(), amt: parseN($('#pfA').value), date: $('#pfF').value || today(), venc: $('#pfV').value, iva: $('#pfI').value };
  if (!v.prov || !v.amt) return toast('Completá proveedor y monto');
  if (id) Object.assign(payable(id), v); else { S.payables.push(Object.assign({ id: uid(), venta: null, pagos: [] }, v)); addXP(5); }
  commit(); render(); if (id) payableSheet(id); else closeSheet();
  toast(id ? 'Compra actualizada' : 'Deuda con ' + v.prov + ' registrada');
}
function delPayable(id) {
  const p = payable(id); if (!p) return;
  if (p.pagos.length) return toast('Primero deshacé los pagos');
  const linked = M.filter(m => m.payable === id);
  linked.forEach(m => { ['payable', 'prov', 'provPaid', 'payNew', 'payAmt'].forEach(k => delete m[k]); });
  S.payables = S.payables.filter(x => x.id !== id);
  commit({ add: linked }); closeSheet(); render(); toast('Compra eliminada');
}
function payProvSheet(id) {
  const p = payable(id), src = p.venta ? 'venta' : 'caja';
  openSheet(`${head('Pagar a ' + esc(p.prov), `<button class="link b" data-act="doPayProv" data-id="${id}">Guardar</button>`, `<button class="link" data-act="payable" data-id="${id}">Atrás</button>`)}
    <div class="group">${field('Monto pagado', money('ppA', payPend(p)))}${field('Fecha', `<input id="ppD" type="date" value="${today()}">`)}</div>
    <div class="gh">¿De dónde sale la plata?</div>
    <input type="hidden" id="ppS" value="${src}">
    <div class="seg">${[['venta', 'De una venta'], ['caja', 'Caja del negocio'], ['personal', 'Mi bolsillo']].map(([v, l]) => `<button class="${v === src ? 'on' : ''}" data-act="pick" data-target="ppS" data-v="${v}">${l}</button>`).join('')}</div>
    <p class="gf"><b>De una venta:</b> la plata ya la separaste al cobrar (no toca ningún fondo). <b>Caja del negocio:</b> se descuenta de la caja. <b>Mi bolsillo:</b> sale de tu plata personal.</p>
    ${acctPicker('ppCta', 'Le pagaste desde la cuenta')}${origPicker('ppOrig')}`);
}
function doPayProv(id) {
  const p = payable(id), amt = Math.min(parseN($('#ppA').value), payPend(p)); if (!amt) return toast('Ingresá un monto');
  const m = { id: uid(), ts: Date.now(), date: $('#ppD').value || today(), amt, t: 'pagoprov', payable: p.id, prov: p.prov, src: $('#ppS').value, note: p.desc || '', cuenta: pickedAcct('ppCta'), origen: pickedOrig('ppOrig') };
  applyMov(m); M.push(m); addXP(15); checkin(); haptic(12); checkAch(); commit({ add: [m] });
  toast(payPend(p) <= 0 ? 'Deuda con ' + p.prov + ' cancelada' : 'Pago registrado · quedan ' + gs(payPend(p)));
  render(); verifySheet(m.id);
}
function undoPago(pid, xid) {
  const p = payable(pid), x = p && p.pagos.find(y => y.id === xid); if (!x) return;
  if (x.mov) {
    const m = M.find(y => y.id === x.mov);
    if (m) { revertMov(m); M = M.filter(y => y.id !== m.id); commit({ del: [m.id] }); } else { p.pagos = p.pagos.filter(y => y !== x); commit(); }
  } else {
    const m = M.find(y => y.id === x.venta);
    p.pagos = p.pagos.filter(y => y !== x);
    if (m) { m.provPaid = false; commit({ add: [m] }); } else commit();
  }
  toast('Listo: la deuda con ' + p.prov + ' vuelve a estar pendiente');
  if (payable(pid)) payableSheet(pid); else closeSheet();
  render();
}
// Ventas cargadas antes de esta función: asignarles el proveedor y hacer el match
function assignProvSheet(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  const pend = pendPayables();
  openSheet(`${head('Proveedor de la venta', `<button class="link b" data-act="doAssignProv" data-id="${id}">Guardar</button>`, `<button class="link" data-act="movDetail" data-id="${id}">Atrás</button>`)}
    <p class="gf" style="margin:0 4px 12px">${esc(ventaName(m))} · costo ${gs(m.costo)}. Queda registrado como deuda con el proveedor y se hace el match con esta venta.</p>
    <input type="hidden" id="apPay" value="new">
    ${pend.length ? `<div class="gh">Elegí una deuda pendiente…</div><div class="chips">${pend.map(p => `<button class="chip" data-act="pick" data-target="apPay" data-v="${p.id}" style="--c:var(--indigo)"><span class="chip-ic">${sym('box')}</span>${esc(p.prov)} · ${gsK(payPend(p))}</button>`).join('')}<button class="chip on" data-act="pick" data-target="apPay" data-v="new" style="--c:var(--gray)"><span class="chip-ic">${sym('plus')}</span>Nueva</button></div>
      <div class="gh">…o una nueva</div>` : ''}
    <div class="group">${field('Proveedor', `<input id="apProv" list="dlProv" placeholder="Ej: Distribuidora S.A" autocomplete="off">`)}${field('Qué compraste', `<input id="apD" placeholder="Ej: Switch" value="${esc(m.note || m.cliente || '')}">`)}</div>${dlist('dlProv', knownProvs())}
    <div class="gh">¿Ya le pagaste?</div><input type="hidden" id="apPaid" value="si">
    <div class="seg">${[['si', 'Sí, ya le pagué'], ['no', 'Le pago después']].map(([v, l]) => `<button class="${v === 'si' ? 'on' : ''}" data-act="pick" data-target="apPaid" data-v="${v}">${l}</button>`).join('')}</div>
    <button class="btn p w mt2" style="--c:var(--indigo)" data-act="doAssignProv" data-id="${id}">Hacer el match</button>`);
}
function doAssignProv(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  const sel = $('#apPay').value; let p = sel !== 'new' ? payable(sel) : null, isNew = false;
  if (!p) {
    const name = $('#apProv').value.trim(); if (!name) return toast('Escribí el nombre del proveedor');
    p = { id: uid(), prov: name, desc: $('#apD').value.trim() || 'Compra', amt: m.costo, iva: m.ivaC || 'none', date: m.date, venc: '', venta: null, pagos: [] };
    S.payables.push(p); isNew = true;
  }
  Object.assign(m, { payable: p.id, prov: p.prov, payNew: isNew, provPaid: $('#apPaid').value === 'si', payAmt: isNew ? m.costo : Math.min(m.costo, payPend(p)) });
  linkPay(m); addXP(10); checkin(); commit({ add: [m] });
  toast(m.provPaid ? 'Match hecho: deuda con ' + p.prov + ' cancelada' : 'Deuda con ' + p.prov + ' pendiente, vinculada a la venta');
  payableSheet(p.id); render();
}

/* =========================================================================
   Hojas: cuentas (dónde está la plata), conciliación y cobros
   ========================================================================= */
function acctRow(a) {
  const unset = a.ini == null;
  return `<button class="cell" data-act="acct" data-id="${a.id}">${icoBox(acctIcon(a), a.color)}<div class="tx"><div class="t">${esc(a.name)}</div>
    <div class="s">${unset ? 'Tocá para cargar el saldo' : a.conc === today() ? (isCash(a) ? 'Contado hoy' : 'Conciliado hoy') : a.conc ? (isCash(a) ? 'Contado el ' : 'Conciliado el ') + dLabel(a.conc) : isCash(a) ? 'En tu billetera' : 'Sin conciliar'}</div></div>
    <div class="v">${unset ? '<span class="pill" style="--c:var(--blue)">Cargar saldo</span>' : `<span class="num">${fmt(acctBal(a))}</span>`}</div>${CHEV}</button>`;
}
function acctSection() {
  const r = receivables(), pd = provDebt(), owed = sum(r, m => m.amt);
  if (!S.accounts.length) return sh('Tus cuentas') + `<div class="group ic">${cellLink('newAcct', 'bank', 'blue', 'Agregá tus cuentas', 'Bancos y efectivo: dónde está tu plata')}</div>`;
  const set = S.accounts.filter(a => a.ini != null), tot = sum(set, acctBal);
  return sh('Tus cuentas', '<button class="link" data-act="newAcct">Agregar</button>') +
    `<div class="group ic">${S.accounts.map(acctRow).join('')}
      <div class="cell"><div class="tx"><div class="t" style="font-weight:600">Total en cuentas</div>${set.length < S.accounts.length ? `<div class="s">Falta cargar el saldo de ${S.accounts.length - set.length}</div>` : ''}</div><div class="v num" style="font-weight:700">${gs(tot)}</div></div></div>
    ${owed || pd ? `<div class="g2 mt">
      ${tile({ k: 'Te deben', icon: 'clock', color: 'orange', value: fmt(owed), foot: r.length ? r.length + (r.length === 1 ? ' venta por cobrar' : ' ventas por cobrar') : 'nada pendiente', act: 'tab', id: '' }).replace('data-act="tab" data-id=""', 'data-act="tab" data-tab="negocio"')}
      ${tile({ k: 'Debés a proveedores', icon: 'box', color: 'indigo', value: fmt(pd), foot: pd ? 'se paga con tus ventas' : 'al día', act: 'tab', id: '' }).replace('data-act="tab" data-id=""', 'data-act="tab" data-tab="negocio"')}
    </div>` : ''}
    <p class="gf">Las cuentas dicen <b>dónde está</b> tu plata. El cofre, la caja y el sobre IVA dicen <b>para qué es</b>.</p>`;
}
function acctSheet(id) {
  const a = acct(id); if (!a) return closeSheet();
  if (a.ini == null) return concSheet(id);
  // Una línea por cada entrada o salida (una venta puede tener el cobro y el pago al proveedor)
  const rows = [];
  M.forEach(m => acctFlows(m).forEach(f => { if (f[0] === id) rows.push({ m, d: f[1], ts: f[2], dt: m.t === 'venta' ? m.cobD || m.date : m.date }); }));
  rows.sort((p, q) => q.dt.localeCompare(p.dt) || q.ts - p.ts || p.d - q.d);
  const after = rows.filter(r => r.ts > (a.iniTs || 0)), before = rows.filter(r => r.ts <= (a.iniTs || 0));
  const row = r => {
    const mm = movMeta(r.m), provOut = r.m.t === 'venta' && r.d < 0;
    const title = provOut ? 'Pago a ' + (r.m.prov || 'proveedor') : r.m.t === 'venta' ? 'Cobro' + (r.m.cliente ? ' · ' + r.m.cliente : ' de venta') : mm.title;
    const sub = provOut ? 'match con la venta' + (r.m.cliente ? ' a ' + esc(r.m.cliente) : '') : r.m.t === 'venta' ? 'venta del ' + dLabel(r.m.date) : esc(r.m.note || '');
    return `<button class="cell" data-act="movDetail" data-id="${r.m.id}">${icoBox(provOut ? 'box' : mm.icon, provOut ? 'indigo' : mm.color)}<div class="tx"><div class="t">${esc(title)}</div><div class="s">${dLabel(r.dt)}${sub ? ' · ' + sub : ''}</div></div>
      <div class="v num ${r.d > 0 ? 'pos' : ''}">${r.d > 0 ? '+' : '−'}${fmt(Math.abs(r.d))}</div></button>`;
  };
  const explained = a.iniTs === 0, lf = S.loans.filter(l => l.guardado && l.guardado.cuenta === id && fondoQueda(l) > 0);
  openSheet(`${head(esc(a.name), `<button class="link" data-act="editAcct" data-id="${id}">Editar</button>`)}
    <div class="center" style="padding:4px 0 14px">${icoBox(acctIcon(a), a.color, 'xl')}${big(fmt(acctBal(a)) + '<span class="u">Gs</span>')}<small>${a.conc ? (isCash(a) ? 'contado el ' : 'conciliado con el banco el ') + dLabel(a.conc) : 'saldo según la app'}</small></div>
    <div class="btns"><button class="btn p" data-act="conc" data-id="${id}">${sym('check')}${isCash(a) ? 'Contar' : 'Conciliar'}</button><button class="btn" data-act="transf" data-id="${id}">${sym('arrows')}${isCash(a) ? 'Depositar' : 'Transferir'}</button>${isCash(a) ? '' : `<button class="btn" data-act="cajero" data-id="${id}">${sym('banknote')}Retirar</button>`}</div>
    ${acctBreakdown(a)}
    ${lf.length ? `<p class="gf">De este saldo, ${lf.map(l => '<b>' + gs(fondoQueda(l)) + '</b> es plata que queda del préstamo ' + esc(debtName(l))).join(' y ')}.</p>` : ''}
    <div class="gh">Entradas y salidas</div>
    <div class="group ic">${after.map(row).join('')}
      <div class="cell">${icoBox('calendar', 'gray')}<div class="tx"><div class="t">${explained ? 'Lo que ya tenías' : 'Saldo inicial'}</div><div class="s">${explained ? 'antes de estos movimientos' : 'Cargado el ' + dLabel(a.iniD)}</div></div><div class="v num">${fmt(a.ini)}</div></div></div>
    ${before.length ? `<div class="gh">Antes del saldo inicial (ya incluidos)</div><div class="group ic">${before.map(row).join('')}</div>
      <button class="btn w mt" style="--c:var(--indigo)" data-act="explainAcct" data-id="${id}">${sym('link')}Hacer el match: que expliquen el saldo</button>
      <p class="gf">El saldo no cambia: la app calcula cuánto tenías antes y suma estos movimientos, así ves de dónde salió cada guaraní.</p>` : ''}
    <p class="gf">Cada movimiento dice de dónde salió o a dónde entró la plata. <b>Conciliar</b> compara la app con el saldo real que te muestra el banco.</p>`);
}
// "De dónde salió esta plata": el saldo de la cuenta desarmado por tipo de movimiento
function acctBreakdown(a) {
  const cats = {}, add = (k, v) => { cats[k] = (cats[k] || 0) + v; };
  M.forEach(m => acctFlows(m).forEach(f => {
    if (f[0] !== a.id || f[2] <= (a.iniTs || 0)) return;
    const d = f[1];
    if (m.t === 'venta') add(d > 0 ? 'Cobros de ventas' : 'Pagos a proveedores', d);
    else if (m.t === 'pagoprov') add('Pagos a proveedores', d);
    else if (m.t === 'ingreso') add('Ingresos', d);
    else if (m.t === 'gasto') add('Gastos', d);
    else if (['cuota', 'ataque', 'precancel'].includes(m.t)) add('Cuotas y ataques', d);
    else if (m.t === 'pagotc') add('Pagos de tarjeta', d);
    else if (m.t === 'pagoiva') add('IVA', d);
    else if (m.t === 'transf' && m.cajero) add('Retiros de cajero', d);
    else if (m.t === 'transf') add(d > 0 ? 'Transferencias recibidas' : 'Transferencias enviadas', d);
    else add('Ajustes', d);
  }));
  const keys = Object.keys(cats); if (!keys.length) return '';
  const r = (t, v, cls = '') => `<div class="cell"><div class="tx ${cls}">${t}</div><div class="v num ${v > 0 && cls !== 'tot' ? 'pos' : ''}">${cls === 'tot' ? fmt(v) : (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v))}</div></div>`;
  return `<div class="gh">De dónde salió esta plata</div><div class="group">
    ${r(a.iniTs === 0 ? 'Lo que ya tenías' : 'Saldo inicial', a.ini || 0, 'tot')}
    ${keys.map(k => r(k, cats[k])).join('')}
    <div class="cell"><div class="tx" style="font-weight:600">Saldo</div><div class="v num" style="font-weight:700">${fmt(acctBal(a))}</div></div></div>`;
}
// Match: los movimientos que ya estaban incluidos en el saldo pasan a explicarlo (el saldo no cambia)
function explainAcct(id) {
  const a = acct(id), before = acctBefore(a); if (!before.length) return;
  const base = (a.ini || 0) - sum(before, x => x.d);
  a.iniTs = 0;
  if (base >= 0) a.ini = base;
  else {
    a.ini = 0;
    const m = { id: uid(), ts: Date.now(), date: today(), amt: -base, dir: -1, t: 'ajuste', cuenta: id, note: 'Salidas sin registrar' };
    M.push(m); commit({ add: [m] }); render(); acctSheet(id);
    return toast('Match hecho · faltan registrar ' + gs(-base) + ' de salidas');
  }
  commit(); render(); acctSheet(id); toast('Match hecho: ' + gs(base) + ' ya tenías antes de estos movimientos');
}
function concSheet(id) {
  const a = acct(id), first = a.ini == null, prev = first ? acctAll(id) : [], net = sum(prev, x => x.d), cash = isCash(a);
  openSheet(`${head(first ? 'Saldo de ' + esc(a.name) : cash ? 'Contar el efectivo' : 'Conciliar ' + esc(a.name), `<button class="link b" data-act="doConc" data-id="${id}">Guardar</button>`, first ? '<button class="link" data-act="close">Cerrar</button>' : `<button class="link" data-act="acct" data-id="${id}">Atrás</button>`)}
    ${first ? '<p class="gf" style="margin:0 4px 12px">Copiá el saldo disponible que te muestra hoy la app del banco.</p>'
      : `<div class="group"><div class="cell"><div class="tx">Saldo en la app</div><div class="v num">${gs(acctBal(a))}</div></div></div>`}
    <div class="group mt">${field(first ? 'Saldo actual' : cash ? 'Lo que tenés en la mano' : 'Saldo real en el banco', money('cnA', '', '0'))}</div>
    ${first && prev.length ? `<div class="gh">Ya registrados en esta cuenta</div>
      <div class="group">${prev.map(x => `<div class="cell"><div class="tx s2">${esc(x.m.t === 'venta' ? (x.d > 0 ? 'Cobro ' + (x.m.cliente || 'de venta') : 'Pago a ' + (x.m.prov || 'proveedor')) : movMeta(x.m).title)}</div><div class="v num ${x.d > 0 ? 'pos' : ''}">${x.d > 0 ? '+' : '−'}${fmt(Math.abs(x.d))}</div></div>`).join('')}</div>
      <input type="hidden" id="cnM" value="match">
      <div class="seg mt">${[['match', 'Que expliquen el saldo'], ['cero', 'Empezar de cero hoy']].map(([v, l]) => `<button class="${v === 'match' ? 'on' : ''}" data-act="pick" data-target="cnM" data-v="${v}">${l}</button>`).join('')}</div>
      <p class="gf" id="cnInfo" data-net="${net}">Con el match, la app calcula cuánto tenías antes de estos movimientos y te muestra de dónde salió el saldo.</p>` : ''}
    <p class="gf">${first ? 'Si está en cero, dejalo vacío.' : cash ? 'Si tenés menos que en la app, lo que falta se anota como gasto “Efectivo sin detallar”: esa plata ya se gastó. Después podés editarlo y ponerle el sobre correcto.' : 'Si no coincide, fijate primero si te falta registrar algún gasto, cobro o transferencia. Si igual hay diferencia, se registra un ajuste y la app queda igual al banco.'}</p>
    <button class="btn p w mt2" data-act="doConc" data-id="${id}">${first ? 'Guardar saldo' : cash ? 'Guardar conteo' : 'Conciliar'}</button>`);
}
// Vista previa del match al escribir el saldo
function concLive() {
  const info = $('#cnInfo'), inp = $('#cnA'); if (!info || !inp) return;
  const v = parseN(inp.value), net = +info.dataset.net || 0, base = v - net;
  info.innerHTML = !inp.value ? 'Con el match, la app calcula cuánto tenías antes de estos movimientos y te muestra de dónde salió el saldo.'
    : base >= 0 ? `Antes de estos movimientos tenías <b>${gs(base)}</b>. ${gs(base)} ${net >= 0 ? '+' : '−'} ${gs(Math.abs(net))} = ${gs(v)}.`
    : `<span class="neg">El banco tiene ${gs(-base)} menos de lo que explican estos movimientos</span>: puede faltar registrar un gasto o una transferencia. Se anota como “salidas sin registrar”.`;
}
function doConc(id) {
  const a = acct(id), v = parseN($('#cnA').value);
  if (!$('#cnA').value.trim()) return toast('Escribí el saldo que muestra tu banco (si es cero, poné 0)');
  if (a.ini == null) {
    const prev = acctAll(id), net = sum(prev, x => x.d), mode = ($('#cnM') || {}).value || 'cero';
    if (prev.length && mode === 'match') {
      const base = v - net;
      Object.assign(a, { ini: Math.max(0, base), iniTs: 0, iniD: today(), conc: today() });
      if (base < 0) { const m = { id: uid(), ts: Date.now(), date: today(), amt: -base, dir: -1, t: 'ajuste', cuenta: id, note: 'Salidas sin registrar' }; M.push(m); commit({ add: [m] }); }
      else commit();
      render(); acctSheet(id); return toast('Saldo de ' + a.name + ' cargado con el match');
    }
    Object.assign(a, { ini: v, iniTs: Date.now(), iniD: today(), conc: today() });
    commit(); render(); acctSheet(id); return toast('Saldo de ' + a.name + ' cargado');
  }
  const diff = v - acctBal(a); a.conc = today();
  if (!diff) { commit(); render(); acctSheet(id); haptic(15); return toast(a.name + (isCash(a) ? ': coincide' : ': coincide con el banco')); }
  if (isCash(a) && diff < 0) {
    const g = gastoSuelto(-diff, id, 'efectivo', 'Efectivo sin detallar', today());
    applyMov(g); M.push(g); commit({ add: [g] }); render(); movDetail(g.id); return toast(gs(-diff) + ' anotados como gasto sin detallar');
  }
  const m = { id: uid(), ts: Date.now(), date: today(), amt: Math.abs(diff), dir: diff > 0 ? 1 : -1, t: 'ajuste', cuenta: id, note: isCash(a) ? 'Conteo de efectivo' : 'Conciliación con el banco' };
  M.push(m); commit({ add: [m] }); render(); acctSheet(id);
  toast('Ajuste de ' + (diff > 0 ? '+' : '−') + gs(Math.abs(diff)) + ' en ' + a.name);
}
function acctForm(id) {
  const a = id ? acct(id) : null, kind = a ? a.kind || 'banco' : 'banco';
  const color = a ? a.color : ['green', 'orange', 'blue', 'teal', 'purple', 'pink'][S.accounts.length % 6];
  openSheet(`${head(a ? 'Editar cuenta' : 'Nueva cuenta', `<button class="link b" data-act="saveAcct" data-id="${id || ''}">Guardar</button>`, '<button class="link" data-act="close">Cancelar</button>')}
    <div class="group">${field('Nombre', `<input id="acN" list="dlBank" placeholder="Ej: Banco…" autocomplete="off" value="${esc(a ? a.name : '')}">`)}
      ${a ? '' : field('Saldo actual', money('acS', '', 'Opcional'))}
      ${a && a.ini != null ? field(a.iniTs === 0 ? 'Lo que ya tenías' : 'Saldo inicial', money('acIni', a.ini, '0')) : ''}</div>${dlist('dlBank', BANKS)}
    ${a && a.ini != null ? `<p class="gf">${a.iniTs === 0 ? 'Lo que había en la cuenta antes de todos los movimientos que registraste en ella.' : 'El saldo que cargaste el ' + dLabel(a.iniD) + '.'} Cambialo solo si estaba mal: el saldo de la app se recalcula con todos los movimientos.</p>` : ''}
    <div class="gh">Tipo</div><input type="hidden" id="acK" value="${kind}">
    <div class="seg">${[['banco', 'Banco o cooperativa'], ['efectivo', 'Efectivo'], ['billetera', 'Billetera']].map(([v, l]) => `<button class="${v === kind ? 'on' : ''}" data-act="pick" data-target="acK" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="gh">Color</div><div class="card" style="padding:14px">${colorPicker('acC', color)}</div>
    ${a ? `<button class="btn w mt2" style="--c:var(--red)" data-act="delAcct" data-id="${a.id}">Eliminar cuenta</button>` : '<p class="gf">El saldo lo copiás de la app del banco. Si lo dejás vacío, lo cargás después.</p>'}`);
}
function saveAcct(id) {
  const name = $('#acN').value.trim(); if (!name) return toast('Poné un nombre');
  const v = { name, kind: $('#acK').value, color: $('#acC').value };
  if (id) { const a = acct(id); Object.assign(a, v); if ($('#acIni') && a.ini != null) a.ini = parseN($('#acIni').value); }
  else {
    const raw = $('#acS').value.trim(), a = Object.assign({ id: uid(), ini: null, iniTs: 0, iniD: '', conc: '' }, v);
    if (raw) Object.assign(a, { ini: parseN(raw), iniTs: Date.now(), iniD: today(), conc: today() });
    S.accounts.push(a); addXP(5);
  }
  commit(); closeSheet(); render(); toast(id ? 'Cuenta actualizada' : 'Cuenta ' + name + ' agregada');
}
function delAcct(id) {
  if (M.some(m => acctFlows(m).some(f => f[0] === id))) return toast('Tiene movimientos: cambiales la cuenta antes de borrarla');
  S.accounts = S.accounts.filter(a => a.id !== id); commit(); closeSheet(); render(); toast('Cuenta eliminada');
}
function transfSheet(from) {
  const others = S.accounts.filter(a => a.id !== from); if (!others.length) return toast('Agregá otra cuenta para transferir');
  openSheet(`${head('Transferir', `<button class="link b" data-act="doTransf" data-id="${from}">Guardar</button>`, `<button class="link" data-act="acct" data-id="${from}">Atrás</button>`)}
    <div class="group"><div class="cell"><div class="tx s2">Desde</div><div class="v">${esc(acct(from).name)}</div></div>${field('Monto', money('tfA'))}${field('Comisión del banco', money('tfF', '', 'Si cobró'))}${field('Fecha', `<input id="tfD" type="date" value="${today()}">`)}</div>
    <div class="gh">Hacia</div><input type="hidden" id="tfT" value="${others[0].id}">
    <div class="chips">${others.map((a, i) => `<button class="chip ${i ? '' : 'on'}" data-act="pick" data-target="tfT" data-v="${a.id}" style="--c:var(--${a.color})"><span class="chip-ic">${sym(acctIcon(a))}</span>${esc(a.name)}</button>`).join('')}</div>
    <button class="btn p w mt2" data-act="doTransf" data-id="${from}">Transferir</button>`);
}
function doTransf(from) {
  const amt = parseN($('#tfA').value), to = $('#tfT').value; if (!amt || !to) return toast('Ingresá el monto');
  const fee = parseN(($('#tfF') || {}).value);
  const m = { id: uid(), ts: Date.now(), date: $('#tfD').value || today(), amt, t: 'transf', from, to, fee };
  M.push(m); checkin(); commit({ add: [m] }); render(); verifySheet(m.id);
}
/* ---------- Match y verificación después de cada pago: "todo correcto" o qué revisar ---------- */
function verifyChecks(m) {
  const out = [], ok = (t, s = '') => out.push({ ok: true, t, s }), warn = (t, s = '', act = '', id = '') => out.push({ ok: false, t, s, act, id });
  const f = m.fijo && fijo(m.fijo);
  if (f) {
    const k = m.ciclo || cycleOf(m.date), pays = M.filter(x => x.fijo === f.id && (x.ciclo || cycleOf(x.date)) === k);
    if (pays.length > 1) warn(`${f.name}: hay ${pays.length} pagos en el mismo ciclo`, 'Si pagaste una sola vez, abrí el otro y borralo.', 'movDetail', pays.find(x => x.id !== m.id).id);
    else ok(`${f.name}: pagado una sola vez en este ciclo`, `Cubre lo que vence el ${dLabel(dueInCycle(k, f.dia))} (ciclo del cobro del ${dLabel(cycleStart(k))})`);
    if (m.amt !== f.amt) warn(`Pagaste ${gs(m.amt)} y el gasto fijo dice ${gs(f.amt)}`, 'Si cambió el monto, tocá acá y actualizá el gasto fijo.', 'editFijo', f.id);
    if (m.t === 'gasto' && f.cat) {
      // Otro gasto suelto en el mismo sobre y de monto parecido: puede ser el mismo pago cargado dos veces
      const loose = M.filter(x => x.id !== m.id && x.t === 'gasto' && !x.fijo && x.cat === f.cat && mCycle(x) === k && Math.abs(x.amt - f.amt) <= f.amt * 0.25);
      if (loose.length) warn(`Hay otro gasto en ${(S.budget.find(b => b.id === f.cat) || {}).name || 'el mismo sobre'}: ${gs(loose[0].amt)} el ${dLabel(loose[0].date)}`, '¿Es el mismo pago cargado dos veces?', 'movDetail', loose[0].id);
    }
  }
  if (m.t === 'cuota') { const l = loan(m.loan); if (l) ok(`Cuota ${m.n} de ${debtName(l)}: pagada`, `Quedan ${l.cuotas.filter(c => !c.paid).length} cuotas · saldo ${gs(loanSaldo(l))}`); }
  if (m.t === 'pagotc') { const c = card(m.card); if (c) ok(`${c.name}: debés ${gs(c.saldo)}`, c.extracto > 0 ? `Del extracto faltan ${gs(c.extracto)}: pagalo antes del ${dLabel(c.vence)}` : 'Extracto pagado completo: sin intereses'); }
  if (m.t === 'pagoprov') { const p = payable(m.payable); if (p) ok(`${p.prov}: ${payPend(p) > 0 ? 'quedan ' + gs(payPend(p)) : 'deuda cancelada (match)'}`); }
  if (m.t === 'aporte' && goal(m.goal)) ok(`${goal(m.goal).name}: ${gs(goal(m.goal).saved)} acumulados`);
  if (m.t === 'transf' && m.cajero) ok('No es un gasto: la plata cambió de lugar', 'Cuando la uses, anotá el gasto y elegí Efectivo');
  else if (m.t === 'transf') ok(`${acctName(m.from)} → ${acctName(m.to)}: ${gs(m.amt)}`, m.fee ? 'Más ' + gs(m.fee) + ' de comisión del banco' : 'Sin comisión');
  const key = x => x.cat || x.loan || x.card || x.payable || x.goal || x.to || '';
  const twin = M.find(x => x.id !== m.id && x.t === m.t && x.amt === m.amt && Math.abs(daysBetween(x.date, m.date)) <= 2 && key(x) === key(m) && !(m.t === 'cuota' && x.n !== m.n));
  if (twin) warn(`Hay otro movimiento igual el ${dLabel(twin.date)}`, `${movMeta(twin).title} · ${gs(twin.amt)}. ¿Lo cargaste dos veces?`, 'movDetail', twin.id);
  const flows = acctFlows(m).filter(x => x[0] && acct(x[0]));
  flows.forEach(x => { const a = acct(x[0]); out.push({ ok: true, acct: a.id, t: `${x[1] < 0 ? 'Salió de' : 'Entró en'} ${a.name}: ${gs(Math.abs(x[1]))}`, s: `En la app ${a.name} queda en ${gs(acctBal(a))}. ${isCash(a) ? '¿Es lo que tenés en la billetera?' : '¿Tu banco dice lo mismo?'}` }); });
  if (!flows.length && S.accounts.length && ['gasto', 'cuota', 'ataque', 'precancel', 'pagotc', 'pagoiva', 'pagoprov', 'aporte', 'ingreso'].includes(m.t) && m.medio !== 'tc')
    warn('No tiene cuenta', 'Elegí de qué cuenta salió para que los saldos cuadren.', 'movAcct', m.id);
  return out;
}
let VRET = null;
function verifySheet(id) {
  const m = M.find(x => x.id === id); if (!m) return closeSheet();
  VRET = RETURN_TO;
  const cs = verifyChecks(m), bad = cs.filter(c => !c.ok), accs = cs.filter(c => c.acct);
  openSheet(`${head(bad.length ? 'Revisá esto' : 'Todo correcto')}
    <div class="center" style="padding:4px 0 12px">${icoBox(bad.length ? 'bolt' : 'check', bad.length ? 'orange' : 'green', 'xl')}<div class="mt" style="font-size:17px;font-weight:600">${esc(movMeta(m).title)}</div>${big(fmt(m.amt) + '<span class="u">Gs</span>')}<small>${dLabel(m.date)}</small></div>
    <div class="group ic">${cs.map(c => { const tag = c.act ? 'button' : 'div';
      return `<${tag} class="cell vchk"${c.act ? ` data-act="${c.act}" data-id="${c.id}"` : ''}>${icoBox(c.ok ? 'check' : 'bolt', c.ok ? 'green' : 'orange')}<div class="tx"><div class="t">${esc(c.t)}</div>${c.s ? `<div class="s">${esc(c.s)}</div>` : ''}</div>${c.act ? CHEV : ''}</${tag}>`; }).join('')}</div>
    ${accs.length ? `<div class="btns mt2"><button class="btn p" style="--c:var(--green)" data-act="verifyOk" data-accts="${accs.map(c => c.acct).join(',')}">${sym('check')}Sí, coincide</button><button class="btn" data-act="conc" data-id="${accs[0].acct}">No, conciliar</button></div>` : ''}
    <button class="btn w mt" data-act="verifyDone">${accs.length ? 'Después lo reviso' : 'Listo'}</button>`);
}
function verifyDone() { const r = VRET; VRET = null; if (r === 'cobro') cobroSheet(); else closeSheet(); }
// Unir un gasto suelto a su gasto fijo (ej.: un alquiler cargado a mano)
const fijoFor = m => m.t === 'gasto' && m.ambito !== 'negocio' && !m.fijo ? S.fijos.find(f => f.amb === 'personal' && f.cat === m.cat) : null;
function linkFijo(id) {
  const m = M.find(x => x.id === id), f = m && fijoFor(m); if (!f) return;
  m.fijo = f.id; m.ciclo = cycleOf(m.date); commit({ add: [m] }); render(); verifySheet(id);
}
// Editar un movimiento: monto, fecha, nota y sobre. Los que mueven cronogramas (cuotas, ataques, ventas) solo fecha y nota.
const AMT_EDIT = ['gasto', 'ingreso', 'aporte', 'retiro', 'transf', 'pagoprov', 'pagoiva', 'ajuste', 'mover'];
function editMovSheet(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  const canAmt = AMT_EDIT.includes(m.t), cats = S.budget.filter(b => b.id !== 'cuotas'), pers = m.t === 'gasto' && m.ambito !== 'negocio';
  const conCuenta = S.accounts.length && ['ingreso', 'cuota', 'ataque', 'precancel', 'pagotc', 'pagoiva', 'pagoprov', 'aporte'].includes(m.t);
  const opts = cur => S.accounts.map(a => `<option value="${a.id}" ${a.id === cur ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  openSheet(`${head('Editar movimiento', `<button class="link b" data-act="saveMovEdit" data-id="${id}">Guardar</button>`, `<button class="link" data-act="movDetail" data-id="${id}">Atrás</button>`)}
    <p class="gf" style="margin:0 4px 10px">${esc(movMeta(m).title)}</p>
    <div class="group">
      ${canAmt ? field('Monto', money('emA', m.amt)) : ''}
      ${m.t === 'transf' ? field('Comisión del banco', money('emF', m.fee || '', '0')) : ''}
      ${field('Fecha', `<input id="emD" type="date" value="${esc(m.date)}">`)}
      ${pers ? field('Sobre', `<select id="emC">${cats.map(b => `<option value="${b.id}" ${b.id === m.cat ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>`) : ''}
      ${pers && subsOf(m.cat).length ? field('Sector', `<select id="emS"><option value="">Otro</option>${subsOf(m.cat).map(s => `<option ${s === m.sub ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>`) : ''}
      ${m.t === 'transf' && S.accounts.length ? field('Desde', `<select id="emFrom">${opts(m.from)}</select>`) + field('Hacia', `<select id="emTo">${opts(m.to)}</select>`) : ''}
      ${field('Detalle', `<input id="emN" placeholder="Opcional" value="${esc(m.note || '')}">`)}
    </div>
    ${m.t === 'gasto' ? `<div class="gh">¿Con qué pagaste?</div><input type="hidden" id="emSrc" value="${esc(srcOf(m))}">${srcChips(srcOf(m), 'data-act="pick" data-target="emSrc"')}
      <p class="gf">Si lo cargaste en otra cuenta, o en la tarjeta de crédito en vez de la cuenta, elegí la correcta: los saldos se corrigen solos.</p>` : ''}
    ${conCuenta ? acctPicker('emAcc', m.t === 'ingreso' ? 'Entró en' : 'Pagado desde', m.cuenta || '') : ''}
    ${canAmt ? '' : '<p class="gf">El monto de este movimiento no se edita porque mueve un cronograma o una venta: si está mal, borralo y cargalo de nuevo.</p>'}
    <button class="btn p w mt2" data-act="saveMovEdit" data-id="${id}">Guardar cambios</button>`);
}
function saveMovEdit(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  const canAmt = AMT_EDIT.includes(m.t), val = i => { const e = $('#' + i); return e ? e.value : null; };
  if (m.t === 'transf' && val('emFrom') && val('emFrom') === val('emTo')) return toast('Elegí dos cuentas distintas');
  if (canAmt) {
    const amt = parseN($('#emA').value); if (!amt) return toast('Ingresá el monto');
    if (m.t === 'ingreso' && sum(Object.values(m.split || {})) > amt) return toast('Ya repartiste más que ese monto: borrá el ingreso y cargalo de nuevo');
    revertMov(m);
    m.amt = amt;
    if (m.t === 'transf') { m.fee = parseN(val('emF') || ''); if (val('emFrom')) { m.from = val('emFrom'); m.to = val('emTo'); } }
    if (m.t === 'gasto') {
      m.ivaAmt = ivaOf(amt, m.iva);
      // Cambio de origen: de una cuenta a otra, o entre la cuenta y la tarjeta de crédito
      const src = val('emSrc');
      if (src != null && src !== srcOf(m)) {
        setSrc(m, src);
        if (m.medio === 'tc') { delete m.cuenta; delete m.origen; } else { delete m.card; if (!m.cuenta) delete m.cuenta; }
      }
    }
    if (m.t === 'pagoiva') m.fromRes = Math.max(0, Math.min(S.funds.iva, amt));
    if ($('#emC')) m.cat = $('#emC').value;
    if (m.t === 'gasto') { const s = val('emS'); if (s && subsOf(m.cat).includes(s)) m.sub = s; else if (s === '' || !subsOf(m.cat).includes(m.sub)) delete m.sub; }
    applyMov(m);
  }
  if ($('#emAcc')) { const v = val('emAcc'); if (v) m.cuenta = v; else delete m.cuenta; }
  m.date = $('#emD').value || m.date; m.note = $('#emN').value.trim();
  if (m.t === 'venta' && m.cobD && m.cobD < m.date) m.cobD = m.date;
  SIM = null; checkAch(); commit({ add: [m] }); render(); verifySheet(id); toast('Movimiento actualizado');
}

// Cambiar la cuenta de un movimiento ya cargado
function movAcctSheet(id, f = 'cuenta') {
  const m = M.find(x => x.id === id); if (!m) return;
  const label = f === 'cuentaProv' ? 'Le pagaste al proveedor desde' : m.t === 'venta' ? 'Cobrado en' : m.t === 'ingreso' ? 'Entró en' : 'Pagado desde';
  openSheet(`${head('Cuenta', `<button class="link b" data-act="saveMovAcct" data-id="${id}" data-f="${f}">Guardar</button>`, `<button class="link" data-act="movDetail" data-id="${id}">Atrás</button>`)}
    <p class="gf" style="margin:0 4px 4px">${esc(movMeta(m).title)} · ${gs(f === 'cuentaProv' ? m.payAmt || m.costo : m.amt)}</p>
    ${acctPicker('maC', label, f === 'cuentaProv' ? m.cuentaProv || m.cuenta || '' : m[f] || '')}
    <button class="btn p w mt2" data-act="saveMovAcct" data-id="${id}" data-f="${f}">Guardar</button>`);
}
function saveMovAcct(id, f) {
  const m = M.find(x => x.id === id); if (!m) return;
  const v = pickedAcct('maC');
  if (f === 'cuentaProv' && v === m.cuenta) delete m.cuentaProv; else m[f] = v;
  commit({ add: [m] }); render(); movDetail(id); toast(v ? 'Cuenta: ' + acctName(v) : 'Sin cuenta');
}
// Ventas: "ya me pagaron"
function cobrarSheet(id) {
  const m = M.find(x => x.id === id); if (!m) return;
  const p = m.payable && payable(m.payable), owesProv = p && payPend(p) > 0;
  openSheet(`${head('Ya me pagaron', `<button class="link b" data-act="doCobrar" data-id="${id}">Guardar</button>`, `<button class="link" data-act="movDetail" data-id="${id}">Atrás</button>`)}
    <div class="center" style="padding:4px 0 14px">${icoBox('bag', 'green', 'xl')}<div style="font-weight:600;margin-top:10px">${esc(m.cliente || 'Venta')}</div>${big(fmt(m.amt) + '<span class="u">Gs</span>')}<small>vendido el ${dLabel(m.date)}</small></div>
    <div class="group">${field('Fecha de cobro', `<input id="cbD" type="date" value="${today()}">`)}</div>
    ${acctPicker('cbCta', 'Cobrado en')}
    ${owesProv ? `<div class="gh">¿Le pagás a ${esc(p.prov)} con esta plata?</div><input type="hidden" id="cbProv" value="si">
      <div class="seg">${[['si', 'Sí, ya le pagué'], ['no', 'Después']].map(([v, l]) => `<button class="${v === 'si' ? 'on' : ''}" data-act="pick" data-target="cbProv" data-v="${v}">${l}</button>`).join('')}</div>
      <p class="gf">Se cancela la deuda de ${gs(Math.min(m.costo || 0, payPend(p)))} con ${esc(p.prov)} (match), pagada desde la misma cuenta.</p>` : ''}
    <div class="note mt">Al cobrar se reparte: ${gs(m.toCofre)} al cofre, ${gs((m.toEmp || 0) + (m.costoRet || 0))} a la caja${m.ivaRes ? ' y ' + gs(m.ivaRes) + ' al sobre IVA' : ''}.</div>
    <button class="btn p w mt2" style="--c:var(--green)" data-act="doCobrar" data-id="${id}">Marcar cobrada</button>`);
}
function doCobrar(id) {
  const m = M.find(x => x.id === id); if (!m || m.cobrada !== false) return;
  const cta = pickedAcct('cbCta'), d = ($('#cbD') || {}).value || today();
  Object.assign(m, { cobrada: true, cobD: d, cobTs: Date.now() });
  if (cta) m.cuenta = cta; else delete m.cuenta;
  ventaFunds(m, 1);
  const p = m.payable && payable(m.payable);
  if (p && $('#cbProv') && $('#cbProv').value === 'si' && payPend(p) > 0) { m.provPaid = true; m.payAmt = Math.min(m.costo || 0, payPend(p)); linkPay(m); }
  SIM = null; addXP(20); checkin(); haptic(15); confetti(); checkAch(); commit({ add: [m] }); render(); movDetail(id);
  toast('Cobrado' + (cta ? ' en ' + acctName(cta) : '') + ' · +' + gsK(m.toCofre) + ' al cofre');
}
function undoCobro(id) {
  const m = M.find(x => x.id === id); if (!m || m.cobrada === false) return;
  ventaFunds(m, -1);
  const p = m.payable && payable(m.payable);
  if (p && m.provPaid) { p.pagos = p.pagos.filter(x => x.venta !== m.id); m.provPaid = false; }
  m.cobrada = false; ['cobD', 'cobTs', 'cuenta', 'cuentaProv'].forEach(k => delete m[k]);
  SIM = null; commit({ add: [m] }); render(); movDetail(id); toast('La venta volvió a "Te deben"');
}
function cobrosSection() {
  const r = receivables(); if (!r.length) return '';
  return sh('Te deben', `<small>${gs(sum(r, m => m.amt))}</small>`) +
    `<div class="group ic">${r.map(m => { const dd = daysBetween(m.date, today());
      return `<button class="cell" data-act="cobrar" data-id="${m.id}">${icoBox('clock', dd > 30 ? 'red' : 'orange')}<div class="tx"><div class="t">${esc(m.cliente || 'Venta')}</div><div class="s">Vendido el ${dLabel(m.date)}${dd > 0 ? ' · hace ' + dd + (dd === 1 ? ' día' : ' días') : ' · hoy'}</div></div>
        <div class="v"><span class="num">${gsK(m.amt)}</span><small>cobrar</small></div>${CHEV}</button>`; }).join('')}</div>
    <p class="gf">Tocá una venta cuando te paguen: elegís en qué cuenta entró y se reparte la ganancia.</p>`;
}

/* =========================================================================
   Hojas: sobres, metas, IVA, fondos
   ========================================================================= */
function budgetSheet(id) {
  const b = id ? S.budget.find(x => x.id === id) : null, k = curCycle();
  const avg = b ? sum([1, 2, 3], i => monthSpent(b.id, addMonth(k, -i))) / 3 : 0;
  const custom = !b || b.id.startsWith('c_');
  const color = b ? b.color : 'blue';
  const fs = b ? fijosOf(b.id) : [], auto = b && b.fijo && fs.length > 0; // sobre fijo: su monto es la suma de sus gastos fijos
  const movs = b && !b.auto ? M.filter(m => m.t === 'gasto' && m.ambito !== 'negocio' && m.cat === b.id && mCycle(m) === k).sort(byDateDesc).slice(0, 8) : [];
  openSheet(`${head(b ? esc(b.name) : 'Nuevo sobre', b && b.auto ? '' : `<button class="link b" data-act="saveBudget" data-id="${id || ''}">Guardar</button>`)}
    ${b ? `<div class="center" style="padding:4px 0 14px">${icoBox(b.sym, b.color, 'xl')}${big(fmt(monthSpent(b.id, k)) + '<span class="u">Gs</span>')}<small>gastado de ${gs(budAmt(b))} · ciclo ${cycleLabel(k)}</small></div>
      ${bar(budAmt(b) ? monthSpent(b.id, k) / budAmt(b) * 100 : 0, 'lg', `var(--${b.color})`)}` : ''}
    ${b && b.why ? `<div class="card mt"><div class="why">${esc(b.why)}</div></div>` : ''}
    ${fs.length ? `<div class="gh">Gastos fijos de este sobre</div><div class="group ic">${fs.map(fijoRow).join('')}</div>
      <p class="gf">${auto ? 'El monto de este sobre es la suma de sus gastos fijos: para cambiarlo, editá cada uno.' : 'Estos gastos fijos salen de este sobre.'}</p>` : ''}
    ${b && b.auto ? '<p class="gf mt">Este monto sale de tus préstamos y se ajusta en Ingresos y ajustes del plan.</p>' : `
    <div class="group mt">
      ${custom ? field('Nombre', `<input id="bN" placeholder="Ej: Mascotas" value="${esc(b ? b.name : '')}">`) : ''}
      ${auto ? `<div class="cell"><div class="tx s2">Monto por ciclo</div><div class="v num">${gs(b.amt)}</div></div>` : field('Monto por ciclo', money('bAmt', b ? b.amt : ''))}
    </div>
    ${b && !auto ? `<p class="gf">Promedio de los últimos 3 ciclos: <b>${gs(avg)}</b>.</p>` : ''}
    ${b && b.fijo ? '' : `<div class="group mt">${field('Sectores', `<input id="bSubs" placeholder="Ej: Desayuno, Almuerzo, Cena" value="${esc((b && b.subs || []).join(', '))}">`)}</div><p class="gf">Opcional, separados por coma. Al anotar un gasto de este sobre elegís el sector, y acá ves en cuál se va la plata.</p>`}
    ${b ? subBreak(b, k) : ''}
    ${movs.length ? `<div class="gh">Gastos de este ciclo</div><div class="group ic">${movs.map(movRow).join('')}</div>` : ''}
    ${custom ? `<div class="gh">Tipo</div><input type="hidden" id="bT" value="${b ? b.tipo : 'nec'}"><div class="seg">${[['nec', 'Necesidad'], ['deseo', 'Gusto']].map(([v, l]) => `<button class="${(b ? b.tipo : 'nec') === v ? 'on' : ''}" data-act="pick" data-target="bT" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="gh">Ícono</div><div class="card" style="padding:14px">${symPicker('bS', b ? b.sym : 'tag', color)}</div>
      <div class="gh">Color</div><div class="card" style="padding:14px">${colorPicker('bC', color)}</div>` : ''}
    ${b && custom ? `<button class="btn w mt2" style="--c:var(--red)" data-act="delBudget" data-id="${b.id}">Eliminar sobre</button>` : ''}`}`);
}
const subsIn = () => { const e = $('#bSubs'); return e ? uniq(e.value.split(',').map(x => x.trim().slice(0, 24))).slice(0, 8) : null; };
function saveBudget(id) {
  const inp = $('#bAmt'), amt = inp ? parseN(inp.value) : 0;
  if (id) {
    const b = S.budget.find(x => x.id === id), ss = subsIn(); if (inp) b.amt = amt; if (ss) b.subs = ss;
    if ($('#bN')) Object.assign(b, { name: $('#bN').value.trim() || b.name, tipo: $('#bT').value, sym: $('#bS').value, color: $('#bC').value });
  } else {
    const name = $('#bN').value.trim(); if (!name) return toast('Poné un nombre');
    S.budget.push({ id: 'c_' + uid(), name, amt, tipo: $('#bT').value, sym: $('#bS').value, color: $('#bC').value, why: '', subs: subsIn() || [] });
  }
  commit(); closeSheet(); render(); toast('Sobre guardado');
}
function delBudget(id) {
  if (S.fijos.some(f => f.cat === id) || M.some(m => m.t === 'gasto' && m.cat === id)) return toast('Este sobre tiene gastos anotados: dejalo en 0 en vez de borrarlo');
  S.budget = S.budget.filter(b => b.id !== id); commit(); closeSheet(); render();
}
function goalSheet(id) {
  const g = goal(id), locked = goalLocked(g), pc = g.target ? g.saved / g.target * 100 : 0;
  let info = '';
  if (g.kind === 'inversion') {
    const col = goal('colchon');
    info = `<div class="note mt">${locked ? `<b>Se desbloquea con el colchón completo</b> (${gs(col.saved)} de ${gs(col.target)}). ` : ''}Antes de invertir: colchón completo, nada de deudas nuevas y solo plata que no vas a necesitar en los próximos meses.</div>`;
  }
  if (g.id === 'colchon') {
    const ess = esencialesMes();
    if (ess) info = `<div class="note mt">Tus gastos esenciales: <b>${gs(ess)}</b> por mes. Mientras atacás deudas, apuntá a 1 mes (${gs(redondeo(ess))}); cuando seas libre, a 3–6 meses (${gs(redondeo(ess * 3))} a ${gs(redondeo(ess * 6))}).</div>`;
  }
  if (g.kind === 'viaje') {
    const tp = travelPlan().find(x => x.g.id === id);
    info = `<div class="note mt">${locked ? `<b>Se desbloquea cuando seas libre</b> (estimado ${ymLabel(projection())}). ` : ''}Con el 30% de lo que hoy va a deudas (${gs(debtBudget() * 0.3)}/mes), esta meta se completa en ~<b>${tp && tp.n != null ? tp.n + (tp.n === 1 ? ' mes' : ' meses') : '—'}</b>${tp && tp.done ? ' → ' + ymLabel(tp.done) : ''}. El monto es un estimado (pasajes + 4–5 noches + gastos): cotizá y ajustalo.</div>`;
  }
  let lista = '';
  if (g.id === 'aguinaldo2' && S.settings.ahorro13) {
    const ms = a13Months(), k0 = curCycle();
    info = `<div class="note mt">Lo juntás <b>${a13Rango()}</b>: ${ms.length} ${ms.length === 1 ? 'aporte' : 'aportes'}, ${gs(a13Total())} en total.${a13Desde() > k0 ? ` Empezás con lo que cobres el <b>${dLabel(cycleStart(ms[0]))}</b>; hasta entonces no apartás nada.` : ''}</div>`;
    lista = `<div class="gh">Mes a mes</div><div class="group">${ms.map(k => {
      const x = a13Cycle(k), put = x.split + x.aporte, plan = x.cobrado ? x.toca : save13For(k), ok = put > 0 && put >= plan - 1;
      const s = ok ? 'Apartado' : put ? 'Apartaste ' + gs(put) + ' · faltan ' + gs(plan - put) : x.cobrado ? 'Falta apartar' : k < k0 ? 'Sin aporte' : 'El ' + (+cycleStart(k).slice(8)) + ' de ' + MESES[+k.slice(5) - 1] + (extraFor(k) ? '' : ' · sin horas extra');
      return `<div class="cell"><div class="tx"><div class="t">${cap(MESES_L[+k.slice(5) - 1])}</div><div class="s ${x.cobrado && !ok ? 'neg' : ''}">${s}</div></div><div class="v num ${ok ? 'pos' : ''}">${gs(ok ? put : plan)}</div></div>`;
    }).join('')}</div><p class="gf">Es 1/12 de lo que cobrás cada mes. Si un mes cobrás más o menos, el aporte cambia solo.</p>
    <div class="caps"><button class="btn soft" data-act="yearPlan">Ver el plan del año</button></div>`;
  }
  openSheet(`${head(esc(g.name))}
    <div class="center" style="padding:4px 0 12px">${icoBox(locked ? 'lock' : g.sym, locked ? 'gray' : g.color, 'xl')}${big(fmt(g.saved) + '<span class="u">Gs</span>')}<small>${g.target ? 'de ' + gs(g.target) + ' · ' + pc.toFixed(0) + '%' : 'sin meta todavía'}</small></div>
    ${bar(pc, 'lg', `var(--${g.color})`)}
    ${g.why ? `<div class="card mt"><div class="why">${esc(g.why)}</div></div>` : ''}
    ${info}
    ${locked ? '' : `<div class="group mt2">${field('Monto', money('gAmt'))}</div>
    <div class="btns mt"><button class="btn p" data-act="goalMove" data-id="${id}" data-dir="in">Aportar</button><button class="btn" data-act="goalMove" data-id="${id}" data-dir="out">Retirar</button></div>`}
    ${lista}
    <div class="gh">Objetivo</div>
    <div class="group">${field('Meta', money('gTarget', g.target))}</div>
    <button class="btn w mt" data-act="saveGoal" data-id="${id}">Guardar meta</button>`);
}
function goalMove(id, dir) {
  const amt = parseN($('#gAmt').value); if (!amt) return toast('Ingresá un monto');
  if (dir !== 'in' && amt > goal(id).saved) return toast('Ahí solo hay ' + gs(goal(id).saved));
  const m = { id: uid(), ts: Date.now(), date: today(), amt, t: dir === 'in' ? 'aporte' : 'retiro', goal: id };
  applyMov(m); M.push(m); if (dir === 'in') addXP(5); checkin(); checkAch(); commit({ add: [m] }); closeSheet(); render();
  toast(dir === 'in' ? '+' + gs(amt) + ' a ' + goal(id).name : 'Retiraste ' + gs(amt));
}
function saveGoalTarget(id) { const v = parseN($('#gTarget').value); if (!v) return; goal(id).target = v; commit(); closeSheet(); render(); toast('Meta actualizada'); }
function ivaSheet() {
  const k = ym(today()), prev = addMonth(k, -1), dp = ivaDue(prev), dc = ivaDue(k), per = dp > 0 ? prev : k;
  openSheet(`${head('Pago de IVA', '<button class="link b" data-act="doPayIva">Guardar</button>')}
    <div class="group">
      <div class="cell">${icoBox('receipt', 'gray')}<div class="tx">En el sobre IVA</div><div class="v num">${gs(S.funds.iva)}</div></div>
      <div class="cell"><div class="tx">Pendiente ${ymLabel(prev)}</div><div class="v num">${gs(dp)}</div></div>
      <div class="cell"><div class="tx">Acumulado ${ymLabel(k)}</div><div class="v num">${gs(dc)}</div></div>
    </div>
    <div class="gh">Período que pagás</div>
    <input type="hidden" id="ivP" value="${per}">
    <div class="seg">${[[prev, cap(MESES_L[+prev.slice(5) - 1])], [k, cap(MESES_L[+k.slice(5) - 1])]].map(([v, l]) => `<button class="${v === per ? 'on' : ''}" data-act="pick" data-target="ivP" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="group mt">${field('Monto pagado', money('ivA', per === prev ? dp : dc))}</div>
    ${acctPicker('ivCta')}${origPicker('ivOrig')}
    <p class="gf">Sale del sobre IVA. Si el sobre no alcanza, la diferencia sale de tu bolsillo.</p>`);
}
function doPayIva() {
  const amt = parseN($('#ivA').value); if (!amt) return toast('Ingresá un monto');
  const m = { id: uid(), ts: Date.now(), date: today(), amt, t: 'pagoiva', periodo: $('#ivP').value, fromRes: Math.max(0, Math.min(S.funds.iva, amt)), cuenta: pickedAcct('ivCta'), origen: pickedOrig('ivOrig') };
  applyMov(m); M.push(m); addXP(25); checkin(); checkAch(); commit({ add: [m] }); render(); verifySheet(m.id); toast('IVA registrado');
}
function fundOpts() {
  return [['cofre', 'Cofre de ataque'], ['iva', 'Sobre IVA']].concat(S.goals.filter(g => !goalLocked(g)).map(g => [g.id, g.name]));
}
function moveSheet(from = 'cofre', to = 'colchon') {
  const k = ym(today()), sug = from === 'iva' ? Math.max(0, S.funds.iva - ivaDue(addMonth(k, -1)) - ivaDue(k)) : 0;
  const sel = (id, cur) => `<select id="${id}">${fundOpts().map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  openSheet(`${head('Mover entre fondos', '<button class="link b" data-act="doMove">Mover</button>')}
    <div class="group">${field('Desde', sel('mvF', from))}${field('Hacia', sel('mvT', to))}${field('Monto', money('mvA', sug))}</div>
    ${from === 'iva' ? `<p class="gf">Sugerido: lo que sobra en el sobre IVA después de cubrir lo pendiente (${gs(ivaDue(addMonth(k, -1)) + ivaDue(k))}).</p>` : ''}`);
}
function doMove() {
  const from = $('#mvF').value, to = $('#mvT').value, amt = parseN($('#mvA').value);
  if (!amt || from === to) return toast('Elegí fondos distintos y un monto');
  const hay = from === 'cofre' || from === 'iva' ? S.funds[from] : (goal(from) || {}).saved || 0;
  if (amt > hay) return toast('En ' + fundName(from) + ' solo hay ' + gs(hay));
  const m = { id: uid(), ts: Date.now(), date: today(), amt, t: 'mover', from, to };
  applyMov(m); M.push(m); checkin(); checkAch(); commit({ add: [m] }); closeSheet(); render(); toast('Movido ' + gs(amt));
}

/* =========================================================================
   Hojas: ajustes, cuenta, reglas, prompt
   ========================================================================= */
function settingsSheet() {
  const st = S.settings, theme = lsGet('libre-theme') || 'auto';
  const sw = (id, on) => `<input type="checkbox" class="sw" id="${id}" ${on ? 'checked' : ''}>`;
  openSheet(`${head('Ajustes del plan', '<button class="link b" data-act="saveSettings">Listo</button>', '<button class="link" data-act="close">Cancelar</button>')}
    <div class="gh">Ingresos mensuales netos</div>
    <div class="group">${field('Sueldo base', money('stBase', st.base))}${field('Horas extra (prom.)', money('stExtra', st.extra))}</div>
    <div class="gh">Deudas</div>
    <div class="group">${field('Cuotas fijas del plan', money('stCuotas', S.baseCuotas))}${field('Ataque extra / mes', money('stAtq', st.ataqueMensual))}</div>
    <p class="gf">Monto fijo para deudas = cuotas + ataque. Cuando cae un préstamo, su cuota se suma al ataque (no se baja este número).</p>
    <div class="gh">Cobro del sueldo</div>
    <div class="group">${field('Día de cobro', `<input id="stDia" inputmode="numeric" placeholder="1" value="${st.diaCobro || ''}">`)}</div>
    <p class="gf">Tus sobres, gastos fijos y pagos se miden por ciclo: desde ese día hasta el día anterior del mes siguiente. Vacío = mes calendario.</p>
    <div class="gh">Golpe anual (aguinaldo)</div>
    <div class="group">${field('Monto para atacar', money('stLump', st.lump))}${field('Mes', `<input id="stLumpMes" type="month" value="${esc(st.lumpMes)}">`)}
      ${field('Va a', `<select id="stLumpT"><option value="">El plan decide</option>${activeLoans().map(l => `<option value="${l.id}" ${st.lumpTarget === l.id ? 'selected' : ''}>Precancelar ${esc(debtName(l))}</option>`).join('')}</select>`)}
      <label class="cell"><div class="tx">Ya lo recibí</div>${sw('stLumpOk', st.lumpRecibido)}</label></div>
    <div class="gh">Negocio</div>
    <div class="group">${field('Meta de facturación', money('stMeta', st.metaFacturacion))}${field('% de ganancia al cofre', `<input id="stPct" inputmode="numeric" value="${st.pctVenta}">`)}
      <label class="cell"><div class="tx">Reservar IVA de cada venta</div>${sw('stIva', st.ivaAuto)}</label></div>
    <div class="gh">Metas</div>
    <div class="group"><label class="cell"><div class="tx"><div class="t">Ahorrar viajes antes de ser libre</div><div class="s">No recomendado: le quita munición a la deuda</div></div>${sw('stViajes', st.viajesAntes)}</label></div>
    <div class="gh">Perfil</div>
    <div class="group">${field('Nombre', `<input id="stName" placeholder="Para tu avatar" value="${esc(S.profile.nombre)}">`)}
      <div class="cell"><textarea id="stCtx" placeholder="Contexto para el prompt de Claude: profesión, situación laboral, objetivos…">${esc(S.profile.contexto)}</textarea></div></div>
    <div class="gh">Apariencia</div>
    <div class="seg">${segBtns('theme', 'theme', [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']], theme)}</div>`);
}
function saveSettings() {
  const st = S.settings, n = id => parseN($('#' + id).value), dc0 = dcDay();
  a13Sync(() => { st.base = n('stBase'); st.extra = n('stExtra'); }); S.baseCuotas = n('stCuotas'); st.ataqueMensual = n('stAtq');
  st.lump = n('stLump'); st.lumpMes = $('#stLumpMes').value; st.lumpRecibido = $('#stLumpOk').checked;
  st.lumpTarget = $('#stLumpT').value; st.diaCobro = clamp(n('stDia'), 0, 31);
  st.metaFacturacion = n('stMeta'); st.pctVenta = clamp(n('stPct'), 0, 100); st.ivaAuto = $('#stIva').checked; st.viajesAntes = $('#stViajes').checked;
  S.profile.nombre = $('#stName').value.trim(); S.profile.contexto = $('#stCtx').value.trim();
  const moved = [];
  if (dcDay() !== dc0) {
    const due0 = (k, dia) => dueDate((dia || 1) >= dc0 ? k : addMonth(k, 1), dia); // vencimiento según el día de cobro anterior
    M.forEach(m => { if (!m.ciclo) return; const f = m.fijo && fijo(m.fijo), nk = cycleOf(f ? due0(m.ciclo, f.dia) : m.date); if (nk !== m.ciclo) { m.ciclo = nk; moved.push(m); } });
  }
  SIM = null; rePlan(); commit({ abs: true, add: moved }); closeSheet(); render(); toast('Plan recalculado: libre en ' + ymLabel(projection()));
}
function setTheme(v) {
  lsSet('libre-theme', v);
  if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v;
  $$('#sheet [data-act=theme]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
function accountSheet() {
  const cloud = BK && BK.kind === 'cloud', local = cloud ? Store.readLocalData() : null;
  openSheet(`${head('Cuenta y datos')}
    <div class="group ic">
      <div class="cell">${icoBox(cloud ? 'cloud' : 'phone', cloud ? 'blue' : 'gray')}<div class="tx"><div class="t">${cloud ? esc(USER.email) : 'Solo este dispositivo'}</div><div class="s"><span class="sync syncdot ${cloud ? 'ok' : 'local'}"></span>${cloud ? 'Sincronizado en la nube' : 'Sin cuenta: los datos viven en este navegador'}</div></div></div>
    </div>
    ${cloud ? `<div class="group mt">
      <button class="cell" data-act="resetPass"><div class="tx" style="color:var(--accent-t)">Cambiar contraseña</div></button>
      <button class="cell" data-act="logout"><div class="tx" style="color:var(--red)">Cerrar sesión</div></button></div>`
    : `<div class="group mt"><button class="cell" data-act="goCloud"><div class="tx" style="color:var(--accent-t)">${Store.cloudConfigured() ? 'Iniciar sesión o crear cuenta' : 'Configurar la nube (ver README)'}</div></button></div>
       <p class="gf">Con una cuenta, tus datos quedan en la nube y los ves desde el celular y la compu.</p>`}
    <div class="gh">Seguridad en este dispositivo</div>
    <div class="group" id="lockGroup"><div class="cell"><div class="tx s2">Buscando Face ID o huella…</div></div></div>
    <p class="gf">Con el bloqueo activo, la app pide Face ID o huella al abrirse y al volver después de un minuto. Funciona también sin internet.</p>
    <div class="gh">Copias de seguridad</div>
    <div class="group">
      <button class="cell" data-act="export"><div class="tx" style="color:var(--accent-t)">Descargar copia (.json)</div></button>
      <label class="cell"><div class="tx" style="color:var(--accent-t)">Importar copia (.json)</div><input type="file" accept=".json,application/json" class="hide" data-change="importFile"></label>
      ${local ? '<button class="cell" data-act="uploadLocal"><div class="tx" style="color:var(--accent-t)">Subir datos de este dispositivo a la nube</div></button>' : ''}
    </div>
    <p class="gf">Importar reemplaza todo lo actual. Acepta copias de esta versión y de la anterior (libre-de-deudas.html).</p>
    <div class="group mt2"><button class="cell" data-act="resetAll"><div class="tx" style="color:var(--red)">Borrar todo y empezar de cero</div></button></div>`);
  lockAvailable().then(ok => {
    const g = $('#lockGroup'); if (!g) return;
    g.innerHTML = ok
      ? `<label class="cell">${icoBox('faceid', 'green')}<div class="tx"><div class="t">Bloqueo con Face ID / huella</div><div class="s">Solo en este dispositivo</div></div><input type="checkbox" class="sw" data-change="lockToggle" ${lsGet(LOCK_KEY) ? 'checked' : ''}></label>`
      : `<div class="cell">${icoBox('faceid', 'gray')}<div class="tx"><div class="t">Face ID / huella no disponible</div><div class="s">Abrí la app en Safari del iPhone (o agregala a inicio) para activarlo</div></div></div>`;
  });
}
function rulesSheet() {
  openSheet(`${head('Las 7 reglas del juego')}<div class="group steps">${REGLAS.map(([t, p]) => `<div class="step"><span class="nb"></span><div><b>${t}</b><p>${p}</p></div></div>`).join('')}</div>`);
}
function promptText() {
  const st = S.settings, k = ym(today()), sm = monthSummary(k), iva = ivaMonth(k), ventas = inMonth(k, ['venta']);
  const cats = S.budget.map(b => `- ${b.name}: presupuesto ${fmt(budAmt(b))} | gastado en este ciclo ${fmt(monthSpent(b.id))}`).join('\n');
  const loans = S.loans.map(l => `- ${debtName(l)}: saldo ${fmt(loanSaldo(l))} | cuota ${fmt(l.cuota)} | cuotas restantes ${l.cuotas.filter(c => !c.paid).length} | termina ${lastDate(l) || 'pagado'} | TAE ${l.tae || 'sin dato'}`).join('\n') || '- (sin préstamos)';
  const provs = provGroups().filter(g => g.pend > 0).map(g => `- ${g.prov}: ${fmt(g.pend)} a pagar (${g.ps.filter(p => payPend(p) > 0).map(p => p.desc || 'compra').join(', ')})`).join('\n') || '- (al día)';
  const cards = S.cards.map(c => `- ${entOf(c) ? entOf(c) + ' · ' : ''}${c.name}: saldo ${fmt(c.saldo)} | línea ${fmt(c.linea)} | extracto ${fmt(c.extracto)} vence ${c.vence || '—'} | TAN ${c.tan || '—'}%`).join('\n') || '- (sin tarjetas)';
  const goals = S.goals.map(g => `- ${g.name}: ${fmt(g.saved)} de ${fmt(g.target)}`).join('\n');
  return `Actuá como mi asesor financiero personal: prudente, orientado a riesgo, directo y sin relleno. No inventes tasas ni datos: si falta algo, pedímelo.

CONTEXTO
- Vivo en Paraguay (Gs).${S.profile.contexto ? ' ' + S.profile.contexto.replace(/\.$/, '') + '.' : ''} Ingreso neto: sueldo base ${fmt(st.base)} + horas extra ~${fmt(st.extra)} (variable).
- Estrategia: vivir con el sueldo base; horas extra, ganancia de ventas y sobrantes van a un "cofre de ataque" que paga por adelantado UNA deuda a la vez (primero la tarjeta, después el préstamo de mayor TAE; sin TAE, el que más cuota libera por guaraní). Cuota que termina se suma al ataque del siguiente (bola de nieve). Tarjeta: siempre pago total.
- Monto mensual fijo para deudas: ${fmt(debtBudget())}.
- Negocio de compraventa: el proveedor me da la mercadería a crédito y le pago cuando cobro. En cada venta resto el costo y el IVA neto (débito de la venta − crédito de la compra); de la ganancia, ${st.pctVenta}% va al cofre.
- Prioridades: 1) matar la deuda, 2) emprender y facturar (meta ${fmt(st.metaFacturacion)}/mes), 3) después, viajes (${S.goals.filter(g => g.kind === 'viaje').map(g => g.name).join(', ')}).

DATOS AL ${today()}
Deuda total: ${fmt(totalDebt())} (inicio ${fmt(S.initialTotal)}, ${pc1(pctFree())}% eliminado)
Tarjetas:
${cards}
Préstamos:
${loans}
Proveedores (compras a crédito, se pagan con las ventas; no es deuda con interés):
${provs}
Cuentas (dónde está la plata): ${S.accounts.map(a => a.name + ' ' + (a.ini == null ? 'sin saldo cargado' : fmt(acctBal(a)))).join(' | ') || 'sin cuentas cargadas'}
Ventas por cobrar (te deben): ${fmt(sum(receivables(), m => m.amt))}
Gastos hormiga del ciclo (compras de hasta ${fmt(hormigaMax())}): ${fmt(hormigaStats().tot)} en ${hormigaStats().n} compras
Gastos fijos: ${S.fijos.map(f => f.name + ' ' + fmt(f.amt) + ' (día ' + f.dia + ', ' + (AMB_L[f.amb] || 'Personal') + ')').join(' | ') || 'sin cargar'}
Préstamos nuevos: ${S.settings.sinPrestamosDesde ? 'ninguno desde ' + S.settings.sinPrestamosDesde + ' (compromiso: invertir solo de lo que gano)' : 'sin compromiso tomado'}
Cofre: ${fmt(S.funds.cofre)} | Sobre IVA: ${fmt(S.funds.iva)}
Metas:
${goals}
Sobres del ciclo de cobro (${cycleLabel(curCycle())}):
${cats}
Mes: ingresos ${fmt(sm.ingresos)} | egresos ${fmt(sm.egresos)} | compras con tarjeta ${fmt(sm.tc)}
Negocio: ${ventas.length} ventas por ${fmt(sum(ventas, m => m.amt))} | costo ${fmt(sum(ventas, m => m.costo || 0))} | ganancia real ${fmt(sum(ventas, ganancia))} | IVA débito ${fmt(iva.deb)} | IVA crédito ${fmt(iva.cred)}
Proyección libre de deudas (incluye tarjeta): ${ymLabel(projection())} (solo pagando cuotas: ${ymLabel(noPlanEnd())})

QUÉ NECESITO
1. Diagnóstico del mes en 3 líneas: qué hice bien, dónde me desvié (sobres excedidos y por cuánto).
2. Cuánto puedo atacar este mes, a qué deuda y por qué. Si conviene precancelar, decilo con números.
3. Fecha de libertad recalculada y qué la adelantaría 1 mes.
4. Negocio: margen real, una acción concreta para facturar más el mes que viene y cómo manejar el IVA.
5. Riesgos o alertas (liquidez, dependencia de horas extra, uso de tarjeta).
Formato: diagnóstico, solución, riesgos, siguiente paso. Tablas si ayudan.`;
}
function promptSheet() {
  openSheet(`${head('Revisión con Claude')}
    <p class="gf" style="margin:0 4px 12px">Copiá esto y pegáselo a Claude a fin de mes. Ya incluye tus datos actualizados.</p>
    <button class="btn p w" data-act="copyPrompt">Copiar prompt con mis datos</button>
    <div class="pre mt">${esc(promptText())}</div>`);
}
function copyPrompt() {
  const txt = promptText();
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Prompt copiado'); } catch (e) { toast('No se pudo copiar'); } ta.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast('Prompt copiado'), fallback); else fallback();
}
function exportData() {
  const blob = new Blob([JSON.stringify({ app: 'libre', v: 2, exported: new Date().toISOString(), state: S, movs: M }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'libre-copia-' + today() + '.json';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
let IMPORT = null; // copia leída, a la espera de tu confirmación
function importSheet() {
  const r = IMPORT; if (!r) return;
  openSheet(`${head('Importar copia', '', '<button class="link" data-act="account">Atrás</button>')}
    <div class="note">Esto <b>reemplaza todo</b> lo que tenés ahora (${M.length} movimientos, ${S.loans.length} préstamos) por lo que trae el archivo (${r.movs.length} movimientos, ${r.state.loans.length} préstamos). No se puede deshacer.</div>
    <button class="btn w mt2" data-act="export">Descargar primero una copia de lo actual</button>
    <button class="btn p w mt" style="--c:var(--red)" data-act="importGo">Reemplazar todo</button>`);
}
function readFile(inp, cb) {
  const f = inp.files && inp.files[0]; if (!f) return;
  if (f.size > 8e6) { inp.value = ''; return toast('El archivo es demasiado grande para ser una copia de Libre'); }
  const r = new FileReader();
  r.onload = () => { try { cb(importAny(JSON.parse(r.result))); } catch (e) { console.error(e); toast('Archivo inválido'); } inp.value = ''; };
  r.readAsText(f);
}

/* =========================================================================
   Acceso, bienvenida y arranque
   ========================================================================= */
const AUTH_MSG = {
  'auth/invalid-credential': 'Email o contraseña incorrectos.', 'auth/wrong-password': 'Email o contraseña incorrectos.', 'auth/user-not-found': 'Email o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ese email ya tiene cuenta: iniciá sesión.', 'auth/weak-password': 'La contraseña es muy débil.',
  'auth/invalid-email': 'El email no es válido.', 'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos.',
  'auth/network-request-failed': 'Sin conexión. Revisá tu internet.', 'auth/operation-not-allowed': 'Activá Email/Contraseña en Firebase (README paso 2).',
  'auth/admin-restricted-operation': 'El registro de cuentas nuevas está desactivado.'
};
/* ---------- Bloqueo con Face ID / huella (WebAuthn del dispositivo) ----------
   La llave queda en el chip seguro del celular; la app solo guarda su id en este navegador. */
const LOCK_KEY = 'libre-lock';
const SIN_RED_SALIR = 'Sin internet: cerrá sesión cuando vuelva la conexión, así no se pierde nada sin subir';
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
async function lockAvailable() {
  try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
}
async function enableLock() {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: rnd(32), rp: { name: 'Libre', id: location.hostname }, user: { id: rnd(16), name: 'Libre', displayName: 'Libre' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
    timeout: 60000, attestation: 'none' } });
  lsSet(LOCK_KEY, b64(cred.rawId));
}
let LOCKED = false, HIDDEN_AT = 0;
function showLock() {
  if (!lsGet(LOCK_KEY) || LOCKED) return;
  LOCKED = true;
  let el = $('#lock'); if (!el) { el = document.createElement('div'); el.id = 'lock'; document.body.appendChild(el); }
  el.innerHTML = `<div class="lock-in"><img class="appicon" src="assets/icon.svg" alt=""><h1>Libre</h1><p class="tag">Bloqueada para que nadie vea tus finanzas</p>
    <button class="btn p w" data-act="unlock">${sym('faceid')}Desbloquear</button>
    <div class="err" id="lockErr"></div>
    <button class="link mt2" style="font-size:15px" data-act="lockLogout">Entrar con mi contraseña</button></div>`;
  el.classList.add('on'); document.body.classList.add('locked');
  setTimeout(tryUnlock, 350);
}
function hideLock() { LOCKED = false; const el = $('#lock'); if (el) el.classList.remove('on'); document.body.classList.remove('locked'); }
let UNLOCKING = false;
async function tryUnlock() {
  const id = lsGet(LOCK_KEY); if (!id) return hideLock();
  if (UNLOCKING) return; UNLOCKING = true;
  try {
    await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: unb64(id), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
    hideLock(); haptic(10);
  } catch (e) {
    const er = $('#lockErr'); if (er) er.textContent = e.name === 'NotAllowedError' ? 'Tocá “Desbloquear” para usar Face ID o tu huella.' : 'No se pudo: ' + (e.message || e.name);
  }
  UNLOCKING = false;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) HIDDEN_AT = Date.now();
  else if (HIDDEN_AT && Date.now() - HIDDEN_AT > 60000 && APP_ON) showLock();
});

/* ---------- Sin internet: la app sigue funcionando y sube los cambios al volver ---------- */
function netBadge() {
  let el = $('#net'); if (!el) { el = document.createElement('div'); el.id = 'net'; document.body.appendChild(el); }
  const off = !navigator.onLine;
  el.innerHTML = `${sym('wifi')}Sin internet · tus cambios se guardan y se suben al volver`;
  el.classList.toggle('on', off);
}
window.addEventListener('online', () => { netBadge(); if (APP_ON) toast('Volvió internet: sincronizando'); });
window.addEventListener('offline', () => netBadge());

function showSplash() { $('#app').innerHTML = '<div class="splash"><div class="spin"></div></div>'; }
function authShell(inner) {
  hideLock(); // sin sesión no hay datos que proteger
  APP_ON = false; document.body.classList.add('auth'); document.body.classList.remove('app'); $('#dock').classList.add('hide'); closeSheet();
  $('#app').innerHTML = `<div class="auth-wrap"><img class="appicon" src="assets/icon.svg" alt="">${inner}</div>`;
}
function showLogin(msg = '') {
  const cloud = Store.cloudConfigured();
  authShell(`<h1>Libre</h1><p class="tag">Matá la deuda. Construí tu negocio.<br>Desbloqueá tus viajes.</p>
    ${cloud ? `<form id="loginForm">
      <div class="group">
        ${field('Email', '<input id="lEmail" type="email" autocomplete="username" placeholder="tu@email.com" inputmode="email" autocapitalize="off">')}
        ${field('Contraseña', '<input id="lPass" type="password" autocomplete="current-password" placeholder="Requerida">')}
      </div>
      <button class="btn p w mt2" data-act="login">Iniciar sesión</button>
      <div class="center mt"><button class="link" style="font-size:15px" data-act="forgot">¿Olvidaste tu contraseña?</button></div></form>`
    : `<div class="note"><b>La nube todavía no está configurada.</b> Seguí el paso 2 del README (Firebase, 5 minutos). Mientras tanto podés usar la app en este dispositivo.</div>`}
    <div class="err" id="lErr">${esc(msg)}</div>
    <div class="center" style="margin-top:14px"><button class="link" style="font-size:15px" data-act="useLocal">Usar sin cuenta en este dispositivo</button></div>`);
}
async function doAuth(kind) {
  const email = $('#lEmail').value.trim(), pass = $('#lPass').value, err = $('#lErr');
  err.style.color = '';
  if (!email) { err.textContent = 'Escribí tu email.'; return; }
  if (kind !== 'forgot' && !pass) { err.textContent = 'Escribí tu contraseña.'; return; }
  err.textContent = '';
  $$('.auth-wrap .btn').forEach(b => { b.disabled = true; });
  try {
    if (kind === 'login') await Store.login(email, pass);
    else { await Store.resetPass(email); err.style.color = 'var(--green)'; err.textContent = 'Te enviamos un email para restablecer la contraseña.'; }
    lsDel('libre-mode');
  } catch (e) { err.textContent = AUTH_MSG[e.code] || ('No se pudo: ' + (e.code || e.message)); }
  $$('.auth-wrap .btn').forEach(b => { b.disabled = false; });
}
const LEGACY_KEY = 'foxtic-libre-v1';
function showOnboarding() {
  const cloud = BK && BK.kind === 'cloud', local = cloud ? Store.readLocalData() : null;
  let legacy = null; try { legacy = JSON.parse(lsGet(LEGACY_KEY)); } catch (e) {}
  authShell(`<h1>Bienvenido</h1>
    <p class="tag">${cloud ? 'Tu cuenta está lista. Tus datos viajan cifrados y solo tu usuario puede leerlos.' : 'Tus datos se guardan solo en este dispositivo.'}</p>
    <div class="group ic">
      ${local ? cellLink('obLocal', 'phone', 'green', 'Subir los datos de este dispositivo', 'Lo que cargaste sin cuenta') : ''}
      ${legacy ? cellLink('obLegacy', 'book', 'orange', 'Traer datos de la versión anterior', 'Encontrados en este navegador') : ''}
      <label class="cell">${icoBox('download', 'blue')}<div class="tx"><div class="t">Importar archivo de datos</div><div class="s">Por ejemplo mis-datos-iniciales.json</div></div>${CHEV}<input type="file" accept=".json,application/json" class="hide" data-change="obImport"></label>
      ${cellLink('obBlank', 'sparkles', 'purple', 'Empezar de cero', 'Cargás ingresos y deudas a mano')}
    </div>
    ${cloud ? '<div class="center mt2"><button class="link" style="font-size:15px" data-act="logout">Cerrar sesión</button></div>' : ''}`);
}
function stopData() { if (STOP) STOP(); STOP = null; BK = null; S = null; M = []; PREV = null; SYNCED = false; firstData = true; LAST = ''; USER = null; }
function startLocal() { stopData(); showSplash(); BK = Store.localBackend(); STOP = BK.start(onData); }
async function startCloud(user) {
  stopData(); USER = user; showSplash();
  try {
    BK = await Store.cloudBackend(user, fold);
    STOP = BK.start(onData, err => { console.error(err); setSync('error'); toast('Error de la nube: ' + (err.code || err.message)); },
      () => toast('Otro dispositivo tiene una versión vieja de Libre: cerrala ahí del todo y volvé a abrirla'));
  } catch (e) { console.error(e); showLogin('No se pudo conectar con la nube.'); }
}
async function boot() {
  netBadge();
  showLock();
  if (lsGet('libre-mode') === 'local') return startLocal();
  if (!Store.cloudConfigured()) return showLogin();
  showSplash();
  try { await Store.watchAuth(user => { if (user) startCloud(user); else { stopData(); showLogin(); } }); }
  catch (e) { console.error(e); showLogin('No se pudo cargar la nube. Revisá tu internet o usá el modo local.'); }
}

/* =========================================================================
   Eventos
   ========================================================================= */
const ACT = {
  tab: d => go(d.tab), close: () => closeSheet(), add: d => openAdd(d.t), cajero: d => openAdd('cajero', { cuenta: d.id }),
  amtPick: d => { const a = $('#fAmt'); a.value = fmt(+d.v); a.dispatchEvent(new Event('input', { bubbles: true })); },
  reg: d => {
    const { k, v } = d;
    // Al elegir un gasto fijo, si todavía no escribiste el monto se completa con el suyo
    const prefill = id => { const f = fijo(id), a = $('#fAmt'); if (f && a && !parseN(a.value)) a.value = fmt(f.amt); };
    REG.dupOk = false;
    if (k === 'cat') { REG.cat = v; REG.fijo = defFijo(v); REG.sub = guessSub(v); prefill(REG.fijo); }
    else if (k === 'fijo') { REG.fijo = v; prefill(v); }
    else if (k === 'amb') { REG.amb = v; REG.medio = v === 'negocio' ? 'caja' : 'debito'; REG.iva = v === 'negocio' ? '10' : 'none'; }
    else if (k === 'pay') { REG.pay = v; const p = payable(v); if (p) { const ci = $('#fCosto'); if (ci) ci.value = fmt(payPend(p)); REG.ivaC = p.iva || 'none'; } }
    else REG[k] = v;
    if (k === 'tipo' || k === 't') REG.touched = false;
    rerenderAdd();
  },
  pick: (d, el) => {
    $$('[data-act=pick]', el.parentElement).forEach(c => c.classList.toggle('on', c === el)); $('#' + d.target).value = d.v;
    if (d.target === 'ivP' && $('#ivA')) $('#ivA').value = fmt(ivaDue(d.v));
    if (d.target === 'bC') $$('#sheet .symbtn').forEach(b => b.style.setProperty('--c', `var(--${d.v})`));
  },
  saveAdd: () => saveAdd(), cero: () => diaCero(),
  movDetail: d => movDetail(d.id), delMov: (d, el) => armed(el) && delMov(d.id),
  mk: d => { const n = addMonth(MK, +d.d); if (n > ym(today())) return; MK = n; render(); },
  mf: d => { MF = d.v; render(); },
  payCuota: d => payCuotaSheet(d.id), doPayCuota: d => doPayCuota(d.id),
  attack: d => attackSheet(d.id), doAttack: d => doAttack(d.id),
  precancel: d => precancelSheet(d.id), doPrecancel: d => doPrecancel(d.id),
  loanDetail: d => loanDetail(d.id), editLoan: d => loanForm(d.id), saveLoan: d => saveLoan(d.id), delLoan: (d, el) => armed(el) && delLoan(d.id),
  editCuota: d => cuotaSheet(d.id, +d.n), saveCuota: d => saveCuota(d.id, +d.n),
  addDebt: () => addDebtChooser(), newLoan: () => loanForm(), newCard: () => cardForm(),
  payCard: d => payCardSheet(d.id), doPayCard: d => doPayCard(d.id),
  concCard: d => concCardSheet(d.id), doConcCard: d => doConcCard(d.id),
  addTc: d => { REG.amb = 'personal'; REG.medio = 'tc'; REG.card = d.id; openAdd('gasto'); },
  regSrc: d => { setSrc(REG, d.v); REG.dupOk = false; rerenderAdd(); },
  yearPlan: d => yearSheet(d.y), monthPlan: d => monthPlanSheet(d.k), saveMonthPlan: d => saveMonthPlan(d.k),
  editCard: d => cardForm(d.id), saveCard: d => saveCard(d.id), delCard: (d, el) => armed(el) && delCard(d.id),
  budget: d => budgetSheet(d.id), newBudget: () => budgetSheet(), saveBudget: d => saveBudget(d.id), delBudget: (d, el) => armed(el) && delBudget(d.id),
  goal: d => goalSheet(d.id), goalMove: d => goalMove(d.id, d.dir), saveGoal: d => saveGoalTarget(d.id),
  payIva: () => ivaSheet(), doPayIva: () => doPayIva(),
  entFill: () => entFillSheet(), saveEntFill: () => saveEntFill(), entSheet: d => entSheet(d.ent || ''), renameEnt: d => renameEnt(d.ent),
  provSheet: d => provSheet(d.prov), payable: d => payableSheet(d.id),
  newPayable: d => payableForm(null, d.prov || ''), editPayable: d => payableForm(d.id), savePayable: d => savePayable(d.id),
  delPayable: (d, el) => armed(el) && delPayable(d.id),
  payProv: d => payProvSheet(d.id), doPayProv: d => doPayProv(d.id),
  undoPago: (d, el) => armed(el) && undoPago(d.id, d.pid),
  sellPayable: d => openAdd('venta', { pay: d.id }),
  assignProv: d => assignProvSheet(d.id), doAssignProv: d => doAssignProv(d.id),
  acct: d => acctSheet(d.id), newAcct: () => acctForm(), editAcct: d => acctForm(d.id), saveAcct: d => saveAcct(d.id),
  delAcct: (d, el) => armed(el) && delAcct(d.id), conc: d => concSheet(d.id), doConc: d => doConc(d.id),
  transf: d => transfSheet(d.id), doTransf: d => doTransf(d.id),
  movAcct: d => movAcctSheet(d.id, d.f), saveMovAcct: d => saveMovAcct(d.id, d.f),
  cobrar: d => cobrarSheet(d.id), doCobrar: d => doCobrar(d.id), undoCobro: (d, el) => armed(el) && undoCobro(d.id),
  explainAcct: (d, el) => armed(el) && explainAcct(d.id),
  fondo: d => fondoSheet(d.id), saveFondo: d => saveFondo(d.id), delFondo: (d, el) => armed(el) && delFondo(d.id),
  movOrig: d => movOrigSheet(d.id), saveMovOrig: d => saveMovOrig(d.id),
  fijo: d => fijoSheet(d.id), newFijo: () => fijoForm(), editFijo: d => fijoForm(d.id), fijoSug: d => fijoForm(null, +d.i),
  saveFijo: d => saveFijo(d.id), delFijo: (d, el) => armed(el) && delFijo(d.id),
  fijoPay: d => fijoPaySheet(d.id), doFijoPay: d => doFijoPay(d.id),
  cobro: d => cobroSheet(d.k === 'next' ? addMonth(curCycle(), 1) : curCycle()),
  sobres: () => sobresSheet(), guide: () => guideSheet(), stepsSheet: () => stepsSheet(), ahorroSheet: () => ahorroSheet(), planComSheet: () => planComSheet(),
  barInfo: d => toast(d.t),
  verify: d => verifySheet(d.id), verifyDone: () => verifyDone(),
  verifyOk: d => { const ids = (d.accts || '').split(',').filter(Boolean); ids.forEach(i => { const a = acct(i); if (a) a.conc = today(); }); commit(); render(); haptic(15); toast('Todo correcto: ' + ids.map(acctName).join(' y ') + ' cuadra con tu banco'); verifyDone(); },
  linkFijo: d => linkFijo(d.id), editMov: d => editMovSheet(d.id), saveMovEdit: d => saveMovEdit(d.id),
  hormigas: () => hormigaSheet(),
  saveHormiga: () => { S.settings.hormiga = parseN($('#hmMax').value) || 50000; commit(); render(); hormigaSheet(); toast('Hormiga: compras de hasta ' + gs(S.settings.hormiga)); },
  commitNoLoans: () => { S.settings.sinPrestamosDesde = today(); addXP(50); confetti(); commit(); render(); toast('Compromiso tomado: cero préstamos nuevos. Desde hoy se invierte de lo que ganás.'); },
  cobroPay: d => {
    const sobre = id => { const b = S.budget.find(x => x.id === id); fijoForm(null, id === 'alquiler' ? 0 : undefined, { amt: b.amt, cat: b.id, name: id === 'alquiler' ? 'Alquiler' : b.name }); };
    const f = { fijoPay: fijoPaySheet, payCuota: payCuotaSheet, payCard: payCardSheet, payable: payableSheet, sobre }[d.k]; if (!f) return;
    f(d.id, d.ck || undefined);
    RETURN_TO = d.ret === '0' ? null : 'cobro'; // desde Hoy vuelve a Hoy; desde el plan vuelve al plan
  },
  unlock: () => tryUnlock(), lockLogout: async () => { if (BK && BK.kind === 'cloud') { if (!navigator.onLine) return toast(SIN_RED_SALIR); hideLock(); await Store.logout(); } else hideLock(); },
  moveFund: d => moveSheet(d.from, d.to), doMove: () => doMove(),
  settings: () => settingsSheet(), saveSettings: () => saveSettings(), theme: d => setTheme(d.v),
  account: () => accountSheet(), rules: () => rulesSheet(), prompt: () => promptSheet(), copyPrompt: () => copyPrompt(),
  export: () => exportData(),
  dchMode: d => { lsSet('libre-dch', d.v); render(); },
  rePlan: () => { S.settings.plan0 = makePlan0(); commit(); render(); toast('Proyección actualizada: terminás en ' + ymLabel(projection())); },
  metaSheet: () => metaSheet(), saveMeta: d => saveMeta(d.k),
  next: () => nextSheet(), fondos: () => fondosSheet(), saveFondos: () => saveFondos(),
  importGo: (d, el) => { if (!armed(el) || !IMPORT) return; const r = IMPORT; IMPORT = null; replaceAll(r.state, r.movs); closeSheet(); render(true); toast('Copia importada'); },
  uploadLocal: (d, el) => { if (!armed(el)) return; const l = Store.readLocalData(); if (l) { replaceAll(l.state, l.movs); closeSheet(); render(); toast('Datos subidos a la nube'); } },
  resetAll: (d, el) => { if (!armed(el)) return; replaceAll(blankState(), []); closeSheet(); render(true); toast('Todo borrado'); },
  achInfo: d => { const a = ACH.find(x => x[0] === d.id); toast(a[2] + ': ' + a[3] + (S.ach[a[0]] ? ' · logrado el ' + dLabel(S.ach[a[0]]) : ' · bloqueado')); },
  login: () => doAuth('login'), forgot: () => doAuth('forgot'),
  useLocal: () => { lsSet('libre-mode', 'local'); startLocal(); },
  goCloud: () => { lsDel('libre-mode'); location.reload(); },
  logout: async () => { if (BK && BK.kind === 'cloud') { if (!navigator.onLine) return toast(SIN_RED_SALIR); closeSheet(); showSplash(); await Store.logout(); } },
  resetPass: async () => { try { await Store.resetPass(USER.email); toast('Te enviamos un email para cambiar la contraseña'); } catch (e) { toast('No se pudo enviar el email'); } },
  obBlank: () => { replaceAll(blankState(), []); showApp(); },
  obLocal: () => { const l = Store.readLocalData(); if (l) { replaceAll(l.state, l.movs); showApp(); toast('Datos subidos'); } },
  obLegacy: () => { try { const r = fromV1(JSON.parse(lsGet(LEGACY_KEY))); replaceAll(r.state, r.movs); showApp(); toast('Datos de la versión anterior importados'); } catch (e) { toast('No se pudieron leer los datos anteriores'); } }
};
const CHG = {
  ahorro13Desde: el => { S.settings.ahorro13Desde = el.value; const g = goal('aguinaldo2'); if (g) g.target = a13Total(); SIM = null; rePlan(); commit(); render(); yearSheet(); toast('Segundo aguinaldo: ' + a13Rango()); },
  ahorro13: el => {
    const st = S.settings, k = curCycle(); st.ahorro13 = el.checked;
    // A fin de año se arranca en enero; en otro momento, con el ciclo en curso
    if (el.checked && (!st.ahorro13Desde || st.ahorro13Desde < k)) st.ahorro13Desde = k.slice(5) >= '11' ? (+k.slice(0, 4) + 1) + '-01' : k;
    if (el.checked && !goal('aguinaldo2')) S.goals.push(AGUI2_GOAL());
    if (el.checked) goal('aguinaldo2').target = a13Total();
    SIM = null; rePlan(); commit(); render(); yearSheet(); toast(el.checked ? 'Segundo aguinaldo: ' + a13Rango() : 'Segundo aguinaldo desactivado');
  },
  cobroLive: () => cobroLive(),
  lockToggle: async el => {
    if (el.checked) { try { await enableLock(); toast('Listo: la app pide Face ID / huella al abrirse'); } catch (e) { el.checked = false; toast('No se pudo activar: ' + (e.name === 'NotAllowedError' ? 'cancelado' : e.message || e.name)); } }
    else { lsDel(LOCK_KEY); toast('Bloqueo desactivado en este dispositivo'); }
  },
  task: el => { S.tasks[el.dataset.id] = el.checked; addXP(el.checked ? 25 : -25); checkAch(); commit(); render(); },
  importFile: el => readFile(el, r => { IMPORT = r; importSheet(); }),
  obImport: el => readFile(el, r => { replaceAll(r.state, r.movs); showApp(); toast('Datos importados · ¡a jugar!'); confetti(); })
};
document.addEventListener('click', e => {
  const tb = e.target.closest('#tabbar [data-tab]'); if (tb) { go(tb.dataset.tab); haptic(); return; }
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act], ret = RETURN_TO; if (!fn) return;
  fn(el.dataset, el, e);
  // Después de pagar algo desde el plan de cobro, volver al plan
  if (ret === 'cobro' && ['doFijoPay', 'doPayCuota', 'doPayCard', 'doPayProv', 'saveFijo'].includes(el.dataset.act)) setTimeout(() => { if (!sheetOpen()) cobroSheet(); }, 450);
});
document.addEventListener('submit', e => e.preventDefault()); // ningún formulario se envía: todo se maneja acá
document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && CHG[el.dataset.change]) CHG[el.dataset.change](el, e); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches && t.matches('input[data-money]')) { const n = parseN(t.value); t.value = n ? fmt(n) : /^\s*0+\s*$/.test(t.value) ? '0' : ''; }
  if (t.closest && t.closest('#sheet') && $('#fAmt')) addLive(e);
  if (t.id === 'cnA') concLive();
  if (t.id === 'ccA') concCardLive();
  if (t.id === 'cpA') cobroLive();
  if (t.id && t.id.indexOf('fd') === 0) fondosLive();
});
// Gráfico de la deuda: cruz + tooltip con mouse, dedo o teclado
document.addEventListener('pointermove', dchartPointer, { passive: true });
document.addEventListener('pointerdown', dchartPointer, { passive: true });
document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('.dchart') && DCH) dchartShow(DCH.today); });
document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('.dchart')) dchartHide(); });
let RSZ = 0, RW = window.innerWidth;
window.addEventListener('resize', () => {
  clearTimeout(RSZ);
  RSZ = setTimeout(() => { if (window.innerWidth === RW) return; RW = window.innerWidth; if (APP_ON && TAB === 'batalla' && !sheetOpen()) render(); }, 250);
});
document.addEventListener('keydown', e => {
  if (DCH && e.target.closest && e.target.closest('.dchart') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault(); dchartShow(clamp((DCH.i < 0 ? DCH.today : DCH.i) + (e.key === 'ArrowRight' ? 1 : -1), 0, DCH.pts.length - 1)); return;
  }
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Enter' && e.target.closest && e.target.closest('#loginForm')) { e.preventDefault(); doAuth('login'); }
});
$('#sheetBg').addEventListener('click', e => { if (e.target.id === 'sheetBg') closeSheet(); });
$('#fab').addEventListener('click', () => { haptic(); openAdd(); });
['(min-width:1024px)', '(min-width:1280px)'].forEach(q => { try { matchMedia(q).addEventListener('change', () => safeRender()); } catch (e) {} });
window.addEventListener('scroll', () => { $('#topbar').classList.toggle('on', APP_ON && window.scrollY > 52); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && APP_ON && !sheetOpen()) render(); });

boot();
