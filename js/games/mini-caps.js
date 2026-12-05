window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['mini-caps'] = {
  mount(container, api) {
    const expert = api.isExpert();
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="mc-level">Level 1</div>
          <div class="hud-pill" id="mc-enemies">Rivals: 2</div>
          <div class="hud-pill" id="mc-best">Best: Lvl ${api.getBest()}</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.72);font-weight:700;font-size:0.84rem;">
          WASD / Arrows to Move · Space to Drop Bomb!
        </div>
      </div>
      <div class="game-modal hidden" id="mc-modal">
        <h3 id="mc-modal-title">💣 Level Cleared!</h3>
        <p id="mc-modal-desc"></p>
        <button class="btn-primary" id="mc-btn">Next Level</button>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const levelEl = container.querySelector('#mc-level');
    const enemiesEl = container.querySelector('#mc-enemies');
    const bestEl = container.querySelector('#mc-best');
    const modal = container.querySelector('#mc-modal');
    const modalTitle = container.querySelector('#mc-modal-title');
    const modalDesc = container.querySelector('#mc-modal-desc');
    const modalBtn = container.querySelector('#mc-btn');

    const COLS = 13, ROWS = 9, TILE = 48;
    const OX = (W - COLS * TILE) / 2, OY = (H - ROWS * TILE) / 2 + 10;
    const keys = {};

    let level = 1, alive = true, won = false, raf = 0;
    let grid, player, bots, bombs, blasts;

    function setupLevel(lvl) {
      level = lvl;
      api.setMaxLevel(level);
      alive = true;
      won = false;
      modal.classList.add('hidden');
      levelEl.textContent = `Level ${level}${expert ? ' 🔥' : ''}`;

      grid = [];
      for (let r = 0; r < ROWS; r++) {
        grid[r] = [];
        for (let c = 0; c < COLS; c++) {
          if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0)) {
            grid[r][c] = 1; // solid wall
          } else if ((r > 2 || c > 2) && (r < ROWS - 3 || c < COLS - 3) && Math.random() < 0.42) {
            grid[r][c] = 2; // crate
          } else {
            grid[r][c] = 0;
          }
        }
      }

      player = { x: OX + 1.5 * TILE, y: OY + 1.5 * TILE, speed: expert ? 3.4 : 3.2, cd: 0, range: 2 };
      bots = [];
      const botCount = Math.min(5, (expert ? 2 : 1) + level);
      const spawns = [
        [COLS - 2, ROWS - 2],
        [COLS - 2, 1],
        [1, ROWS - 2],
        [Math.floor(COLS / 2), ROWS - 2],
        [COLS - 2, Math.floor(ROWS / 2)]
      ];
      for (let i = 0; i < botCount; i++) {
        const [sc, sr] = spawns[i % spawns.length];
        grid[sr][sc] = 0;
        bots.push({
          x: OX + (sc + 0.5) * TILE,
          y: OY + (sr + 0.5) * TILE,
          dir: Math.floor(Math.random() * 4),
          speed: (expert ? 2.2 : 1.65) + level * 0.12,
          bombCd: 90 + Math.floor(Math.random() * 90),
          color: ['#ef4444', '#f97316', '#ec4899', '#a855f7', '#eab308'][i % 5]
        });
      }
      bombs = [];
      blasts = [];
      enemiesEl.textContent = `Rivals: ${bots.length}`;
    }

    function canWalk(x, y, rad = 14) {
      const pts = [[x - rad, y - rad], [x + rad, y - rad], [x - rad, y + rad], [x + rad, y + rad]];
      for (const [px, py] of pts) {
        const c = Math.floor((px - OX) / TILE);
        const r = Math.floor((py - OY) / TILE);
        if (r < 0 || r >= ROWS || c < 0 || c >= COLS || grid[r][c] !== 0) return false;
      }
      return true;
    }

    function dropBomb(x, y, range, owner) {
      const c = Math.floor((x - OX) / TILE);
      const r = Math.floor((y - OY) / TILE);
      if (bombs.some(b => b.c === c && b.r === r)) return;
      api.audio.pop(0.75);
      bombs.push({ c, r, fuse: expert ? 80 : 105, range, owner });
    }

    function explode(b) {
      api.audio.hit();
      const cells = [[b.c, b.r]];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => {
        for (let step = 1; step <= b.range; step++) {
          const nc = b.c + dc * step, nr = b.r + dr * step;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || grid[nr][nc] === 1) break;
          cells.push([nc, nr]);
          if (grid[nr][nc] === 2) { grid[nr][nc] = 0; break; }
        }
      });
      cells.forEach(([c, r]) => blasts.push({ c, r, life: 22 }));
    }

    function onKeyDown(e) {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        if (alive && !won && player.cd <= 0) {
          dropBomb(player.x, player.y, player.range, 'player');
          player.cd = 26;
        } else if (!alive || won) {
          modalBtn.click();
        }
      }
    }
    function onKeyUp(e) { keys[e.code] = false; }

    modalBtn.addEventListener('click', () => {
      if (won) setupLevel(level + 1);
      else setupLevel(1);
    });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function update() {
      if (!alive || won) return;
      if (player.cd > 0) player.cd--;

      let dx = 0, dy = 0;
      if (keys.KeyA || keys.ArrowLeft) dx -= 1;
      if (keys.KeyD || keys.ArrowRight) dx += 1;
      if (keys.KeyW || keys.ArrowUp) dy -= 1;
      if (keys.KeyS || keys.ArrowDown) dy += 1;
      if (dx !== 0 && canWalk(player.x + dx * player.speed, player.y)) player.x += dx * player.speed;
      if (dy !== 0 && canWalk(player.x, player.y + dy * player.speed)) player.y += dy * player.speed;

      // Bots AI
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const bot of bots) {
        const [bx, by] = dirs[bot.dir];
        if (canWalk(bot.x + bx * bot.speed, bot.y + by * bot.speed)) {
          bot.x += bx * bot.speed;
          bot.y += by * bot.speed;
        } else {
          bot.dir = Math.floor(Math.random() * 4);
        }
        bot.bombCd--;
        if (bot.bombCd <= 0) {
          dropBomb(bot.x, bot.y, 2, 'bot');
          bot.bombCd = expert ? 110 : 155;
        }
      }

      // Bombs
      for (let i = bombs.length - 1; i >= 0; i--) {
        bombs[i].fuse--;
        if (bombs[i].fuse <= 0) {
          const b = bombs.splice(i, 1)[0];
          explode(b);
        }
      }

      // Blasts
      for (let i = blasts.length - 1; i >= 0; i--) {
        const bl = blasts[i];
        bl.life--;
        const bx = OX + (bl.c + 0.5) * TILE, by = OY + (bl.r + 0.5) * TILE;
        if (Math.hypot(player.x - bx, player.y - by) < 26) {
          alive = false;
          api.audio.hit();
          const best = api.setBest(level);
          bestEl.textContent = `Best: Lvl ${best}`;
          modalTitle.textContent = '💥 Blasted!';
          modalDesc.textContent = `Eliminated on Level ${level} (Best: Level ${best}).`;
          modalBtn.textContent = 'Restart Level 1';
          modal.classList.remove('hidden');
          return;
        }
        for (let j = bots.length - 1; j >= 0; j--) {
          if (Math.hypot(bots[j].x - bx, bots[j].y - by) < 26) {
            bots.splice(j, 1);
            api.addCoins(5);
            api.audio.coin();
            enemiesEl.textContent = `Rivals: ${bots.length}`;
          }
        }
        if (bl.life <= 0) blasts.splice(i, 1);
      }

      if (bots.length === 0) {
        won = true;
        api.addWin();
        api.addCoins(12);
        const best = api.setBest(level + 1);
        bestEl.textContent = `Best: Lvl ${best}`;
        api.audio.win();
        modalTitle.textContent = `🏆 Level ${level} Cleared!`;
        modalDesc.textContent = 'All Mini-Caps defeated! +12 bonus coins!';
        modalBtn.textContent = `Start Level ${level + 1}`;
        modal.classList.remove('hidden');
      }
    }

    function draw() {
      ctx.fillStyle = '#0f1221';
      ctx.fillRect(0, 0, W, H);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = OX + c * TILE, y = OY + r * TILE;
          ctx.fillStyle = (r + c) % 2 === 0 ? '#1e243d' : '#191e34';
          ctx.fillRect(x, y, TILE, TILE);
          if (grid[r][c] === 1) {
            ctx.fillStyle = '#475569';
            ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 6); ctx.fill();
          } else if (grid[r][c] === 2) {
            ctx.fillStyle = '#b45309';
            ctx.beginPath(); ctx.roundRect(x + 3, y + 3, TILE - 6, TILE - 6, 6); ctx.fill();
          }
        }
      }

      bombs.forEach(b => {
        const x = OX + (b.c + 0.5) * TILE, y = OY + (b.r + 0.5) * TILE;
        ctx.fillStyle = b.fuse % 14 < 7 ? '#ef4444' : '#0f172a';
        ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(x + 6, y - 10, 4, 0, Math.PI * 2); ctx.fill();
      });

      blasts.forEach(bl => {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.85)';
        ctx.beginPath(); ctx.roundRect(OX + bl.c * TILE + 2, OY + bl.r * TILE + 2, TILE - 4, TILE - 4, 8); ctx.fill();
      });

      // Player Mini-Cap
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(player.x, player.y, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(player.x - 4, player.y - 3, 2.5, 0, Math.PI * 2); ctx.arc(player.x + 4, player.y - 3, 2.5, 0, Math.PI * 2); ctx.fill();

      // Bots
      bots.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.arc(b.x, b.y, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(b.x - 4, b.y - 3, 2.5, 0, Math.PI * 2); ctx.arc(b.x + 4, b.y - 3, 2.5, 0, Math.PI * 2); ctx.fill();
      });
    }

    function loop() { update(); draw(); raf = requestAnimationFrame(loop); }
    setupLevel(1);
    loop();

    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); };
  }
};
