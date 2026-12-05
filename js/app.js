(() => {
  const catalog = window.GAMES_CATALOG || [];
  const gamesMap = window.MINI_GAMES || {};
  const audio = window.MiniAudio;
  const stats = window.MiniStats;
  const sdk = window.CrazyMiniSDK;

  // State
  let activeCategory = 'all';
  let activeSort = 'popular';
  let searchQuery = '';
  let currentGameId = null;
  let unmountCurrent = null;
  let currentDifficulty = localStorage.getItem('mini_difficulty') || 'simple';

  let favorites = new Set(JSON.parse(localStorage.getItem('mini_favorites') || '[]'));

  // DOM
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const brandLink = document.getElementById('brand-link');
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const totalCoinsEl = document.getElementById('total-coins');
  const totalPlaysEl = document.getElementById('total-plays');
  const musicToggle = document.getElementById('music-toggle');
  const musicIcon = document.getElementById('music-icon');
  const soundToggle = document.getElementById('sound-toggle');
  const soundIconOn = document.getElementById('sound-icon-on');
  const soundIconOff = document.getElementById('sound-icon-off');

  const catalogView = document.getElementById('catalog-view');
  const catalogTitle = document.getElementById('catalog-title');
  const gamesGrid = document.getElementById('games-grid');
  const emptyState = document.getElementById('empty-state');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const navItems = document.querySelectorAll('.nav-item');
  const sortPills = document.querySelectorAll('#sort-pills .pill');

  const playerView = document.getElementById('player-view');
  const backToGridBtn = document.getElementById('back-to-grid');
  const playerCategoryBadge = document.getElementById('player-category-badge');
  const playerBestBadge = document.getElementById('player-best-badge');
  const playerLevelBadge = document.getElementById('player-level-badge');
  const playerPlaysBadge = document.getElementById('player-plays-badge');
  const playerStageWrapper = document.getElementById('player-stage-wrapper');
  const gameStage = document.getElementById('game-stage');
  const playerTitle = document.getElementById('player-title');
  const playerControlsHint = document.getElementById('player-controls-hint');
  const favBtn = document.getElementById('fav-btn');
  const difficultyBtn = document.getElementById('difficulty-btn');
  const favHeart = document.getElementById('fav-heart');
  const restartBtn = document.getElementById('restart-btn');
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const moreGamesStrip = document.getElementById('more-games-strip');

  function syncGlobalStatsUI() {
    totalCoinsEl.textContent = stats.getTotalCoins();
    if (totalPlaysEl) totalPlaysEl.textContent = stats.getTotalPlays();
  }

  function syncPlayerBadges(id) {
    const gs = stats.getGameStats(id);
    playerBestBadge.textContent = `Best: ${gs.best}`;
    playerBestBadge.classList.toggle('hidden', gs.best <= 0);
    if (playerLevelBadge) playerLevelBadge.textContent = `Max Lvl: ${gs.maxLevel}`;
    if (playerPlaysBadge) playerPlaysBadge.textContent = `Plays: ${gs.plays}`;
  }

  function syncSoundUI() {
    const muted = audio.isMuted();
    soundIconOn.classList.toggle('hidden', muted);
    soundIconOff.classList.toggle('hidden', !muted);
    if (musicIcon) {
      const mMuted = audio.isMusicMuted();
      musicIcon.textContent = mMuted ? '🔇' : '🎵';
      musicIcon.style.opacity = mMuted ? '0.5' : '1';
    }
  }

  function createGameCard(game) {
    const card = document.createElement('article');
    card.className = 'game-card';
    const gs = stats.getGameStats(game.id);
    const metaRight = gs.best > 0
      ? `Best: ${gs.best} · Lvl ${gs.maxLevel}`
      : (gs.plays > 0 ? `Played ${gs.plays}x` : 'Play Now →');

    card.innerHTML = `
      <div class="card-thumb">
        ${game.thumbSvg}
        <span class="card-badge-top">${game.badge}</span>
        <span class="card-rating">★ ${game.rating.toFixed(1)}</span>
        <div class="card-play-overlay">
          <div class="play-circle">▶</div>
        </div>
      </div>
      <div class="card-body">
        <div class="card-title-row">
          <div class="card-title">${game.title}</div>
        </div>
        <div class="card-desc">${game.desc}</div>
        <div class="card-footer">
          <span>${game.categoryLabel}</span>
          <span>${metaRight}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => openGame(game.id));
    return card;
  }

  function getFilteredGames() {
    let list = catalog.filter(g => {
      if (activeCategory === 'favorites') {
        if (!favorites.has(g.id)) return false;
      } else if (activeCategory !== 'all' && g.category !== activeCategory) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          g.title.toLowerCase().includes(q) ||
          g.desc.toLowerCase().includes(q) ||
          g.categoryLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (activeSort === 'popular') {
      list.sort((a, b) => b.popularity - a.popularity);
    } else if (activeSort === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    } else if (activeSort === 'new') {
      list.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.popularity - a.popularity);
    }
    return list;
  }

  function renderCatalog() {
    const list = getFilteredGames();
    gamesGrid.innerHTML = '';
    emptyState.classList.toggle('hidden', list.length > 0);
    list.forEach(g => gamesGrid.appendChild(createGameCard(g)));
  }

  function closeGame() {
    audio.stopMusic();
    if (sdk) sdk.game.gameplayStop();
    if (unmountCurrent) {
      unmountCurrent();
      unmountCurrent = null;
    }
    currentGameId = null;
    gameStage.innerHTML = '';
    playerView.classList.add('hidden');
    catalogView.classList.remove('hidden');
    renderCatalog();
  }

  function openGame(id) {
    const meta = catalog.find(g => g.id === id);
    const mod = gamesMap[id];
    if (!meta || !mod) return;

    audio.click();
    if (unmountCurrent) {
      unmountCurrent();
      unmountCurrent = null;
    }

    currentGameId = id;
    stats.recordPlay(id);
    syncGlobalStatsUI();
    audio.startMusic(id);
    if (sdk) sdk.game.gameplayStart();

    catalogView.classList.add('hidden');
    playerView.classList.remove('hidden');

    playerTitle.textContent = meta.title;
    playerControlsHint.textContent = `Controls: ${meta.controls}`;
    playerCategoryBadge.textContent = meta.categoryLabel;
    syncPlayerBadges(id);

    favHeart.textContent = favorites.has(id) ? '❤️' : '🤍';

    gameStage.innerHTML = '';
    unmountCurrent = mod.mount(gameStage, {
      audio,
      difficulty: currentDifficulty,
      isExpert: () => currentDifficulty === 'expert',
      addCoins: (n) => {
        const mult = currentDifficulty === 'expert' ? 2 : 1;
        stats.addCoins(id, n * mult);
        syncGlobalStatsUI();
      },
      getBest: () => stats.getGameStats(id).best,
      setBest: (val) => {
        const b = stats.setBest(id, val);
        if (currentGameId === id) syncPlayerBadges(id);
        return b;
      },
      setMaxLevel: (lvl) => {
        const m = stats.setMaxLevel(id, lvl);
        if (currentGameId === id) syncPlayerBadges(id);
        return m;
      },
      addWin: () => {
        if (sdk) sdk.game.happytime(gameStage);
        return stats.addWin(id);
      },
      getStats: () => stats.getGameStats(id)
    });

    moreGamesStrip.innerHTML = '';
    catalog
      .filter(g => g.id !== id)
      .slice(0, 4)
      .forEach(g => moreGamesStrip.appendChild(createGameCard(g)));

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Event Listeners
  sidebarToggle.addEventListener('click', () => {
    if (window.innerWidth <= 780) {
      sidebar.classList.toggle('open-mobile');
    } else {
      sidebar.classList.toggle('collapsed');
    }
  });

  brandLink.addEventListener('click', (e) => {
    e.preventDefault();
    closeGame();
  });

  navItems.forEach(btn => {
    btn.addEventListener('click', () => {
      audio.click();
      navItems.forEach(n => n.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category;
      catalogTitle.textContent = btn.querySelector('.nav-label').textContent;
      if (currentGameId) closeGame();
      else renderCatalog();
      sidebar.classList.remove('open-mobile');
    });
  });

  sortPills.forEach(pill => {
    pill.addEventListener('click', () => {
      audio.click();
      sortPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeSort = pill.dataset.sort;
      renderCatalog();
    });
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    searchClear.classList.toggle('hidden', !searchQuery);
    if (currentGameId) closeGame();
    else renderCatalog();
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClear.classList.add('hidden');
    renderCatalog();
  });

  resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClear.classList.add('hidden');
    activeCategory = 'all';
    navItems.forEach(n => n.classList.toggle('active', n.dataset.category === 'all'));
    catalogTitle.textContent = 'Mini Games';
    renderCatalog();
  });

  soundToggle.addEventListener('click', () => {
    audio.toggleMute();
    syncSoundUI();
  });

  if (musicToggle) {
    musicToggle.addEventListener('click', () => {
      audio.toggleMusic();
      syncSoundUI();
    });
  }

  backToGridBtn.addEventListener('click', () => {
    audio.click();
    closeGame();
  });

  function syncDifficultyUI() {
    if (!difficultyBtn) return;
    const expert = currentDifficulty === 'expert';
    difficultyBtn.textContent = expert ? '🔥 Mode: Expert (2x)' : '🟢 Mode: Simple';
    difficultyBtn.style.borderColor = expert ? '#ef4444' : '';
    difficultyBtn.style.color = expert ? '#fca5a5' : '';
  }

  if (difficultyBtn) {
    difficultyBtn.addEventListener('click', () => {
      audio.click();
      currentDifficulty = currentDifficulty === 'simple' ? 'expert' : 'simple';
      localStorage.setItem('mini_difficulty', currentDifficulty);
      syncDifficultyUI();
      if (currentGameId) openGame(currentGameId);
    });
  }

  favBtn.addEventListener('click', () => {
    if (!currentGameId) return;
    audio.click();
    if (favorites.has(currentGameId)) favorites.delete(currentGameId);
    else favorites.add(currentGameId);
    localStorage.setItem('mini_favorites', JSON.stringify([...favorites]));
    favHeart.textContent = favorites.has(currentGameId) ? '❤️' : '🤍';
  });

  restartBtn.addEventListener('click', () => {
    if (currentGameId) openGame(currentGameId);
  });

  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      playerStageWrapper.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Init
  syncGlobalStatsUI();
  syncSoundUI();
  syncDifficultyUI();
  renderCatalog();
})();
