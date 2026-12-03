// Persistencia de Libre: "local" (solo este dispositivo) o "nube" (Firebase Auth + Firestore).
// Estructura en la nube:  users/{uid}/sync/estado → estado (deudas, sobres, metas, ajustes) y qué cambios ya incluye
//                         users/{uid}/ops/{id}    → cambios recién hechos, hasta que se suman al estado
//                         users/{uid}/movs/{id}   → cada movimiento (gastos, ingresos, ventas, pagos)
//                         users/{uid}             → estado de las versiones hasta la 2.11 (solo se lee, para migrar)
const FB_VER = '10.12.2';
export const LS_STATE = 'libre-v2-state';
export const LS_MOVS = 'libre-v2-movs';

export const cloudConfigured = () => !!(window.LIBRE_FIREBASE && window.LIBRE_FIREBASE.apiKey);

let fb = null;
async function loadFirebase() {
  if (fb) return fb;
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
  const [appM, A, F] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-auth.js'),
    import(base + 'firebase-firestore.js')
  ]);
  const app = appM.initializeApp(window.LIBRE_FIREBASE);
  const auth = A.getAuth(app);
  let db;
  try {
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch (e) {
    db = F.getFirestore(app);
  }
  fb = { app, auth, db, A, F };
  return fb;
}

