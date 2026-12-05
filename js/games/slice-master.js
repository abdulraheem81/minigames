window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['slice-master'] = {
  mount(container, api) {
    const expert = api.isExpert();
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="sm-score">Score: 0</div>
          <div class="hud-pill" id="sm-level">Level 1</div>
          <div class="hud-pill" id="sm-best">Best: ${api.getBest()}</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.65);font-weight:700;font-size:0.85rem;">
          Click or Press SPACE to Flip &amp; Slice!
        </div>
      </div>
      <div class="game-modal hidden" id="sm-modal">
        <h3 id="sm-modal-title">Level Complete!</h3>
        <p id="sm-modal-desc"></p>
        <button class="btn-primary" id="sm-next-btn">Next Level</button>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const scoreEl = container.querySelector('#sm-score');
    const levelEl = container.querySelector('#sm-level');
    const bestEl = container.querySelector('#sm-best');
    const modal = container.querySelector('#sm-modal');
    const modalTitle = container.querySelector('#sm-modal-title');
    const modalDesc = container.querySelector('#sm-modal-desc');
    const nextBtn = container.querySelector('#sm-next-btn');

    let level = 1;
    let totalScore = 0;
    let levelScore = 0;
    let knife, targets, halves, hazards, finishX, camX, state, raf, tick = 0;

    const COLORS = ['#f43f5e', '#22d3ee', '#a855f7', '#fb923c', '#4ade80'];

    function setupLevel(lvl) {
      level = lvl;
      api.setMaxLevel(level);
      levelScore = 0;
      state = 'playing';
      modal.classList.add('hidden');
      levelEl.textContent = `Level ${level}${expert ? ' 🔥' : ''}`;
      knife = { x: 140, y: 360, vx: 0, vy: 0, angle: -0.3, vAngle: 0, stuck: true };
      targets = [];
      halves = [];
      hazards = [];
      camX = 0;

      const count = 9 + lvl * 2;
      let tx = 310;
      for (let i = 0; i < count; i++) {
        const y = 170 + Math.sin(i * 1.4) * 95 + (Math.random() - 0.5) * 40;
        targets.push({
          x: tx,
          y,
          baseY: y,
          w: 44,
          h: 44,
          color: COLORS[i % COLORS.length],
          sliced: false,
          moving: (expert || lvl >= 2) && i % 2 === 1,
          phase: i,
          val: expert ? 15 : 10
        });
        if (i > 1 && i % (expert ? 2 : 3) === 0) {
          hazards.push({ x: tx + 95, y: 425, r: 22 });
        }
        tx += 195;
      }
      finishX = tx + 110;
    }

    function flip() {
      if (state !== 'playing') return;
      api.audio.slice();
      knife.stuck = false;
      knife.vx = expert ? 6.2 : 5.4;
      knife.vy = -10.5;
      knife.vAngle = 0.28;
    }

    function onKeyDown(e) {
      if (e.code === 'Space') {
        e.preventDefault();
        if (state === 'playing') flip();
        else nextBtn.click();
      }
    }

    canvas.addEventListener('mousedown', flip);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); flip(); }, { passive: false });
    window.addEventListener('keydown', onKeyDown);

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
        api.addWin();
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
      tick += 0.05;
      for (const t of targets) {
        if (!t.sliced && t.moving) {
          t.y = t.baseY + Math.sin(tick + t.phase) * 45;
        }
      }

      if (state === 'playing' && !knife.stuck) {
        knife.vy += 0.44;
        knife.x += knife.vx;
        knife.y += knife.vy;
        knife.angle += knife.vAngle;

        if (knife.y >= 432 && knife.x < finishX) {
          knife.y = 432;
          knife.vx = 0; knife.vy = 0; knife.vAngle = 0;
          knife.stuck = true;
          knife.angle = 0.2;
        }

        if (knife.y < 36) { knife.y = 36; knife.vy *= -0.4; }

        for (const t of targets) {
          if (t.sliced) continue;
          if (Math.abs(knife.x - t.x) < 38 && Math.abs(knife.y - t.y) < 38) {
            t.sliced = true;
            levelScore += t.val;
            api.audio.pop(1.3);
            scoreEl.textContent = `Score: ${totalScore + levelScore}`;
            halves.push(
              { x: t.x, y: t.y, vx: -2.2, vy: -3.5, color: t.color, rot: 0, vr: -0.08, side: -1 },
              { x: t.x, y: t.y, vx: 2.5, vy: -2.5, color: t.color, rot: 0, vr: 0.09, side: 1 }
            );
          }
        }

        for (const h of hazards) {
          if (Math.hypot(knife.x - h.x, knife.y - h.y) < h.r + 18) {
            endRun(false);
            return;
          }
        }

        if (knife.x >= finishX) {
          let mult = 2;
          if (knife.y < 210) mult = 10;
          else if (knife.y < 325) mult = 5;
          endRun(true, mult);
          return;
        }
      }

      halves.forEach(h => { h.x += h.vx; h.y += h.vy; h.vy += 0.35; h.rot += h.vr; });
      halves = halves.filter(h => h.y < H + 60);
      camX += (knife.x - 240 - camX) * 0.14;
    }

    function draw() {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#1e1035');
      grad.addColorStop(1, '#0d0919');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(-camX, 0);

      ctx.fillStyle = '#2e2447';
      ctx.fillRect(camX - 50, 450, W + 100, 90);
      ctx.fillStyle = '#7b4dff';
      ctx.fillRect(camX - 50, 446, W + 100, 4);

      for (const t of targets) {
        if (t.sliced) continue;
        ctx.fillStyle = t.color;
        ctx.beginPath(); ctx.roundRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.stroke();
      }

      for (const h of halves) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);
        ctx.fillStyle = h.color;
        ctx.fillRect(h.side < 0 ? -20 : 2, -20, 18, 40);
        ctx.restore();
      }

      for (const h of hazards) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(h.x - 22, h.y + 20);
        ctx.lineTo(h.x, h.y - 24);
        ctx.lineTo(h.x + 22, h.y + 20);
        ctx.closePath();
        ctx.fill();
      }

      const zones = [
        { y: 90, h: 120, color: '#10b981', label: 'x10' },
        { y: 210, h: 115, color: '#3b82f6', label: 'x5' },
        { y: 325, h: 125, color: '#f59e0b', label: 'x2' }
      ];
      zones.forEach(z => {
        ctx.fillStyle = z.color;
        ctx.beginPath(); ctx.roundRect(finishX, z.y, 76, z.h - 4, 8); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(z.label, finishX + 38, z.y + z.h / 2 + 8);
      });
      ctx.textAlign = 'left';

      ctx.save();
      ctx.translate(knife.x, knife.y);
      ctx.rotate(knife.angle);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.roundRect(-7, -38, 14, 46, 3); ctx.fill();
      ctx.fillStyle = '#7b4dff';
      ctx.beginPath(); ctx.roundRect(-6, 8, 12, 22, 3); ctx.fill();
      ctx.restore();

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
    };
  }
};
