window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['mini-mine'] = {
  mount(container, api) {
    const expert = api.isExpert();
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="mm-level">Depth Level 1</div>
          <div class="hud-pill" id="mm-hp">HP: ❤️❤️❤️</div>
          <div class="hud-pill" id="mm-best">Best: Lvl ${api.getBest()}</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.72);font-weight:700;font-size:0.84rem;">
          WASD / Arrows to Dig &amp; Move · Space to Swing Pickaxe at Slimes!
        </div>
      </div>
      <div class="game-modal hidden" id="mm-modal">
        <h3 id="mm-modal-title">⛏️ Deeper!</h3>
        <p id="mm-modal-desc"></p>
        <button class="btn-primary" id="mm-btn">Next Level</button>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const levelEl = container.querySelector('#mm-level');
    const hpEl = container.querySelector('#mm-hp');
    const bestEl = container.querySelector('#mm-best');
    const modal = container.querySelector('#mm-modal');
    const modalTitle = container.querySelector('#mm-modal-title');
    const modalDesc = container.querySelector('#mm-modal-desc');
    const modalBtn = container.querySelector('#mm-btn');

    const COLS = 18, ROWS = 10, TILE = 46;
    const OX = (W - COLS * TILE) / 2, OY = (H - ROWS * TILE) / 2 + 12;

    let level = 1, hp = 3, alive = true, won = false, raf = 0, swingTimer = 0, moveCd = 0;
    let grid, player, slimes, portal;
    const keys = {};

    function setupLevel(lvl) {
      level = lvl;
      api.setMaxLevel(level);
      alive = true;
      won = false;
      modal.classList.add('hidden');
      levelEl.textContent = `Depth Lvl ${level}${expert ? ' 🔥' : ''}`;
      hpEl.textContent = `HP: ${'❤️'.repeat(hp)}`;

      // 0 empty, 1 dirt, 2 rock, 3 gold, 4 diamond
      grid = [];
      for (let r = 0; r < ROWS; r++) {
        grid[r] = [];
        for (let c = 0; c < COLS; c++) {
          if (r === 0 && c < 3) { grid[r][c] = 0; continue; }
          const roll = Math.random();
          if (roll < 0.09) grid[r][c] = 4; // diamond
          else if (roll < 0.24) grid[r][c] = 3; // gold
          else if (roll < 0.36 + level * 0.03) grid[r][c] = 2; // rock
          else grid[r][c] = 1; // dirt
        }
      }

      portal = { c: COLS - 2, r: ROWS - 1 };
      grid[portal.r][portal.c] = 0;

      player = { c: 1, r: 0, dirX: 1, dirY: 0 };
      slimes = [];
      const sCount = Math.min(6, (expert ? 3 : 1) + level);
      for (let i = 0; i < sCount; i++) {
        const sc = 4 + Math.floor(Math.random() * (COLS - 5));
        const sr = 2 + Math.floor(Math.random() * (ROWS - 3));
        grid[sr][sc] = 0;
        slimes.push({ c: sc, r: sr, cd: 30, hp: 1 });
      }
    }

    function tryMove(dc, dr) {
      if (!alive || won) return;
      player.dirX = dc; player.dirY = dr;
      const nc = player.c + dc, nr = player.r + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) return;
      const cell = grid[nr][nc];
      if (cell === 0) {
        player.c = nc; player.r = nr;
      } else {
        if (cell === 3) { api.addCoins(3); api.audio.coin(); }
        else if (cell === 4) { api.addCoins(6); api.audio.coin(); }
        else { api.audio.click(); }
        grid[nr][nc] = 0;
        if (cell !== 2) { player.c = nc; player.r = nr; }
      }

      if (player.c === portal.c && player.r === portal.r) {
        won = true;
        api.addWin();
        api.addCoins(10);
        const best = api.setBest(level + 1);
        bestEl.textContent = `Best: Lvl ${best}`;
        api.audio.win();
        modalTitle.textContent = `⛏️ Depth ${level} Cleared!`;
        modalDesc.textContent = 'Reached the mine portal! +10 bonus coins!';
        modalBtn.textContent = `Descend to Level ${level + 1}`;
        modal.classList.remove('hidden');
      }
    }

    function swingPickaxe() {
      if (!alive || won) return;
      swingTimer = 12;
      api.audio.slice();
      for (let i = slimes.length - 1; i >= 0; i--) {
        const s = slimes[i];
        if (Math.abs(s.c - player.c) <= 1 && Math.abs(s.r - player.r) <= 1) {
          slimes.splice(i, 1);
          api.addCoins(4);
          api.audio.pop(1.2);
        }
      }
    }

    function onKeyDown(e) {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        if (alive && !won) swingPickaxe();
        else modalBtn.click();
      }
    }
    function onKeyUp(e) { keys[e.code] = false; }

    modalBtn.addEventListener('click', () => {
      if (won) setupLevel(level + 1);
      else { hp = 3; setupLevel(1); }
    });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function update() {
      if (!alive || won) return;
      if (swingTimer > 0) swingTimer--;
      if (moveCd > 0) moveCd--;
      else {
        if (keys.KeyA || keys.ArrowLeft) { tryMove(-1, 0); moveCd = 8; }
        else if (keys.KeyD || keys.ArrowRight) { tryMove(1, 0); moveCd = 8; }
        else if (keys.KeyW || keys.ArrowUp) { tryMove(0, -1); moveCd = 8; }
        else if (keys.KeyS || keys.ArrowDown) { tryMove(0, 1); moveCd = 8; }
      }

      for (const s of slimes) {
        s.cd--;
        if (s.cd <= 0) {
          s.cd = Math.max(14, (expert ? 24 : 38) - level * 2);
          const dc = Math.sign(player.c - s.c), dr = Math.sign(player.r - s.r);
          const tryC = s.c + (Math.random() < 0.6 ? dc : 0);
          const tryR = s.r + (tryC === s.c ? dr : 0);
          if (tryC >= 0 && tryC < COLS && tryR >= 0 && tryR < ROWS && grid[tryR][tryC] === 0) {
            s.c = tryC; s.r = tryR;
          }
          if (s.c === player.c && s.r === player.r) {
            hp--;
            api.audio.hit();
            hpEl.textContent = `HP: ${'❤️'.repeat(Math.max(0, hp))}`;
            if (hp <= 0) {
              alive = false;
              const best = api.setBest(level);
              bestEl.textContent = `Best: Lvl ${best}`;
              modalTitle.textContent = '💀 Defeated Underground!';
              modalDesc.textContent = `Reached Depth Level ${level} (Best: Level ${best}).`;
              modalBtn.textContent = 'Restart Level 1';
              modal.classList.remove('hidden');
            }
          }
        }
      }
    }

    function draw() {
      ctx.fillStyle = '#0d0b14';
      ctx.fillRect(0, 0, W, H);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = OX + c * TILE, y = OY + r * TILE;
          ctx.fillStyle = '#181424';
          ctx.fillRect(x, y, TILE, TILE);
          const cell = grid[r][c];
          if (cell === 1) {
            ctx.fillStyle = '#78350f';
            ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 5); ctx.fill();
          } else if (cell === 2) {
            ctx.fillStyle = '#475569';
            ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 5); ctx.fill();
          } else if (cell === 3) {
            ctx.fillStyle = '#78350f';
            ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 5); ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 9, 0, Math.PI * 2); ctx.fill();
          } else if (cell === 4) {
            ctx.fillStyle = '#334155';
            ctx.beginPath(); ctx.roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 5); ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 9, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // Portal
      const px = OX + (portal.c + 0.5) * TILE, py = OY + (portal.r + 0.5) * TILE;
      ctx.fillStyle = '#a855f7';
      ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 3; ctx.stroke();

      // Slimes
      slimes.forEach(s => {
        const sx = OX + (s.c + 0.5) * TILE, sy = OY + (s.r + 0.5) * TILE;
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(sx, sy + 2, 14, Math.PI, 0); ctx.lineTo(sx + 14, sy + 14); ctx.lineTo(sx - 14, sy + 14); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx - 6, sy + 2, 3, 4); ctx.fillRect(sx + 3, sy + 2, 3, 4);
      });

      // Miner
      const mx = OX + (player.c + 0.5) * TILE, my = OY + (player.r + 0.5) * TILE;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.roundRect(mx - 12, my - 10, 24, 24, 6); ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(mx, my - 10, 10, Math.PI, 0); ctx.fill();

      if (swingTimer > 0) {
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.stroke();
      }
    }

    function loop() { update(); draw(); raf = requestAnimationFrame(loop); }
    setupLevel(1);
    loop();

    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); };
  }
};
