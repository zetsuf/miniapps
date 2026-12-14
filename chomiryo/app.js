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

  // items: { id: { name, out, order, t } }
  let items = load();
  let editing = false;

  const $ = (id) => document.getElementById(id);

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      if (v && typeof v === 'object') return v;
    } catch {}
    const init = {};
    DEFAULTS.forEach((name, i) => { init[newId()] = { name, out: false, order: i, t: 0 }; });
    return init;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(items)); }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function sorted() {
    return Object.entries(items).sort((a, b) => a[1].order - b[1].order);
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
    const outs = list.filter(([, it]) => it.out).sort((a, b) => a[1].t - b[1].t);

    // 買うもの
    const ul = $('buyList');
    ul.innerHTML = '';
    outs.forEach(([id, it]) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="buy-name"></span><button class="bought-btn">買った</button>';
      li.querySelector('.buy-name').textContent = it.name;
      li.querySelector('.bought-btn').onclick = () => { toggle(id); toast(it.name + ' を「あり」にしました'); };
      ul.appendChild(li);
    });
    $('buyCount').textContent = outs.length ? outs.length : '';
    $('buyEmpty').hidden = outs.length > 0;
    $('shareListBtn').hidden = outs.length === 0;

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

    document.body.classList.toggle('is-editing', editing);
    $('addForm').hidden = !editing;
    $('allTitle').textContent = editing ? '編集中' : 'ぜんぶ';
    $('allHint').textContent = editing ? 'タップで削除' : 'タップで「なし」⇔「あり」';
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
  $('addForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('addInput').value.trim();
    if (!name) return;
    if (Object.values(items).some((it) => it.name === name)) { toast('すでにあります'); return; }
    const maxOrder = Math.max(-1, ...Object.values(items).map((it) => it.order));
    setItem(newId(), { name, out: false, order: maxOrder + 1, t: Date.now() });
    $('addInput').value = '';
  };

  // ---------- 買うものリストを送る ----------
  async function shareText(text, title) {
    if (navigator.share) {
      try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); toast('コピーしました'); }
    catch { prompt('コピーしてください', text); }
  }
  $('shareListBtn').onclick = () => {
    const names = sorted().filter(([, it]) => it.out).map(([, it]) => '・' + it.name);
    shareText('買うもの\n' + names.join('\n'), '買うもの');
  };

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