/* ---------- Autenticación ---------- */
export async function watchAuth(cb) { const { auth, A } = await loadFirebase(); return A.onAuthStateChanged(auth, cb); }
export async function login(email, pass) { const { auth, A } = await loadFirebase(); return A.signInWithEmailAndPassword(auth, email, pass); }
export async function signup(email, pass) { const { auth, A } = await loadFirebase(); return A.createUserWithEmailAndPassword(auth, email, pass); }
export async function resetPass(email) { const { auth, A } = await loadFirebase(); return A.sendPasswordResetEmail(auth, email); }
// Cerrar sesión: primero se suben los cambios pendientes y al final se borra la copia guardada en este navegador,
// para que tus datos no queden en un dispositivo prestado o compartido.
export async function logout() {
  const { auth, db, A, F } = await loadFirebase();
  try { await Promise.race([F.waitForPendingWrites(db), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  await A.signOut(auth);
  try { await F.terminate(db); await F.clearIndexedDbPersistence(db); } catch (e) { console.warn('cache', e.code || e.message); }
  location.reload();
}

const clean = o => JSON.parse(JSON.stringify(o)); // Firestore no acepta undefined

/* ---------- Backend local ---------- */
export function localBackend() {
  return {
    kind: 'local',
    start(onData) {
      let state = null, movs = [];
      try { state = JSON.parse(localStorage.getItem(LS_STATE)); } catch (e) {}
      try { movs = JSON.parse(localStorage.getItem(LS_MOVS)) || []; } catch (e) {}
      setTimeout(() => onData({ state, movs, pending: false }), 0);
      return () => {};
    },
    async write({ state, movs }) {
      if (state) localStorage.setItem(LS_STATE, JSON.stringify(state));
      if (movs) localStorage.setItem(LS_MOVS, JSON.stringify(movs));
    }
  };
}

export function readLocalData() {
  try {
    const state = JSON.parse(localStorage.getItem(LS_STATE));
    const movs = JSON.parse(localStorage.getItem(LS_MOVS)) || [];
    return state ? { state, movs } : null;
  } catch (e) { return null; }
}

/* ---------- Backend nube ----------
   Nadie sube el estado entero. Cada guardado es un documento con lo que cambió, en el mismo lote que su
   movimiento (funciona sin internet). Con conexión, una transacción suma esos cambios al estado que haya en
   la nube en ese momento y anota cuáles ya sumó, para no contarlos dos veces.
   fold(estado, cambios) lo aporta la app: devuelve el estado con los cambios aplicados. */
const KEEP = 400; // cuántos cambios ya sumados se recuerdan
export async function cloudBackend(user, fold, inject) {
  const { db, F } = inject || await loadFirebase();
  const oldRef = F.doc(db, 'users', user.uid), sRef = F.doc(db, 'users', user.uid, 'sync', 'estado');
  const oCol = F.collection(db, 'users', user.uid, 'ops'), mCol = F.collection(db, 'users', user.uid, 'movs');
  const waiting = new Set(); // cambios propios que todavía no volvieron por la escucha
  let poke = () => {};
  return {
    kind: 'cloud',
    user,
    start(onData, onError, onStale) {
      const got = {}; // últimas fotos: s (estado), old (versión anterior), o (cambios), m (movimientos)
      let timer = 0, busy = false, again = 0, off = false;
      const fresh = () => ['s', 'old', 'o', 'm'].every(k => got[k] && !got[k].cache);
      // Las cuatro escuchas avisan por separado: se juntan para no mostrar datos a medias
      const emit = () => { clearTimeout(timer); timer = setTimeout(show, 30); };
      const show = () => {
        if (off || !['s', 'old', 'o', 'm'].every(k => got[k]) || waiting.size) return;
        const done = new Set(got.s.data ? got.s.data.ops : []), base = got.s.data ? got.s.data.state : got.old.data;
        const todo = got.o.list.filter(x => !done.has(x.id));
        if (!base && !todo.length && !fresh()) return; // sin copia en el dispositivo y sin red: todavía no se sabe si hay datos
        onData({ state: base || todo.length ? fold(base ? clean(base) : base, todo) : null, movs: got.m.list.slice(), synced: fresh() });
        if (fresh() && (got.o.list.some(x => !x.pend) || (!got.s.data && got.old.data))) sumar();
      };
      const sumar = async () => {
        if (busy || off) return; busy = true;
        const ready = got.o.list.filter(x => !x.pend).slice(0, KEEP);
        try {
          await F.runTransaction(db, async tx => {
            const cur = await tx.get(sRef);
            let state, done;
            if (cur.exists()) ({ state, ops: done } = cur.data());
            else { const o = await tx.get(oldRef); state = o.exists() ? o.data() : null; done = []; }
            const todo = ready.filter(x => !done.includes(x.id));
            if (todo.length || !cur.exists()) tx.set(sRef, { state: clean(fold(state, todo)), ops: done.concat(todo.map(x => x.id)).slice(-KEEP * 2), at: Date.now() });
            ready.forEach(x => tx.delete(F.doc(oCol, x.id)));
          });
        } catch (e) { // sin conexión o hubo otro dispositivo a la vez: los cambios siguen guardados y se reintenta
          console.warn('sync', e.code || e.message); clearTimeout(again); again = setTimeout(emit, 15000);
        }
        busy = false;
      };
      const meta = { includeMetadataChanges: true };
      const one = k => [meta, d => { got[k] = { data: d.exists() ? d.data() : null, cache: d.metadata.fromCache }; emit(); }, onError];
      const subs = [
        F.onSnapshot(sRef, ...one('s')),
        F.onSnapshot(oldRef, meta, d => {
          const data = d.exists() ? d.data() : null, j = JSON.stringify(data);
          // El documento de las versiones hasta la 2.11 cambió después de migrar: hay un dispositivo sin actualizar
          if (got.old && got.s && got.s.data && j !== got.old.j && onStale) onStale();
          got.old = { data, cache: d.metadata.fromCache, j }; emit();
        }, onError),
        F.onSnapshot(oCol, meta, q => {
          got.o = { cache: q.metadata.fromCache, list: q.docs.map(d => Object.assign({ pend: d.metadata.hasPendingWrites }, d.data())).sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1)) };
          got.o.list.forEach(x => waiting.delete(x.id)); emit();
        }, onError),
        F.onSnapshot(mCol, meta, q => {
          if (got.m && got.m.cache === q.metadata.fromCache && !q.docChanges().length) return; // solo cambió "pendiente de subir": nada que rehacer
          got.m = { cache: q.metadata.fromCache, list: q.docs.map(d => d.data()) }; emit();
        }, onError)
      ];
      poke = emit;
      return () => { off = true; clearTimeout(timer); clearTimeout(again); subs.forEach(u => u()); };
    },
    async write({ changes, add = [], del = [] }) {
      const ts = Date.now(), id = ts.toString(36) + Math.random().toString(36).slice(2, 9);
      // Lotes de máx. 450 operaciones (límite de Firestore: 500). El cambio de estado va en el primero, con su movimiento.
      const ops = [b => b.set(F.doc(oCol, id), { id, ts, j: JSON.stringify(changes) })];
      add.forEach(m => ops.push(b => b.set(F.doc(mCol, m.id), clean(m))));
      del.forEach(x => ops.push(b => b.delete(F.doc(mCol, x))));
      waiting.add(id);
      try {
        const lots = [];
        for (let i = 0; i < ops.length; i += 450) {
          const b = F.writeBatch(db);
          ops.slice(i, i + 450).forEach(op => op(b));
          lots.push(b.commit());
        }
        await Promise.all(lots);
      } catch (e) { waiting.delete(id); poke(); throw e; }
    }
  };
}
