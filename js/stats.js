// Persistent player profile & per-game statistics (localStorage)
window.MiniStats = (() => {
  const KEY = 'crazymini_stats_v1';

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      totalCoins: Number(localStorage.getItem('mini_total_coins') || 0),
      totalPlays: 0,
      games: {}
    };
  }

  let data = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      localStorage.setItem('mini_total_coins', String(data.totalCoins));
    } catch (_) {}
  }

  function ensureGame(id) {
    if (!data.games[id]) {
      const legacyBest = Number(localStorage.getItem(`mini_best_${id}`) || 0);
      data.games[id] = {
        best: legacyBest,
        maxLevel: 1,
        plays: 0,
        wins: 0,
        coins: 0,
        lastPlayed: null
      };
    }
    return data.games[id];
  }

  return {
    getTotalCoins: () => data.totalCoins,
    getTotalPlays: () => data.totalPlays,
    getGameStats: (id) => ({ ...ensureGame(id) }),

    recordPlay(id) {
      const g = ensureGame(id);
      g.plays += 1;
      g.lastPlayed = Date.now();
      data.totalPlays += 1;
      save();
      return { ...g };
    },

    setBest(id, score) {
      const g = ensureGame(id);
      if (score > g.best) {
        g.best = score;
        localStorage.setItem(`mini_best_${id}`, String(score));
        save();
      }
      return g.best;
    },

    setMaxLevel(id, lvl) {
      const g = ensureGame(id);
      if (lvl > g.maxLevel) {
        g.maxLevel = lvl;
        save();
      }
      return g.maxLevel;
    },

    addWin(id) {
      const g = ensureGame(id);
      g.wins += 1;
      save();
      return g.wins;
    },

    addCoins(id, n) {
      if (n <= 0) return data.totalCoins;
      data.totalCoins += n;
      if (id) {
        const g = ensureGame(id);
        g.coins += n;
      }
      save();
      return data.totalCoins;
    },

    resetAll() {
      data = { totalCoins: 0, totalPlays: 0, games: {} };
      save();
    }
  };
})();
