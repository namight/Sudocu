/*
 * ui.js: vẽ bảng, xử lý bấm chuột, bàn phím, đồng hồ, chủ đề và phản hồi UI/UX.
 * Mọi luật chơi nằm trong game.js; file này chỉ hiển thị và chuyển thao tác.
 */
(function () {
  'use strict';

  var boardEl = document.getElementById('board');
  var levelEl = document.getElementById('level');
  var statusEl = document.getElementById('status');
  var timerEl = document.getElementById('timer');
  var remainingEl = document.getElementById('remaining');
  var hintsEl = document.getElementById('hints');
  var numpadEl = document.getElementById('numpad');
  var eraseBtn = document.getElementById('erase');
  var undoBtn = document.getElementById('undo');
  var hintBtn = document.getElementById('hint');
  var pauseBtn = document.getElementById('pause-btn');
  var resumeBtn = document.getElementById('resume-btn');
  var pauseOverlayEl = document.getElementById('pause-overlay');
  var winOverlayEl = document.getElementById('win-overlay');
  var winSummaryEl = document.getElementById('win-summary');
  var winNewGameBtn = document.getElementById('win-new-game');
  var winCloseBtn = document.getElementById('win-close');
  var themeToggleBtn = document.getElementById('theme-toggle');
  var confirmModalEl = document.getElementById('confirm-modal');
  var confirmCancelBtn = document.getElementById('confirm-cancel');
  var confirmOkBtn = document.getElementById('confirm-ok');

  var cells = [];
  var numButtons = [];
  var selected = -1;
  var currentLevel = levelEl.value;
  var pendingLevel = null;
  var pendingFromSelect = false;
  var elapsedMs = 0;
  var lastTickStart = 0;
  var timerId = null;
  var paused = false;
  var winHandled = false;

  var LEVEL_NAMES = {
    easy: 'Dễ',
    medium: 'Vừa',
    hard: 'Khó'
  };

  function getSavedTheme() {
    try {
      var saved = localStorage.getItem('sudocu-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (err) {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    var label = theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
    themeToggleBtn.setAttribute('aria-label', label);
    themeToggleBtn.title = label;
    try {
      localStorage.setItem('sudocu-theme', theme);
    } catch (err) {
      // Bỏ qua nếu không lưu được
    }
  }

  function setStatus(msg, tone) {
    statusEl.textContent = msg || '';
    if (tone) statusEl.dataset.tone = tone;
    else delete statusEl.dataset.tone;
  }

  function animateCell(idx, cls) {
    var el = cells[idx];
    if (!el) return;
    var restart = el.classList.contains(cls);
    el.classList.remove('pop', 'shake');
    if (restart) void el.offsetWidth;
    el.classList.add(cls);
  }

  function setAttributeIfChanged(el, name, value) {
    var text = String(value);
    if (el.getAttribute(name) !== text) el.setAttribute(name, text);
  }

  function buildBoard() {
    var rowEl;
    for (var i = 0; i < 81; i++) {
      if (i % 9 === 0) {
        rowEl = document.createElement('div');
        rowEl.className = 'board-row';
        rowEl.setAttribute('role', 'row');
        boardEl.appendChild(rowEl);
      }
      var cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = i;
      cell.tabIndex = -1;
      cell.setAttribute('role', 'gridcell');
      rowEl.appendChild(cell);
      cells.push(cell);
    }
  }

  function buildNumpad() {
    for (var n = 1; n <= 9; n++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'secondary';
      b.dataset.n = n;

      var digit = document.createElement('span');
      digit.className = 'num-digit';
      digit.textContent = n;

      var left = document.createElement('span');
      left.className = 'num-left';

      b.appendChild(digit);
      b.appendChild(left);
      numpadEl.appendChild(b);
      numButtons.push({ btn: b, leftEl: left, digit: n });
    }
  }

  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function currentElapsedSeconds() {
    var total = elapsedMs;
    if (timerId !== null && !paused) {
      total += performance.now() - lastTickStart;
    }
    return Math.floor(total / 1000);
  }

  function tick() {
    timerEl.textContent = fmt(currentElapsedSeconds());
  }

  function startTimer() {
    lastTickStart = performance.now();
    if (timerId === null) {
      timerId = setInterval(tick, 1000);
    }
  }

  function stopTimer() {
    if (timerId !== null) {
      elapsedMs += performance.now() - lastTickStart;
      clearInterval(timerId);
      timerId = null;
    }
  }

  function renderPauseState() {
    var label = paused ? 'Tiếp tục' : 'Tạm dừng';
    boardEl.classList.toggle('is-paused', paused);
    pauseOverlayEl.hidden = !paused;
    pauseBtn.dataset.paused = String(paused);
    pauseBtn.setAttribute('aria-label', label);
    pauseBtn.title = label + ' (P)';
  }

  function setPaused(nextPaused) {
    var st = Game.state;
    if (!st || st.won || paused === nextPaused) return;
    paused = nextPaused;
    if (paused) stopTimer();
    else startTimer();
    tick();
    renderPauseState();
    refresh();
    if (paused) resumeBtn.focus();
    else if (selected >= 0) cells[selected].focus();
    else pauseBtn.focus();
  }

  function refresh() {
    var st = Game.state;
    var bad = Game.conflicts();
    var peerSet = {};
    if (selected >= 0) Game.peers(selected).forEach(function (j) { peerSet[j] = true; });
    var tabStop = selected >= 0 ? selected : 40;
    var selVal = selected >= 0 ? st.values[selected] : 0;

    var counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    var digitHasError = [false, false, false, false, false, false, false, false, false, false];
    var remaining = 0;

    for (var i = 0; i < 81; i++) {
      var el = cells[i], v = st.values[i];
      var hasError = bad[i] || Game.isIncorrect(i);
      if (v) {
        counts[v]++;
        if (hasError) digitHasError[v] = true;
      } else {
        remaining++;
      }

      var text = !paused && v ? String(v) : '';
      if (el.textContent !== text) el.textContent = text;
      var tabIndex = !paused && i === tabStop ? 0 : -1;
      if (el.tabIndex !== tabIndex) el.tabIndex = tabIndex;
      setAttributeIfChanged(el, 'aria-selected', !paused && i === selected);
      setAttributeIfChanged(el, 'aria-readonly', st.given[i] || st.won || paused);

      var row = Math.floor(i / 9) + 1;
      var col = (i % 9) + 1;
      var valDesc = v ? (st.given[i] ? 'số cố định ' + v : 'số ' + v) : 'trống';
      var errorDesc = bad[i] ? ', bị trùng' : (hasError ? ', sai vị trí' : '');
      var desc = paused ? 'đã ẩn khi tạm dừng' : valDesc + errorDesc;
      setAttributeIfChanged(el, 'aria-label', 'Hàng ' + row + ', cột ' + col + ', ' + desc);

      el.classList.toggle('given', st.given[i]);
      el.classList.toggle('error', hasError);
      el.classList.toggle('selected', i === selected);
      el.classList.toggle('peer', i !== selected && Boolean(peerSet[i]));
      el.classList.toggle('same', v !== 0 && v === selVal && i !== selected);
    }

    for (var k = 0; k < numButtons.length; k++) {
      var item = numButtons[k];
      var n = item.digit;
      var left = Math.max(0, 9 - counts[n]);
      var complete = counts[n] >= 9 && !digitHasError[n];
      item.leftEl.textContent = complete ? '✓' : left;
      item.btn.classList.toggle('is-complete', complete);
      item.btn.classList.toggle('is-active', !paused && selVal === n);
      item.btn.disabled = paused || st.won;
      item.btn.setAttribute('aria-label', 'Số ' + n + (complete ? ', đã điền đủ' : ', còn ' + left + ' ô'));
    }

    remainingEl.textContent = remaining;
    hintsEl.textContent = st.hints;

    var canErase = !paused && !st.won && selected >= 0 && !st.given[selected] && st.values[selected] !== 0;
    eraseBtn.disabled = !canErase;
    undoBtn.disabled = paused || st.won || st.history.length === 0;
    hintBtn.disabled = paused || st.won;
    pauseBtn.disabled = st.won;

    if (st.won && !winHandled) {
      winHandled = true;
      stopTimer();
      tick();
      var autoSummary = st.autoFilled ? 'Đã tự điền ' + st.autoFilled + ' ô cuối.' : '';
      setStatus('Hoàn thành! Thời gian ' + timerEl.textContent + '.' + (autoSummary ? ' ' + autoSummary : ''), 'success');
      winSummaryEl.textContent = 'Độ khó ' + (LEVEL_NAMES[currentLevel] || currentLevel) +
        ' · Thời gian ' + timerEl.textContent +
        ' · Gợi ý đã dùng: ' + st.hints + (autoSummary ? ' · ' + autoSummary : '');
      winOverlayEl.hidden = false;
      winNewGameBtn.focus();
    }
    return bad;
  }

  function startNewGame(level) {
    currentLevel = level;
    levelEl.value = level;
    Game.newGame(level);
    selected = -1;
    paused = false;
    winHandled = false;
    renderPauseState();
    winOverlayEl.hidden = true;
    stopTimer();
    elapsedMs = 0;
    startTimer();
    tick();
    setStatus('', '');
    refresh();
  }

  function openConfirmModal(targetLevel, isFromSelect) {
    pendingLevel = targetLevel;
    pendingFromSelect = isFromSelect;
    confirmModalEl.hidden = false;
    confirmCancelBtn.focus();
  }

  function closeConfirmModal(restoreSelect) {
    confirmModalEl.hidden = true;
    if (restoreSelect && pendingFromSelect) {
      levelEl.value = currentLevel;
    }
    pendingLevel = null;
    pendingFromSelect = false;
  }

  function requestNewGame(targetLevel, isFromSelect) {
    var st = Game.state;
    if (st && st.history.length > 0 && !st.won) {
      openConfirmModal(targetLevel, isFromSelect);
    } else {
      startNewGame(targetLevel);
    }
  }

  function enter(n) {
    var st = Game.state;
    if (!st || paused || st.won) return;
    if (selected < 0) {
      setStatus('Hãy chọn một ô trên bảng trước.', 'info');
      return;
    }
    if (st.given[selected]) {
      setStatus('Ô cố định không thể thay đổi.', 'warn');
      return;
    }
    if (Game.setValue(selected, n)) {
      setStatus('', '');
      var bad = refresh();
      if (n > 0) {
        var hasConflict = bad[selected];
        if (hasConflict || Game.isIncorrect(selected)) {
          animateCell(selected, 'shake');
          setStatus(hasConflict
            ? 'Số vừa nhập bị trùng trong hàng, cột hoặc khối 3×3.'
            : 'Số vừa nhập sai vị trí.', 'error');
        } else {
          animateCell(selected, 'pop');
        }
      }
    }
  }

  function move(dr, dc) {
    if (paused) return;
    if (selected < 0) {
      selected = 40;
    } else {
      var r = Math.min(8, Math.max(0, Math.floor(selected / 9) + dr));
      var c = Math.min(8, Math.max(0, (selected % 9) + dc));
      selected = r * 9 + c;
    }
    if (!Game.state.won) setStatus('', '');
    refresh();
    cells[selected].focus();
  }

  boardEl.addEventListener('focusin', function (e) {
    if (paused) return;
    var cell = e.target.closest('.cell');
    if (!cell || Number(cell.dataset.index) === selected) return;
    selected = Number(cell.dataset.index);
    if (!Game.state.won) setStatus('', '');
    refresh();
  });

  boardEl.addEventListener('click', function (e) {
    if (paused) return;
    var cell = e.target.closest('.cell');
    if (cell) cell.focus();
  });

  boardEl.addEventListener('animationend', function (e) {
    if (e.target.classList.contains('cell')) e.target.classList.remove('pop', 'shake');
  });

  numpadEl.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) enter(Number(b.dataset.n));
  });

  eraseBtn.addEventListener('click', function () { enter(0); });
  function undoMove() {
    if (!paused && Game.undo()) {
      setStatus('', '');
      refresh();
    }
  }

  undoBtn.addEventListener('click', undoMove);
  hintBtn.addEventListener('click', function () {
    var st = Game.state;
    if (!st || paused || st.won) return;
    if (selected < 0) {
      setStatus('Hãy chọn một ô trống trước khi xin gợi ý.', 'info');
      return;
    }
    if (st.given[selected]) {
      setStatus('Ô này là số cố định, hãy chọn ô khác.', 'warn');
      return;
    }
    if (st.values[selected] === st.solution[selected]) {
      setStatus('Ô này đã có đáp án đúng rồi.', 'info');
      return;
    }
    if (Game.hint(selected)) {
      refresh();
      animateCell(selected, 'pop');
      if (!Game.state.won) {
        setStatus('Đã điền gợi ý cho ô đã chọn.', 'info');
      }
    }
  });

  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  resumeBtn.addEventListener('click', function () { setPaused(false); });
  winNewGameBtn.addEventListener('click', function () { startNewGame(levelEl.value); });
  winCloseBtn.addEventListener('click', function () { winOverlayEl.hidden = true; });

  themeToggleBtn.addEventListener('click', function () {
    var current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('new-game').addEventListener('click', function () {
    requestNewGame(levelEl.value, false);
  });
  levelEl.addEventListener('change', function () {
    requestNewGame(levelEl.value, true);
  });

  confirmCancelBtn.addEventListener('click', function () { closeConfirmModal(true); });
  confirmOkBtn.addEventListener('click', function () {
    var next = pendingLevel || levelEl.value;
    closeConfirmModal(false);
    startNewGame(next);
  });
  confirmModalEl.addEventListener('click', function (e) {
    if (e.target === confirmModalEl) closeConfirmModal(true);
  });

  document.addEventListener('keydown', function (e) {
    if (!confirmModalEl.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeConfirmModal(true);
      }
      return;
    }
    if (!winOverlayEl.hidden && e.key === 'Escape') {
      e.preventDefault();
      winOverlayEl.hidden = true;
      return;
    }
    if (e.target.tagName === 'SELECT' || e.altKey || e.isComposing) return;
    if (e.ctrlKey || e.metaKey) {
      if (!paused && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undoMove();
      }
      return;
    }
    if (e.key.toLowerCase() === 'p') {
      e.preventDefault();
      setPaused(!paused);
      return;
    }
    if (paused) return;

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

  applyTheme(getSavedTheme());
  buildBoard();
  buildNumpad();
  startNewGame(levelEl.value);
})();
