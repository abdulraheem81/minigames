window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['slice-master'] = {
  mount(container, api) {
    container.innerHTML = `
      <div id="sm-3d" style="width:100%;height:100%;"></div>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="sm-score">Score: 0</div>
          <div class="hud-pill" id="sm-level">Level 1</div>
          <div class="hud-pill" id="sm-best">Best: ${api.getBest()}</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.72);font-weight:700;font-size:0.84rem;text-shadow:0 2px 6px #000;">
          Click or Press SPACE to Flip &amp; Slice in 3D!
        </div>
      </div>
      <div class="game-modal hidden" id="sm-modal">
        <h3 id="sm-modal-title">Level Complete!</h3>
        <p id="sm-modal-desc"></p>
        <button class="btn-primary" id="sm-next-btn">Next Level</button>
      </div>
    `;

    const mountEl = container.querySelector('#sm-3d');
    const scoreEl = container.querySelector('#sm-score');
    const levelEl = container.querySelector('#sm-level');
    const bestEl = container.querySelector('#sm-best');
    const modal = container.querySelector('#sm-modal');
    const modalTitle = container.querySelector('#sm-modal-title');
    const modalDesc = container.querySelector('#sm-modal-desc');
    const nextBtn = container.querySelector('#sm-next-btn');

    if (!window.THREE) {
      mountEl.innerHTML = '<div style="padding:40px;text-align:center;color:#f87171;">Three.js failed to load.</div>';
      return () => {};
    }

    const W = container.clientWidth || 960;
    const H = container.clientHeight || 540;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x140a26);
    scene.fog = new THREE.Fog(0x140a26, 18, 45);

    const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 100);
    camera.position.set(0, 2.6, 11.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mountEl.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(5, 12, 8);
    scene.add(dir);

    // 3D Knife
    const knifeGroup = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.35, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.2 })
    );
    blade.position.y = 0.5;
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.58, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x7b4dff, roughness: 0.4 })
    );
    handle.position.y = -0.45;
    knifeGroup.add(blade, handle);
    scene.add(knifeGroup);

    const levelGroup = new THREE.Group();
    scene.add(levelGroup);

    let level = 1;
    let totalScore = 0;
    let levelScore = 0;
    let knife, targets, halves, hazards, finishX, camX, state, raf, tick = 0;

    const COLORS = [0xf43f5e, 0x22d3ee, 0xa855f7, 0xfb923c, 0x4ade80];

    function clearLevel() {
      while (levelGroup.children.length) levelGroup.remove(levelGroup.children.pop());
    }

    function setupLevel(lvl) {
      level = lvl;
      api.setMaxLevel(level);
      levelScore = 0;
      state = 'playing';
      modal.classList.add('hidden');
      levelEl.textContent = `Level ${level}`;
      clearLevel();

      knife = { x: 0, y: 0.2, vx: 0, vy: 0, rot: -0.3, vRot: 0, stuck: true };
      knifeGroup.position.set(0, 0.2, 0);
      knifeGroup.rotation.z = -0.3;

      targets = [];
      halves = [];
      hazards = [];
      camX = 0;

      const count = 8 + lvl * 2;
      let tx = 4.2;
      for (let i = 0; i < count; i++) {
        const y = 1.6 + Math.sin(i * 1.3) * 1.5;
        const col = COLORS[i % COLORS.length];
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.95, 0.95),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
        );
        mesh.position.set(tx, y, 0);
        levelGroup.add(mesh);
        targets.push({ mesh, x: tx, y, baseY: y, col, sliced: false, moving: lvl >= 2 && i % 2 === 1, phase: i });

        if (i > 1 && i % 3 === 0) {
          const hx = tx + 2.1;
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.48, 1.1, 12),
            new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.35 })
          );
          cone.position.set(hx, 0.15, 0);
          levelGroup.add(cone);
          hazards.push({ x: hx, y: 0.15 });
        }
        tx += 4.2;
      }

      finishX = tx + 2.5;

      // Long 3D Floor
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(finishX + 24, 0.8, 4.5),
        new THREE.MeshStandardMaterial({ color: 0x261d40, roughness: 0.7 })
      );
      floor.position.set(finishX / 2 - 2, -0.8, 0);
      levelGroup.add(floor);

      // 3D Finish Multiplier Tower
      [
        { y: 0.4, h: 1.5, col: 0xf59e0b, mult: 2 },
        { y: 2.0, h: 1.5, col: 0x3b82f6, mult: 5 },
        { y: 3.6, h: 1.5, col: 0x10b981, mult: 10 }
      ].forEach(z => {
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, z.h, 1.8),
          new THREE.MeshStandardMaterial({ color: z.col, roughness: 0.3 })
        );
        block.position.set(finishX, z.y, 0);
        levelGroup.add(block);
      });
    }

    function flip() {
      if (state !== 'playing') return;
      api.audio.slice();
      knife.stuck = false;
      knife.vx = 0.145;
      knife.vy = 0.25;
      knife.vRot = -0.24;
    }

    function onKeyDown(e) {
      if (e.code === 'Space') {
        e.preventDefault();
        if (state === 'playing') flip();
        else nextBtn.click();
      }
    }

    function onResize() {
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    }

    mountEl.addEventListener('mousedown', flip);
    mountEl.addEventListener('touchstart', (e) => { e.preventDefault(); flip(); }, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    nextBtn.addEventListener('click', () => {
      if (state === 'dead') {
        totalScore = 0;
        scoreEl.textContent = 'Score: 0';
        setupLevel(1);
      } else {
        setupLevel(level + 1);
      }
    });

    function endRun(win, mult = 1) {
      state = win ? 'won' : 'dead';
      if (win) {
        const gained = levelScore * mult;
        totalScore += gained;
        api.addCoins(Math.max(5, Math.floor(gained / 10)));
        const best = api.setBest(totalScore);
        bestEl.textContent = `Best: ${best}`;
        scoreEl.textContent = `Score: ${totalScore}`;
        api.audio.win();
        modalTitle.textContent = `🎯 x${mult} Multiplier!`;
        modalDesc.textContent = `Level ${level} cleared! +${gained} points (Total: ${totalScore})`;
        nextBtn.textContent = 'Next Level';
      } else {
        api.audio.hit();
        modalTitle.textContent = '💥 Spike Hit!';
        modalDesc.textContent = `Final Score: ${totalScore}. Try again!`;
        nextBtn.textContent = 'Restart Level 1';
      }
      modal.classList.remove('hidden');
    }

    function update() {
      tick += 0.04;
      for (const t of targets) {
        if (t.sliced) continue;
        t.mesh.rotation.y += 0.025;
        t.mesh.rotation.x += 0.015;
        if (t.moving) {
          t.y = t.baseY + Math.sin(tick + t.phase) * 1.1;
          t.mesh.position.y = t.y;
        }
      }

      if (state === 'playing' && !knife.stuck) {
        knife.vy -= 0.012;
        knife.x += knife.vx;
        knife.y += knife.vy;
        knife.rot += knife.vRot;

        if (knife.y <= 0.1 && knife.x < finishX) {
          knife.y = 0.1;
          knife.vx = 0; knife.vy = 0; knife.vRot = 0;
          knife.stuck = true;
          knife.rot = -0.35;
        }
        if (knife.y > 5.2) { knife.y = 5.2; knife.vy *= -0.4; }

        for (const t of targets) {
          if (t.sliced) continue;
          if (Math.hypot(knife.x - t.x, knife.y - t.y) < 1.05) {
            t.sliced = true;
            t.mesh.visible = false;
            levelScore += 10;
            api.audio.pop(1.3);
            scoreEl.textContent = `Score: ${totalScore + levelScore}`;
            [-1, 1].forEach(side => {
              const half = new THREE.Mesh(
                new THREE.BoxGeometry(0.45, 0.9, 0.9),
                new THREE.MeshStandardMaterial({ color: t.col })
              );
              half.position.set(t.x + side * 0.25, t.y, 0);
              levelGroup.add(half);
              halves.push({ mesh: half, vx: side * 0.06, vy: 0.09, vz: (Math.random() - 0.5) * 0.05 });
            });
          }
        }

        for (const h of hazards) {
          if (Math.hypot(knife.x - h.x, knife.y - h.y) < 0.78) {
            endRun(false);
            return;
          }
        }

        if (knife.x >= finishX - 0.6) {
          let mult = 2;
          if (knife.y > 2.8) mult = 10;
          else if (knife.y > 1.3) mult = 5;
          endRun(true, mult);
          return;
        }
      }

      for (const h of halves) {
        h.vy -= 0.01;
        h.mesh.position.x += h.vx;
        h.mesh.position.y += h.vy;
        h.mesh.position.z += h.vz;
        h.mesh.rotation.z += 0.08;
      }

      knifeGroup.position.set(knife.x, knife.y, 0);
      knifeGroup.rotation.z = knife.rot;
      camX += (knife.x + 2.4 - camX) * 0.12;
      camera.position.x = camX;
      camera.lookAt(camX, 1.8, 0);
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
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }
};
