window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['eggy-car'] = {
  mount(container, api) {
    const expert = api.isExpert();
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="ec-level">Level 1</div>
          <div class="hud-pill" id="ec-dist">0m / 220m</div>
          <div class="hud-pill" id="ec-coins">Coins: 0</div>
          <div class="hud-pill" id="ec-best">Best: ${api.getBest()}m</div>
        </div>
        <div style="display:flex;justify-content:space-between;pointer-events:none;padding:0 12px 6px;">
          <button id="ec-brake" class="hud-pill" style="pointer-events:auto;padding:12px 22px;cursor:pointer;background:rgba(239,68,68,0.78);">◀ BRAKE (A)</button>
          <button id="ec-gas" class="hud-pill" style="pointer-events:auto;padding:12px 22px;cursor:pointer;background:rgba(34,197,94,0.78);">GAS (D) ▶</button>
        </div>
      </div>
      <div class="game-modal hidden" id="ec-over">
        <h3 id="ec-modal-title">🥚 Egg Cracked!</h3>
        <p id="ec-summary"></p>
        <button class="btn-primary" id="ec-retry">Drive Again</button>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const levelEl = container.querySelector('#ec-level');
    const distEl = container.querySelector('#ec-dist');
    const coinsEl = container.querySelector('#ec-coins');
    const bestEl = container.querySelector('#ec-best');
    const overModal = container.querySelector('#ec-over');
    const modalTitle = container.querySelector('#ec-modal-title');
    const summaryEl = container.querySelector('#ec-summary');
    const retryBtn = container.querySelector('#ec-retry');

    const THEMES = [
      { name: 'Green Hills', skyTop: '#1e3a8a', skyBot: '#38bdf8', ground: '#16a34a', top: '#4ade80', goal: 220, amp: 52 },
      { name: 'Sunset Canyon', skyTop: '#4c1d95', skyBot: '#fb923c', ground: '#b45309', top: '#fbbf24', goal: 340, amp: 66 },
      { name: 'Neon Peaks', skyTop: '#090d1e', skyBot: '#312e81', ground: '#4c1d95', top: '#a855f7', goal: 480, amp: 80 }
    ];

    const keys = { left: false, right: false };
    let raf = 0, level = 1, alive = true, wonLevel = false;
    let car, egg, coins, particles, camX, runCoins = 0, maxDist = 0;

    function getTheme() {
      return THEMES[Math.min(level - 1, THEMES.length - 1)];
    }

    function terrainY(x) {
      if (x < 260) return 380;
      const t = getTheme();
      const d = x - 260;
      const amp = Math.min(t.amp + (expert ? 16 : 0), 28 + d * 0.009);
      return 380 - Math.sin(d * (0.007 + level * 0.0007)) * amp - Math.sin(d * 0.019) * (amp * 0.42);
    }

    function terrainSlope(x) {
      return (terrainY(x + 4) - terrainY(x - 4)) / 8;
    }

    function setupLevel(lvl) {
      level = lvl;
      api.setMaxLevel(level);
      alive = true;
      wonLevel = false;
      overModal.classList.add('hidden');
      const t = getTheme();
      levelEl.textContent = `Lvl ${level}: ${t.name}${expert ? ' 🔥' : ''}`;
      car = { x: 140, y: 350, vx: 0, angle: 0, wheelRot: 0 };
      egg = { offset: 0, vel: 0, vy: 0, yOff: 0, detached: false, rot: 0 };
      coins = [];
      for (let cx = 360; cx < t.goal * 14 + 300; cx += 200 + Math.random() * 120) {
        coins.push({ x: cx, y: terrainY(cx) - 48, taken: false });
      }
      particles = [];
      camX = 0;
      distEl.textContent = `0m / ${t.goal}m`;
      coinsEl.textContent = `Coins: ${runCoins}`;
    }

    function onKeyDown(e) {
      if (['ArrowRight', 'KeyD'].includes(e.code)) { keys.right = true; e.preventDefault(); }
      if (['ArrowLeft', 'KeyA'].includes(e.code)) { keys.left = true; e.preventDefault(); }
      if (e.code === 'Space' && !alive) retryBtn.click();
    }
    function onKeyUp(e) {
      if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = false;
      if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = false;
    }

    const bindBtn = (sel, key) => {
      const el = container.querySelector(sel);
      const down = (e) => { e.preventDefault(); keys[key] = true; };
      const up = () => { keys[key] = false; };
      el.addEventListener('mousedown', down);
      el.addEventListener('touchstart', down, { passive: false });
      window.addEventListener('mouseup', up);
      window.addEventListener('touchend', up);
    };
    bindBtn('#ec-brake', 'left');
    bindBtn('#ec-gas', 'right');
    retryBtn.addEventListener('click', () => {
      if (wonLevel) setupLevel(level + 1);
      else { runCoins = 0; setupLevel(1); }
    });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function crackEgg(wx, wy) {
      if (!alive) return;
      alive = false;
      wonLevel = false;
      api.audio.hit();
      for (let i = 0; i < 22; i++) {
        particles.push({
          x: wx, y: wy,
          vx: (Math.random() - 0.5) * 8,
          vy: -Math.random() * 7 - 1,
          color: i % 3 === 0 ? '#facc15' : '#fef3c7',
          r: 3 + Math.random() * 4,
          life: 45
        });
      }
      const best = api.setBest(maxDist);
      bestEl.textContent = `Best: ${best}m`;
      modalTitle.textContent = '🥚 Egg Cracked!';
      summaryEl.textContent = `Level ${level} · Best: ${best}m · Coins: ${runCoins}`;
      retryBtn.textContent = 'Restart Level 1';
      setTimeout(() => overModal.classList.remove('hidden'), 360);
    }

    function update() {
      const t = getTheme();
      if (alive) {
        const accel = (keys.right ? 0.25 : 0) - (keys.left ? 0.2 : 0);
        const slope = terrainSlope(car.x);
        car.vx += accel - slope * 0.19;
        car.vx *= 0.985;
        car.vx = Math.max(-7.5, Math.min(expert ? 13 : 11.5, car.vx));
        car.x = Math.max(60, car.x + car.vx);
        car.wheelRot += car.vx * 0.08;

        const targetY = (terrainY(car.x - 28) + terrainY(car.x + 28)) * 0.5 - 22;
        const targetAngle = Math.atan2(terrainY(car.x + 28) - terrainY(car.x - 28), 56);
        car.y += (targetY - car.y) * 0.45;
        car.angle += (targetAngle - car.angle) * 0.35;

        if (!egg.detached) {
          const sens = expert ? 1.25 : 1.0;
          const gravityAlongCar = Math.sin(car.angle) * 0.48 * sens;
          const inertialPush = -accel * 0.55 * sens;
          egg.vel += gravityAlongCar + inertialPush;
          egg.vel *= 0.94;
          egg.offset += egg.vel;
          egg.rot = egg.offset * 0.04;

          if (Math.abs(egg.offset) > (expert ? 22 : 26)) {
            egg.detached = true;
            egg.vy = -2.5;
          }
        } else {
          egg.vy += 0.38;
          egg.yOff += egg.vy;
          egg.offset += egg.vel * 1.4;
          egg.rot += 0.12;
          const worldEggX = car.x + Math.cos(car.angle) * egg.offset;
          const worldEggY = car.y - 34 + egg.yOff;
          if (worldEggY >= terrainY(worldEggX) - 10) {
            crackEgg(worldEggX, terrainY(worldEggX) - 8);
          }
        }

        for (const c of coins) {
          if (!c.taken && Math.hypot(c.x - car.x, c.y - car.y) < 46) {
            c.taken = true;
            runCoins++;
            api.addCoins(1);
            api.audio.coin();
            coinsEl.textContent = `Coins: ${runCoins}`;
          }
        }

        const dist = Math.max(0, Math.floor((car.x - 140) / 14));
        if (dist > maxDist) maxDist = dist;
        distEl.textContent = `${dist}m / ${t.goal}m`;

        if (dist >= t.goal) {
          alive = false;
          wonLevel = true;
          api.addWin();
          api.addCoins(15);
          api.audio.win();
          const best = api.setBest(maxDist);
          bestEl.textContent = `Best: ${best}m`;
          modalTitle.textContent = `🏁 Level ${level} Complete!`;
          summaryEl.textContent = `Cleared ${t.name}! +15 bonus coins!`;
          retryBtn.textContent = `Start Level ${level + 1}`;
          overModal.classList.remove('hidden');
        }
      }

      camX += (car.x - 240 - camX) * 0.14;
      particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life--; });
      particles = particles.filter(p => p.life > 0);
    }

    function draw() {
      const t = getTheme();
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, t.skyTop);
      sky.addColorStop(1, t.skyBot);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
      ctx.beginPath();
      ctx.arc(W - 110, 85, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(-camX, 0);

      const goalX = 140 + t.goal * 14;
      const goalY = terrainY(goalX);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(goalX, goalY - 86, 5, 86);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(goalX + 5, goalY - 86, 40, 24);

      ctx.beginPath();
      ctx.moveTo(camX, H);
      for (let x = camX - 20; x <= camX + W + 20; x += 12) ctx.lineTo(x, terrainY(x));
      ctx.lineTo(camX + W + 20, H);
      ctx.closePath();
      ctx.fillStyle = t.ground;
      ctx.fill();

      ctx.beginPath();
      for (let x = camX - 20; x <= camX + W + 20; x += 12) {
        const y = terrainY(x);
        if (x === camX - 20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = t.top;
      ctx.lineWidth = 6;
      ctx.stroke();

      for (const c of coins) {
        if (c.taken || c.x < camX - 40 || c.x > camX + W + 40) continue;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(c.x, c.y, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5; ctx.stroke();
      }

      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.angle);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.roundRect(-44, -14, 88, 26, 8); ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath(); ctx.roundRect(-24, -26, 48, 14, 5); ctx.fill();
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(-16, -28, 32, 4);

      if (alive || !egg.detached) {
        ctx.save();
        ctx.translate(egg.offset, -37 + egg.yOff);
        ctx.rotate(egg.rot);
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.ellipse(0, 0, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }

      [-26, 26].forEach(wx => {
        ctx.save();
        ctx.translate(wx, 14);
        ctx.rotate(car.wheelRot);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-3, -9, 6, 18);
        ctx.fillRect(-9, -3, 18, 6);
        ctx.restore();
      });
      ctx.restore();

      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });

      ctx.restore();
    }

    function loop() {
      update();
      draw();
      raf = requestAnimationFrame(loop);
    }

    setupLevel(1);
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }
};
