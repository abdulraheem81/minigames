window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['falling-tiles'] = {
  mount(container, api) {
    container.innerHTML = `
      <div id="ft-3d" style="width:100%;height:100%;"></div>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="ft-level">Level 1</div>
          <div class="hud-pill" id="ft-time">Next Level: 15.0s</div>
          <div class="hud-pill" id="ft-best">Best: Lvl ${api.getBest()}</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.72);font-weight:700;font-size:0.84rem;text-shadow:0 2px 6px #000;">
          WASD / Arrows to Run · Space to Jump across 3D gaps!
        </div>
      </div>
      <div class="game-modal hidden" id="ft-over">
        <h3>🕳️ Fell Into the Lava!</h3>
        <p id="ft-summary"></p>
        <button class="btn-primary" id="ft-retry">Play Again</button>
      </div>
    `;

    const mountEl = container.querySelector('#ft-3d');
    const levelEl = container.querySelector('#ft-level');
    const timeEl = container.querySelector('#ft-time');
    const bestEl = container.querySelector('#ft-best');
    const overModal = container.querySelector('#ft-over');
    const summaryEl = container.querySelector('#ft-summary');

    if (!window.THREE) {
      mountEl.innerHTML = '<div style="padding:40px;text-align:center;color:#f87171;">Three.js failed to load.</div>';
      return () => {};
    }

    const W = container.clientWidth || 960;
    const H = container.clientHeight || 540;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x160926);
    scene.fog = new THREE.Fog(0x160926, 16, 40);

    const camera = new THREE.PerspectiveCamera(52, W / H, 0.1, 100);
    camera.position.set(0, 11.5, 11.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    mountEl.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(7, 15, 8);
    dir.castShadow = true;
    scene.add(dir);

    // Glowing Lava
    const lava = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 70),
      new THREE.MeshBasicMaterial({ color: 0x7f1d1d })
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = -4.2;
    scene.add(lava);

    // 3D Player Sphere/Character
    const playerMesh = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.25, metalness: 0.15 })
    );
    body.position.y = 0.45;
    body.castShadow = true;
    playerMesh.add(body);
    scene.add(playerMesh);

    const arenaGroup = new THREE.Group();
    scene.add(arenaGroup);

    const keys = {};
    let level = 1;
    let levelTimer = 900; // 15s per level
    let totalTime = 0;
    let alive = true;
    let raf = 0;
    let player, tiles, coins;

    function clearArena() {
      while (arenaGroup.children.length) {
        arenaGroup.remove(arenaGroup.children.pop());
      }
    }

    function setupLevel(lvl) {
      level = lvl;
      levelTimer = 900;
      levelEl.textContent = `Level ${level}`;
      clearArena();
      tiles = [];
      coins = [];

      const cols = Math.max(6, 9 - Math.floor((lvl - 1) / 2));
      const rows = Math.max(4, 6 - Math.floor((lvl - 1) / 3));
      const spacing = 1.55;
      const palette = [0x8b5cf6, 0xec4899, 0x3b82f6, 0x10b981];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = -((cols - 1) * spacing) / 2 + c * spacing;
          const z = -((rows - 1) * spacing) / 2 + r * spacing;
          const col = palette[(r + c + lvl) % palette.length];
          const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 });
          const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.32, 6), mat);
          mesh.position.set(x, -0.16, z);
          mesh.receiveShadow = true;
          arenaGroup.add(mesh);
          tiles.push({ mesh, mat, x, z, r: 0.78, state: 'solid', cd: 0 });

          if (Math.random() < 0.18) {
            const coinMesh = new THREE.Mesh(
              new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16),
              new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x92400e, emissiveIntensity: 0.4 })
            );
            coinMesh.rotation.x = Math.PI / 2;
            coinMesh.position.set(x, 0.55, z);
            arenaGroup.add(coinMesh);
            coins.push({ mesh: coinMesh, x, z, taken: false });
          }
        }
      }

      player = { x: 0, z: 0, y: 0, vy: 0, speed: 0.125 + Math.min(0.04, lvl * 0.006) };
      playerMesh.position.set(0, 0, 0);
    }

    function resetGame() {
      alive = true;
      totalTime = 0;
      overModal.classList.add('hidden');
      setupLevel(1);
    }

    function onKeyDown(e) {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        if (alive && player.y === 0) {
          player.vy = 0.24;
          api.audio.jump();
        } else if (!alive) {
          resetGame();
        }
      }
    }
    function onKeyUp(e) { keys[e.code] = false; }

    function onResize() {
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    }

    container.querySelector('#ft-retry').addEventListener('click', resetGame);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    function update() {
      if (!alive) return;
      totalTime++;
      levelTimer--;
      timeEl.textContent = `Next Level: ${(Math.max(0, levelTimer) / 60).toFixed(1)}s`;

      let dx = 0, dz = 0;
      if (keys.KeyA || keys.ArrowLeft) dx -= 1;
      if (keys.KeyD || keys.ArrowRight) dx += 1;
      if (keys.KeyW || keys.ArrowUp) dz -= 1;
      if (keys.KeyS || keys.ArrowDown) dz += 1;
      if (dx !== 0 && dz !== 0) { dx *= 0.707; dz *= 0.707; }

      player.x += dx * player.speed;
      player.z += dz * player.speed;

      if (player.y > 0 || player.vy > 0) {
        player.y += player.vy;
        player.vy -= 0.014;
        if (player.y <= 0) { player.y = 0; player.vy = 0; }
      }
      playerMesh.position.set(player.x, player.y, player.z);

      let onTile = false;
      for (const t of tiles) {
        if (t.state === 'cracking') {
          t.cd--;
          t.mesh.position.y = -0.16 + Math.sin(t.cd * 1.2) * 0.04;
          if (t.cd <= 0) t.state = 'falling';
        } else if (t.state === 'falling') {
          t.mesh.position.y -= 0.15;
          t.mesh.rotation.z += 0.06;
          if (t.mesh.position.y < -4.5) t.state = 'gone';
        }

        if (player.y < 0.12 && t.state !== 'gone' && t.state !== 'falling') {
          if (Math.hypot(player.x - t.x, player.z - t.z) <= t.r) {
            onTile = true;
            if (t.state === 'solid') {
              t.state = 'cracking';
              t.cd = Math.max(15, 34 - level * 3);
              t.mat.color.setHex(0xef4444);
            }
          }
        }
      }

      for (const c of coins) {
        if (c.taken) continue;
        c.mesh.rotation.z += 0.06;
        if (Math.hypot(c.x - player.x, c.z - player.z) < 0.8) {
          c.taken = true;
          c.mesh.visible = false;
          api.addCoins(2);
          api.audio.coin();
        }
      }

      if (player.y === 0 && !onTile) {
        alive = false;
        api.audio.hit();
        const best = api.setBest(level);
        bestEl.textContent = `Best: Lvl ${best}`;
        summaryEl.textContent = `Reached Level ${level} (${(totalTime / 60).toFixed(1)}s survived)!`;
        overModal.classList.remove('hidden');
        return;
      }

      if (levelTimer <= 0) {
        api.addCoins(12);
        api.audio.win();
        const best = api.setBest(level + 1);
        bestEl.textContent = `Best: Lvl ${best}`;
        setupLevel(level + 1);
      }

      camera.position.x += (player.x * 0.35 - camera.position.x) * 0.08;
      camera.lookAt(player.x * 0.2, 0, player.z * 0.2);
    }

    function loop() {
      update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    }

    resetGame();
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
