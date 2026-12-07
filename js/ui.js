/*
 * ui.js: vẽ bảng, xử lý bấm chuột, bàn phím, đồng hồ.
 * Mọi luật chơi nằm trong game.js; file này chỉ hiển thị và chuyển thao tác.
 */
(function () {
  'use strict';

  var boardEl = document.getElementById('board');
  var levelEl = document.getElementById('level');
  var statusEl = document.getElementById('status');
  var timerEl = document.getElementById('timer');
  var hintsEl = document.getElementById('hints');
  var numpadEl = document.getElementById('numpad');
  var cells = [];
  var selected = -1;
  var startTime = 0, timerId = null;

  function buildBoard() {
    boardEl.innerHTML = '';
    cells = [];
    var rowEl;
    for (var i = 0; i < 81; i++) {
      var row = Math.floor(i / 9), col = i % 9;
      if (col === 0) {
        rowEl = document.createElement('div');
        rowEl.className = 'board-row';
        rowEl.setAttribute('role', 'row');
        boardEl.appendChild(rowEl);
      }
      var cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = i;
      cell.setAttribute('role', 'gridcell');
      if (col % 3 === 2 && col !== 8) cell.classList.add('bR');
      if (row % 3 === 2 && row !== 8) cell.classList.add('bB');
      if (col === 8) cell.classList.add('last-col');
      if (row === 8) cell.classList.add('last-row');
      rowEl.appendChild(cell);
      cells.push(cell);
    }
  }

  function buildNumpad() {
    numpadEl.innerHTML = '';
    for (var n = 1; n <= 9; n++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'secondary';
      b.textContent = n;
      b.dataset.n = n;
      numpadEl.appendChild(b);
    }
  }

  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function tick() {
    timerEl.textContent = fmt(Math.floor((performance.now() - startTime) / 1000));
  }

  function refresh() {
    var st = Game.state;
    var bad = Game.conflicts();
    var peerSet = {};
    if (selected >= 0) Game.peers(selected).forEach(function (j) { peerSet[j] = true; });
    var tabStop = selected >= 0 ? selected : 40;
    var selVal = selected >= 0 ? st.values[selected] : 0;

    for (var i = 0; i < 81; i++) {
      var el = cells[i], v = st.values[i];
      el.textContent = v || '';
      el.tabIndex = i === tabStop ? 0 : -1;
      el.setAttribute('aria-selected', i === selected);
      el.setAttribute('aria-readonly', st.given[i] || st.won);
      el.className = el.className.replace(/\b(given|error|selected|peer|same)\b/g, '').replace(/\s+/g, ' ').trim();
      if (st.given[i]) el.classList.add('given');
      if (bad[i]) el.classList.add('error');
      if (i === selected) el.classList.add('selected');
      else if (peerSet[i]) el.classList.add('peer');
      if (selVal && v === selVal && i !== selected) el.classList.add('same');
    }
    hintsEl.textContent = st.hints ? 'Gợi ý đã dùng: ' + st.hints : '';

    if (st.won && timerId !== null) {
      clearInterval(timerId);
      timerId = null;
      tick();
      statusEl.textContent = 'Hoàn thành! Thời gian ' + timerEl.textContent + '.';
    } else if (!st.won) {
      statusEl.textContent = '';
    }
  }

  function newGame() {
    Game.newGame(levelEl.value);
    selected = -1;
    clearInterval(timerId);
    startTime = performance.now();
    tick();
    timerId = setInterval(tick, 1000);
    refresh();
  }

  function enter(n) {
    if (selected < 0) return;
    if (Game.setValue(selected, n)) refresh();
  }

  function move(dr, dc) {
    if (selected < 0) { selected = 40; }
    else {
      var r = Math.min(8, Math.max(0, Math.floor(selected / 9) + dr));
      var c = Math.min(8, Math.max(0, (selected % 9) + dc));
      selected = r * 9 + c;
    }
    refresh();
    cells[selected].focus();
  }

  boardEl.addEventListener('focusin', function (e) {
    var cell = e.target.closest('.cell');
    if (!cell || Number(cell.dataset.index) === selected) return;
    selected = Number(cell.dataset.index);
    refresh();
  });

  boardEl.addEventListener('click', function (e) {
    var cell = e.target.closest('.cell');
    if (cell) cell.focus();
  });

  numpadEl.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) enter(Number(b.dataset.n));
  });

  document.getElementById('erase').addEventListener('click', function () { enter(0); });
  document.getElementById('undo').addEventListener('click', function () { if (Game.undo()) refresh(); });
  document.getElementById('hint').addEventListener('click', function () {
    if (Game.state.won) return;
    if (selected >= 0 && Game.hint(selected)) refresh();
    else if (selected < 0) statusEl.textContent = 'Hãy chọn một ô trước khi xin gợi ý.';
  });
  document.getElementById('new-game').addEventListener('click', newGame);
  levelEl.addEventListener('change', newGame);

  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'SELECT' || e.altKey || e.isComposing) return;
    if (e.ctrlKey || e.metaKey) {
      if (!e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (Game.undo()) refresh();
      }
      return;
    }
    if (/^[1-9]$/.test(e.key)) enter(Number(e.key));
    else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') {
      if (selected < 0) return;
      e.preventDefault();
      enter(0);
    }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1, 0); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(1, 0); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); move(0, -1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); move(0, 1); }
  });

  buildBoard();
  buildNumpad();
  newGame();
})();