window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['obby-mini'] = {
  mount(container, api) {
    container.innerHTML = `
      <div id="om-3d" style="width:100%;height:100%;"></div>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="om-round">Level 1 · Round 1</div>
          <div class="hud-pill" id="om-challenge" style="background:rgba(123,77,255,0.9);">🔨 Savage Hammers</div>
          <div class="hud-pill" id="om-timer">9.0s</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.72);font-weight:700;font-size:0.84rem;text-shadow:0 2px 6px #000;">
          WASD / Arrows to Move · Space to Jump
        </div>
      </div>
      <div class="game-modal hidden" id="om-over">
        <h3>💀 Eliminated!</h3>
        <p id="om-summary"></p>
        <button class="btn-primary" id="om-retry">Play Again</button>
      </div>
    `;

    const mountEl = container.querySelector('#om-3d');
    const roundEl = container.querySelector('#om-round');
    const challengeEl = container.querySelector('#om-challenge');
    const timerEl = container.querySelector('#om-timer');
    const overModal = container.querySelector('#om-over');
    const summaryEl = container.querySelector('#om-summary');

    if (!window.THREE) {
      mountEl.innerHTML = '<div style="padding:40px;text-align:center;color:#f87171;">Three.js failed to load. Check your internet connection.</div>';
      return () => {};
    }

    const W = container.clientWidth || 960;
    const H = container.clientHeight || 540;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1026);
    scene.fog = new THREE.Fog(0x0b1026, 18, 42);

    const camera = new THREE.PerspectiveCamera(52, W / H, 0.1, 100);
    camera.position.set(0, 12.5, 13.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    mountEl.appendChild(renderer.domElement);

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(8, 16, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    // Lava floor below
    const lava = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshBasicMaterial({ color: 0x3b0764 })
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = -3.5;
    scene.add(lava);

    // 3D Obby Character
    const playerGroup = new THREE.Group();
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.85, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
    );
    torso.position.y = 0.9;
    torso.castShadow = true;
    playerGroup.add(torso);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.62, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 })
    );
    head.position.y = 1.65;
    head.castShadow = true;
    playerGroup.add(head);

    const legGeo = new THREE.BoxGeometry(0.3, 0.52, 0.34);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8 });
    const legL = new THREE.Mesh(legGeo, legMat);
    legL.position.set(-0.2, 0.26, 0);
    legL.castShadow = true;
    const legR = new THREE.Mesh(legGeo, legMat);
    legR.position.set(0.2, 0.26, 0);
    legR.castShadow = true;
    playerGroup.add(legL, legR);
    scene.add(playerGroup);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const keys = {};
    let level = 1;
    let round = 1;
    let challenge = 'hammers';
    let timer = 540;
    let alive = true;
    let raf = 0;
    let walkTime = 0;
    let player = { x: 0, z: 0, y: 0, vy: 0, speed: 0.13 };
    let hammers = [];
    let mathData = null;
    let tiles = [];

    const ARENA_HALF_W = 6.5;
    const ARENA_HALF_D = 4.8;

    function clearDynamic() {
      while (dynamicGroup.children.length) {
        const c = dynamicGroup.children.pop();
        dynamicGroup.remove(c);
      }
    }

    function addBaseFloor(color = 0x28354f) {
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(ARENA_HALF_W * 2, 0.6, ARENA_HALF_D * 2),
        new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
      );
      floor.position.y = -0.3;
      floor.receiveShadow = true;
      dynamicGroup.add(floor);
    }

    function setupRound(r) {
      round = r;
      level = Math.floor((r - 1) / 3) + 1;
      api.setMaxLevel(level);
      const modes = ['hammers', 'math', 'tiles'];
      challenge = modes[(r - 1) % modes.length];
      timer = challenge === 'math' ? 360 : 500;
      roundEl.textContent = `Level ${level} · Round ${round}`;

      player = { x: 0, z: 0, y: 0, vy: 0, speed: 0.13 + Math.min(0.04, level * 0.008) };
      playerGroup.position.set(0, 0, 0);
      clearDynamic();
      hammers = [];
      tiles = [];
      mathData = null;

      if (challenge === 'hammers') {
        addBaseFloor(0x1e293b);
        challengeEl.textContent = `🔨 Lvl ${level} Savage Hammers — Jump & Dodge!`;
        const count = Math.min(5, 2 + level);
        for (let i = 0; i < count; i++) {
          const pivot = new THREE.Group();
          const px = -4.5 + (i * 9) / Math.max(1, count - 1);
          pivot.position.set(count === 1 ? 0 : px, 0.65, 0);

          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.25, 1.3, 12),
            new THREE.MeshStandardMaterial({ color: 0x64748b })
          );
          pivot.add(post);

          const arm = new THREE.Mesh(
            new THREE.BoxGeometry(3.2, 0.2, 0.2),
            new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
          );
          arm.position.x = 1.6;
          pivot.add(arm);

          const headMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.48, 0.48, 1.1, 14),
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x7f1d1d, emissiveIntensity: 0.4 })
          );
          headMesh.rotation.z = Math.PI / 2;
          headMesh.position.x = 3.1;
          headMesh.castShadow = true;
          pivot.add(headMesh);

          dynamicGroup.add(pivot);
          hammers.push({
            pivot,
            x: pivot.position.x,
            z: 0,
            angle: i * 1.2,
            speed: (0.042 + level * 0.008) * (i % 2 === 0 ? 1 : -1),
            len: 3.1
          });
        }
      } else if (challenge === 'math') {
        addBaseFloor(0x1e1b4b);
        const a = 3 + Math.floor(Math.random() * (6 + level * 4));
        const b = 2 + Math.floor(Math.random() * (6 + level * 4));
        const ans = a + b;
        const opts = [ans, ans + 2, ans - 3].sort(() => Math.random() - 0.5);

        const pads = opts.map((val, idx) => {
          const px = -4 + idx * 4;
          const pz = 0;
          const padMesh = new THREE.Mesh(
            new THREE.BoxGeometry(2.8, 0.25, 3.2),
            new THREE.MeshStandardMaterial({ color: 0x4f46e5, emissive: 0x312e81, emissiveIntensity: 0.4 })
          );
          padMesh.position.set(px, 0.12, pz);
          padMesh.receiveShadow = true;
          dynamicGroup.add(padMesh);

          // Number label sprite on pad
          const c = document.createElement('canvas');
          c.width = 128; c.height = 128;
          const cx = c.getContext('2d');
          cx.fillStyle = '#ffffff';
          cx.font = 'bold 64px sans-serif';
          cx.textAlign = 'center';
          cx.textBaseline = 'middle';
          cx.fillText(String(val), 64, 64);
          const tex = new THREE.CanvasTexture(c);
          const label = new THREE.Mesh(
            new THREE.PlaneGeometry(2.0, 2.0),
            new THREE.MeshBasicMaterial({ map: tex, transparent: true })
          );
          label.rotation.x = -Math.PI / 2;
          label.position.set(px, 0.26, pz);
          dynamicGroup.add(label);

          return { x: px, z: pz, hw: 1.4, hd: 1.6, val };
        });

        mathData = { prompt: `${a} + ${b} = ?`, ans, pads };
        challengeEl.textContent = `🧮 Math Spikes: ${mathData.prompt}`;
      } else {
        challengeEl.textContent = `🟥 Lvl ${level} Falling Tiles — Keep Moving!`;
        const cols = 7, rows = 5;
        const tw = 1.75, td = 1.75;
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const tx = -((cols - 1) * tw) / 2 + col * tw;
            const tz = -((rows - 1) * td) / 2 + row * td;
            const mat = new THREE.MeshStandardMaterial({
              color: (row + col) % 2 === 0 ? 0x6366f1 : 0x8b5cf6,
              roughness: 0.45
            });
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(tw - 0.14, 0.4, td - 0.14), mat);
            mesh.position.set(tx, -0.2, tz);
            mesh.receiveShadow = true;
            dynamicGroup.add(mesh);
            tiles.push({ mesh, mat, x: tx, z: tz, hw: tw / 2, hd: td / 2, state: 'solid', cd: 0 });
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
      summaryEl.textContent = `${reason} Reached Level ${level}, Round ${round} (Best: ${best} rounds).`;
      overModal.classList.remove('hidden');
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

    container.querySelector('#om-retry').addEventListener('click', resetGame);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    function update() {
      if (!alive) return;

      let dx = 0, dz = 0;
      if (keys.KeyA || keys.ArrowLeft) dx -= 1;
      if (keys.KeyD || keys.ArrowRight) dx += 1;
      if (keys.KeyW || keys.ArrowUp) dz -= 1;
      if (keys.KeyS || keys.ArrowDown) dz += 1;
      if (dx !== 0 && dz !== 0) { dx *= 0.707; dz *= 0.707; }

      player.x = Math.max(-ARENA_HALF_W + 0.4, Math.min(ARENA_HALF_W - 0.4, player.x + dx * player.speed));
      player.z = Math.max(-ARENA_HALF_D + 0.4, Math.min(ARENA_HALF_D - 0.4, player.z + dz * player.speed));

      if (dx !== 0 || dz !== 0) {
        walkTime += 0.22;
        legL.rotation.x = Math.sin(walkTime) * 0.55;
        legR.rotation.x = -Math.sin(walkTime) * 0.55;
        playerGroup.rotation.y = Math.atan2(dx, dz);
      } else {
        legL.rotation.x = 0;
        legR.rotation.x = 0;
      }

      if (player.y > 0 || player.vy > 0) {
        player.y += player.vy;
        player.vy -= 0.015;
        if (player.y <= 0) { player.y = 0; player.vy = 0; }
      }
      playerGroup.position.set(player.x, player.y, player.z);

      timer--;
      timerEl.textContent = `${Math.max(0, timer / 60).toFixed(1)}s`;

      if (challenge === 'hammers') {
        for (const h of hammers) {
          h.angle += h.speed;
          h.pivot.rotation.y = -h.angle;
          const hx = h.x + Math.cos(h.angle) * h.len;
          const hz = h.z + Math.sin(h.angle) * h.len;
          if (player.y < 0.75 && Math.hypot(player.x - hx, player.z - hz) < 0.85) {
            die('Smashed by a 3D Savage Hammer!');
            return;
          }
        }
      } else if (challenge === 'tiles') {
        let onSafe = false;
        for (const t of tiles) {
          if (t.state === 'cracking') {
            t.cd--;
            t.mesh.position.y = -0.2 + Math.sin(t.cd * 1.1) * 0.04;
            if (t.cd <= 0) t.state = 'falling';
          } else if (t.state === 'falling') {
            t.mesh.position.y -= 0.14;
            t.mesh.rotation.x += 0.05;
            if (t.mesh.position.y < -4) t.state = 'gone';
          }
          if (player.y < 0.15 && t.state !== 'gone' && t.state !== 'falling') {
            if (Math.abs(player.x - t.x) <= t.hw && Math.abs(player.z - t.z) <= t.hd) {
              onSafe = true;
              if (t.state === 'solid') {
                t.state = 'cracking';
                t.cd = Math.max(18, 32 - level * 2);
                t.mat.color.setHex(0xef4444);
              }
            }
          }
        }
        if (player.y < 0.05 && !onSafe) {
          die('Fell through the 3D tiles!');
          return;
        }
      }

      if (timer <= 0) {
        if (challenge === 'math') {
          const ok = mathData.pads.some(p =>
            p.val === mathData.ans &&
            Math.abs(player.x - p.x) <= p.hw &&
            Math.abs(player.z - p.z) <= p.hd
          );
          if (!ok) {
            die(`Wrong pad! ${mathData.prompt} was ${mathData.ans}.`);
            return;
          }
        }
        api.addCoins(10 + level * 2);
        api.audio.win();
        setupRound(round + 1);
      }

      // Subtle camera follow
      camera.position.x += (player.x * 0.35 - camera.position.x) * 0.08;
      camera.lookAt(player.x * 0.25, 0.4, 0);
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
