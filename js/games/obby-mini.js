window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['obby-mini'] = {
  mount(container, api) {
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="om-round">Round 1</div>
          <div class="hud-pill" id="om-challenge" style="background:rgba(123,77,255,0.88);">Savage Hammers!</div>
          <div class="hud-pill" id="om-timer">10.0s</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.65);font-weight:700;font-size:0.84rem;">
          WASD / Arrows to Move &amp; Space to Jump
        </div>
      </div>
      <div class="game-modal hidden" id="om-over">
        <h3>💀 Eliminated!</h3>
        <p id="om-summary"></p>
        <button class="btn-primary" id="om-retry">Play Again</button>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const roundEl = container.querySelector('#om-round');
    const challengeEl = container.querySelector('#om-challenge');
    const timerEl = container.querySelector('#om-timer');
    const overModal = container.querySelector('#om-over');
    const summaryEl = container.querySelector('#om-summary');

    const keys = {};
    let round = 1;
    let challenge = 'hammers';
    let timer = 600;
    let alive = true;
    let raf = 0;
    let player, hammers, mathData, tiles;

    const ARENA = { x: 140, y: 110, w: 680, h: 340 };

    function setupRound(r) {
      round = r;
      const modes = ['hammers', 'math', 'tiles'];
      challenge = modes[(r - 1) % modes.length];
      timer = challenge === 'math' ? 360 : 540;
      roundEl.textContent = `Round ${round}`;

      player = { x: W / 2, y: H / 2, z: 0, vz: 0, speed: 4.5 };

      if (challenge === 'hammers') {
        challengeEl.textContent = '🔨 Savage Hammers — Dodge & Jump!';
        hammers = [];
        const count = Math.min(5, 2 + Math.floor(r / 2));
        for (let i = 0; i < count; i++) {
          hammers.push({
            x: ARENA.x + 80 + (i * 520) / count,
            y: ARENA.y + ARENA.h / 2,
            angle: i * 1.1,
            speed: (0.045 + r * 0.004) * (i % 2 === 0 ? 1 : -1),
            len: 120
          });
        }
      } else if (challenge === 'math') {
        const a = 3 + Math.floor(Math.random() * (6 + r * 2));
        const b = 2 + Math.floor(Math.random() * (6 + r * 2));
        const ans = a + b;
        const wrong1 = ans + (Math.random() < 0.5 ? 2 : -2);
        const wrong2 = ans + (Math.random() < 0.5 ? 4 : -3);
        const opts = [ans, wrong1, wrong2].sort(() => Math.random() - 0.5);
        mathData = {
          prompt: `${a} + ${b} = ?`,
          ans,
          pads: opts.map((val, idx) => ({
            x: ARENA.x + 60 + idx * 210,
            y: ARENA.y + 110,
            w: 140,
            h: 120,
            val
          })),
          triggered: false
        };
        challengeEl.textContent = `🧮 Math Spikes: ${mathData.prompt}`;
      } else {
        challengeEl.textContent = '🟥 Falling Tiles — Keep Moving!';
        tiles = [];
        const cols = 8, rows = 4;
        const tw = ARENA.w / cols, th = ARENA.h / rows;
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            tiles.push({
              x: ARENA.x + col * tw + 2,
              y: ARENA.y + row * th + 2,
              w: tw - 4,
              h: th - 4,
              state: 'solid',
              cd: 0
            });
          }
        }
      }
    }

    function resetGame() {
      alive = true;
      overModal.classList.add('hidden');
      setupRound(1);
    }

    function die(reason) {
      if (!alive) return;
      alive = false;
      api.audio.hit();
      const best = api.setBest(round - 1);
      summaryEl.textContent = `${reason} Reached Round ${round} (Best: ${best} rounds cleared).`;
      overModal.classList.remove('hidden');
    }

    function onKeyDown(e) {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        if (alive && player.z === 0) {
          player.vz = 7.5;
          api.audio.jump();
        } else if (!alive) {
          resetGame();
        }
      }
    }
    function onKeyUp(e) {
      keys[e.code] = false;
    }

    container.querySelector('#om-retry').addEventListener('click', resetGame);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function update() {
      if (!alive) return;

      let dx = 0, dy = 0;
      if (keys.KeyA || keys.ArrowLeft) dx -= 1;
      if (keys.KeyD || keys.ArrowRight) dx += 1;
      if (keys.KeyW || keys.ArrowUp) dy -= 1;
      if (keys.KeyS || keys.ArrowDown) dy += 1;
      if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }

      player.x = Math.max(ARENA.x + 14, Math.min(ARENA.x + ARENA.w - 14, player.x + dx * player.speed));
      player.y = Math.max(ARENA.y + 14, Math.min(ARENA.y + ARENA.h - 14, player.y + dy * player.speed));

      if (player.z > 0 || player.vz > 0) {
        player.z += player.vz;
        player.vz -= 0.45;
        if (player.z <= 0) { player.z = 0; player.vz = 0; }
      }

      timer--;
      timerEl.textContent = `${Math.max(0, timer / 60).toFixed(1)}s`;

      if (challenge === 'hammers') {
        for (const h of hammers) {
          h.angle += h.speed;
          const hx = h.x + Math.cos(h.angle) * h.len;
          const hy = h.y + Math.sin(h.angle) * h.len;
          if (player.z < 18 && Math.hypot(player.x - hx, player.y - hy) < 28) {
            die('Smashed by a Savage Hammer!');
            return;
          }
        }
      } else if (challenge === 'tiles' && player.z < 6) {
        let onSafeTile = false;
        for (const t of tiles) {
          const inside = player.x >= t.x && player.x <= t.x + t.w && player.y >= t.y && player.y <= t.y + t.h;
          if (inside) {
            if (t.state === 'solid') {
              t.state = 'cracking';
              t.cd = 32;
            }
            if (t.state !== 'gone') onSafeTile = true;
          }
        }
        if (!onSafeTile) {
          die('Fell through the tiles!');
          return;
        }
      }

      if (challenge === 'tiles') {
        for (const t of tiles) {
          if (t.state === 'cracking') {
            t.cd--;
            if (t.cd <= 0) t.state = 'gone';
          }
        }
      }

      if (timer <= 0) {
        if (challenge === 'math') {
          const onCorrect = mathData.pads.some(p =>
            p.val === mathData.ans &&
            player.x >= p.x && player.x <= p.x + p.w &&
            player.y >= p.y && player.y <= p.y + p.h
          );
          if (!onCorrect) {
            die(`Wrong answer! ${mathData.prompt} was ${mathData.ans}.`);
            return;
          }
        }
        api.addCoins(10);
        api.audio.win();
        setupRound(round + 1);
      }
    }

    function draw() {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(ARENA.x - 10, ARENA.y - 10, ARENA.w + 20, ARENA.h + 20, 14);
      ctx.fill();

      if (challenge === 'tiles') {
        for (const t of tiles) {
          if (t.state === 'gone') continue;
          ctx.fillStyle = t.state === 'cracking' ? '#ef4444' : '#334155';
          ctx.beginPath();
          ctx.roundRect(t.x, t.y, t.w, t.h, 6);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 10);
        ctx.fill();
      }

      if (challenge === 'math') {
        mathData.pads.forEach(p => {
          ctx.fillStyle = '#4f46e5';
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, p.w, p.h, 12);
          ctx.fill();
          ctx.strokeStyle = '#a5b4fc';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 34px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(p.val, p.x + p.w / 2, p.y + p.h / 2 + 12);
        });
        ctx.textAlign = 'left';
      }

      if (challenge === 'hammers') {
        for (const h of hammers) {
          const hx = h.x + Math.cos(h.angle) * h.len;
          const hy = h.y + Math.sin(h.angle) * h.len;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath(); ctx.arc(hx, hy, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#475569';
          ctx.beginPath(); ctx.arc(h.x, h.y, 10, 0, Math.PI * 2); ctx.fill();
        }
      }

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 12, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const py = player.y - player.z;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(player.x - 12, py - 14, 24, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.roundRect(player.x - 10, py - 30, 20, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(player.x - 5, py - 24, 3, 4);
      ctx.fillRect(player.x + 2, py - 24, 3, 4);
    }

    function loop() {
      update();
      draw();
      raf = requestAnimationFrame(loop);
    }

    resetGame();
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }
};
