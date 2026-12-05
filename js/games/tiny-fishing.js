window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['tiny-fishing'] = {
  mount(container, api) {
    const expert = api.isExpert();
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="tf-coins">Coins: $0</div>
          <div class="hud-pill" id="tf-depth">Depth: 0m / 30m</div>
          <div class="hud-pill" id="tf-cap">Hook: 0 / 3</div>
        </div>
        <div style="display:flex;justify-content:center;gap:10px;pointer-events:none;padding-bottom:6px;">
          <button class="hud-pill" id="tf-upg-depth" style="pointer-events:auto;cursor:pointer;background:rgba(123,77,255,0.88);">+Depth ($15)</button>
          <button class="hud-pill" id="tf-upg-cap" style="pointer-events:auto;cursor:pointer;background:rgba(16,185,129,0.88);">+Capacity ($25)</button>
          <button class="hud-pill" id="tf-cast-btn" style="pointer-events:auto;cursor:pointer;background:rgba(245,158,11,0.92);color:#111;">🎣 CAST LINE</button>
        </div>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;

    const coinsEl = container.querySelector('#tf-coins');
    const depthEl = container.querySelector('#tf-depth');
    const capEl = container.querySelector('#tf-cap');
    const upgDepthBtn = container.querySelector('#tf-upg-depth');
    const upgCapBtn = container.querySelector('#tf-upg-cap');
    const castBtn = container.querySelector('#tf-cast-btn');

    let coins = 0;
    let maxDepth = 30;
    let depthCost = 15;
    let maxCap = 3;
    let capCost = 25;
    let level = 1;

    let state = 'idle';
    let hookX = W / 2;
    let targetX = W / 2;
    let hookDepth = 0;
    let camY = 0;
    let fishes = [];
    let caught = [];
    let summaryTimer = 0;
    let lastHaul = 0;
    let raf = 0;
    const keys = { left: false, right: false };

    const FISH_TYPES = [
      { name: 'Minnow', color: '#38bdf8', val: 3, r: 14, minD: 3 },
      { name: 'Clownfish', color: '#fb923c', val: 6, r: 17, minD: 8 },
      { name: 'Neon Tetra', color: '#f472b6', val: 10, r: 18, minD: 16 },
      { name: 'Puffer', color: '#a3e635', val: 16, r: 22, minD: 25 },
      { name: 'Golden Koi', color: '#facc15', val: 30, r: 24, minD: 35 }
    ];

    function spawnFishes() {
      fishes = [];
      const count = Math.floor(maxDepth * 1.4);
      const speedMult = expert ? 1.55 : 1.0;
      for (let i = 0; i < count; i++) {
        const d = 4 + Math.random() * (maxDepth + 12);
        const eligible = FISH_TYPES.filter(t => d >= t.minD);
        const type = eligible[Math.floor(Math.random() * eligible.length)];
        fishes.push({
          x: 60 + Math.random() * (W - 120),
          depth: d,
          vx: (Math.random() < 0.5 ? -1 : 1) * (1.0 + Math.random() * 1.6) * speedMult,
          type,
          caught: false
        });
      }
    }

    function updateHud() {
      coinsEl.textContent = `Coins: $${coins}`;
      depthEl.textContent = `Lvl ${level} · ${Math.floor(hookDepth)}m / ${maxDepth}m`;
      capEl.textContent = `Hook: ${caught.length} / ${maxCap}`;
      upgDepthBtn.textContent = `+Depth ($${depthCost})`;
      upgCapBtn.textContent = `+Capacity ($${capCost})`;
      castBtn.style.display = state === 'idle' ? 'inline-block' : 'none';
      upgDepthBtn.style.display = state === 'idle' ? 'inline-block' : 'none';
      upgCapBtn.style.display = state === 'idle' ? 'inline-block' : 'none';
    }

    function startCast() {
      if (state !== 'idle') return;
      api.audio.jump();
      hookDepth = 0;
      hookX = W / 2;
      targetX = W / 2;
      caught = [];
      spawnFishes();
      state = 'sinking';
      updateHud();
    }

    upgDepthBtn.addEventListener('click', () => {
      if (coins >= depthCost) {
        coins -= depthCost;
        maxDepth += 15;
        level += 1;
        api.setMaxLevel(level);
        depthCost = Math.round(depthCost * 1.6);
        api.audio.win();
        updateHud();
      } else {
        api.audio.hit();
      }
    });

    upgCapBtn.addEventListener('click', () => {
      if (coins >= capCost) {
        coins -= capCost;
        maxCap += 1;
        capCost = Math.round(capCost * 1.7);
        api.audio.win();
        updateHud();
      } else {
        api.audio.hit();
      }
    });

    castBtn.addEventListener('click', startCast);

    function onMouseMove(e) {
      const rect = canvas.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width) * W;
    }
    function onTouchMove(e) {
      if (!e.touches[0]) return;
      const rect = canvas.getBoundingClientRect();
      targetX = ((e.touches[0].clientX - rect.left) / rect.width) * W;
    }
    function onCanvasClick() { if (state === 'idle') startCast(); }
    function onKeyDown(e) {
      if (e.code === 'Space' && state === 'idle') { e.preventDefault(); startCast(); }
      if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = true;
      if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = true;
    }
    function onKeyUp(e) {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = false;
    }

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('touchmove', onTouchMove, { passive: true });
    canvas.addEventListener('click', onCanvasClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const PX_PER_M = 28;
    const WATER_Y = 120;

    function update() {
      if (keys.left) targetX -= 9;
      if (keys.right) targetX += 9;
      targetX = Math.max(40, Math.min(W - 40, targetX));

      fishes.forEach(f => {
        if (f.caught) return;
        f.x += f.vx;
        if (f.x < 40 || f.x > W - 40) f.vx *= -1;
      });

      if (state === 'sinking') {
        hookDepth += expert ? 0.42 : 0.34;
        hookX += (targetX - hookX) * 0.14;
        if (hookDepth >= maxDepth) state = 'reeling';
      } else if (state === 'reeling') {
        hookDepth -= expert ? 0.30 : 0.24;
        hookX += (targetX - hookX) * 0.22;

        if (caught.length < maxCap) {
          for (const f of fishes) {
            if (f.caught) continue;
            const fy = WATER_Y + f.depth * PX_PER_M;
            const hy = WATER_Y + hookDepth * PX_PER_M;
            if (Math.hypot(f.x - hookX, fy - hy) < f.type.r + 16) {
              f.caught = true;
              caught.push(f);
              api.audio.coin();
              if (caught.length >= maxCap) break;
            }
          }
        }

        if (hookDepth <= 0) {
          hookDepth = 0;
          lastHaul = caught.reduce((s, f) => s + f.type.val, 0);
          if (lastHaul > 0) {
            coins += lastHaul;
            api.addCoins(lastHaul);
            api.setBest(coins);
            api.addWin();
            api.audio.win();
          }
          state = 'summary';
          summaryTimer = 80;
        }
      } else if (state === 'summary') {
        summaryTimer--;
        if (summaryTimer <= 0) state = 'idle';
      }

      const hookWorldY = WATER_Y + hookDepth * PX_PER_M;
      const desiredCam = Math.max(0, hookWorldY - H * 0.55);
      camY += (desiredCam - camY) * 0.14;
      updateHud();
    }

    function drawFish(x, y, dir, type) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir < 0 ? -1 : 1, 1);
      ctx.fillStyle = type.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, type.r, type.r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-type.r + 2, 0);
      ctx.lineTo(-type.r - 10, -8);
      ctx.lineTo(-type.r - 10, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(type.r * 0.45, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function draw() {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(0, -camY);

      const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, WATER_Y);

      const sea = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + (maxDepth + 20) * PX_PER_M);
      sea.addColorStop(0, '#0284c7');
      sea.addColorStop(0.5, '#0369a1');
      sea.addColorStop(1, '#090d1e');
      ctx.fillStyle = sea;
      ctx.fillRect(0, WATER_Y, W, (maxDepth + 30) * PX_PER_M);

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.font = 'bold 13px sans-serif';
      for (let m = 10; m <= maxDepth + 10; m += 10) {
        const y = WATER_Y + m * PX_PER_M;
        ctx.fillRect(0, y, W, 1);
        ctx.fillText(`${m}m`, 14, y - 6);
      }

      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(W / 2 - 54, WATER_Y - 10);
      ctx.lineTo(W / 2 + 54, WATER_Y - 10);
      ctx.lineTo(W / 2 + 38, WATER_Y + 14);
      ctx.lineTo(W / 2 - 38, WATER_Y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(W / 2 - 10, WATER_Y - 26, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(W / 2 + 4, WATER_Y - 14); ctx.lineTo(W / 2 + 42, WATER_Y - 36); ctx.stroke();

      const hookY = WATER_Y + hookDepth * PX_PER_M;
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2 + 42, WATER_Y - 36); ctx.lineTo(hookX, hookY); ctx.stroke();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hookX - 5, hookY + 6, 6, 0, Math.PI); ctx.stroke();

      for (const f of fishes) {
        if (f.caught) continue;
        drawFish(f.x, WATER_Y + f.depth * PX_PER_M, f.vx, f.type);
      }
      caught.forEach((f, idx) => drawFish(hookX, hookY + 14 + idx * 18, 1, f.type));

      ctx.restore();

      if (state === 'summary' && lastHaul > 0) {
        ctx.fillStyle = 'rgba(12,13,20,0.75)';
        ctx.beginPath(); ctx.roundRect(W / 2 - 140, 180, 280, 70, 14); ctx.fill();
        ctx.fillStyle = '#facc15'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`+$${lastHaul} Haul!`, W / 2, 224);
        ctx.textAlign = 'left';
      }
    }

    function loop() {
      update();
      draw();
      raf = requestAnimationFrame(loop);
    }

    updateHud();
    loop();

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('click', onCanvasClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }
};
