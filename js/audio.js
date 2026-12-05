// Web Audio API Sound Effects & Per-Game Procedural Music Engine
window.MiniAudio = (() => {
  let ctx = null;
  let muted = localStorage.getItem('mini_muted') === '1';
  let musicMuted = localStorage.getItem('mini_music_muted') === '1';
  let musicTimer = null;
  let currentTrackId = null;
  let stepIdx = 0;

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration = 0.09, type = 'sine', vol = 0.14, slideTo = null, bypassSfxMute = false) {
    if (!bypassSfxMute && muted) return;
    const c = getCtx();
    if (!c || !freq || freq <= 0) return;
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

  // Unique looping background music tracks per game
  const TRACKS = {
    'eggy-car': {
      bpm: 126,
      leadType: 'triangle',
      bassType: 'sine',
      lead: [523, 0, 659, 587, 523, 0, 784, 659, 698, 0, 659, 587, 523, 587, 659, 0],
      bass: [131, 196, 131, 196, 175, 220, 196, 147, 131, 196, 131, 196, 196, 147, 131, 196]
    },
    'tiny-fishing': {
      bpm: 96,
      leadType: 'sine',
      bassType: 'triangle',
      lead: [349, 440, 523, 0, 587, 523, 440, 0, 392, 494, 587, 0, 523, 440, 349, 0],
      bass: [175, 0, 220, 0, 147, 0, 196, 0, 131, 0, 175, 0, 196, 0, 175, 0]
    },
    'slice-master': {
      bpm: 140,
      leadType: 'sawtooth',
      bassType: 'square',
      lead: [440, 0, 523, 659, 880, 0, 784, 659, 587, 0, 659, 523, 440, 523, 392, 0],
      bass: [110, 110, 220, 110, 131, 131, 262, 131, 147, 147, 294, 147, 165, 165, 196, 165]
    },
    'mini-battles': {
      bpm: 144,
      leadType: 'square',
      bassType: 'sawtooth',
      lead: [587, 587, 0, 698, 880, 0, 784, 698, 659, 0, 587, 523, 587, 698, 880, 0],
      bass: [147, 0, 147, 147, 175, 0, 175, 175, 131, 0, 131, 131, 147, 165, 175, 196]
    },
    'obby-mini': {
      bpm: 134,
      leadType: 'triangle',
      bassType: 'square',
      lead: [392, 494, 587, 784, 659, 587, 494, 392, 440, 523, 659, 880, 784, 659, 587, 494],
      bass: [196, 196, 247, 247, 165, 165, 196, 196, 220, 220, 262, 262, 196, 147, 196, 147]
    },
    'asmr-fidget': {
      bpm: 74,
      leadType: 'sine',
      bassType: 'sine',
      lead: [523, 659, 784, 988, 784, 659, 523, 0, 440, 523, 659, 880, 659, 523, 440, 0],
      bass: [131, 0, 0, 0, 165, 0, 0, 0, 175, 0, 0, 0, 196, 0, 0, 0]
    },
    'mini-quiz': {
      bpm: 118,
      leadType: 'triangle',
      bassType: 'triangle',
      lead: [330, 0, 392, 0, 440, 494, 523, 0, 494, 0, 440, 0, 392, 330, 294, 0],
      bass: [165, 247, 165, 247, 196, 294, 196, 294, 165, 247, 165, 247, 147, 220, 165, 247]
    },
    'falling-tiles': {
      bpm: 148,
      leadType: 'sawtooth',
      bassType: 'triangle',
      lead: [523, 622, 784, 622, 523, 622, 932, 784, 698, 622, 587, 523, 466, 523, 622, 784],
      bass: [131, 131, 156, 156, 196, 196, 175, 175, 131, 131, 156, 156, 117, 117, 147, 196]
    },
    'mini-golf': {
      bpm: 102,
      leadType: 'sine',
      bassType: 'triangle',
      lead: [523, 659, 784, 0, 698, 659, 587, 0, 523, 587, 659, 0, 784, 659, 523, 0],
      bass: [131, 0, 196, 0, 175, 0, 196, 0, 131, 0, 196, 0, 147, 0, 131, 0]
    },
    'mini-caps': {
      bpm: 142,
      leadType: 'square',
      bassType: 'sawtooth',
      lead: [440, 523, 659, 0, 587, 523, 440, 392, 440, 523, 784, 0, 659, 587, 523, 0],
      bass: [110, 220, 110, 220, 147, 294, 147, 196, 110, 220, 131, 262, 165, 196, 220, 165]
    },
    'mini-mine': {
      bpm: 114,
      leadType: 'triangle',
      bassType: 'sine',
      lead: [330, 392, 494, 0, 523, 494, 392, 0, 330, 392, 587, 0, 523, 440, 392, 0],
      bass: [165, 165, 196, 196, 131, 131, 165, 165, 147, 147, 196, 196, 131, 147, 165, 196]
    }
  };

  function tickMusic() {
    if (musicMuted || !currentTrackId) return;
    const track = TRACKS[currentTrackId];
    if (!track) return;
    const i = stepIdx % track.lead.length;
    const leadFreq = track.lead[i];
    const bassFreq = track.bass[i];
    const stepSec = 60 / track.bpm / 2;

    if (leadFreq > 0) {
      tone(leadFreq, stepSec * 0.85, track.leadType, 0.042, null, true);
    }
    if (bassFreq > 0) {
      tone(bassFreq, stepSec * 0.9, track.bassType, 0.045, null, true);
    }
    stepIdx++;
  }

  function startMusic(gameId) {
    stopMusic();
    currentTrackId = TRACKS[gameId] ? gameId : 'obby-mini';
    stepIdx = 0;
    if (musicMuted) return;
    const track = TRACKS[currentTrackId];
    const intervalMs = Math.round((60 / track.bpm / 2) * 1000);
    tickMusic();
    musicTimer = setInterval(tickMusic, intervalMs);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    isMuted: () => muted,
    isMusicMuted: () => musicMuted,
    toggleMute() {
      muted = !muted;
      localStorage.setItem('mini_muted', muted ? '1' : '0');
      return muted;
    },
    toggleMusic() {
      musicMuted = !musicMuted;
      localStorage.setItem('mini_music_muted', musicMuted ? '1' : '0');
      if (musicMuted) stopMusic();
      else if (currentTrackId) startMusic(currentTrackId);
      return musicMuted;
    },
    startMusic,
    stopMusic,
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
