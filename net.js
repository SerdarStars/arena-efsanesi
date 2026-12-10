// Arena Efsanesi — Firebase bağlantısı (giriş, kayıt, arena)
const V = '10.14.1';
const base = `https://www.gstatic.com/firebasejs/${V}/`;
function fail(reason) { window.NET_ERROR = reason; window.dispatchEvent(new Event('net-fail')); }
(async () => {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey || String(cfg.apiKey).includes('BURAYA')) return fail('config');
  try {
    const [{ initializeApp }, A, F] = await Promise.all([
      import(base + 'firebase-app.js'),
      import(base + 'firebase-auth.js'),
      import(base + 'firebase-firestore.js'),
    ]);
    const app = initializeApp(cfg);
    const auth = A.getAuth(app);
    auth.languageCode = 'tr';
    const db = F.getFirestore(app);
    window.NET = {
      onUser: cb => A.onAuthStateChanged(auth, cb),
      signIn: (e, p) => A.signInWithEmailAndPassword(auth, e, p),
      signUp: (e, p) => A.createUserWithEmailAndPassword(auth, e, p),
      reset: e => A.sendPasswordResetEmail(auth, e),
      signOut: () => A.signOut(auth),
      loadSave: async uid => { const s = await F.getDoc(F.doc(db, 'users', uid)); return s.exists() ? s.data() : null; },
      saveUser: (uid, d) => F.setDoc(F.doc(db, 'users', uid), d),
      saveArena: (uid, d) => F.setDoc(F.doc(db, 'arena', uid), d),
      listArena: async () => {
        const q = F.query(F.collection(db, 'arena'), F.orderBy('lp', 'desc'), F.limit(200));
        const s = await F.getDocs(q);
        return s.docs.map(d => ({ id: d.id, data: d.data() }));
      },
    };
    window.dispatchEvent(new Event('net-ready'));
  } catch (e) { console.error(e); fail('load'); }
})();
