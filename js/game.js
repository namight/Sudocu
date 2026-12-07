/*
 * game.js: trạng thái và luật chơi (không đụng tới giao diện).
 * Dùng qua đối tượng toàn cục: Game.newGame(level), Game.setValue(i, n), ...
 */
(function (global) {
  'use strict';

  var AUTO_FINISH_MAX_BLANKS = 5;
  var AUTO_FINISH_MAX_DIGITS = 2;
  var state = null;

  // Các ô cùng hàng, cột hoặc khối 3x3 với ô i (không gồm chính nó).
  function findPeers(i) {
    var r = Math.floor(i / 9), c = i % 9, out = [];
    var br = r - (r % 3), bc = c - (c % 3);
    for (var j = 0; j < 81; j++) {
      if (j === i) continue;
      var rr = Math.floor(j / 9), cc = j % 9;
      if (rr === r || cc === c || (rr >= br && rr < br + 3 && cc >= bc && cc < bc + 3)) out.push(j);
    }
    return out;
  }

  var peerLists = Array.from({ length: 81 }, function (_, i) { return findPeers(i); });

  function newGame(level) {
    var g = Sudoku.generate(level);
    state = {
      solution: g.solution,
      values: g.puzzle.slice(),
      given: g.puzzle.map(function (v) { return v !== 0; }),
      history: [],
      hints: 0,
      autoFilled: 0,
      won: false
    };
    return state;
  }

  // Ô do người chơi nhập mà trùng số với ô cùng hàng/cột/khối.
  function conflicts() {
    var bad = {};
    if (!state) return bad;
    for (var i = 0; i < 81; i++) {
      var v = state.values[i];
      if (!v || state.given[i]) continue;
      var p = peerLists[i];
      for (var k = 0; k < p.length; k++) {
        if (state.values[p[k]] === v) { bad[i] = true; break; }
      }
    }
    return bad;
  }

  function isIncorrect(i) {
    if (!state || state.given[i]) return false;
    var value = state.values[i];
    return Boolean(value) && value !== state.solution[i];
  }

  function checkWon() {
    for (var i = 0; i < 81; i++) if (!state.values[i]) return false;
    // Đầy bảng và không có hai số trùng nhau trong cùng hàng/cột/khối.
    for (var j = 0; j < 81; j++) {
      var p = peerLists[j];
      for (var k = 0; k < p.length; k++) if (state.values[p[k]] === state.values[j]) return false;
    }
    return true;
  }

  function canEdit(i) {
    return state && !state.won && Number.isInteger(i) && i >= 0 && i < 81 && !state.given[i];
  }

  function autoComplete() {
    var digitCounts = new Array(10).fill(0);
    for (var i = 0; i < 81; i++) {
      if (isIncorrect(i)) return;
      digitCounts[state.values[i]]++;
    }

    var blanks = digitCounts[0];
    var missingDigits = digitCounts.slice(1).filter(function (count) { return count < 9; }).length;
    if (blanks > AUTO_FINISH_MAX_BLANKS && missingDigits > AUTO_FINISH_MAX_DIGITS) return;

    var completed = Sudoku.solveForced(state.values);
    if (!completed) return;

    for (var j = 0; j < 81; j++) {
      if (state.values[j] === 0) state.values[j] = completed[j];
    }
    state.autoFilled = blanks;
    state.won = true;
  }

  // n = 0 nghĩa là xóa ô. Trả về true nếu có thay đổi.
  function setValue(i, n) {
    if (!canEdit(i) || !Number.isInteger(n) || n < 0 || n > 9 || state.values[i] === n) return false;
    state.history.push({ index: i, prev: state.values[i] });
    state.values[i] = n;
    state.won = checkWon();
    if (!state.won && n !== 0 && !isIncorrect(i)) autoComplete();
    return true;
  }

  function undo() {
    if (!state || state.won) return false;
    var h = state.history.pop();
    if (!h) return false;
    state.values[h.index] = h.prev;
    return true;
  }

  // Điền đáp án đúng vào ô i.
  function hint(i) {
    if (!canEdit(i)) return false;
    if (!setValue(i, state.solution[i])) return false;
    state.hints++;
    return true;
  }

  global.Game = {
    newGame: newGame,
    setValue: setValue,
    undo: undo,
    hint: hint,
    conflicts: conflicts,
    isIncorrect: isIncorrect,
    peers: function (i) { return peerLists[i] ? peerLists[i].slice() : findPeers(i); },
    get state() { return state; }
  };
})(window);
