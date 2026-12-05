window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['mini-quiz'] = {
  mount(container, api) {
    container.innerHTML = `
      <div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:22px;background:radial-gradient(circle at top,#221a44,#0f111c);position:relative;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="hud-pill" id="mq-qnum">Question 1 / 10</div>
          <div class="hud-pill" id="mq-streak" style="background:rgba(123,77,255,0.8);">Streak: 0</div>
          <div class="hud-pill" id="mq-score">Score: 0</div>
        </div>
        <div style="height:8px;background:#1e2235;border-radius:99px;overflow:hidden;margin:10px 0;">
          <div id="mq-bar" style="height:100%;width:100%;background:linear-gradient(90deg,#22c55e,#eab308);transition:width 0.1s linear;"></div>
        </div>
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;">
          <div id="mq-prompt" style="font-size:1.75rem;font-weight:800;text-align:center;line-height:1.3;"></div>
          <div id="mq-options" style="display:grid;grid-template-columns:repeat(2,minmax(180px,260px));gap:14px;"></div>
        </div>
        <div class="game-modal hidden" id="mq-end">
          <h3 id="mq-end-title">Quiz Complete!</h3>
          <p id="mq-end-desc"></p>
          <button class="btn-primary" id="mq-retry">Play Again</button>
        </div>
      </div>
    `;

    const qNumEl = container.querySelector('#mq-qnum');
    const streakEl = container.querySelector('#mq-streak');
    const scoreEl = container.querySelector('#mq-score');
    const barEl = container.querySelector('#mq-bar');
    const promptEl = container.querySelector('#mq-prompt');
    const optionsEl = container.querySelector('#mq-options');
    const endModal = container.querySelector('#mq-end');
    const endDesc = container.querySelector('#mq-end-desc');

    let qIdx = 0, score = 0, streak = 0, timeLeft = 100, locked = false, interval = 0;
    let currentQ = null;

    function genQuestion() {
      const kind = Math.floor(Math.random() * 4);
      if (kind === 0) {
        const colors = [
          { name: 'RED', hex: '#ef4444' },
          { name: 'BLUE', hex: '#3b82f6' },
          { name: 'GREEN', hex: '#22c55e' },
          { name: 'YELLOW', hex: '#facc15' }
        ];
        const word = colors[Math.floor(Math.random() * colors.length)];
        const ink = colors[Math.floor(Math.random() * colors.length)];
        return {
          html: `What <span style="text-decoration:underline;">COLOR</span> is the text?<br><span style="font-size:2.6rem;color:${ink.hex};">${word.name}</span>`,
          options: colors.map(c => c.name),
          answer: ink.name
        };
      } else if (kind === 1) {
        const a = 6 + Math.floor(Math.random() * 14);
        const b = 3 + Math.floor(Math.random() * 12);
        const ans = a + b;
        const opts = new Set([ans]);
        while (opts.size < 4) opts.add(ans + Math.floor(Math.random() * 9) - 4);
        return {
          html: `Quick Math:<br><span style="font-size:2.5rem;color:#a78bfa;">${a} + ${b} = ?</span>`,
          options: [...opts].sort(() => Math.random() - 0.5).map(String),
          answer: String(ans)
        };
      } else if (kind === 2) {
        const start = 2 + Math.floor(Math.random() * 5);
        const step = 3 + Math.floor(Math.random() * 6);
        const seq = [start, start + step, start + step * 2, start + step * 3];
        const ans = start + step * 4;
        const opts = new Set([ans]);
        while (opts.size < 4) opts.add(ans + Math.floor(Math.random() * 9) - 4);
        return {
          html: `Next in Sequence:<br><span style="font-size:2.2rem;color:#38bdf8;">${seq.join(', ')}, ?</span>`,
          options: [...opts].sort(() => Math.random() - 0.5).map(String),
          answer: String(ans)
        };
      } else {
        const sets = [
          { items: ['🍎', '🍌', '🍇', '🚗'], ans: '🚗' },
          { items: ['🐶', '🐱', '🦊', '🍕'], ans: '🍕' },
          { items: ['⚽', '🏀', '🎾', '🎸'], ans: '🎸' },
          { items: ['🌍', '🪐', '🌕', '🍔'], ans: '🍔' }
        ];
        const s = sets[Math.floor(Math.random() * sets.length)];
        return {
          html: `Tap the <b>Odd One Out</b>!`,
          options: [...s.items].sort(() => Math.random() - 0.5),
          answer: s.ans
        };
      }
    }

    function loadQ() {
      if (qIdx >= 10) {
        clearInterval(interval);
        const best = api.setBest(score);
        api.addCoins(Math.floor(score / 25));
        api.audio.win();
        endDesc.textContent = `Final Score: ${score} (Best: ${best}). Earned ${Math.floor(score / 25)} coins!`;
        endModal.classList.remove('hidden');
        return;
      }
      locked = false;
      timeLeft = 100;
      qNumEl.textContent = `Question ${qIdx + 1} / 10`;
      currentQ = genQuestion();
      promptEl.innerHTML = currentQ.html;
      optionsEl.innerHTML = '';

      currentQ.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'btn-secondary';
        btn.style.cssText = 'padding:16px 20px;font-size:1.25rem;font-weight:800;border-radius:12px;';
        btn.innerHTML = `<span style="opacity:0.45;font-size:0.85rem;margin-right:8px;">[${i + 1}]</span>${opt}`;
        btn.addEventListener('click', () => pick(opt, btn));
        optionsEl.appendChild(btn);
      });
    }

    function pick(val, btn) {
      if (locked) return;
      locked = true;
      const correct = val === currentQ.answer;
      if (correct) {
        streak++;
        const pts = 100 + streak * 25;
        score += pts;
        api.audio.coin();
        if (btn) btn.style.background = '#16a34a';
      } else {
        streak = 0;
        api.audio.hit();
        if (btn) btn.style.background = '#dc2626';
      }
      streakEl.textContent = `Streak: ${streak}`;
      scoreEl.textContent = `Score: ${score}`;
      qIdx++;
      setTimeout(loadQ, 450);
    }

    function start() {
      qIdx = 0; score = 0; streak = 0;
      endModal.classList.add('hidden');
      streakEl.textContent = 'Streak: 0';
      scoreEl.textContent = 'Score: 0';
      clearInterval(interval);
      loadQ();
      interval = setInterval(() => {
        if (locked) return;
        timeLeft -= 1.25;
        barEl.style.width = `${Math.max(0, timeLeft)}%`;
        if (timeLeft <= 0) pick(null, null);
      }, 100);
    }

    function onKey(e) {
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (idx !== -1 && !locked && currentQ && currentQ.options[idx]) {
        const btns = optionsEl.querySelectorAll('button');
        pick(currentQ.options[idx], btns[idx]);
      }
    }

    container.querySelector('#mq-retry').addEventListener('click', start);
    window.addEventListener('keydown', onKey);
    start();

    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', onKey);
    };
  }
};
