// ===== 調味料チェック =====
window.startApp = function () {
  const KEY = 'chomiryo.items';
  const DEFAULTS = [
    '醤油', 'みりん', '料理酒', '酢', '砂糖', '塩', 'こしょう', '味噌',
    'マヨネーズ', 'ケチャップ', 'ソース', 'ポン酢', 'めんつゆ', '白だし',
    '顆粒だし', 'コンソメ', '鶏ガラスープ', 'サラダ油', 'ごま油', 'オリーブオイル',
    '片栗粉', '小麦粉', 'にんにくチューブ', 'しょうがチューブ', 'わさび', 'からし',
    '焼肉のたれ', 'ドレッシング',
  ];

  // items: { id: { name, out, t, yomi? } }  yomi は自動で作れないときだけ保存
  let items = load();
  let editing = false;

  const $ = (id) => document.getElementById(id);

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      if (v && typeof v === 'object') return v;
    } catch {}
    const init = {};
    DEFAULTS.forEach((name) => { init[newId()] = { name, out: false, t: 0 }; });
    return init;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(items)); }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function sorted() {
    // なし を先頭に、その中と あり の中はそれぞれ読みのあいうえお順
    return Object.entries(items).sort((a, b) =>
      (b[1].out - a[1].out) || collator.compare(yomiOf(a[1]), yomiOf(b[1])));
  }
  const collator = new Intl.Collator('ja');
  function yomiOf(it) {
    if (!window.Yomi) return it.name; // 古い index.html がキャッシュに残っていても動くように
    return it.yomi || Yomi.auto(it.name) || Yomi.kataToHira(it.name);
  }

  function setItem(id, item) {
    if (item === null) delete items[id]; else items[id] = item;
    save();
    Sync.pushItem(id, item);
    render();
  }

  function toggle(id) {
    const it = items[id];
    if (!it) return;
    setItem(id, { ...it, out: !it.out, t: Date.now() });
    if (navigator.vibrate) navigator.vibrate(15);
  }

  // ---------- 描画 ----------
  function render() {
    const list = sorted();

    // ぜんぶ
    const grid = $('grid');
    grid.innerHTML = '';
    list.forEach(([id, it]) => {
      const b = document.createElement('button');
      b.className = 'tile' + (it.out ? ' out' : '') + (editing ? ' editing' : '');
      b.innerHTML = '<span class="tile-name"></span><span class="tile-state"></span>';
      b.querySelector('.tile-name').textContent = it.name;
      b.querySelector('.tile-state').textContent = editing ? '削除' : (it.out ? 'なし' : 'あり');
      b.onclick = () => {
        if (editing) {
          if (confirm(`「${it.name}」を一覧から消しますか？`)) setItem(id, null);
        } else toggle(id);
      };
      grid.appendChild(b);
    });

    if (editing) {
      const add = document.createElement('button');
      add.className = 'tile add-tile';
      add.innerHTML = '<span class="tile-name">＋ 追加</span>';
      add.onclick = addItem;
      grid.appendChild(add);
    }
    document.body.classList.toggle('is-editing', editing);
    $('syncDot').className = 'sync-dot' + (Sync.isConnected() ? ' on' : '');
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 1800);
  }

  // ---------- 編集 ----------
  $('editBtn').onclick = () => { editing = !editing; render(); };
  function addItem() {
    const name = (prompt('追加する調味料の名前') || '').trim();
    if (!name) return;
    if (Object.values(items).some((it) => it.name === name)) { toast('すでにあります'); return; }
    const item = { name, out: false, t: Date.now() };
    if (window.Yomi && !Yomi.auto(name)) {
      const yomi = window.Yomi.kataToHira((prompt(`「${name}」の読みがなを入力してください（並び順に使います）`) || '').trim());
      if (yomi) item.yomi = yomi;
    }
    setItem(newId(), item);
  }

  // ---------- 送る ----------
  async function shareText(text, title) {
    if (navigator.share) {
      try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); toast('コピーしました'); }
    catch { prompt('コピーしてください', text); }
  }
  // ---------- 共有ダイアログ ----------
  const dlg = $('syncDialog');
  function inviteUrl() {
    return location.origin + location.pathname + '#join=' + Sync.getCode();
  }
  function openSync(msg) {
    const on = Sync.isConnected();
    $('syncOff').hidden = on;
    $('syncOn').hidden = !on;
    $('codeView').textContent = Sync.getCode() || '';
    $('syncMsg').textContent = msg || (Sync.isAvailable() ? '' : '※ いまは通信できないため共有を設定できません');
    if (!dlg.open) dlg.showModal();
  }
  $('syncBtn').onclick = () => openSync();
  $('closeDlg').onclick = () => dlg.close();
  $('createBtn').onclick = async () => {
    try { await Sync.createCode(items); openSync('共有をはじめました。招待リンクを家族に送ってください'); render(); }
    catch (e) { $('syncMsg').textContent = e.message; }
  };
  async function join(code) {
    const remote = await Sync.joinCode(code);
    items = remote; save(); render();
  }
  $('joinBtn').onclick = async () => {
    if (Object.values(items).some((it) => it.out) &&
        !confirm('この端末の内容は、共有先の内容に置き換わります。よろしいですか？')) return;
    try { await join($('joinInput').value); openSync('参加しました'); }
    catch (e) { $('syncMsg').textContent = e.message; }
  };
  $('sendInviteBtn').onclick = () => shareText('調味料チェックの共有リンク\n' + inviteUrl(), '調味料チェック');
  $('leaveBtn').onclick = () => {
    if (!confirm('この端末の共有をやめますか？（データはこの端末に残ります）')) return;
    Sync.disconnect(); openSync(); render();
  };

  // ---------- 起動 ----------
  Sync.init((remote) => { items = remote; save(); render(); }, () => {});
  render();

  // 招待リンク（#join=CODE）から開いたとき
  const m = location.hash.match(/join=([A-Z0-9-]+)/i);
  if (m) {
    history.replaceState(null, '', location.pathname);
    const code = m[1].toUpperCase();
    if (Sync.getCode() !== code && confirm(`共有コード ${code} に参加しますか？\n（この端末の内容は共有先の内容に置き換わります）`)) {
      join(code).then(() => toast('共有に参加しました')).catch((e) => openSync(e.message));
    }
  }
};
