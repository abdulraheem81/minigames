window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['eggy-car'] = {
  mount(container, api) {
    container.innerHTML = `
      <div id="ec-3d" style="width:100%;height:100%;"></div>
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

    const mountEl = container.querySelector('#ec-3d');
    const levelEl = container.querySelector('#ec-level');
    const distEl = container.querySelector('#ec-dist');
    const coinsEl = container.querySelector('#ec-coins');
    const bestEl = container.querySelector('#ec-best');
    const overModal = container.querySelector('#ec-over');
    const modalTitle = container.querySelector('#ec-modal-title');
    const summaryEl = container.querySelector('#ec-summary');
    const retryBtn = container.querySelector('#ec-retry');

    if (!window.THREE) {
      mountEl.innerHTML = '<div style="padding:40px;text-align:center;color:#f87171;">Three.js failed to load.</div>';
      return () => {};
    }

    const W = container.clientWidth || 960;
    const H = container.clientHeight || 540;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 150);
    camera.position.set(0, 3.6, 12.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    mountEl.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(8, 16, 10);
    dir.castShadow = true;
    scene.add(dir);

    const THEMES = [
      { name: 'Green Hills', sky: 0x1e3a8a, ground: 0x16a34a, goal: 220, amp: 1.9 },
      { name: 'Sunset Canyon', sky: 0x4c1d95, ground: 0xd97706, goal: 340, amp: 2.3 },
      { name: 'Neon Peaks', sky: 0x090d1e, ground: 0x7c3aed, goal: 480, amp: 2.8 }
    ];

    // 3D Car + Egg
    const carGroup = new THREE.Group();
    const bodyMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.55, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
    );
    bodyMesh.castShadow = true;
    carGroup.add(bodyMesh);

    const cradleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.35, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xfca5a5, roughness: 0.4 })
    );
    cradleMesh.position.y = 0.42;
    carGroup.add(cradleMesh);

    const wheels = [-0.72, 0.72].map(wx => {
      const wg = new THREE.Group();
      wg.position.set(wx, -0.34, 0);
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 1.24, 18),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
      );
      tire.rotation.x = Math.PI / 2;
      const hub = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.12, 1.28),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
      );
      wg.add(tire, hub);
      carGroup.add(wg);
      return wg;
    });

    const eggMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.25 })
    );
    eggMesh.scale.set(0.85, 1.22, 0.85);
    eggMesh.position.set(0, 0.92, 0);
    eggMesh.castShadow = true;
    carGroup.add(eggMesh);
    scene.add(carGroup);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const keys = { left: false, right: false };
    let raf = 0, level = 1, alive = true, wonLevel = false;
    let car, egg, coins, particles, camX = 0, runCoins = 0, maxDist = 0;

    function getTheme() {
      return THEMES[Math.min(level - 1, THEMES.length - 1)];
    }

    function terrainY(x) {
      if (x < 6) return -1.5;
      const t = getTheme();
      const d = x - 6;
      const amp = Math.min(t.amp, 0.9 + d * 0.015);
      return -1.5 + Math.sin(d * (0.21 + level * 0.02)) * amp + Math.sin(d * 0.52) * (amp * 0.38);
    }

    function terrainSlope(x) {
      return (terrainY(x + 0.2) - terrainY(x - 0.2)) / 0.4;
    }

    function clearWorld() {
      while (worldGroup.children.length) worldGroup.remove(worldGroup.children.pop());
    }

    function buildTerrainMesh(maxX, color) {
      const segs = Math.ceil((maxX + 20) / 0.6);
      const geo = new THREE.BufferGeometry();
      const verts = [];
      for (let i = 0; i < segs; i++) {
        const x1 = -10 + i * 0.6;
        const x2 = x1 + 0.6;
        const y1 = terrainY(x1), y2 = terrainY(x2);
        // Top strip
        verts.push(x1, y1, -1.5, x2, y2, -1.5, x1, y1, 1.5);
        verts.push(x2, y2, -1.5, x2, y2, 1.5, x1, y1, 1.5);
        // Front cliff face
        verts.push(x1, y1, 1.5, x2, y2, 1.5, x1, -10, 1.5);
        verts.push(x2, y2, 1.5, x2, -10, 1.5, x1, -10, 1.5);
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.75 }));
      mesh.receiveShadow = true;
      worldGroup.add(mesh);
    }

    function setupLevel(lvl) {
      level = lvl;
      api.setMaxLevel(level);
      alive = true;
      wonLevel = false;
      overModal.classList.add('hidden');
      const t = getTheme();
      scene.background = new THREE.Color(t.sky);
      scene.fog = new THREE.Fog(t.sky, 22, 65);
      levelEl.textContent = `Lvl ${level}: ${t.name}`;
      clearWorld();

      const goalX = t.goal * 0.55;
      buildTerrainMesh(goalX + 18, t.ground);

      // Finish Flag
      const gy = terrainY(goalX);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
      pole.position.set(goalX, gy + 1.6, 0);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.08), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      flag.position.set(goalX + 0.55, gy + 2.8, 0);
      worldGroup.add(pole, flag);

      car = { x: 0, y: terrainY(0) + 0.7, vx: 0, angle: 0, wheelRot: 0 };
      egg = { offset: 0, vel: 0, vy: 0, yOff: 0, detached: false, rot: 0 };
      eggMesh.visible = true;
      eggMesh.position.set(0, 0.92, 0);
      eggMesh.rotation.set(0, 0, 0);

      coins = [];
      for (let cx = 8; cx < goalX - 2; cx += 6 + Math.random() * 4) {
        const cm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.1, 16),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x92400e, emissiveIntensity: 0.4 })
        );
        cm.rotation.x = Math.PI / 2;
        cm.position.set(cx, terrainY(cx) + 1.4, 0);
        worldGroup.add(cm);
        coins.push({ mesh: cm, x: cx, y: terrainY(cx) + 1.4, taken: false });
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

    function onResize() {
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    function crackEgg() {
      if (!alive) return;
      alive = false;
      wonLevel = false;
      eggMesh.visible = false;
      api.audio.hit();
      for (let i = 0; i < 16; i++) {
        const pm = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xfacc15 : 0xfef3c7 })
        );
        pm.position.set(car.x + egg.offset, car.y + 0.6, 0);
        worldGroup.add(pm);
        particles.push({ mesh: pm, vx: (Math.random() - 0.5) * 0.2, vy: Math.random() * 0.18, life: 40 });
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
        const accel = (keys.right ? 0.009 : 0) - (keys.left ? 0.0075 : 0);
        const slope = terrainSlope(car.x);
        car.vx += accel - slope * 0.0085;
        car.vx *= 0.985;
        car.vx = Math.max(-0.24, Math.min(0.38, car.vx));
        car.x = Math.max(-3, car.x + car.vx);
        car.wheelRot -= car.vx * 1.6;

        const targetY = (terrainY(car.x - 0.7) + terrainY(car.x + 0.7)) * 0.5 + 0.68;
        const targetAngle = Math.atan2(terrainY(car.x + 0.7) - terrainY(car.x - 0.7), 1.4);
        car.y += (targetY - car.y) * 0.45;
        car.angle += (targetAngle - car.angle) * 0.35;

        if (!egg.detached) {
          const grav = -Math.sin(car.angle) * 0.018;
          const inert = -accel * 2.1;
          egg.vel += grav + inert;
          egg.vel *= 0.93;
          egg.offset += egg.vel;
          egg.rot = -egg.offset * 0.7;

          if (Math.abs(egg.offset) > 0.62) {
            egg.detached = true;
            egg.vy = 0.06;
          }
        } else {
          egg.vy -= 0.014;
          egg.yOff += egg.vy;
          egg.offset += egg.vel * 1.4;
          egg.rot -= 0.12;
          if (car.y + 0.92 + egg.yOff <= terrainY(car.x + egg.offset) + 0.25) {
            crackEgg();
          }
        }

        carGroup.position.set(car.x, car.y, 0);
        carGroup.rotation.z = car.angle;
        wheels.forEach(w => { w.rotation.z = car.wheelRot; });
        eggMesh.position.set(egg.offset, 0.92 + egg.yOff, 0);
        eggMesh.rotation.z = egg.rot;

        for (const c of coins) {
          if (c.taken) continue;
          c.mesh.rotation.z += 0.06;
          if (Math.hypot(c.x - car.x, c.y - car.y) < 1.35) {
            c.taken = true;
            c.mesh.visible = false;
            runCoins++;
            api.addCoins(1);
            api.audio.coin();
            coinsEl.textContent = `Coins: ${runCoins}`;
          }
        }

        const dist = Math.max(0, Math.floor(car.x / 0.55));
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

      particles.forEach(p => {
        p.mesh.position.x += p.vx;
        p.mesh.position.y += p.vy;
        p.vy -= 0.01;
        p.life--;
      });
      particles = particles.filter(p => p.life > 0);

      camX += (car.x + 2.2 - camX) * 0.12;
      camera.position.x = camX;
      camera.position.y += (car.y + 2.8 - camera.position.y) * 0.08;
      camera.lookAt(camX, car.y + 0.5, 0);
    }

    function loop() {
      update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    }

    setupLevel(1);
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }
};
