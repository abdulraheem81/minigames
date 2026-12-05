// Lightweight Web Audio API sound effects
window.MiniAudio = (() => {
  let ctx = null;
  let muted = localStorage.getItem('mini_muted') === '1';

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration = 0.09, type = 'sine', vol = 0.14, slideTo = null) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      localStorage.setItem('mini_muted', muted ? '1' : '0');
      return muted;
    },
    click: () => tone(520, 0.04, 'triangle', 0.1, 320),
    pop: (pitch = 1) => tone(380 * pitch, 0.07, 'sine', 0.18, 680 * pitch),
    coin: () => {
      tone(880, 0.07, 'sine', 0.13);
      setTimeout(() => tone(1320, 0.11, 'sine', 0.13), 55);
    },
    jump: () => tone(240, 0.13, 'square', 0.08, 520),
    slice: () => tone(760, 0.08, 'sawtooth', 0.1, 210),
    hit: () => tone(130, 0.18, 'sawtooth', 0.16, 45),
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, 0.14, 'triangle', 0.13), i * 80);
      });
    },
    keyClick: () => tone(1100, 0.025, 'square', 0.09, 450)
  };
})();
