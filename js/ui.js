/*
 * ui.js: vẽ bảng lên màn hình.
 * Phiên bản đầu: chỉ hiển thị ván mới. Chọn ô và nhập số sẽ làm ở bước sau.
 */
(function () {
  'use strict';

  var boardEl = document.getElementById('board');
  var levelEl = document.getElementById('level');
  var statusEl = document.getElementById('status');
  var newBtn = document.getElementById('new-game');

  function render(puzzle) {
    boardEl.innerHTML = '';
    for (var i = 0; i < 81; i++) {
      var row = Math.floor(i / 9), col = i % 9;
      var cell = document.createElement('div');
      cell.className = 'cell';
      cell.setAttribute('role', 'gridcell');
      if (puzzle[i] !== 0) {
        cell.classList.add('given');
        cell.textContent = puzzle[i];
      }
      if (col % 3 === 2 && col !== 8) cell.classList.add('bR');
      if (row % 3 === 2 && row !== 8) cell.classList.add('bB');
      if (col === 8) cell.classList.add('last-col');
      if (row === 8) cell.classList.add('last-row');
      boardEl.appendChild(cell);
    }
  }

  function newGame() {
    statusEl.textContent = 'Đang tạo ván mới...';
    // Hoãn một nhịp để trình duyệt kịp hiện thông báo trước khi tính toán.
    setTimeout(function () {
      var game = Sudoku.generate(levelEl.value);
      render(game.puzzle);
      statusEl.textContent = '';
    }, 20);
  }

  newBtn.addEventListener('click', newGame);
  levelEl.addEventListener('change', newGame);
  newGame();
})();