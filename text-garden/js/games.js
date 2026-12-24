/* ==========================================================================
   TypeBloom Studio v3.5 — Export Side Arcade (Tic-Tac-Toe & Neon Snake)
   Playable on PC (mouse + Arrow/WASD) and Mobile (tap + Touch D-Pad)
   while waiting for 1080p MP4 / Transparent WebM exports!
   ========================================================================== */

(function (global) {
  'use strict';

  function initArcade() {
    const tabTtt = document.getElementById('gameTabTtt');
    const tabSnake = document.getElementById('gameTabSnake');
    const paneTtt = document.getElementById('paneTtt');
    const paneSnake = document.getElementById('paneSnake');
    if (!tabTtt || !tabSnake) return null;

    let activeGame = 'ttt';
    let modalOpen = false;

    /* ----------------------------------------------------------------------
       GAME 1: TIC-TAC-TOE (Player X vs Smart AI O)
       ---------------------------------------------------------------------- */
    const tttBoardEl = document.getElementById('tttBoard');
    const tttStatusEl = document.getElementById('tttStatus');
    const tttScoreEl = document.getElementById('tttScore');
    const btnTttReset = document.getElementById('btnTttReset');

    let board = Array(9).fill('');
    let tttLocked = false;
    let score = { you: 0, draw: 0, ai: 0 };

    const WIN_LINES = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];

    function checkWin(b) {
      for (const line of WIN_LINES) {
        const [a, c, d] = line;
        if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line };
      }
      if (b.every(Boolean)) return { winner: 'draw', line: [] };
      return null;
    }

    function renderTtt(winLine = []) {
      tttBoardEl.innerHTML = '';
      board.forEach((val, idx) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'ttt-cell' + (val === 'X' ? ' mark-x' : val === 'O' ? ' mark-o' : '') + (winLine.includes(idx) ? ' win' : '');
        cell.textContent = val;
        cell.addEventListener('click', () => handleTttMove(idx));
        tttBoardEl.appendChild(cell);
      });
      tttScoreEl.textContent = `You ${score.you} • Draw ${score.draw} • AI ${score.ai}`;
    }

    function pickAiMove() {
      // 1. Win if possible
      for (let i = 0; i < 9; i++) {
        if (!board[i]) {
          board[i] = 'O';
          if (checkWin(board)?.winner === 'O') { board[i] = ''; return i; }
          board[i] = '';
        }
      }
      // 2. Block player win
      for (let i = 0; i < 9; i++) {
        if (!board[i]) {
          board[i] = 'X';
          if (checkWin(board)?.winner === 'X') { board[i] = ''; return i; }
          board[i] = '';
        }
      }
      // 3. Center or corner
      if (!board[4]) return 4;
      const open = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      return open[Math.floor(Math.random() * open.length)];
    }

    function handleTttMove(idx) {
      if (tttLocked || board[idx]) return;
      board[idx] = 'X';
      let res = checkWin(board);
      if (res) {
        finishTtt(res);
        return;
      }
      tttLocked = true;
      tttStatusEl.textContent = 'AI thinking...';
      renderTtt();

      setTimeout(() => {
        const aiIdx = pickAiMove();
        if (aiIdx != null && aiIdx >= 0) board[aiIdx] = 'O';
        res = checkWin(board);
        tttLocked = false;
        if (res) finishTtt(res);
        else {
          tttStatusEl.textContent = 'Your turn (X)';
          renderTtt();
        }
      }, 240);
    }

    function finishTtt(res) {
      tttLocked = true;
      if (res.winner === 'X') {
        score.you++;
        tttStatusEl.textContent = 'You win! 🎉';
      } else if (res.winner === 'O') {
        score.ai++;
        tttStatusEl.textContent = 'AI wins!';
      } else {
        score.draw++;
        tttStatusEl.textContent = "It's a draw!";
      }
      renderTtt(res.line);
    }

    function resetTtt() {
      board = Array(9).fill('');
      tttLocked = false;
      tttStatusEl.textContent = 'Your turn (X)';
      renderTtt();
    }

    btnTttReset.addEventListener('click', resetTtt);

    /* ----------------------------------------------------------------------
       GAME 2: NEON SNAKE (Canvas + Keyboard + Mobile Touch D-Pad)
       ---------------------------------------------------------------------- */
    const snakeCanvas = document.getElementById('snakeCanvas');
    const sctx = snakeCanvas.getContext('2d');
    const snakeScoreEl = document.getElementById('snakeScore');
    const btnSnakeRestart = document.getElementById('btnSnakeRestart');
    const dpadBtns = Array.from(document.querySelectorAll('.dpad-btn'));

    const GRID = 14;
    const CELL = snakeCanvas.width / GRID;
    let snake = [];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };
    let food = { x: 9, y: 7 };
    let snakeScore = 0;
    let bestScore = Number(localStorage.getItem('typebloom_snake_best') || 0);
    let snakeOver = false;
    let snakeTimer = null;

    function spawnFood() {
      for (let tries = 0; tries < 80; tries++) {
        const fx = Math.floor(Math.random() * GRID);
        const fy = Math.floor(Math.random() * GRID);
        if (!snake.some((s) => s.x === fx && s.y === fy)) {
          food = { x: fx, y: fy };
          return;
        }
      }
    }

    function resetSnake() {
      snake = [{ x: 5, y: 7 }, { x: 4, y: 7 }, { x: 3, y: 7 }];
      dir = { x: 1, y: 0 };
      nextDir = { x: 1, y: 0 };
      snakeScore = 0;
      snakeOver = false;
      spawnFood();
      updateSnakeLabel();
      drawSnake();
    }

    function updateSnakeLabel() {
      snakeScoreEl.textContent = snakeOver
        ? `Game Over! Score ${snakeScore} • Best ${bestScore}`
        : `Score ${snakeScore} • Best ${bestScore}`;
    }

    function setSnakeDir(nx, ny) {
      if (snakeOver) {
        resetSnake();
        return;
      }
      if (nx === -dir.x && ny === -dir.y) return;
      nextDir = { x: nx, y: ny };
    }

    function stepSnake() {
      if (!modalOpen || activeGame !== 'snake' || snakeOver) return;
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

      // Wrap around walls for fun, chill export time-pass!
      if (head.x < 0) head.x = GRID - 1;
      if (head.x >= GRID) head.x = 0;
      if (head.y < 0) head.y = GRID - 1;
      if (head.y >= GRID) head.y = 0;

      if (snake.some((seg) => seg.x === head.x && seg.y === head.y)) {
        snakeOver = true;
        updateSnakeLabel();
        drawSnake();
        return;
      }

      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        snakeScore++;
        if (snakeScore > bestScore) {
          bestScore = snakeScore;
          try { localStorage.setItem('typebloom_snake_best', String(bestScore)); } catch (_) {}
        }
        spawnFood();
        updateSnakeLabel();
      } else {
        snake.pop();
      }
      drawSnake();
    }

    function drawSnake() {
      const w = snakeCanvas.width, h = snakeCanvas.height;
      sctx.fillStyle = '#090b14';
      sctx.fillRect(0, 0, w, h);

      // Subtle grid
      sctx.strokeStyle = 'rgba(255,255,255,0.04)';
      sctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++) {
        sctx.beginPath(); sctx.moveTo(i * CELL, 0); sctx.lineTo(i * CELL, h); sctx.stroke();
        sctx.beginPath(); sctx.moveTo(0, i * CELL); sctx.lineTo(w, i * CELL); sctx.stroke();
      }

      // Glowing Food
      sctx.save();
      sctx.fillStyle = '#ff4d88';
      sctx.shadowColor = '#ff4d88';
      sctx.shadowBlur = 12;
      sctx.beginPath();
      sctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.34, 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();

      // Snake segments
      snake.forEach((seg, i) => {
        const isHead = i === 0;
        sctx.fillStyle = isHead ? '#38bdf8' : i % 2 === 0 ? '#8b5cf6' : '#a78bfa';
        sctx.beginPath();
        sctx.roundRect(seg.x * CELL + 1.5, seg.y * CELL + 1.5, CELL - 3, CELL - 3, isHead ? 5 : 4);
        sctx.fill();
      });

      if (snakeOver) {
        sctx.fillStyle = 'rgba(8,9,14,0.72)';
        sctx.fillRect(0, 0, w, h);
        sctx.fillStyle = '#ffffff';
        sctx.font = '700 16px Outfit, sans-serif';
        sctx.textAlign = 'center';
        sctx.fillText('Game Over — Tap Restart', w / 2, h / 2);
      }
    }

    function ensureSnakeLoop() {
      if (snakeTimer) clearInterval(snakeTimer);
      snakeTimer = setInterval(stepSnake, 135);
    }

    btnSnakeRestart.addEventListener('click', resetSnake);

    dpadBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = btn.dataset.dir;
        if (d === 'up') setSnakeDir(0, -1);
        else if (d === 'down') setSnakeDir(0, 1);
        else if (d === 'left') setSnakeDir(-1, 0);
        else if (d === 'right') setSnakeDir(1, 0);
      });
    });

    window.addEventListener('keydown', (e) => {
      if (!modalOpen || activeGame !== 'snake') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); setSnakeDir(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); setSnakeDir(0, 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); setSnakeDir(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); setSnakeDir(1, 0); }
    });

    /* ----------------------------------------------------------------------
       Tab Switching & Modal Lifecycle
       ---------------------------------------------------------------------- */
    function switchGame(g) {
      activeGame = g;
      tabTtt.classList.toggle('active', g === 'ttt');
      tabSnake.classList.toggle('active', g === 'snake');
      paneTtt.hidden = g !== 'ttt';
      paneSnake.hidden = g !== 'snake';
      if (g === 'snake') drawSnake();
    }

    tabTtt.addEventListener('click', () => switchGame('ttt'));
    tabSnake.addEventListener('click', () => switchGame('snake'));

    resetTtt();
    resetSnake();

    return {
      onModalOpen() {
        modalOpen = true;
        ensureSnakeLoop();
        if (activeGame === 'snake') drawSnake();
      },
      onModalClose() {
        modalOpen = false;
        if (snakeTimer) { clearInterval(snakeTimer); snakeTimer = null; }
      }
    };
  }

  global.TypeBloomGames = { initArcade };
})(typeof window !== 'undefined' ? window : globalThis);
