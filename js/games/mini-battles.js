window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['mini-battles'] = {
  mount(container, api) {
    container.innerHTML = `
      <div id="mb-3d" style="width:100%;height:100%;"></div>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" style="background:rgba(59,130,246,0.88);" id="mb-p1">P1 (W): 0</div>
          <div style="display:flex;gap:6px;pointer-events:auto;flex-wrap:wrap;justify-content:center;">
            <span class="hud-pill" id="mb-stage" style="background:rgba(123,77,255,0.9);">Lvl 1</span>
            <button class="hud-pill" id="mb-mode-tank" style="cursor:pointer;background:var(--accent);">Tanks</button>
            <button class="hud-pill" id="mb-mode-soccer" style="cursor:pointer;">Soccer</button>
            <button class="hud-pill" id="mb-mode-archery" style="cursor:pointer;">Archery</button>
            <button class="hud-pill" id="mb-ai-toggle" style="cursor:pointer;background:rgba(16,185,129,0.85);">vs AI: ON</button>
          </div>
          <div class="hud-pill" style="background:rgba(239,68,68,0.88);" id="mb-p2">AI (↑): 0</div>
        </div>
        <div style="display:flex;justify-content:space-between;padding:0 12px 6px;pointer-events:none;">
          <button id="mb-btn-p1" class="hud-pill" style="pointer-events:auto;padding:12px 24px;cursor:pointer;background:rgba(59,130,246,0.85);">P1 ACTION (W)</button>
          <button id="mb-btn-p2" class="hud-pill" style="pointer-events:auto;padding:12px 24px;cursor:pointer;background:rgba(239,68,68,0.85);">P2 ACTION (↑)</button>
        </div>
      </div>
      <div class="game-modal hidden" id="mb-win">
        <h3 id="mb-win-text">Player 1 Wins!</h3>
        <p id="mb-win-sub">First to 3 points advances!</p>
        <button class="btn-primary" id="mb-rematch">Next Level</button>
      </div>
    `;

    const mountEl = container.querySelector('#mb-3d');
    const p1El = container.querySelector('#mb-p1');
    const p2El = container.querySelector('#mb-p2');
    const stageEl = container.querySelector('#mb-stage');
    const aiToggleBtn = container.querySelector('#mb-ai-toggle');
    const winModal = container.querySelector('#mb-win');
    const winText = container.querySelector('#mb-win-text');
    const winSub = container.querySelector('#mb-win-sub');
    const rematchBtn = container.querySelector('#mb-rematch');

    if (!window.THREE) {
      mountEl.innerHTML = '<div style="padding:40px;text-align:center;color:#f87171;">Three.js failed to load.</div>';
      return () => {};
    }

    const W = container.clientWidth || 960;
    const H = container.clientHeight || 540;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111428);

    const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 100);
    camera.position.set(0, 10.5, 11.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    mountEl.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(6, 14, 9);
    dir.castShadow = true;
    scene.add(dir);

    const arenaGroup = new THREE.Group();
    scene.add(arenaGroup);

    let mode = 'tank';
    let vsAI = true;
    let level = 1;
    let scores = [0, 0];
    let p1, p2, projectiles, ball, aiTimer = 0, gameOver = false, raf = 0;

    function clearArena() {
      while (arenaGroup.children.length) arenaGroup.remove(arenaGroup.children.pop());
    }

    function makeTank(color) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.55, 0.85),
        new THREE.MeshStandardMaterial({ color, roughness: 0.35 })
      );
      body.position.y = 0.28;
      body.castShadow = true;
      const barrel = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.18, 0.18),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
      );
      barrel.position.set(0.55, 0.35, 0);
      g.add(body, barrel);
      arenaGroup.add(g);
      return g;
    }

    function resetRound() {
      clearArena();
      projectiles = [];

      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(15, 0.4, 9.5),
        new THREE.MeshStandardMaterial({ color: mode === 'soccer' ? 0x15803d : 0x1e243d, roughness: 0.75 })
      );
      floor.position.y = -0.2;
      floor.receiveShadow = true;
      arenaGroup.add(floor);

      if (mode === 'tank') {
        camera.position.set(0, 10.5, 11.5);
        camera.lookAt(0, 0, 0);
        p1 = { x: -4.8, z: 0, vx: 0, vz: 0, angle: 0, rotDir: 1, cd: 0, mesh: makeTank(0x3b82f6) };
        p2 = { x: 4.8, z: 0, vx: 0, vz: 0, angle: Math.PI, rotDir: -1, cd: 0, mesh: makeTank(0xef4444) };
      } else if (mode === 'soccer') {
        camera.position.set(0, 5.2, 12.2);
        camera.lookAt(0, 1.2, 0);
        const makePlayer = (x, col) => {
          const m = new THREE.Mesh(
            new THREE.SphereGeometry(0.55, 18, 18),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
          );
          m.position.set(x, 0.55, 0);
          arenaGroup.add(m);
          return { x, y: 0.55, vx: 0, vy: 0, grounded: true, mesh: m };
        };
        p1 = makePlayer(-3.5, 0x3b82f6);
        p2 = makePlayer(3.5, 0xef4444);

        const bm = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 18, 18),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
        );
        bm.position.set(0, 2.5, 0);
        arenaGroup.add(bm);
        ball = { x: 0, y: 2.5, vx: (Math.random() - 0.5) * 0.08, vy: 0, mesh: bm };

        // Goal posts
        [-7.2, 7.2].forEach(gx => {
          const gMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.3, 2.6, 3.2),
            new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true })
          );
          gMesh.position.set(gx, 1.3, 0);
          arenaGroup.add(gMesh);
        });
      } else {
        camera.position.set(0, 4.5, 12.2);
        camera.lookAt(0, 1.4, 0);
        const makeArcher = (x, col, ang, dirSign) => {
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(0.75, 1.5, 0.75),
            new THREE.MeshStandardMaterial({ color: col })
          );
          m.position.set(x, 0.75, 0);
          arenaGroup.add(m);
          return { x, y: 1.2, angle: ang, dir: dirSign, cd: 0, mesh: m };
        };
        p1 = makeArcher(-5.4, 0x3b82f6, 0.65, 1);
        p2 = makeArcher(5.4, 0xef4444, Math.PI - 0.65, -1);
      }
    }

    function resetMatch(nextLvl = level) {
      level = nextLvl;
      api.setMaxLevel(level);
      stageEl.textContent = `Lvl ${level}`;
      scores = [0, 0];
      gameOver = false;
      winModal.classList.add('hidden');
      updateHud();
      resetRound();
    }

    function updateHud() {
      p1El.textContent = `P1 (W): ${scores[0]}`;
      p2El.textContent = `${vsAI ? 'AI' : 'P2'} (↑): ${scores[1]}`;
    }

    function scorePoint(playerIdx) {
      if (gameOver) return;
      scores[playerIdx]++;
      api.audio.win();
      updateHud();
      if (scores[playerIdx] >= 3) {
        gameOver = true;
        if (playerIdx === 0) {
          api.addWin();
          api.addCoins(12 + level * 3);
          api.setBest(api.getBest() + 1);
          winText.textContent = `🏆 Level ${level} Cleared!`;
          winSub.textContent = `Earned +${12 + level * 3} coins! Ready for Level ${level + 1}?`;
          rematchBtn.textContent = `Start Level ${level + 1}`;
        } else {
          winText.textContent = vsAI ? '🤖 AI Wins!' : '🏆 Player 2 Wins!';
          winSub.textContent = 'First to 3 points takes the round.';
          rematchBtn.textContent = 'Retry Level';
        }
        winModal.classList.remove('hidden');
      } else {
        resetRound();
      }
    }

    function triggerAction(idx) {
      if (gameOver) return;
      const actor = idx === 0 ? p1 : p2;
      if (mode === 'tank') {
        if (actor.cd > 0) return;
        actor.cd = 18;
        api.audio.hit();
        const bm = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xfde047 })
        );
        bm.position.set(actor.x + Math.cos(actor.angle) * 0.9, 0.35, actor.z + Math.sin(actor.angle) * 0.9);
        arenaGroup.add(bm);
        projectiles.push({
          x: bm.position.x,
          z: bm.position.z,
          vx: Math.cos(actor.angle) * 0.24,
          vz: Math.sin(actor.angle) * 0.24,
          owner: idx,
          mesh: bm
        });
        actor.vx -= Math.cos(actor.angle) * 0.12;
        actor.vz -= Math.sin(actor.angle) * 0.12;
        actor.rotDir *= -1;
      } else if (mode === 'soccer') {
        if (actor.grounded) {
          actor.vy = 0.28;
          actor.vx = idx === 0 ? 0.13 : -0.13;
          actor.grounded = false;
          api.audio.jump();
        }
      } else if (mode === 'archery') {
        if (actor.cd > 0) return;
        actor.cd = 24;
        api.audio.slice();
        const am = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.08, 0.08),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        am.position.set(actor.x, 1.3, 0);
        arenaGroup.add(am);
        projectiles.push({
          x: actor.x,
          y: 1.3,
          vx: Math.cos(actor.angle) * 0.3,
          vy: Math.sin(actor.angle) * 0.3,
          owner: idx,
          mesh: am
        });
      }
    }

    function setMode(newMode) {
      mode = newMode;
      ['tank', 'soccer', 'archery'].forEach(m => {
        container.querySelector(`#mb-mode-${m}`).style.background = m === mode ? 'var(--accent)' : 'rgba(12,13,20,0.78)';
      });
      resetMatch(1);
    }

    container.querySelector('#mb-mode-tank').addEventListener('click', () => setMode('tank'));
    container.querySelector('#mb-mode-soccer').addEventListener('click', () => setMode('soccer'));
    container.querySelector('#mb-mode-archery').addEventListener('click', () => setMode('archery'));
    aiToggleBtn.addEventListener('click', () => {
      vsAI = !vsAI;
      aiToggleBtn.textContent = `vs AI: ${vsAI ? 'ON' : 'OFF'}`;
      updateHud();
    });
    container.querySelector('#mb-btn-p1').addEventListener('mousedown', () => triggerAction(0));
    container.querySelector('#mb-btn-p2').addEventListener('mousedown', () => { if (!vsAI) triggerAction(1); });
    rematchBtn.addEventListener('click', () => {
      const won = scores[0] >= 3;
      resetMatch(won ? level + 1 : level);
    });

    function onKeyDown(e) {
      if (e.code === 'KeyW') { e.preventDefault(); triggerAction(0); }
      if (e.code === 'ArrowUp') { e.preventDefault(); if (!vsAI) triggerAction(1); }
    }
    function onResize() {
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    function update() {
      if (gameOver) return;

      if (vsAI) {
        aiTimer++;
        const aiRate = Math.max(12, 30 - level * 4);
        if (mode === 'tank' && aiTimer % aiRate === 0) {
          const aim = Math.atan2(p1.z - p2.z, p1.x - p2.x);
          const diff = Math.abs(Math.atan2(Math.sin(p2.angle - aim), Math.cos(p2.angle - aim)));
          if (diff < 0.5 || aiTimer % (aiRate * 3) === 0) triggerAction(1);
        } else if (mode === 'soccer' && aiTimer % aiRate === 0 && ball.x > -1) {
          triggerAction(1);
        } else if (mode === 'archery' && aiTimer % (aiRate + 6) === 0) {
          triggerAction(1);
        }
      }

      if (mode === 'tank') {
        [p1, p2].forEach(p => {
          p.angle += 0.045 * p.rotDir;
          p.x += p.vx; p.z += p.vz;
          p.vx *= 0.92; p.vz *= 0.92;
          p.x = Math.max(-6.6, Math.min(6.6, p.x));
          p.z = Math.max(-4.0, Math.min(4.0, p.z));
          p.mesh.position.set(p.x, 0, p.z);
          p.mesh.rotation.y = -p.angle;
          if (p.cd > 0) p.cd--;
        });
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const b = projectiles[i];
          b.x += b.vx; b.z += b.vz;
          b.mesh.position.set(b.x, 0.35, b.z);
          if (Math.abs(b.x) > 7.5 || Math.abs(b.z) > 4.8) {
            arenaGroup.remove(b.mesh);
            projectiles.splice(i, 1);
            continue;
          }
          const target = b.owner === 0 ? p2 : p1;
          if (Math.hypot(b.x - target.x, b.z - target.z) < 0.72) {
            scorePoint(b.owner);
            break;
          }
        }
      } else if (mode === 'soccer') {
        [p1, p2].forEach((p, idx) => {
          p.vy -= 0.015;
          p.x += p.vx; p.y += p.vy;
          p.vx *= 0.96;
          if (p.y <= 0.55) {
            p.y = 0.55; p.vy = 0; p.grounded = true;
            const home = idx === 0 ? -3.5 : 3.5;
            p.x += (home - p.x) * 0.03;
          }
          p.x = Math.max(-6.8, Math.min(6.8, p.x));
          p.mesh.position.set(p.x, p.y, 0);

          const dx = ball.x - p.x, dy = ball.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.95) {
            const nx = dx / (dist || 1), ny = dy / (dist || 1);
            ball.vx = nx * 0.22 + p.vx * 0.5;
            ball.vy = ny * 0.22 + 0.08;
            api.audio.pop(1.1);
          }
        });
        ball.vy -= 0.011;
        ball.x += ball.vx; ball.y += ball.vy;
        ball.vx *= 0.992;
        if (ball.y < 0.38) { ball.y = 0.38; ball.vy *= -0.78; }
        if (ball.y > 5.5) { ball.y = 5.5; ball.vy *= -0.7; }
        ball.mesh.position.set(ball.x, ball.y, 0);

        if (ball.x < -7.0 && ball.y < 2.7) { scorePoint(1); return; }
        if (ball.x > 7.0 && ball.y < 2.7) { scorePoint(0); return; }
        if (Math.abs(ball.x) > 7.2) {
          ball.x = Math.sign(ball.x) * 7.2;
          ball.vx *= -0.8;
        }
      } else {
        p1.angle += 0.03 * p1.dir;
        if (p1.angle > 1.25 || p1.angle < 0.15) p1.dir *= -1;
        p2.angle += 0.03 * p2.dir;
        if (p2.angle < Math.PI - 1.25 || p2.angle > Math.PI - 0.15) p2.dir *= -1;
        if (p1.cd > 0) p1.cd--;
        if (p2.cd > 0) p2.cd--;

        for (let i = projectiles.length - 1; i >= 0; i--) {
          const a = projectiles[i];
          a.vy -= 0.009;
          a.x += a.vx; a.y += a.vy;
          a.mesh.position.set(a.x, a.y, 0);
          a.mesh.rotation.z = Math.atan2(a.vy, a.vx);
          if (a.y < 0 || Math.abs(a.x) > 8) {
            arenaGroup.remove(a.mesh);
            projectiles.splice(i, 1);
            continue;
          }
          const target = a.owner === 0 ? p2 : p1;
          if (Math.hypot(a.x - target.x, a.y - 0.9) < 0.75) {
            scorePoint(a.owner);
            break;
          }
        }
      }
    }

    function loop() {
      update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    }

    resetMatch(1);
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }
};
