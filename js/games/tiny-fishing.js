window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['tiny-fishing'] = {
  mount(container, api) {
    container.innerHTML = `
      <div id="tf-pixi" style="width:100%;height:100%;"></div>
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

    const mountEl = container.querySelector('#tf-pixi');
    const coinsEl = container.querySelector('#tf-coins');
    const depthEl = container.querySelector('#tf-depth');
    const capEl = container.querySelector('#tf-cap');
    const upgDepthBtn = container.querySelector('#tf-upg-depth');
    const upgCapBtn = container.querySelector('#tf-upg-cap');
    const castBtn = container.querySelector('#tf-cast-btn');

    if (!window.PIXI) {
      mountEl.innerHTML = '<div style="padding:40px;text-align:center;color:#f87171;">PixiJS failed to load.</div>';
      return () => {};
    }

    const W = 960, H = 540;
    const app = new PIXI.Application({
      width: W,
      height: H,
      backgroundColor: 0x0f172a,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true
    });
    app.view.style.width = '100%';
    app.view.style.height = '100%';
    mountEl.appendChild(app.view);

    const world = new PIXI.Container();
    app.stage.addChild(world);

    const WATER_Y = 120;
    const PX_PER_M = 28;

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
    const keys = { left: false, right: false };

    const FISH_TYPES = [
      { name: 'Minnow', color: 0x38bdf8, val: 3, r: 14, minD: 3 },
      { name: 'Clownfish', color: 0xfb923c, val: 6, r: 17, minD: 8 },
      { name: 'Neon Tetra', color: 0xf472b6, val: 10, r: 18, minD: 16 },
      { name: 'Puffer', color: 0xa3e635, val: 16, r: 22, minD: 25 },
      { name: 'Golden Koi', color: 0xfacc15, val: 30, r: 24, minD: 35 }
    ];

    // Static Sky + Sea + Boat
    const bgGfx = new PIXI.Graphics();
    world.addChild(bgGfx);

    const fishLayer = new PIXI.Container();
    world.addChild(fishLayer);

    const lineGfx = new PIXI.Graphics();
    world.addChild(lineGfx);

    const haulText = new PIXI.Text('', {
      fontFamily: 'sans-serif',
      fontSize: 28,
      fontWeight: 'bold',
      fill: 0xfacc15,
      dropShadow: true,
      dropShadowColor: '#000000',
      dropShadowDistance: 3
    });
    haulText.anchor.set(0.5);
    haulText.position.set(W / 2, 200);
    haulText.visible = false;
    app.stage.addChild(haulText);

    function drawStaticWorld() {
      bgGfx.clear();
      // Sky
      bgGfx.beginFill(0x38bdf8);
      bgGfx.drawRect(0, 0, W, WATER_Y);
      bgGfx.endFill();

      // Layered Ocean
      const totalH = (maxDepth + 35) * PX_PER_M;
      bgGfx.beginFill(0x0284c7);
      bgGfx.drawRect(0, WATER_Y, W, totalH * 0.35);
      bgGfx.endFill();
      bgGfx.beginFill(0x0369a1);
      bgGfx.drawRect(0, WATER_Y + totalH * 0.35, W, totalH * 0.35);
      bgGfx.endFill();
      bgGfx.beginFill(0x090d1e);
      bgGfx.drawRect(0, WATER_Y + totalH * 0.7, W, totalH * 0.35);
      bgGfx.endFill();

      // Boat & Fisherman
      bgGfx.beginFill(0xb45309);
      bgGfx.drawPolygon([
        W / 2 - 54, WATER_Y - 10,
        W / 2 + 54, WATER_Y - 10,
        W / 2 + 38, WATER_Y + 14,
        W / 2 - 38, WATER_Y + 14
      ]);
      bgGfx.endFill();

      bgGfx.beginFill(0xfde68a);
      bgGfx.drawCircle(W / 2 - 10, WATER_Y - 26, 11);
      bgGfx.endFill();

      bgGfx.lineStyle(4, 0x78350f);
      bgGfx.moveTo(W / 2 + 4, WATER_Y - 14);
      bgGfx.lineTo(W / 2 + 42, WATER_Y - 36);
      bgGfx.lineStyle(0);
    }

    function createFishGraphic(type) {
      const g = new PIXI.Graphics();
      g.beginFill(type.color);
      g.drawEllipse(0, 0, type.r, type.r * 0.56);
      g.drawPolygon([-type.r + 2, 0, -type.r - 10, -8, -type.r - 10, 8]);
      g.endFill();
      g.beginFill(0x0f172a);
      g.drawCircle(type.r * 0.45, -2, 2.5);
      g.endFill();
      return g;
    }

    function spawnFishes() {
      fishLayer.removeChildren();
      fishes = [];
      const count = Math.floor(maxDepth * 1.4);
      for (let i = 0; i < count; i++) {
        const d = 4 + Math.random() * (maxDepth + 12);
        const eligible = FISH_TYPES.filter(t => d >= t.minD);
        const type = eligible[Math.floor(Math.random() * eligible.length)];
        const gfx = createFishGraphic(type);
        const x = 60 + Math.random() * (W - 120);
        const vx = (Math.random() < 0.5 ? -1 : 1) * (1.0 + Math.random() * 1.6);
        gfx.position.set(x, WATER_Y + d * PX_PER_M);
        gfx.scale.x = vx < 0 ? -1 : 1;
        fishLayer.addChild(gfx);
        fishes.push({ x, depth: d, vx, type, caught: false, gfx });
      }
    }

    function updateHud() {
      coinsEl.textContent = `Coins: $${coins}`;
      depthEl.textContent = `Depth: ${Math.floor(hookDepth)}m / ${maxDepth}m`;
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
      haulText.visible = false;
      hookDepth = 0;
      hookX = W / 2;
      targetX = W / 2;
      caught = [];
      drawStaticWorld();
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
        drawStaticWorld();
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
      const rect = app.view.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width) * W;
    }
    function onTouchMove(e) {
      if (!e.touches[0]) return;
      const rect = app.view.getBoundingClientRect();
      targetX = ((e.touches[0].clientX - rect.left) / rect.width) * W;
    }
    function onCanvasClick() {
      if (state === 'idle') startCast();
    }
    function onKeyDown(e) {
      if (e.code === 'Space' && state === 'idle') { e.preventDefault(); startCast(); }
      if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = true;
      if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = true;
    }
    function onKeyUp(e) {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = false;
    }

    app.view.addEventListener('mousemove', onMouseMove);
    app.view.addEventListener('touchmove', onTouchMove, { passive: true });
    app.view.addEventListener('click', onCanvasClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    app.ticker.add(() => {
      if (keys.left) targetX -= 9;
      if (keys.right) targetX += 9;
      targetX = Math.max(40, Math.min(W - 40, targetX));

      fishes.forEach(f => {
        if (f.caught) return;
        f.x += f.vx;
        if (f.x < 40 || f.x > W - 40) {
          f.vx *= -1;
          f.gfx.scale.x = f.vx < 0 ? -1 : 1;
        }
        f.gfx.x = f.x;
      });

      if (state === 'sinking') {
        hookDepth += 0.34;
        hookX += (targetX - hookX) * 0.14;
        if (hookDepth >= maxDepth) state = 'reeling';
      } else if (state === 'reeling') {
        hookDepth -= 0.24;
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
            haulText.text = `+$${lastHaul} Haul!`;
            haulText.visible = true;
          }
          state = 'summary';
          summaryTimer = 75;
        }
      } else if (state === 'summary') {
        summaryTimer--;
        if (summaryTimer <= 0) {
          haulText.visible = false;
          state = 'idle';
        }
      }

      const hookY = WATER_Y + hookDepth * PX_PER_M;
      caught.forEach((f, idx) => {
        f.gfx.position.set(hookX, hookY + 14 + idx * 18);
      });

      lineGfx.clear();
      lineGfx.lineStyle(2, 0xe2e8f0);
      lineGfx.moveTo(W / 2 + 42, WATER_Y - 36);
      lineGfx.lineTo(hookX, hookY);
      lineGfx.lineStyle(3, 0xf8fafc);
      lineGfx.arc(hookX - 5, hookY + 6, 6, 0, Math.PI);

      const desiredCam = Math.max(0, hookY - H * 0.55);
      camY += (desiredCam - camY) * 0.14;
      world.y = -camY;
      updateHud();
    });

    drawStaticWorld();
    updateHud();

    return () => {
      app.view.removeEventListener('mousemove', onMouseMove);
      app.view.removeEventListener('touchmove', onTouchMove);
      app.view.removeEventListener('click', onCanvasClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      app.destroy(true, { children: true, texture: true, baseTexture: true });
    };
  }
};
