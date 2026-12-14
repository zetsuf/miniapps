// ===== gate.js — 合言葉の入力画面 =====
// 見た目だけの鍵（ページの中身を読めば外せる）。データの守りは共有コード側。
// 合言葉を変えるときは、node -e で sha256('chomiryo:' + 新しい合言葉) を計算して HASH を差し替える。
(function () {
  const HASH = '3c983e849932cac5aa0622d5f72e4831ed5c940953a22dca2aa886484d994244';
  const KEY = 'chomiryo.unlocked';

  async function sha(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('chomiryo:' + text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function start() {
    document.getElementById('gate').hidden = true;
    document.body.classList.remove('locked');
    window.startApp();
  }

  if (localStorage.getItem(KEY) === HASH) { start(); return; }

  document.body.classList.add('locked');
  const gate = document.getElementById('gate');
  const input = document.getElementById('gateInput');
  const msg = document.getElementById('gateMsg');
  gate.hidden = false;
  input.focus();
  document.getElementById('gateForm').onsubmit = async (e) => {
    e.preventDefault();
    if ((await sha(input.value.trim())) === HASH) {
      localStorage.setItem(KEY, HASH);
      start();
    } else {
      msg.textContent = '合言葉が違います';
      input.value = '';
      input.focus();
    }
  };
})();
