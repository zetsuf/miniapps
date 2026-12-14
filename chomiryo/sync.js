// ===== sync.js — 共有コードによる家族間同期（Firebase Firestore / compat） =====
// fridge-stock と同じ方式。ただし品目ごとにフィールド更新するので、
// 2台でほぼ同時に別の品目をタップしても上書きで消えない。
(function () {
  const SYNC_KEY = 'chomiryo.sync'; // { code, clientId }
  const COL = 'chomiryo-households';
  let db = null;
  let unsub = null;
  let current = null;
  let clientId = null;
  let onRemote = null;
  let onStatus = null;

  function isConfigured() {
    return !!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey);
  }

  function init(applyRemote, statusCb) {
    onRemote = applyRemote;
    onStatus = statusCb || (() => {});
    const saved = readSaved();
    clientId = saved.clientId || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
    if (!isConfigured() || typeof firebase === 'undefined') { persist(); return; }
    try {
      if (!firebase.apps.length) firebase.initializeApp(window.FIREBASE_CONFIG);
      db = firebase.firestore();
    } catch (e) {
      console.warn('Firebase 初期化に失敗:', e);
      return;
    }
    if (saved.code) { current = saved.code; subscribe(); }
    persist();
  }

  function readSaved() {
    try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch { return {}; }
  }
  function persist() {
    localStorage.setItem(SYNC_KEY, JSON.stringify({ code: current, clientId }));
  }

  function ref() { return db.collection(COL).doc(current); }

  function subscribe() {
    if (unsub) { unsub(); unsub = null; }
    if (!db || !current) return;
    unsub = ref().onSnapshot(
      (snap) => {
        onStatus('ok');
        if (snap.metadata.hasPendingWrites) return; // 自分の書き込みエコーは無視
        const data = snap.data();
        if (data && data.items && onRemote) onRemote(data.items);
      },
      (err) => { console.warn('同期エラー:', err); onStatus('error'); }
    );
  }

  async function createCode(items) {
    if (!db) throw new Error('同期が使えません（オフライン？）');
    const code = randomCode();
    await db.collection(COL).doc(code).set({ items, updatedAt: Date.now(), updatedBy: clientId });
    current = code;
    persist();
    subscribe();
    return code;
  }

  async function joinCode(code) {
    if (!db) throw new Error('同期が使えません（オフライン？）');
    code = (code || '').trim().toUpperCase();
    if (!code) throw new Error('コードを入力してください');
    const doc = await db.collection(COL).doc(code).get();
    if (!doc.exists || !doc.data().items) throw new Error('このコードのデータが見つかりません');
    current = code;
    persist();
    subscribe();
    return doc.data().items;
  }

  // 1品目だけ反映（item が null なら削除）
  function pushItem(id, item) {
    if (!db || !current) return;
    const patch = { updatedAt: Date.now(), updatedBy: clientId };
    patch['items.' + id] = item === null ? firebase.firestore.FieldValue.delete() : item;
    ref().update(patch).catch((e) => { console.warn('アップロード失敗:', e); onStatus('error'); });
  }

  function disconnect() {
    if (unsub) { unsub(); unsub = null; }
    current = null;
    persist();
  }

  function randomCode() {
    const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 10; i++) s += a[Math.floor(Math.random() * a.length)];
    return s.slice(0, 5) + '-' + s.slice(5);
  }

  window.Sync = {
    init, createCode, joinCode, pushItem, disconnect,
    isAvailable: () => !!db,
    isConnected: () => !!current,
    getCode: () => current,
  };
})();
