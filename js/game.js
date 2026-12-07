/*
 * game.js: trạng thái và luật chơi (không đụng tới giao diện).
 * Dùng qua đối tượng toàn cục: Game.newGame(level), Game.setValue(i, n), ...
 */
(function (global) {
  'use strict';

  var state = null;

  // Các ô cùng hàng, cột hoặc khối 3x3 với ô i (không gồm chính nó).
  function peers(i) {
    var r = Math.floor(i / 9), c = i % 9, out = [];
    var br = r - (r % 3), bc = c - (c % 3);
    for (var j = 0; j < 81; j++) {
      if (j === i) continue;
      var rr = Math.floor(j / 9), cc = j % 9;
      if (rr === r || cc === c || (rr >= br && rr < br + 3 && cc >= bc && cc < bc + 3)) out.push(j);
    }
    return out;
  }

  function newGame(level) {
    var g = Sudoku.generate(level);
    state = {
      solution: g.solution,
      values: g.puzzle.slice(),
      given: g.puzzle.map(function (v) { return v !== 0; }),
      history: [],
      hints: 0,
      won: false
    };
    return state;
  }

  // Ô do người chơi nhập mà trùng số với ô cùng hàng/cột/khối.
  function conflicts() {
    var bad = {};
    for (var i = 0; i < 81; i++) {
      var v = state.values[i];
      if (!v || state.given[i]) continue;
      var p = peers(i);
      for (var k = 0; k < p.length; k++) {
        if (state.values[p[k]] === v) { bad[i] = true; break; }
      }
    }
    return bad;
  }

  function checkWon() {
    for (var i = 0; i < 81; i++) if (!state.values[i]) return false;
    // Đầy bảng và không có hai số trùng nhau trong cùng hàng/cột/khối.
    for (var j = 0; j < 81; j++) {
      var p = peers(j);
      for (var k = 0; k < p.length; k++) if (state.values[p[k]] === state.values[j]) return false;
    }
    return true;
  }

  // n = 0 nghĩa là xóa ô. Trả về true nếu có thay đổi.
  function setValue(i, n) {
    if (!state || state.won || state.given[i] || state.values[i] === n) return false;
    state.history.push({ index: i, prev: state.values[i] });
    state.values[i] = n;
    state.won = checkWon();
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
    if (!state || state.won || state.given[i]) return false;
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
    peers: peers,
    get state() { return state; }
  };
})(window);