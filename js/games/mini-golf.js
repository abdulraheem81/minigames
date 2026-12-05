window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['mini-golf'] = {
  mount(container, api) {
    const expert = api.isExpert();
    container.innerHTML = `
      <canvas width="960" height="540"></canvas>
      <div class="game-ui-overlay">
        <div class="game-hud">
          <div class="hud-pill" id="mg-hole">Hole 1 / 5</div>
          <div class="hud-pill" id="mg-strokes">Strokes: 0 (Par 3)</div>
          <div class="hud-pill" id="mg-best">Best: ${api.getBest()} pts</div>
        </div>
        <div style="text-align:center;color:rgba(255,255,255,0.72);font-weight:700;font-size:0.84rem;">
          Click &amp; Drag from the ball to aim &amp; putt!
        </div>
      </div>
      <div class="game-modal hidden" id="mg-modal">
        <h3 id="mg-modal-title">⛳ Hole in One!</h3>
        <p id="mg-modal-desc"></p>
        <button class="btn-primary" id="mg-next">Next Hole</button>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const holeEl = container.querySelector('#mg-hole');
    const strokesEl = container.querySelector('#mg-strokes');
    const bestEl = container.querySelector('#mg-best');
    const modal = container.querySelector('#mg-modal');
    const modalTitle = container.querySelector('#mg-modal-title');
    const modalDesc = container.querySelector('#mg-modal-desc');
    const nextBtn = container.querySelector('#mg-next');

    const HOLES = [
      { par: 2, start: { x: 180, y: 270 }, cup: { x: 760, y: 270 }, walls: [], sand: [] },
      { par: 3, start: { x: 160, y: 400 }, cup: { x: 780, y: 140 }, walls: [{ x: 460, y: 180, w: 28, h: 240 }], sand: [{ x: 300, y: 140, r: 44 }] },
      { par: 3, start: { x: 160, y: 150 }, cup: { x: 780, y: 390 }, walls: [{ x: 340, y: 80, w: 26, h: 240 }, { x: 580, y: 220, w: 26, h: 240 }], sand: [{ x: 460, y: 270, r: 48 }] },
      { par: 4, start: { x: 150, y: 270 }, cup: { x: 800, y: 270 }, walls: [{ x: 360, y: 170, w: 28, h: 200 }, { x: 580, y: 80, w: 28, h: 150 }, { x: 580, y: 310, w: 28, h: 150 }], sand: [{ x: 470, y: 140, r: 42 }, { x: 470, y: 400, r: 42 }] },
      { par: 4, start: { x: 150, y: 410 }, cup: { x: 800, y: 130 }, walls: [{ x: 310, y: 200, w: 26, h: 260 }, { x: 490, y: 80, w: 26, h: 250 }, { x: 660, y: 210, w: 26, h: 250 }], sand: [{ x: 400, y: 150, r: 38 }, { x: 580, y: 390, r: 38 }] }
    ];

    let holeIdx = 0, strokes = 0, totalScore = 0, dragging = false, dragPos = null, raf = 0, tick = 0;
    let ball = { x: 0, y: 0, vx: 0, vy: 0, sunk: false };
    let movingWall = null;

    function loadHole(idx) {
      holeIdx = idx % HOLES.length;
      const lvl = idx + 1;
      api.setMaxLevel(lvl);
      const h = HOLES[holeIdx];
      strokes = 0;
      ball = { x: h.start.x, y: h.start.y, vx: 0, vy: 0, sunk: false };
      movingWall = (expert || lvl >= 2) ? { x: 460, y: 220, w: 24, h: 100, baseY: 220, phase: 0 } : null;
      modal.classList.add('hidden');
      holeEl.textContent = `Hole ${lvl}${expert ? ' 🔥' : ''}`;
      strokesEl.textContent = `Strokes: 0 (Par ${h.par})`;
    }

    function getMouse(e) {
      const r = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H };
    }

    function onDown(e) {
      if (ball.sunk || Math.hypot(ball.vx, ball.vy) > 0.25) return;
      const p = getMouse(e);
      if (Math.hypot(p.x - ball.x, p.y - ball.y) < 42) {
        dragging = true;
        dragPos = p;
      }
    }
    function onMove(e) { if (dragging) dragPos = getMouse(e); }
    function onUp() {
      if (!dragging || !dragPos) return;
      dragging = false;
      const dx = ball.x - dragPos.x;
      const dy = ball.y - dragPos.y;
      const dist = Math.min(180, Math.hypot(dx, dy));
      if (dist > 8) {
        const ang = Math.atan2(dy, dx);
        const power = dist * (expert ? 0.115 : 0.095);
        ball.vx = Math.cos(ang) * power;
        ball.vy = Math.sin(ang) * power;
        strokes++;
        api.audio.pop(0.9);
        strokesEl.textContent = `Strokes: ${strokes} (Par ${HOLES[holeIdx].par})`;
      }
      dragPos = null;
    }

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onDown(e); }, { passive: false });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);

    nextBtn.addEventListener('click', () => loadHole(holeIdx + 1));

    function update() {
      tick += 0.04;
      const h = HOLES[holeIdx];
      if (movingWall) {
        movingWall.y = movingWall.baseY + Math.sin(tick * (expert ? 1.6 : 1.0)) * 110;
      }

      if (ball.sunk) return;
      ball.x += ball.vx;
      ball.y += ball.vy;

      // Sand friction
      const inSand = h.sand.some(s => Math.hypot(ball.x - s.x, ball.y - s.y) < s.r);
      const fric = inSand ? 0.88 : 0.976;
      ball.vx *= fric;
      ball.vy *= fric;
      if (Math.hypot(ball.vx, ball.vy) < 0.08) { ball.vx = 0; ball.vy = 0; }

      // Arena bounds (70..890, 70..470)
      if (ball.x < 82) { ball.x = 82; ball.vx *= -0.8; api.audio.click(); }
      if (ball.x > W - 82) { ball.x = W - 82; ball.vx *= -0.8; api.audio.click(); }
      if (ball.y < 82) { ball.y = 82; ball.vy *= -0.8; api.audio.click(); }
      if (ball.y > H - 82) { ball.y = H - 82; ball.vy *= -0.8; api.audio.click(); }

      // Wall collisions
      const allWalls = movingWall ? [...h.walls, movingWall] : h.walls;
      for (const w of allWalls) {
        const cx = Math.max(w.x, Math.min(ball.x, w.x + w.w));
        const cy = Math.max(w.y, Math.min(ball.y, w.y + w.h));
        const dx = ball.x - cx, dy = ball.y - cy;
        if (Math.hypot(dx, dy) < 11) {
          if (Math.abs(dx) > Math.abs(dy)) ball.vx *= -0.82;
          else ball.vy *= -0.82;
          ball.x += ball.vx * 1.4;
          ball.y += ball.vy * 1.4;
          api.audio.click();
        }
      }

      // Cup check
      if (Math.hypot(ball.x - h.cup.x, ball.y - h.cup.y) < 18 && Math.hypot(ball.vx, ball.vy) < (expert ? 6.5 : 8.5)) {
        ball.sunk = true;
        ball.vx = 0; ball.vy = 0;
        const pts = Math.max(50, (h.par + 3 - strokes) * 100);
        totalScore += pts;
        api.addWin();
        api.addCoins(strokes <= h.par ? 12 : 6);
        const best = api.setBest(totalScore);
        bestEl.textContent = `Best: ${best} pts`;
        api.audio.win();
        modalTitle.textContent = strokes === 1 ? '🎯 Hole in One!' : (strokes <= h.par ? '⛳ Under/On Par!' : '⛳ Ball Sunk!');
        modalDesc.textContent = `Finished in ${strokes} strokes (Par ${h.par}). +${pts} pts (Total: ${totalScore})`;
        modal.classList.remove('hidden');
      }
    }

    function draw() {
      const h = HOLES[holeIdx];
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Green turf
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.roundRect(70, 70, W - 140, H - 140, 18); ctx.fill();
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 12; ctx.stroke();

      // Sand traps
      for (const s of h.sand) {
        ctx.fillStyle = '#fde68a';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }

      // Cup & Flag
      ctx.fillStyle = '#090d16';
      ctx.beginPath(); ctx.arc(h.cup.x, h.cup.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(h.cup.x - 1, h.cup.y - 42, 3, 42);
      ctx.beginPath(); ctx.moveTo(h.cup.x + 2, h.cup.y - 42); ctx.lineTo(h.cup.x + 24, h.cup.y - 33); ctx.lineTo(h.cup.x + 2, h.cup.y - 24); ctx.fill();

      // Walls
      const allWalls = movingWall ? [...h.walls, movingWall] : h.walls;
      for (const w of allWalls) {
        ctx.fillStyle = w === movingWall ? '#ef4444' : '#b45309';
        ctx.beginPath(); ctx.roundRect(w.x, w.y, w.w, w.h, 6); ctx.fill();
      }

      // Aim line
      if (dragging && dragPos) {
        const dx = ball.x - dragPos.x, dy = ball.y - dragPos.y;
        const dist = Math.min(180, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y);
        ctx.lineTo(ball.x + Math.cos(ang) * dist, ball.y + Math.sin(ang) * dist);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Ball
      if (!ball.sunk) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(ball.x, ball.y, 10, 0, Math.PI * 2); ctx.fill();
      }
    }

    function loop() { update(); draw(); raf = requestAnimationFrame(loop); }
    loadHole(0);
    loop();

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }
};
