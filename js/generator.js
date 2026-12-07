/*
 * generator.js: tạo bảng Sudoku và giải bảng.
 * Bảng là mảng phẳng 81 số (0 = ô trống), ô thứ i nằm ở hàng floor(i/9), cột i%9.
 * Dùng qua đối tượng toàn cục: Sudoku.generate(level), Sudoku.solve(grid).
 */
(function (global) {
  'use strict';

  // Số ô được cho sẵn theo mức độ.
  var CLUES = { easy: 40, medium: 32, hard: 26 };

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // Các số còn có thể điền vào ô i.
  function candidates(grid, i) {
    var r = Math.floor(i / 9), c = i % 9;
    var used = 0;
    for (var k = 0; k < 9; k++) {
      used |= (1 << grid[r * 9 + k]) | (1 << grid[k * 9 + c]);
    }
    var br = r - (r % 3), bc = c - (c % 3);
    for (var y = 0; y < 3; y++) {
      for (var x = 0; x < 3; x++) used |= 1 << grid[(br + y) * 9 + bc + x];
    }
    var out = [];
    for (var n = 1; n <= 9; n++) if (!(used & (1 << n))) out.push(n);
    return out;
  }

  // Chọn ô trống có ít lựa chọn nhất (giúp giải nhanh hơn).
  function pickCell(grid) {
    var best = null;
    for (var i = 0; i < 81; i++) {
      if (grid[i] !== 0) continue;
      var c = candidates(grid, i);
      if (!best || c.length < best.cands.length) {
        best = { index: i, cands: c };
        if (c.length <= 1) break;
      }
    }
    return best; // null nếu bảng đã đầy
  }

  // Đếm số lời giải, dừng khi đạt "limit".
  function countValidSolutions(grid, limit) {
    var cell = pickCell(grid);
    if (!cell) return 1;
    var count = 0;
    for (var k = 0; k < cell.cands.length; k++) {
      grid[cell.index] = cell.cands[k];
      count += countValidSolutions(grid, limit - count);
      if (count >= limit) break;
    }
    grid[cell.index] = 0;
    return count;
  }

  // Điền đầy bảng bằng quay lui; trả về true nếu thành công.
  function fill(grid, randomize) {
    var cell = pickCell(grid);
    if (!cell) return true;
    var cands = randomize ? shuffle(cell.cands) : cell.cands;
    for (var k = 0; k < cands.length; k++) {
      grid[cell.index] = cands[k];
      if (fill(grid, randomize)) return true;
    }
    grid[cell.index] = 0;
    return false;
  }

  function validatedCopy(grid) {
    if (!Array.isArray(grid) || grid.length !== 81) return null;
    var copy = grid.slice();
    for (var i = 0; i < 81; i++) {
      var value = copy[i];
      if (!Number.isInteger(value) || value < 0 || value > 9) return null;
      if (value === 0) continue;
      copy[i] = 0;
      if (!candidates(copy, i).includes(value)) return null;
      copy[i] = value;
    }
    return copy;
  }

  function solve(grid) {
    var copy = validatedCopy(grid);
    return copy && fill(copy, false) ? copy : null;
  }

  // Giải bằng các ô chỉ còn một lựa chọn. Trả về null nếu phải đoán.
  function solveForced(grid) {
    var copy = validatedCopy(grid);
    if (!copy) return null;
    var cell = pickCell(copy);
    while (cell && cell.cands.length === 1) {
      copy[cell.index] = cell.cands[0];
      cell = pickCell(copy);
    }
    return cell ? null : copy;
  }

  function countSolutions(grid, limit = 2) {
    if (!Number.isInteger(limit) || limit < 1) return 0;
    var copy = validatedCopy(grid);
    return copy ? countValidSolutions(copy, limit) : 0;
  }

  // Tạo ván mới: trả về { puzzle, solution }.
  function generate(level) {
    var target = Object.prototype.hasOwnProperty.call(CLUES, level) ? CLUES[level] : CLUES.medium;
    var game;
    do {
      game = createPuzzle(target);
    } while (!game);
    return game;
  }

  function createPuzzle(target) {
    var solution = new Array(81).fill(0);
    fill(solution, true);

    var puzzle = solution.slice();
    var order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }));
    var clues = 81;

    for (var k = 0; k < order.length && clues > target; k++) {
      var pos = order[k];
      var backup = puzzle[pos];
      puzzle[pos] = 0;
      // Chỉ giữ ô đã xóa nếu bảng vẫn có đúng 1 lời giải.
      if (countValidSolutions(puzzle, 2) !== 1) puzzle[pos] = backup;
      else clues--;
    }
    return clues === target ? { puzzle: puzzle, solution: solution } : null;
  }

  global.Sudoku = { generate: generate, solve: solve, solveForced: solveForced, countSolutions: countSolutions };
})(window);
