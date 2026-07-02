// 週案・時数カウント
// 先生ごとの「今週の時数」「累計時数」を自動計算し、同じ時間の重複を警告する。

(() => {
  'use strict';

  const STORAGE_KEY = 'shukan-v1';
  const DAYS = ['月', '火', '水', '木', '金'];
  const PERIODS = ['朝', '1', '2', '3', '4', '5', '6'];
  const SUBJECTS = ['国', '社', '算', '数', '理', '英', '音', '図', '家', '体', '道', '総', '学', '書', '外', 'ふ', 'クラブ', '委員会'];
  const COLORS = ['#fbb6ce', '#fde68a', '#93c5fd', '#86efac', '#f0abfc', '#fdba74', '#5eead4', '#c4b5fd', '#fca5a5', '#d9f99d'];

  // ---------- データ ----------
  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const monday = nearestMonday(new Date());
    return {
      teachers: [],
      classCount: 4,
      weeks: [{ id: uid(), start: fmtDate(monday), cells: {} }],
      currentWeekId: null,
    };
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }

  function nearestMonday(d) {
    const x = new Date(d);
    const diff = (x.getDay() + 6) % 7; // 月=0
    x.setDate(x.getDate() - diff);
    return x;
  }

  function fmtDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  }

  function weekLabel(week) {
    const start = new Date(week.start + 'T00:00:00');
    const end = new Date(start);
    end.setDate(end.getDate() + 4);
    return `${start.getMonth() + 1}/${start.getDate()}〜${end.getMonth() + 1}/${end.getDate()}`;
  }

  function dayDate(week, dayIdx) {
    const d = new Date(week.start + 'T00:00:00');
    d.setDate(d.getDate() + dayIdx);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  function sortedWeeks() {
    return [...state.weeks].sort((a, b) => a.start.localeCompare(b.start));
  }

  function currentWeek() {
    return state.weeks.find((w) => w.id === state.currentWeekId) || sortedWeeks()[sortedWeeks().length - 1];
  }

  function cellKey(dayIdx, periodIdx, classIdx) {
    return `d${dayIdx}p${periodIdx}c${classIdx}`;
  }

  function teacherById(id) {
    return state.teachers.find((t) => t.id === id) || null;
  }

  // ---------- 集計 ----------
  // 週内の時数（1〜6時間目のみ。朝=periodIdx 0 は除外）
  function weekHours(week) {
    const hours = {};
    for (const [key, cell] of Object.entries(week.cells)) {
      if (!cell || !cell.t) continue;
      const m = key.match(/^d(\d+)p(\d+)c(\d+)$/);
      if (!m) continue;
      if (Number(m[2]) === 0) continue; // 朝は時数に含めない
      hours[cell.t] = (hours[cell.t] || 0) + 1;
    }
    return hours;
  }

  // 選択中の週までの累計時数
  function totalHours(upToWeek) {
    const total = {};
    for (const w of sortedWeeks()) {
      if (w.start > upToWeek.start) break;
      const h = weekHours(w);
      for (const [t, n] of Object.entries(h)) total[t] = (total[t] || 0) + n;
    }
    return total;
  }

  // 重複検出：同じ曜日・同じ時間に同じ先生が複数の組に入っているもの
  // 戻り値: [{ dayIdx, periodIdx, teacherId, classes: [classIdx...] }]
  function findConflicts(week) {
    const conflicts = [];
    for (let d = 0; d < DAYS.length; d++) {
      for (let p = 0; p < PERIODS.length; p++) {
        const byTeacher = {};
        for (let c = 0; c < state.classCount; c++) {
          const cell = week.cells[cellKey(d, p, c)];
          if (!cell || !cell.t) continue;
          (byTeacher[cell.t] = byTeacher[cell.t] || []).push(c);
        }
        for (const [t, classes] of Object.entries(byTeacher)) {
          if (classes.length > 1) conflicts.push({ dayIdx: d, periodIdx: p, teacherId: t, classes });
        }
      }
    }
    return conflicts;
  }

  // ---------- UI状態 ----------
  let currentDay = 0;
  let editingKey = null;
  let editingTeacher = null;

  const $ = (id) => document.getElementById(id);

  // ---------- 描画 ----------
  function render() {
    renderWeekSelect();
    renderDayTabs();
    renderGrid();
    renderConflicts();
    renderSummary();
  }

  function renderWeekSelect() {
    const sel = $('weekSelect');
    sel.innerHTML = '';
    const cur = currentWeek();
    state.currentWeekId = cur ? cur.id : null;
    for (const w of sortedWeeks()) {
      const opt = document.createElement('option');
      opt.value = w.id;
      opt.textContent = weekLabel(w);
      opt.selected = cur && w.id === cur.id;
      sel.appendChild(opt);
    }
  }

  function renderDayTabs() {
    const nav = $('dayTabs');
    const week = currentWeek();
    nav.innerHTML = '';
    DAYS.forEach((name, i) => {
      const btn = document.createElement('button');
      btn.className = 'day-tab' + (i === currentDay ? ' active' : '');
      btn.innerHTML = `<span class="day-name">${name}</span><span class="day-date">${dayDate(week, i)}</span>`;
      btn.addEventListener('click', () => {
        currentDay = i;
        render();
      });
      nav.appendChild(btn);
    });
  }

  function renderGrid() {
    const table = $('grid');
    const week = currentWeek();
    const conflicts = findConflicts(week);
    const conflictKeys = new Set();
    for (const cf of conflicts) {
      if (cf.dayIdx !== currentDay) continue;
      for (const c of cf.classes) conflictKeys.add(cellKey(cf.dayIdx, cf.periodIdx, c));
    }

    table.innerHTML = '';
    const head = document.createElement('tr');
    head.innerHTML = '<th></th>' + PERIODS.map((p) => `<th>${p}</th>`).join('');
    table.appendChild(head);

    for (let c = 0; c < state.classCount; c++) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.textContent = `${c + 1}組`;
      tr.appendChild(th);
      for (let p = 0; p < PERIODS.length; p++) {
        const key = cellKey(currentDay, p, c);
        const cell = week.cells[key];
        const td = document.createElement('td');
        td.className = 'cell';
        if (cell && (cell.sub || cell.t)) {
          const teacher = cell.t ? teacherById(cell.t) : null;
          if (teacher) td.style.background = teacher.color;
          td.innerHTML =
            `<span class="cell-sub">${esc(cell.sub || '')}</span>` +
            `<span class="cell-teacher">${teacher ? esc(teacher.name) : ''}</span>`;
        }
        if (conflictKeys.has(key)) td.classList.add('conflict');
        td.addEventListener('click', () => openCellSheet(key, c, p));
        tr.appendChild(td);
      }
      table.appendChild(tr);
    }
  }

  function renderConflicts() {
    const box = $('conflictBox');
    const list = $('conflictList');
    const week = currentWeek();
    const conflicts = findConflicts(week);
    if (conflicts.length === 0) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    list.innerHTML = '';
    for (const cf of conflicts) {
      const t = teacherById(cf.teacherId);
      const li = document.createElement('li');
      const period = cf.periodIdx === 0 ? '朝' : `${PERIODS[cf.periodIdx]}時間目`;
      const classes = cf.classes.map((c) => `${c + 1}組`).join('・');
      li.textContent = `${dayDate(week, cf.dayIdx)}(${DAYS[cf.dayIdx]}) ${period}：${t ? t.name : '?'} が ${classes} で重複`;
      li.addEventListener('click', () => {
        currentDay = cf.dayIdx;
        render();
      });
      list.appendChild(li);
    }
  }

  function renderSummary() {
    const body = $('summaryBody');
    const week = currentWeek();
    const thisWeek = weekHours(week);
    const total = totalHours(week);
    body.innerHTML = '';
    if (state.teachers.length === 0) {
      body.innerHTML = '<tr><td colspan="3" class="empty">右上の人型ボタンから先生を登録してください</td></tr>';
      return;
    }
    for (const t of state.teachers) {
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td><span class="color-dot" style="background:${t.color}"></span>${esc(t.name)}</td>` +
        `<td class="num">${thisWeek[t.id] || 0}</td>` +
        `<td class="num">${total[t.id] || 0}</td>`;
      body.appendChild(tr);
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // ---------- セル編集 ----------
  function openCellSheet(key, classIdx, periodIdx) {
    const week = currentWeek();
    const cell = week.cells[key] || {};
    editingKey = key;
    editingTeacher = cell.t || null;
    const period = periodIdx === 0 ? '朝' : `${PERIODS[periodIdx]}時間目`;
    $('cellTitle').textContent = `${dayDate(week, currentDay)}(${DAYS[currentDay]}) ${classIdx + 1}組 ${period}`;
    $('cellSubject').value = cell.sub || '';
    renderTeacherChips();
    openSheet('cellSheet');
  }

  function renderTeacherChips() {
    const box = $('cellTeachers');
    box.innerHTML = '';
    if (state.teachers.length === 0) {
      box.innerHTML = '<p class="empty">先生が未登録です。先生の管理画面から追加してください。</p>';
      return;
    }
    for (const t of state.teachers) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'teacher-chip' + (editingTeacher === t.id ? ' active' : '');
      chip.textContent = t.name;
      chip.style.setProperty('--chip-color', t.color);
      chip.addEventListener('click', () => {
        editingTeacher = editingTeacher === t.id ? null : t.id;
        renderTeacherChips();
      });
      box.appendChild(chip);
    }
  }

  $('cellSaveBtn').addEventListener('click', () => {
    const week = currentWeek();
    const sub = $('cellSubject').value.trim();
    if (!sub && !editingTeacher) {
      delete week.cells[editingKey];
    } else {
      week.cells[editingKey] = { sub, t: editingTeacher };
    }
    save();
    closeSheets();
    render();
  });

  $('cellClearBtn').addEventListener('click', () => {
    const week = currentWeek();
    delete week.cells[editingKey];
    save();
    closeSheets();
    render();
  });

  // ---------- 先生管理 ----------
  function renderTeacherList() {
    const ul = $('teacherList');
    ul.innerHTML = '';
    for (const t of state.teachers) {
      const li = document.createElement('li');
      li.innerHTML =
        `<span class="color-dot" style="background:${t.color}"></span>` +
        `<span class="manage-name">${esc(t.name)}</span>`;
      const rename = document.createElement('button');
      rename.className = 'mini-btn';
      rename.textContent = '名前変更';
      rename.addEventListener('click', () => {
        const name = prompt('先生の名前', t.name);
        if (name && name.trim()) {
          t.name = name.trim();
          save();
          renderTeacherList();
          render();
        }
      });
      const del = document.createElement('button');
      del.className = 'mini-btn danger';
      del.textContent = '削除';
      del.addEventListener('click', () => {
        if (!confirm(`${t.name} 先生を削除しますか？\nすべての週の割り当ても解除されます。`)) return;
        state.teachers = state.teachers.filter((x) => x.id !== t.id);
        for (const w of state.weeks) {
          for (const [key, cell] of Object.entries(w.cells)) {
            if (cell && cell.t === t.id) {
              if (cell.sub) cell.t = null;
              else delete w.cells[key];
            }
          }
        }
        save();
        renderTeacherList();
        render();
      });
      li.appendChild(rename);
      li.appendChild(del);
      ul.appendChild(li);
    }
    $('classCount').textContent = `${state.classCount}組`;
  }

  $('addTeacherBtn').addEventListener('click', () => {
    const input = $('newTeacherInput');
    const name = input.value.trim();
    if (!name) return;
    if (state.teachers.some((t) => t.name === name)) {
      alert('同じ名前の先生がすでに登録されています');
      return;
    }
    state.teachers.push({ id: uid(), name, color: COLORS[state.teachers.length % COLORS.length] });
    input.value = '';
    save();
    renderTeacherList();
    render();
  });

  $('classMinus').addEventListener('click', () => {
    if (state.classCount <= 1) return;
    state.classCount--;
    save();
    renderTeacherList();
    render();
  });

  $('classPlus').addEventListener('click', () => {
    if (state.classCount >= 10) return;
    state.classCount++;
    save();
    renderTeacherList();
    render();
  });

  // ---------- 週管理 ----------
  $('weekSelect').addEventListener('change', (e) => {
    state.currentWeekId = e.target.value;
    save();
    render();
  });

  $('addWeekBtn').addEventListener('click', () => {
    const val = $('newWeekDate').value;
    if (!val) {
      alert('日付を選んでください');
      return;
    }
    const start = fmtDate(nearestMonday(new Date(val + 'T00:00:00')));
    if (state.weeks.some((w) => w.start === start)) {
      alert('その週はすでにあります');
      return;
    }
    const week = { id: uid(), start, cells: {} };
    if ($('copyPrevWeek').checked) {
      // 開始日がいちばん近い既存週の内容をコピー
      let nearest = null;
      for (const w of state.weeks) {
        if (!nearest || Math.abs(new Date(w.start) - new Date(start)) < Math.abs(new Date(nearest.start) - new Date(start))) {
          nearest = w;
        }
      }
      if (nearest) week.cells = JSON.parse(JSON.stringify(nearest.cells));
    }
    state.weeks.push(week);
    state.currentWeekId = week.id;
    save();
    closeSheets();
    render();
  });

  $('deleteWeekBtn').addEventListener('click', () => {
    if (state.weeks.length <= 1) {
      alert('最後の1週は削除できません');
      return;
    }
    const week = currentWeek();
    if (!confirm(`${weekLabel(week)} の週を削除しますか？`)) return;
    state.weeks = state.weeks.filter((w) => w.id !== week.id);
    state.currentWeekId = null;
    save();
    closeSheets();
    render();
  });

  // ---------- シート開閉 ----------
  function openSheet(id) {
    $(id).hidden = false;
  }

  function closeSheets() {
    document.querySelectorAll('.sheet').forEach((el) => (el.hidden = true));
  }

  document.querySelectorAll('.sheet [data-close]').forEach((el) => {
    el.addEventListener('click', closeSheets);
  });

  $('teacherBtn').addEventListener('click', () => {
    renderTeacherList();
    openSheet('teacherSheet');
  });

  $('weekMenuBtn').addEventListener('click', () => {
    // 既定値：いちばん新しい週の翌週の月曜
    const last = sortedWeeks()[sortedWeeks().length - 1];
    const next = new Date(last.start + 'T00:00:00');
    next.setDate(next.getDate() + 7);
    $('newWeekDate').value = fmtDate(next);
    openSheet('weekSheet');
  });

  // ---------- 初期化 ----------
  const datalist = $('subjectList');
  for (const s of SUBJECTS) {
    const opt = document.createElement('option');
    opt.value = s;
    datalist.appendChild(opt);
  }

  render();
})();
