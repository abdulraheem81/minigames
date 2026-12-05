window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['falling-tiles'] = {
  mount(container, api) {
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="ft-time">Time: 0.0s</div>
          <div class="hud-pill" id="ft-left">Tiles Left: 0</div>
          <div class="hud-pill" id="ft-best">Best: ${api.getBest()}s</div>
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
    const timeEl = container.querySelector('#ft-time');
    const leftEl = container.querySelector('#ft-left');
    const bestEl = container.querySelector('#ft-best');
    const overModal = container.querySelector('#ft-over');
    const summaryEl = container.querySelector('#ft-summary');

    const keys = {};
    let tiles, player, coins, frames, alive, raf;

    function reset() {
      alive = true;
      frames = 0;
      overModal.classList.add('hidden');
      tiles = [];
      coins = [];
      const cols = 10, rows = 6;
      const tw = 74, th = 62;
      const ox = (W - cols * tw) / 2;
      const oy = (H - rows * th) / 2 + 12;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * tw + 3;
          const y = oy + r * th + 3;
          tiles.push({ x, y, w: tw - 6, h: th - 6, state: 'solid', cd: 0, color: (r + c) % 2 === 0 ? '#7c3aed' : '#db2777' });
          if (Math.random() < 0.14) {
            coins.push({ x: x + (tw - 6) / 2, y: y + (th - 6) / 2, taken: false });
          }
        }
      }
      player = { x: W / 2, y: H / 2, z: 0, vz: 0, speed: 4.4 };
    }

    function onKeyDown(e) {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        if (alive && player.z === 0) {
          player.vz = 7.8;
          api.audio.jump();
        } else if (!alive) {
          reset();
        }
      }
    }
    function onKeyUp(e) { keys[e.code] = false; }

    container.querySelector('#ft-retry').addEventListener('click', reset);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function update() {
      if (!alive) return;
      frames++;

      let dx = 0, dy = 0;
      if (keys.KeyA || keys.ArrowLeft) dx -= 1;
      if (keys.KeyD || keys.ArrowRight) dx += 1;
      if (keys.KeyW || keys.ArrowUp) dy -= 1;
      if (keys.KeyS || keys.ArrowDown) dy += 1;
      if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }

      player.x += dx * player.speed;
      player.y += dy * player.speed;

      if (player.z > 0 || player.vz > 0) {
        player.z += player.vz;
        player.vz -= 0.44;
        if (player.z <= 0) { player.z = 0; player.vz = 0; }
      }

      let solidCount = 0;
      let onAnyTile = false;
      for (const t of tiles) {
        if (t.state === 'cracking') {
          t.cd--;
          if (t.cd <= 0) t.state = 'gone';
        }
        if (t.state !== 'gone') solidCount++;
        if (player.z < 5 && t.state !== 'gone') {
          if (player.x >= t.x && player.x <= t.x + t.w && player.y >= t.y && player.y <= t.y + t.h) {
            onAnyTile = true;
            if (t.state === 'solid') {
              t.state = 'cracking';
              t.cd = 34;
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

      const sec = Math.floor(frames / 6) / 10;
      timeEl.textContent = `Time: ${sec.toFixed(1)}s`;
      leftEl.textContent = `Tiles Left: ${solidCount}`;

      if (player.z === 0 && !onAnyTile) {
        alive = false;
        api.audio.hit();
        const best = api.setBest(Math.floor(sec));
        bestEl.textContent = `Best: ${best}s`;
        summaryEl.textContent = `You survived ${sec.toFixed(1)} seconds!`;
        overModal.classList.remove('hidden');
      }
    }

    function draw() {
      ctx.fillStyle = '#140b24';
      ctx.fillRect(0, 0, W, H);

      for (const t of tiles) {
        if (t.state === 'gone') continue;
        ctx.fillStyle = t.state === 'cracking' ? '#ef4444' : t.color;
        ctx.globalAlpha = t.state === 'cracking' ? 0.55 + 0.45 * Math.sin(t.cd * 0.6) : 1;
        ctx.beginPath();
        ctx.roundRect(t.x, t.y, t.w, t.h, 8);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      for (const c of coins) {
        if (c.taken) continue;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 8, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const py = player.y - player.z;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(player.x, py - 6, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(player.x - 5, py - 9, 2.5, 0, Math.PI * 2);
      ctx.arc(player.x + 5, py - 9, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    function loop() {
      update();
      draw();
      raf = requestAnimationFrame(loop);
    }

    reset();
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }
};
