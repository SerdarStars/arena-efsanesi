// Arena Efsanesi — Firebase bağlantısı (giriş, kayıt, arena)
const V = '10.14.1';
const base = window.APPNATIVE ? './fb/' : `https://www.gstatic.com/firebasejs/${V}/`;
function fail(reason, detail) { window.NET_ERROR = reason; window.NET_DETAIL = detail || ''; window.dispatchEvent(new Event('net-fail')); }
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
    // iPhone uygulamasında (WKWebView) getAuth'un açılır pencere çözücüsü takılıyor; kalıcılığı elle veriyoruz
    const auth = window.APPNATIVE
      ? A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] })
      : A.getAuth(app);
    auth.languageCode = 'tr';
    // iPhone uygulamasında anlık dinleyiciler WKWebView'da takılabiliyor; uzun yoklama daha güvenilir
    // boş (undefined) alanlar yüzünden kayıt reddedilmesin
    const db = F.initializeFirestore(app, window.APPNATIVE ? { experimentalForceLongPolling: true, ignoreUndefinedProperties: true } : { ignoreUndefinedProperties: true });
    window.NET = {
      onUser: cb => A.onAuthStateChanged(auth, cb),
      signIn: (e, p) => A.signInWithEmailAndPassword(auth, e, p),
      signUp: (e, p) => A.createUserWithEmailAndPassword(auth, e, p),
      reset: e => A.sendPasswordResetEmail(auth, e),
      signInAnon: () => A.signInAnonymously(auth),
      linkEmail: (e, p) => A.linkWithCredential(auth.currentUser, A.EmailAuthProvider.credential(e, p)),
      signOut: () => A.signOut(auth),
      loadSave: async uid => { const s = await F.getDoc(F.doc(db, 'users', uid)); return s.exists() ? s.data() : null; },
      saveUser: (uid, d) => F.setDoc(F.doc(db, 'users', uid), d),
      saveArena: (uid, d) => F.setDoc(F.doc(db, 'arena', uid), d),
      listArena: async () => {
        const q = F.query(F.collection(db, 'arena'), F.orderBy('lp', 'desc'), F.limit(200));
        const s = await F.getDocs(q);
        return s.docs.map(d => ({ id: d.id, data: d.data() }));
      },
      // arkadaşlar
      findByCode: async code => {
        const s = await F.getDocs(F.query(F.collection(db, 'arena'), F.where('code', '==', code), F.limit(1)));
        return s.empty ? null : { id: s.docs[0].id, data: s.docs[0].data() };
      },
      findByName: async name => {
        const s = await F.getDocs(F.query(F.collection(db, 'arena'), F.where('name', '==', name), F.limit(5)));
        return s.docs.map(d => ({ id: d.id, data: d.data() }));
      },
      isAdmin: async uid => { try { return (await F.getDoc(F.doc(db, 'admins', uid))).exists() ? 'yes' : 'no'; } catch (e) { return 'err:' + (e && e.code || 'bilinmiyor'); } },
      sendGift: (uid, d) => F.addDoc(F.collection(db, 'gifts', uid, 'items'), d),
      watchGifts: (uid, cb) => F.onSnapshot(F.collection(db, 'gifts', uid, 'items'),
        s => cb(s.docs.map(d => ({ id: d.id, data: d.data() }))), e => console.warn(e)),
      delGift: (uid, id) => F.deleteDoc(F.doc(db, 'gifts', uid, 'items', id)),
      sendFeedback: d => F.addDoc(F.collection(db, 'feedback'), d),
      listFeedback: async () => {
        const s = await F.getDocs(F.query(F.collection(db, 'feedback'), F.orderBy('ts', 'desc'), F.limit(50)));
        return s.docs.map(d => ({ id: d.id, data: d.data() }));
      },
      listUsers: async () => {
        const s = await F.getDocs(F.query(F.collection(db, 'users'), F.limit(1000)));
        return s.docs.map(d => { const x = d.data(); let v = null; try { v = JSON.parse(x.s); } catch (e) {} return { id: d.id, s: v, updated: +x.updated || 0 }; });
      },
      delFeedback: id => F.deleteDoc(F.doc(db, 'feedback', id)),
      deleteAccount: async pw => {
        const u = auth.currentUser; if (!u) throw new Error('no-user');
        if (u.email && pw) await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, pw));
        await F.deleteDoc(F.doc(db, 'arena', u.uid)).catch(() => {});
        await F.deleteDoc(F.doc(db, 'users', u.uid));
        await A.deleteUser(u);
      },
      getArena: async ids => {
        const r = await Promise.all(ids.map(id => F.getDoc(F.doc(db, 'arena', id)).catch(() => null)));
        return r.filter(s => s && s.exists()).map(s => ({ id: s.id, data: s.data() }));
      },
      touch: uid => F.updateDoc(F.doc(db, 'arena', uid), { seen: Date.now() }),
      // klanlar
      listClans: async () => {
        const s = await F.getDocs(F.query(F.collection(db, 'clans'), F.orderBy('pts', 'desc'), F.limit(50)));
        return s.docs.map(d => ({ id: d.id, data: d.data() }));
      },
      getClan: async id => { const s = await F.getDoc(F.doc(db, 'clans', id)); return s.exists() ? { id: s.id, data: s.data() } : null; },
      createClan: async d => (await F.addDoc(F.collection(db, 'clans'), d)).id,
      updateClan: (id, d) => F.updateDoc(F.doc(db, 'clans', id), d),
      clanTx: (id, fn) => F.runTransaction(db, async t => {
        const r = F.doc(db, 'clans', id), s = await t.get(r);
        const out = fn(s.exists() ? s.data() : null);
        if (out === 'delete') t.delete(r); else if (out) t.update(r, out);
        return s.exists() ? s.data() : null;
      }),
      warPair: (a, b, w) => F.runTransaction(db, async t => {
        const ra = F.doc(db, 'clans', a), rb = F.doc(db, 'clans', b);
        const [sa, sb] = [await t.get(ra), await t.get(rb)];
        if (!sa.exists() || !sb.exists()) throw new Error('yok');
        const A = sa.data(), Bd = sb.data();
        if ((A.war && A.war.w === w) || (Bd.war && Bd.war.w === w)) throw new Error('eşli');
        t.update(ra, { war: { w, o: b, on: Bd.name, ot: Bd.tag } });
        t.update(rb, { war: { w, o: a, on: A.name, ot: A.tag } });
      }),
      watchMsgs: (id, cb) => F.onSnapshot(
        F.query(F.collection(db, 'clans', id, 'msgs'), F.orderBy('ts', 'desc'), F.limit(40)),
        s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }))), e => console.warn(e)),
      sendMsg: (id, d) => F.addDoc(F.collection(db, 'clans', id, 'msgs'), d),
      delMsg: (cid, mid) => F.deleteDoc(F.doc(db, 'clans', cid, 'msgs', mid)),
      report: d => F.addDoc(F.collection(db, 'reports'), d),
      listReports: async () => { const s = await F.getDocs(F.query(F.collection(db, 'reports'), F.orderBy('ts', 'desc'), F.limit(50))); return s.docs.map(d => ({ id: d.id, data: d.data() })); },
      delReport: id => F.deleteDoc(F.doc(db, 'reports', id)),
      // canlı düello
      createDuel: async d => (await F.addDoc(F.collection(db, 'duels'), d)).id,
      updateDuel: (id, d) => F.updateDoc(F.doc(db, 'duels', id), d),
      getDuel: async id => { const s = await F.getDoc(F.doc(db, 'duels', id)); return s.exists() ? s.data() : null; },
      watchDuel: (id, cb) => F.onSnapshot(F.doc(db, 'duels', id), s => cb(s.exists() ? s.data() : null), e => console.warn(e)),
      // çevrimiçi rakip bulma (eşleşme salonu)
      mmSet: (uid, d) => F.setDoc(F.doc(db, 'mm', uid), d),
      mmTouch: (uid, ts) => F.updateDoc(F.doc(db, 'mm', uid), { ts }),
      mmDel: uid => F.deleteDoc(F.doc(db, 'mm', uid)),
      mmList: async () => (await F.getDocs(F.query(F.collection(db, 'mm'), F.where('st', '==', 'wait'), F.limit(40)))).docs.map(d => ({ id: d.id, data: d.data() })),
      mmWatch: (uid, cb) => F.onSnapshot(F.doc(db, 'mm', uid), s => cb(s.exists() ? s.data() : null), e => console.warn(e)),
      mmClaim: (me, other, duel) => F.runTransaction(db, async t => {
        const rm = F.doc(db, 'mm', me), ro = F.doc(db, 'mm', other);
        const a = await t.get(rm), b = await t.get(ro), now = Date.now();
        if (!a.exists() || !b.exists()) return false;
        const A = a.data(), Bd = b.data();
        if (A.st !== 'wait' || Bd.st !== 'wait' || now - (+Bd.ts || 0) > 25000) return false;
        t.update(ro, { st: 'match', duel, by: me }); t.update(rm, { st: 'match', duel, by: me });
        return true;
      }),
      // arkadaşla pişti
      pCreate: async d => (await F.addDoc(F.collection(db, 'pisti'), d)).id,
      pTx: (id, fn) => F.runTransaction(db, async t => {
        const r = F.doc(db, 'pisti', id), s = await t.get(r);
        const out = fn(s.exists() ? s.data() : null);
        if (out === 'delete') t.delete(r); else if (out) t.update(r, out);
        return out || null;
      }),
      pWatch: (id, cb) => F.onSnapshot(F.doc(db, 'pisti', id), s => cb(s.exists() ? s.data() : null), e => { console.warn(e); cb(undefined); }),
      pInv: (uid, cb) => F.onSnapshot(
        F.query(F.collection(db, 'pisti'), F.where('inv', '==', uid), F.where('st', '==', 'wait')),
        s => cb(s.docs.map(d => ({ id: d.id, data: d.data() }))), e => console.warn(e)),
      pDel: id => F.deleteDoc(F.doc(db, 'pisti', id)),
      refCreate: (uid, d) => F.setDoc(F.doc(db, 'refs', uid), d),
      refList: async uid => { const s = await F.getDocs(F.query(F.collection(db, 'refs'), F.where('by', '==', uid), F.where('paid', '==', false), F.limit(60))); return s.docs.map(d => ({ id: d.id, data: d.data() })); },
      refPay: id => F.updateDoc(F.doc(db, 'refs', id), { paid: true }),
      pEmo: (id, k, v) => F.updateDoc(F.doc(db, 'pisti', id), { [k]: v }),
      watchInvites: (uid, cb) => F.onSnapshot(
        F.query(F.collection(db, 'duels'), F.where('b', '==', uid), F.where('status', '==', 'invite')),
        s => cb(s.docs.map(d => ({ id: d.id, data: d.data() }))), e => console.warn(e)),
    };
    window.dispatchEvent(new Event('net-ready'));
  } catch (e) { console.error(e); fail('load', String((e && (e.code || e.message)) || e).slice(0, 140)); }
})();
