// CrazyGames SDK v3-compatible local runtime (gameplay lifecycle, happytime celebration, & data persistence)
window.CrazyMiniSDK = (() => {
  let active = false;

  function triggerHappytime(container) {
    if (!container) return;
    const burst = document.createElement('div');
    burst.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:20;';
    const colors = ['#7b4dff', '#facc15', '#22c55e', '#f43f5e', '#38bdf8'];
    for (let i = 0; i < 28; i++) {
      const p = document.createElement('span');
      const left = 20 + Math.random() * 60;
      const dx = (Math.random() - 0.5) * 260;
      const dy = -120 - Math.random() * 180;
      p.style.cssText = `position:absolute;left:${left}%;bottom:35%;width:9px;height:9px;border-radius:2px;background:${colors[i % colors.length]};transition:transform 0.85s cubic-bezier(.2,.8,.3,1),opacity 0.85s;`;
      burst.appendChild(p);
      requestAnimationFrame(() => {
        p.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.random() * 540}deg)`;
        p.style.opacity = '0';
      });
    }
    container.appendChild(burst);
    setTimeout(() => burst.remove(), 900);
  }

  return {
    game: {
      gameplayStart: () => { active = true; },
      gameplayStop: () => { active = false; },
      isPlaying: () => active,
      happytime: (container) => triggerHappytime(container)
    },
    data: {
      getItem: (k) => localStorage.getItem(`cgsdk_${k}`),
      setItem: (k, v) => localStorage.setItem(`cgsdk_${k}`, String(v))
    }
  };
})();
