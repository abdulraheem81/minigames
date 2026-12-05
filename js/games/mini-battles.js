window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['mini-battles'] = {
  mount(container, api) {
    const expert = api.isExpert();
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" style="background:rgba(59,130,246,0.85);" id="mb-p1">P1 (W): 0</div>
          <div style="display:flex;gap:6px;pointer-events:auto;flex-wrap:wrap;justify-content:center;">
            <span class="hud-pill" id="mb-stage" style="background:rgba(123,77,255,0.9);">Lvl 1</span>
            <button class="hud-pill" id="mb-mode-tank" style="cursor:pointer;background:var(--accent);">Tanks</button>
            <button class="hud-pill" id="mb-mode-soccer" style="cursor:pointer;">Soccer</button>
            <button class="hud-pill" id="mb-mode-archery" style="cursor:pointer;">Archery</button>
            <button class="hud-pill" id="mb-ai-toggle" style="cursor:pointer;background:rgba(16,185,129,0.8);">vs AI: ON</button>
          </div>
          <div class="hud-pill" style="background:rgba(239,68,68,0.85);" id="mb-p2">AI (↑): 0</div>
        </div>
        <div style="display:flex;justify-content:space-between;padding:0 12px 6px;pointer-events:none;">
          <button id="mb-btn-p1" class="hud-pill" style="pointer-events:auto;padding:12px 24px;cursor:pointer;background:rgba(59,130,246,0.85);">P1 ACTION (W)</button>
          <button id="mb-btn-p2" class="hud-pill" style="pointer-events:auto;padding:12px 24px;cursor:pointer;background:rgba(239,68,68,0.85);">P2 ACTION (↑)</button>
        </div>
      </div>
      <div class="game-modal hidden" id="mb-win">
        <h3 id="mb-win-text">Player 1 Wins!</h3>
        <p id="mb-win-sub">First to 3 points takes the trophy!</p>
        <button class="btn-primary" id="mb-rematch">Next Level</button>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const p1El = container.querySelector('#mb-p1');
    const p2El = container.querySelector('#mb-p2');
    const stageEl = container.querySelector('#mb-stage');
    const aiToggleBtn = container.querySelector('#mb-ai-toggle');
    const winModal = container.querySelector('#mb-win');
    const winText = container.querySelector('#mb-win-text');
    const winSub = container.querySelector('#mb-win-sub');
    const rematchBtn = container.querySelector('#mb-rematch');

    let mode = 'tank';
    let vsAI = true;
    let level = 1;
    let scores = [0, 0];
    let p1, p2, projectiles, ball, aiTimer = 0, gameOver = false, raf = 0;

    function resetRound() {
      projectiles = [];
      if (mode === 'tank') {
        p1 = { x: 170, y: 270, vx: 0, vy: 0, angle: 0, rotDir: 1, cd: 0 };
        p2 = { x: W - 170, y: 270, vx: 0, vy: 0, angle: Math.PI, rotDir: -1, cd: 0 };
      } else if (mode === 'soccer') {
        p1 = { x: 220, y: 420, vx: 0, vy: 0, grounded: true };
        p2 = { x: W - 220, y: 420, vx: 0, vy: 0, grounded: true };
        ball = { x: W / 2, y: 240, vx: (Math.random() - 0.5) * 3, vy: 0 };
      } else {
        p1 = { x: 130, y: 410, angle: -0.6, dir: 1, cd: 0 };
        p2 = { x: W - 130, y: 410, angle: Math.PI + 0.6, dir: -1, cd: 0 };
      }
    }

    function resetMatch(nextLvl = level) {
      level = nextLvl;
      api.setMaxLevel(level);
      stageEl.textContent = `Lvl ${level}${expert ? ' 🔥' : ''}`;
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
          winSub.textContent = 'First to 3 points takes the round!';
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
        projectiles.push({
          x: actor.x + Math.cos(actor.angle) * 32,
          y: actor.y + Math.sin(actor.angle) * 32,
          vx: Math.cos(actor.angle) * (expert ? 11 : 9),
          vy: Math.sin(actor.angle) * (expert ? 11 : 9),
          owner: idx
        });
        actor.vx -= Math.cos(actor.angle) * 3.8;
        actor.vy -= Math.sin(actor.angle) * 3.8;
        actor.rotDir *= -1;
      } else if (mode === 'soccer') {
        if (actor.grounded) {
          actor.vy = -12.5;
          actor.vx = idx === 0 ? 4.8 : -4.8;
          actor.grounded = false;
          api.audio.jump();
        }
      } else if (mode === 'archery') {
        if (actor.cd > 0) return;
        actor.cd = 26;
        api.audio.slice();
        projectiles.push({
          x: actor.x, y: actor.y - 24,
          vx: Math.cos(actor.angle) * 14,
          vy: Math.sin(actor.angle) * 14,
          owner: idx, gravity: 0.28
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
    rematchBtn.addEventListener('click', () => resetMatch(scores[0] >= 3 ? level + 1 : level));

    function onKeyDown(e) {
      if (e.code === 'KeyW') { e.preventDefault(); triggerAction(0); }
      if (e.code === 'ArrowUp') { e.preventDefault(); if (!vsAI) triggerAction(1); }
    }
    window.addEventListener('keydown', onKeyDown);

    function update() {
      if (gameOver) return;

      if (vsAI) {
        aiTimer++;
        const rate = Math.max(10, (expert ? 18 : 28) - level * 3);
        if (mode === 'tank' && aiTimer % rate === 0) {
          const aimToP1 = Math.atan2(p1.y - p2.y, p1.x - p2.x);
          const diff = Math.abs(Math.atan2(Math.sin(p2.angle - aimToP1), Math.cos(p2.angle - aimToP1)));
          if (diff < 0.48 || aiTimer % (rate * 3) === 0) triggerAction(1);
        } else if (mode === 'soccer' && aiTimer % rate === 0 && ball.x > W * 0.4) {
          triggerAction(1);
        } else if (mode === 'archery' && aiTimer % (rate + 6) === 0) {
          triggerAction(1);
        }
      }

      if (mode === 'tank') {
        [p1, p2].forEach(p => {
          p.angle += 0.045 * p.rotDir;
          p.x += p.vx; p.y += p.vy;
          p.vx *= 0.94; p.vy *= 0.94;
          p.x = Math.max(45, Math.min(W - 45, p.x));
          p.y = Math.max(70, Math.min(H - 45, p.y));
          if (p.cd > 0) p.cd--;
        });
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const b = projectiles[i];
          b.x += b.vx; b.y += b.vy;
          if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) { projectiles.splice(i, 1); continue; }
          const target = b.owner === 0 ? p2 : p1;
          if (Math.hypot(b.x - target.x, b.y - target.y) < 26) { scorePoint(b.owner); break; }
        }
      } else if (mode === 'soccer') {
        [p1, p2].forEach((p, idx) => {
          p.vy += 0.58; p.x += p.vx; p.y += p.vy; p.vx *= 0.96;
          if (p.y >= 420) {
            p.y = 420; p.vy = 0; p.grounded = true;
            const home = idx === 0 ? 220 : W - 220;
            p.x += (home - p.x) * 0.03;
          }
          p.x = Math.max(40, Math.min(W - 40, p.x));
          const dx = ball.x - p.x, dy = ball.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 40) {
            const nx = dx / (dist || 1), ny = dy / (dist || 1);
            ball.vx = nx * 9.5 + p.vx * 0.5;
            ball.vy = ny * 9.5 - 3;
            api.audio.pop(1.1);
          }
        });
        ball.vy += 0.42; ball.x += ball.vx; ball.y += ball.vy; ball.vx *= 0.992;
        if (ball.y > 432) { ball.y = 432; ball.vy *= -0.78; }
        if (ball.y < 40) { ball.y = 40; ball.vy *= -0.78; }
        if (ball.x < 35 && ball.y > 290) { scorePoint(1); return; }
        if (ball.x > W - 35 && ball.y > 290) { scorePoint(0); return; }
        if (ball.x < 24 || ball.x > W - 24) {
          ball.x = Math.max(24, Math.min(W - 24, ball.x));
          ball.vx *= -0.8;
        }
      } else {
        p1.angle += 0.03 * p1.dir;
        if (p1.angle > -0.15 || p1.angle < -1.25) p1.dir *= -1;
        p2.angle += 0.03 * p2.dir;
        if (p2.angle < Math.PI + 0.15 || p2.angle > Math.PI + 1.25) p2.dir *= -1;
        if (p1.cd > 0) p1.cd--;
        if (p2.cd > 0) p2.cd--;

        for (let i = projectiles.length - 1; i >= 0; i--) {
          const a = projectiles[i];
          a.vy += a.gravity; a.x += a.vx; a.y += a.vy;
          if (a.y > 450 || a.x < 0 || a.x > W) { projectiles.splice(i, 1); continue; }
          const target = a.owner === 0 ? p2 : p1;
          if (Math.hypot(a.x - target.x, a.y - (target.y - 10)) < 30) { scorePoint(a.owner); break; }
        }
      }
    }

    function draw() {
      ctx.fillStyle = '#13162b';
      ctx.fillRect(0, 0, W, H);

      if (mode === 'tank') {
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        [{ p: p1, c: '#3b82f6' }, { p: p2, c: '#ef4444' }].forEach(({ p, c }) => {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
          ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-22, -16, 44, 32, 7); ctx.fill();
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(8, -4, 24, 8);
          ctx.restore();
        });
        projectiles.forEach(b => { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill(); });
      } else if (mode === 'soccer') {
        ctx.fillStyle = '#15803d'; ctx.fillRect(0, 445, W, 95);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
        ctx.strokeRect(0, 290, 36, 155); ctx.strokeRect(W - 36, 290, 36, 155);
        ctx.fillStyle = '#3b82f6'; ctx.beginPath(); ctx.arc(p1.x, p1.y, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(p2.x, p2.y, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(ball.x, ball.y, 16, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 445, W, 95);
        [{ p: p1, c: '#3b82f6' }, { p: p2, c: '#ef4444' }].forEach(({ p, c }) => {
          ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(p.x - 16, p.y - 36, 32, 70, 8); ctx.fill();
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(p.x, p.y - 24);
          ctx.lineTo(p.x + Math.cos(p.angle) * 44, p.y - 24 + Math.sin(p.angle) * 44); ctx.stroke();
        });
        projectiles.forEach(a => {
          ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.atan2(a.vy, a.vx));
          ctx.fillStyle = '#facc15'; ctx.fillRect(-14, -2, 28, 4); ctx.restore();
        });
      }
    }

    function loop() { update(); draw(); raf = requestAnimationFrame(loop); }
    resetMatch(1);
    loop();

    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKeyDown); };
  }
};
