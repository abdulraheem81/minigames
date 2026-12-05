window.MINI_GAMES = window.MINI_GAMES || {};

window.MINI_GAMES['asmr-fidget'] = {
  mount(container, api) {
    container.innerHTML = `
      <div style="width:100%;height:100%;display:flex;flex-direction:column;background:linear-gradient(135deg,#181326,#10121d);padding:16px;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div style="display:flex;gap:8px;">
            <button class="pill active" data-toy="popit">🫧 Pop It</button>
            <button class="pill" data-toy="soap">🧼 Soap Cutting</button>
            <button class="pill" data-toy="keys">⌨️ Mech Keys</button>
          </div>
          <div class="hud-pill" id="asmr-count">Pops: 0</div>
        </div>
        <div id="asmr-stage" style="flex:1;display:flex;align-items:center;justify-content:center;position:relative;"></div>
      </div>
    `;

    const stage = container.querySelector('#asmr-stage');
    const countEl = container.querySelector('#asmr-count');
    const pills = container.querySelectorAll('[data-toy]');
    let count = 0;
    let cleanupToy = null;

    function addAction(n = 1) {
      count += n;
      countEl.textContent = `Satisfying Actions: ${count}`;
      api.setBest(count);
      if (count % 15 === 0) api.addCoins(2);
    }

    function renderPopIt() {
      const colors = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
      stage.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:14px;">
          <div id="pop-board" style="display:grid;grid-template-columns:repeat(6,52px);gap:10px;padding:18px;background:#241e38;border-radius:22px;border:2px solid #3f3461;box-shadow:0 14px 35px rgba(0,0,0,0.45);"></div>
          <button id="pop-flip" class="btn-secondary">🔄 Flip Board</button>
        </div>
      `;
      const board = stage.querySelector('#pop-board');
      const flipBtn = stage.querySelector('#pop-flip');

      function buildBubbles() {
        board.innerHTML = '';
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 6; c++) {
            const btn = document.createElement('button');
            const col = colors[r];
            btn.style.cssText = `width:52px;height:52px;border-radius:50%;border:none;cursor:pointer;background:radial-gradient(circle at 35% 30%, #fff4, ${col});box-shadow:inset 0 -5px 8px rgba(0,0,0,0.35), 0 4px 10px rgba(0,0,0,0.3);transition:transform 0.08s, box-shadow 0.08s;`;
            btn.dataset.popped = '0';
            btn.addEventListener('click', () => {
              const popped = btn.dataset.popped === '1';
              btn.dataset.popped = popped ? '0' : '1';
              btn.style.transform = popped ? 'scale(1)' : 'scale(0.86)';
              btn.style.boxShadow = popped
                ? 'inset 0 -5px 8px rgba(0,0,0,0.35), 0 4px 10px rgba(0,0,0,0.3)'
                : 'inset 0 6px 10px rgba(0,0,0,0.55)';
              api.audio.pop(0.85 + (r + c) * 0.04);
              addAction(1);
            });
            board.appendChild(btn);
          }
        }
      }
      buildBubbles();
      flipBtn.addEventListener('click', () => {
        api.audio.click();
        buildBubbles();
      });
      return () => {};
    }

    function renderSoap() {
      stage.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:12px;">
          <p style="color:#9ca3b8;font-size:0.88rem;">Click any slice of the layered soap bar to chop it!</p>
          <div id="soap-bar" style="display:flex;gap:4px;padding:18px;background:#1d1f2e;border-radius:18px;border:1px solid #30344c;"></div>
          <button id="soap-reset" class="btn-secondary">🧼 Fresh Soap Bar</button>
        </div>
      `;
      const bar = stage.querySelector('#soap-bar');
      const resetBtn = stage.querySelector('#soap-reset');
      const palette = ['#f472b6', '#c084fc', '#60a5fa', '#34d399', '#fbbf24'];

      function buildSoap() {
        bar.innerHTML = '';
        for (let i = 0; i < 10; i++) {
          const slice = document.createElement('div');
          const c = palette[i % palette.length];
          slice.style.cssText = `width:44px;height:140px;border-radius:8px;cursor:pointer;background:linear-gradient(180deg,${c},#fff3 40%,${c});transition:transform 0.25s, opacity 0.25s;box-shadow:0 6px 14px rgba(0,0,0,0.3);`;
          slice.addEventListener('click', () => {
            if (slice.dataset.cut) return;
            slice.dataset.cut = '1';
            slice.style.transform = `translateY(55px) rotate(${(Math.random() - 0.5) * 32}deg)`;
            slice.style.opacity = '0.18';
            api.audio.slice();
            addAction(1);
          });
          bar.appendChild(slice);
        }
      }
      buildSoap();
      resetBtn.addEventListener('click', () => { api.audio.click(); buildSoap(); });
      return () => {};
    }

    function renderKeys() {
      const keyList = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
      const rgb = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#2dd4bf', '#38bdf8', '#818cf8', '#a855f7', '#ec4899'];
      stage.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:16px;">
          <p style="color:#9ca3b8;font-size:0.88rem;">Press keys A–L on your keyboard or click the RGB switches!</p>
          <div id="mech-row" style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;padding:22px;background:#141622;border-radius:18px;border:2px solid #2b2f47;"></div>
        </div>
      `;
      const row = stage.querySelector('#mech-row');
      const els = {};
      keyList.forEach((k, idx) => {
        const btn = document.createElement('button');
        btn.textContent = k;
        btn.style.cssText = `width:60px;height:68px;border-radius:10px;border:2px solid ${rgb[idx]};background:#1e2235;color:#fff;font-weight:800;font-size:1.1rem;cursor:pointer;box-shadow:0 6px 0 #0b0d14, 0 0 14px ${rgb[idx]}44;transition:transform 0.06s, box-shadow 0.06s;`;
        const press = () => {
          btn.style.transform = 'translateY(4px)';
          btn.style.boxShadow = `0 2px 0 #0b0d14, 0 0 22px ${rgb[idx]}`;
          api.audio.keyClick();
          addAction(1);
          setTimeout(() => {
            btn.style.transform = '';
            btn.style.boxShadow = `0 6px 0 #0b0d14, 0 0 14px ${rgb[idx]}44`;
          }, 90);
        };
        btn.addEventListener('mousedown', press);
        els[k] = press;
        row.appendChild(btn);
      });

      const onKey = (e) => {
        const k = e.key.toUpperCase();
        if (els[k]) els[k]();
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }

    function switchToy(toy) {
      pills.forEach(p => p.classList.toggle('active', p.dataset.toy === toy));
      if (cleanupToy) cleanupToy();
      if (toy === 'popit') cleanupToy = renderPopIt();
      else if (toy === 'soap') cleanupToy = renderSoap();
      else cleanupToy = renderKeys();
    }

    pills.forEach(p => p.addEventListener('click', () => switchToy(p.dataset.toy)));
    switchToy('popit');

    return () => {
      if (cleanupToy) cleanupToy();
    };
  }
};
