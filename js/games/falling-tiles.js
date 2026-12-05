window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['falling-tiles'] = {
  mount(container, api) {
    const expert = api.isExpert();
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="ft-level">Level 1</div>
          <div class="hud-pill" id="ft-time">Next Level: 15.0s</div>
          <div class="hud-pill" id="ft-best">Best: Lvl ${api.getBest()}</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.65);font-weight:700;font-size:0.84rem;">
          WASD / Arrows to Run &amp; Space to Jump across gaps!
        </div>
      </div>
      <div class="game-modal hidden" id="ft-over">
        <h3>🕳️ Fell Into the Void!</h3>
        <p id="ft-summary"></p>
        <button class="btn-primary" id="ft-retry">Play Again</button>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const levelEl = container.querySelector('#ft-level');
    const timeEl = container.querySelector('#ft-time');
    const bestEl = container.querySelector('#ft-best');
    const overModal = container.querySelector('#ft-over');
    const summaryEl = container.querySelector('#ft-summary');

    const keys = {};
    let level = 1, levelTimer = 900, totalFrames = 0, alive = true, raf = 0;
    let tiles, player, coins;

    function setupLevel(lvl) {
      level = lvl;
      api.setMaxLevel(level);
      levelTimer = 900;
      levelEl.textContent = `Level ${level}${expert ? ' 🔥' : ''}`;
      tiles = [];
      coins = [];
      const cols = Math.max(6, 10 - Math.floor((lvl - 1) / 2));
      const rows = Math.max(4, 6 - Math.floor((lvl - 1) / 3));
      const tw = 74, th = 62;
      const ox = (W - cols * tw) / 2;
      const oy = (H - rows * th) / 2 + 12;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * tw + 3;
          const y = oy + r * th + 3;
          tiles.push({ x, y, w: tw - 6, h: th - 6, state: 'solid', cd: 0, color: (r + c + lvl) % 2 === 0 ? '#7c3aed' : '#db2777' });
          if (Math.random() < 0.15) {
            coins.push({ x: x + (tw - 6) / 2, y: y + (th - 6) / 2, taken: false });
          }
        }
      }
      player = { x: W / 2, y: H / 2, z: 0, vz: 0, speed: expert ? 5.0 : 4.4 };
    }

    function reset() {
      alive = true;
      totalFrames = 0;
      overModal.classList.add('hidden');
      setupLevel(1);
    }

    function onKeyDown(e) {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        if (alive && player.z === 0) { player.vz = 7.8; api.audio.jump(); }
        else if (!alive) reset();
      }
    }
    function onKeyUp(e) { keys[e.code] = false; }

    container.querySelector('#ft-retry').addEventListener('click', reset);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function update() {
      if (!alive) return;
      totalFrames++;
      levelTimer--;
      timeEl.textContent = `Next Level: ${(Math.max(0, levelTimer) / 60).toFixed(1)}s`;

      let dx = 0, dy = 0;
      if (keys.KeyA || keys.ArrowLeft) dx -= 1;
      if (keys.KeyD || keys.ArrowRight) dx += 1;
      if (keys.KeyW || keys.ArrowUp) dy -= 1;
      if (keys.KeyS || keys.ArrowDown) dy += 1;
      if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }

      player.x += dx * player.speed;
      player.y += dy * player.speed;

      if (player.z > 0 || player.vz > 0) {
        player.z += player.vz; player.vz -= 0.44;
        if (player.z <= 0) { player.z = 0; player.vz = 0; }
      }

      let onAnyTile = false;
      for (const t of tiles) {
        if (t.state === 'cracking') { t.cd--; if (t.cd <= 0) t.state = 'gone'; }
        if (player.z < 5 && t.state !== 'gone') {
          if (player.x >= t.x && player.x <= t.x + t.w && player.y >= t.y && player.y <= t.y + t.h) {
            onAnyTile = true;
            if (t.state === 'solid') {
              t.state = 'cracking';
              t.cd = Math.max(14, (expert ? 22 : 34) - level * 2);
            }
          }
        }
      }

      for (const c of coins) {
        if (!c.taken && Math.hypot(c.x - player.x, c.y - player.y) < 26) {
          c.taken = true;
          api.addCoins(2);
          api.audio.coin();
        }
      }

      if (player.z === 0 && !onAnyTile) {
        alive = false;
        api.audio.hit();
        const best = api.setBest(level);
        bestEl.textContent = `Best: Lvl ${best}`;
        summaryEl.textContent = `Reached Level ${level} (${(totalFrames / 60).toFixed(1)}s survived)!`;
        overModal.classList.remove('hidden');
        return;
      }

      if (levelTimer <= 0) {
        api.addWin();
        api.addCoins(12);
        api.audio.win();
        const best = api.setBest(level + 1);
        bestEl.textContent = `Best: Lvl ${best}`;
        setupLevel(level + 1);
      }
    }

    function draw() {
      ctx.fillStyle = '#140b24';
      ctx.fillRect(0, 0, W, H);

      for (const t of tiles) {
        if (t.state === 'gone') continue;
        ctx.fillStyle = t.state === 'cracking' ? '#ef4444' : t.color;
        ctx.globalAlpha = t.state === 'cracking' ? 0.55 + 0.45 * Math.sin(t.cd * 0.6) : 1;
        ctx.beginPath(); ctx.roundRect(t.x, t.y, t.w, t.h, 8); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.stroke();
      }

      for (const c of coins) {
        if (c.taken) continue;
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(player.x, player.y + 8, 14, 7, 0, 0, Math.PI * 2); ctx.fill();

      const py = player.y - player.z;
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(player.x, py - 6, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(player.x - 5, py - 9, 2.5, 0, Math.PI * 2); ctx.arc(player.x + 5, py - 9, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    function loop() { update(); draw(); raf = requestAnimationFrame(loop); }
    reset();
    loop();

    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); };
  }
};
