// PlayVault v2.0 — Accounts, 24 Games, Bundles, Deals, Wishlist,
// Compare, Reviews, Rewards, Equity, Gift Codes, Speed Test & Cmd+K

(() => {
  const STORAGE_KEY = 'playvault_state_v3';

  function createDefaultStore() {
    // Wipe legacy v1/v2 account stores cleanly so only the single admin account remains
    try { localStorage.removeItem('playvault_state_v1'); localStorage.removeItem('playvault_state_v2'); } catch (_) {}
    const accounts = createSeedAccounts();
    return {
      accounts,
      currentAccountId: accounts[0].id,
      themeId: 'emerald',
      lang: 'en',
      cart: [],
      promoCode: null,
      recentlyViewed: [],
      reviews: structuredClone(SEED_REVIEWS),
      communityPosts: structuredClone(SEED_COMMUNITY_POSTS),
      giftCodes: structuredClone(SEED_GIFT_CODES),
      redeemedGifts: {}, // { [accountId]: [code] }
      dealEndsAt: Date.now() + (11 * 3600 + 42 * 60 + 18) * 1000,
      customGames: [],
      customPromos: {},
      squadRooms: {}, // { [code]: { gameId, planId, label } }
      leaderboard: [
        { user: 'Alex Mercer', avatar: '👑', mode: 'racer', game: 'Forza Horizon 5', score: 1120 },
        { user: 'Maya Chen', avatar: '🦊', mode: 'shooter', game: 'Cyberpunk 2077', score: 940 },
        { user: 'Devon T.', avatar: '⚔️', mode: 'arena', game: 'Elden Ring', score: 850 }
      ],
      saleOverrides: {} // { [gameId]: salePct }
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultStore();
      const parsed = JSON.parse(raw);
      if (!parsed.accounts || !parsed.accounts.length) return createDefaultStore();
      return { ...createDefaultStore(), ...parsed };
    } catch (_) {
      return createDefaultStore();
    }
  }

  let store = loadStore();
  function saveStore() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (_) {}
  }

  // Merge any Admin-created games & flash-sale overrides seamlessly
  const getAllGames = () => {
    const all = [...GAMES_CATALOG, ...(store.customGames || [])];
    return all.map(g => (store.saleOverrides && store.saleOverrides[g.id] !== undefined)
      ? { ...g, salePct: store.saleOverrides[g.id] }
      : g);
  };
  const getAllPromos = () => ({ ...PROMO_CODES, ...(store.customPromos || {}) });

  const acc = () => store.accounts.find(a => a.id === store.currentAccountId) || store.accounts[0];
  const getGame = (id) => getAllGames().find(g => g.id === id);
  const getPlanObj = (planId) => RENTAL_PLANS.find(p => p.id === planId) || RENTAL_PLANS[2];
  const fmt = (n) => `$${Number(n).toFixed(2)}`;

  // Discounted sale-aware plan price
  function getRawPlanPrice(game, planId) {
    if (planId === 'quick') return game.basePrice3h;
    if (planId === 'flex') return +(game.basePrice3h * 2.15).toFixed(2);
    if (planId === 'day') return game.dayPrice;
    return game.weekPrice;
  }
  function getPlanPrice(game, planId) {
    const base = getRawPlanPrice(game, planId);
    if (game.salePct > 0) return +(base * (1 - game.salePct / 100)).toFixed(2);
    return base;
  }
  function getPointsMultiplier() {
    const m = acc().membership;
    if (!m) return 1;
    if (m.id === 'ultimate') return 3;
    if (m.id === 'pro') return 2;
    return 1;
  }
  function getRegionObj(regionId) {
    return CLOUD_REGIONS.find(r => r.id === regionId) || CLOUD_REGIONS[0];
  }
  const isAdmin = () => {
    const a = acc();
    return !!(a && a.gamertag === 'admin' && a.role === 'admin');
  };
  const isOwnedForever = (gameId) => (acc().ownedGames || []).includes(gameId);
  function isRented(gameId) {
    if (isOwnedForever(gameId)) return true;
    return acc().rentals.some(r => r.gameId === gameId && (r.isFlex ? (r.remainingMs || 0) > 0 : r.expiresAt > Date.now()));
  }
  function isWished(gameId) {
    return (acc().wishlist || []).includes(gameId);
  }
  function unlockAchievement(id) {
    const a = acc();
    if (!a.achievements) a.achievements = [];
    if (a.achievements.includes(id)) return;
    a.achievements.push(id);
    const meta = ACHIEVEMENTS_LIST.find(x => x.id === id);
    if (meta) toast(`🏆 Achievement Unlocked: ${meta.title}!`);
    saveStore();
  }
  function formatMs(ms) {
    const diff = Math.max(0, ms);
    if (diff <= 0) return 'EXPIRED';
    const totalSec = Math.floor(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (x) => String(x).padStart(2, '0');
    return d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
  }
  function formatRemaining(expiresAt) {
    return formatMs(expiresAt - Date.now());
  }
  function getRentalDisplayTime(r) {
    if (r.isFlex) return (r.remainingMs || 0) > 0 ? `${formatMs(r.remainingMs)} · PAUSED` : 'EXPIRED';
    return formatRemaining(r.expiresAt);
  }

  // UI state
  let currentView = 'store';
  let selectedGenre = 'All';
  let smartFilter = null;
  let maxPrice = 5.0;
  let billingInterval = 'monthly';
  let compareList = [];
  let activeAccTab = 'rewards';
  let authMode = 'switch';
  let heroIndex = 0;
  let heroTimer = null;
  let modalGameId = null;
  let modalPlanId = 'day';
  let modalSquadSize = 1;
  let modalAddons = new Set();
  let quizAnswers = {};
  let visibleCount = 24;
  let libFilter = 'all';

  const featuredGames = GAMES_CATALOG.filter(g => g.featured);

  // Apply Accent Theme
  function applyTheme(themeId) {
    const t = THEME_PRESETS.find(x => x.id === themeId) || THEME_PRESETS[0];
    const r = document.documentElement.style;
    r.setProperty('--accent', t.accent);
    r.setProperty('--accent-hover', t.hover);
    r.setProperty('--accent-soft', t.soft);
    r.setProperty('--accent-2', t.accent2);
    store.themeId = t.id;
    saveStore();
  }

  // Toast
  function toast(message, type = 'success') {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3400);
  }

  // ===================== NAVIGATION =====================
  function switchView(view) {
    if (view === 'admin' && !isAdmin()) {
      toast('🔒 Access Denied: Admin console is restricted to the single "admin" account.', 'error');
      return;
    }
    currentView = view;
    document.getElementById('storeView').hidden = view !== 'store';
    document.getElementById('libraryView').hidden = view !== 'library';
    document.getElementById('accountView').hidden = view !== 'account';
    document.getElementById('adminView').hidden = view !== 'admin';
    document.getElementById('navStore').classList.toggle('active', view === 'store');
    document.getElementById('navLibrary').classList.toggle('active', view === 'library');
    document.getElementById('navAccount').classList.toggle('active', view === 'account');
    document.getElementById('navAdmin').classList.toggle('active', view === 'admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    updateHeaderBadges();
    if (view === 'library') renderLibrary();
    else if (view === 'account') renderAccountView();
    else if (view === 'admin') renderAdminDashboard();
    else {
      renderWeeklyFree();
      renderFlashDeals();
      renderCatalog();
      renderRecentlyViewed();
    }
  }

  function updateHeaderBadges() {
    const a = acc();
    const activeCount = a.rentals.filter(r => r.isFlex ? (r.remainingMs || 0) > 0 : r.expiresAt > Date.now()).length;
    const activeBadge = document.getElementById('activeRentalsBadge');
    activeBadge.textContent = activeCount;
    activeBadge.hidden = activeCount === 0;

    const wishCount = (a.wishlist || []).length;
    const wb = document.getElementById('wishlistBadge');
    wb.textContent = wishCount;
    wb.hidden = wishCount === 0;

    document.getElementById('cartCount').textContent = store.cart.length;
    document.getElementById('walletBalance').textContent = fmt(a.wallet);
    document.getElementById('walletModalBalance').textContent = fmt(a.wallet);
    document.getElementById('navAvatar').textContent = a.avatar;
    document.getElementById('navAccountName').textContent = a.gamertag;
    document.getElementById('navPingText').textContent = `${getRegionObj(a.region).basePing}ms`;
    // Strictly hide Admin nav button unless signed in as the single admin account
    const navAdm = document.getElementById('navAdmin');
    if (navAdm) navAdm.hidden = !isAdmin();
  }

  // ===================== HERO CAROUSEL =====================
  function renderHero(index, animate = true) {
    heroIndex = (index + featuredGames.length) % featuredGames.length;
    const g = featuredGames[heroIndex];
    const copy = document.getElementById('heroCopy');
    const poster = document.getElementById('heroPoster');
    const backdrop = document.getElementById('heroBackdrop');

    const apply = () => {
      const t = getT(store.lang || 'en');
      const featTag = (t.featuredTags && t.featuredTags[g.id]) || g.featuredTag || 'Featured Rental';
      const syn = (t.synopses && t.synopses[g.id]) || g.synopsis;
      document.getElementById('heroTag').textContent = featTag;
      document.getElementById('heroTitle').textContent = g.title;
      document.getElementById('heroDesc').textContent = syn;
      const ratingChip = document.getElementById('heroRating').parentElement;
      if (ratingChip) ratingChip.innerHTML = `<strong id="heroRating">${g.rating.toFixed(1)}</strong> ★ ${t.ratingWord}`;
      document.getElementById('heroRes').textContent = g.resolution;
      document.getElementById('heroSaved').textContent = `${t.saveWord} ${g.sizeSaved}`;
      document.getElementById('heroPrice').textContent = `${t.from} ${fmt(getPlanPrice(g, 'quick'))} / 3${t.hr}`;
      document.getElementById('heroRigs').textContent = t.rigsReady(g.rigsAvailable, g.rigsTotal);
      document.getElementById('heroWishlistBtn').textContent = isWished(g.id) ? t.heroWishlistedBtn : t.heroWishlistBtn;
      poster.onerror = () => { poster.onerror = null; poster.src = g.fallbackImage || 'assets/gta-v.svg'; };
      poster.src = g.image;
      poster.alt = `${g.title} poster`;
      if (g.heroImage) {
        backdrop.style.backgroundImage = `url('${g.heroImage}'), url('assets/hero-banner.svg')`;
      } else {
        backdrop.style.backgroundImage = `url('assets/hero-banner.svg')`;
      }
    };

    if (animate) {
      copy.classList.add('switching');
      poster.style.opacity = '0.35';
      setTimeout(() => {
        apply();
        copy.classList.remove('switching');
        poster.style.opacity = '1';
      }, 170);
    } else apply();

    const dots = document.getElementById('heroDots');
    dots.innerHTML = featuredGames.map((_, i) =>
      `<button class="hero-dot ${i === heroIndex ? 'active' : ''}" data-idx="${i}" aria-label="Featured ${i + 1}"></button>`
    ).join('');
    dots.querySelectorAll('.hero-dot').forEach(btn => {
      btn.addEventListener('click', () => { renderHero(Number(btn.dataset.idx)); restartHeroAuto(); });
    });
  }

  function restartHeroAuto() {
    clearInterval(heroTimer);
    heroTimer = setInterval(() => { if (currentView === 'store') renderHero(heroIndex + 1); }, 6500);
  }

  // ===================== WEEKLY FREE TRIAL & FLASH DEALS =====================
  function renderWeeklyFree() {
    const g = getGame(WEEKLY_FREE_GAME_ID);
    const claimed = acc().claimedFreeTrial;
    const t = getT(store.lang || 'en');
    const card = document.getElementById('weeklyFreeCard');
    card.innerHTML = `
      <img class="ft-poster" src="${g.image}" alt="${g.title}" />
      <div class="ft-copy">
        <span class="ft-tag">${t.ftTag}</span>
        <h3>${t.ftTitle(g.title)}</h3>
        <p>${(t.synopses && t.synopses[g.id]) || g.synopsis}</p>
      </div>
      <div>
        <button class="btn ${claimed ? 'btn-secondary' : 'btn-primary'} btn-lg" id="claimFreeTrialBtn">
          ${claimed ? t.ftBtnLaunch : t.ftBtnClaim}
        </button>
      </div>
    `;
    document.getElementById('claimFreeTrialBtn').addEventListener('click', () => {
      if (claimed) {
        const existing = acc().rentals.find(r => r.gameId === g.id && r.expiresAt > Date.now());
        if (existing) return launchStream(existing.id);
        return openGameModal(g.id);
      }
      acc().claimedFreeTrial = true;
      const rental = createRental(g, 'quick', [], 0, 'Weekly Free Trial');
      saveStore();
      updateHeaderBadges();
      renderWeeklyFree();
      renderCatalog();
      toast(`Free 3-Hour Trial of ${g.title} added to My Rentals!`);
      setTimeout(() => launchStream(rental.id), 350);
    });
  }

  function renderFlashDeals() {
    const deals = getAllGames().filter(g => g.salePct > 0).sort((a, b) => b.salePct - a.salePct).slice(0, 4);
    const strip = document.getElementById('dealsStrip');
    strip.innerHTML = deals.map(g => `
      <div class="deal-card" data-open-game="${g.id}">
        <img src="${g.image}" alt="${g.title}" />
        <div>
          <span class="deal-pct">-${g.salePct}%</span>
          <h4>${g.title}</h4>
          <div class="deal-prices">
            <span class="deal-old">${fmt(g.basePrice3h)}</span>
            <span class="deal-new">${fmt(getPlanPrice(g, 'quick'))}</span>
          </div>
        </div>
      </div>
    `).join('');
    strip.querySelectorAll('[data-open-game]').forEach(el => {
      el.addEventListener('click', () => openGameModal(el.dataset.openGame));
    });
  }

  // ===================== CATALOG & SMART FILTERS =====================
  function renderGenres() {
    const genres = ['All', ...new Set(getAllGames().map(g => g.genre))];
    const wrap = document.getElementById('genreChips');
    wrap.innerHTML = genres.map(g =>
      `<button class="genre-chip ${selectedGenre === g ? 'active' : ''}" data-genre="${g}">${g}</button>`
    ).join('');
    wrap.querySelectorAll('.genre-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedGenre = btn.dataset.genre;
        renderGenres();
        renderCatalog();
      });
    });
  }

  function getFilteredGames() {
    const q = document.getElementById('searchInput').value.trim().toLowerCase();
    const plat = document.getElementById('platformFilter').value;
    const sort = document.getElementById('sortSelect').value;

    let list = getAllGames().filter(g => {
      if (selectedGenre !== 'All' && g.genre !== selectedGenre) return false;
      if (plat !== 'all' && !g.platforms.includes(plat)) return false;
      if (getPlanPrice(g, 'quick') > maxPrice + 0.001) return false;
      if (smartFilter === 'sale' && g.salePct <= 0) return false;
      if (smartFilter === 'classics' && g.releaseYear > 2018) return false;
      if (smartFilter === 'coop' && !g.coop) return false;
      if (smartFilter === 'rayTracing' && !g.rayTracing) return false;
      if (smartFilter === 'fps120' && !g.fps120) return false;
      if (smartFilter === 'under250' && getPlanPrice(g, 'quick') >= 2.50) return false;
      if (q) {
        const hay = `${g.title} ${g.studio} ${g.genre} ${g.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'price-asc') list.sort((a, b) => getPlanPrice(a, 'quick') - getPlanPrice(b, 'quick'));
    else if (sort === 'price-desc') list.sort((a, b) => getPlanPrice(b, 'quick') - getPlanPrice(a, 'quick'));
    else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating || b.metacritic - a.metacritic);
    else if (sort === 'sale') list.sort((a, b) => b.salePct - a.salePct);
    else if (sort === 'newest') list.sort((a, b) => b.releaseYear - a.releaseYear);
    return list;
  }

  function renderCatalog() {
    const list = getFilteredGames();
    const grid = document.getElementById('gamesGrid');
    const empty = document.getElementById('catalogEmpty');
    const t = getT(store.lang || 'en');
    const visible = list.slice(0, visibleCount);
    document.getElementById('catalogCounter').textContent = t.showingGames(visible.length, list.length);

    const loadWrap = document.getElementById('loadMoreWrap');
    const loadBtn = document.getElementById('loadMoreBtn');
    if (loadWrap && loadBtn) {
      if (list.length > visibleCount) {
        loadWrap.hidden = false;
        loadBtn.textContent = `Show More Games (+${list.length - visibleCount} remaining)`;
      } else {
        loadWrap.hidden = true;
      }
    }

    if (list.length === 0) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    grid.innerHTML = visible.map(g => {
      const rented = isRented(g.id);
      const wished = isWished(g.id);
      const compared = compareList.includes(g.id);
      const salePrice = getPlanPrice(g, 'quick');
      return `
        <article class="game-card">
          <div class="card-media" data-open-game="${g.id}">
            <img src="${g.image}" onerror="this.onerror=null;this.src='${g.fallbackImage || g.image}'" alt="${g.title}" loading="lazy" />
            <div class="card-top-badges">
              <div>
                <span class="badge-rating">★ ${g.rating.toFixed(1)}</span>
                ${g.salePct > 0 ? `<span class="badge-sale">-${g.salePct}%</span>` : ''}
              </div>
            </div>
            <div class="card-quick-actions">
              <button class="card-action-icon ${wished ? 'wished' : ''}" data-wish="${g.id}" title="Toggle Wishlist">${wished ? '♥' : '♡'}</button>
              <button class="card-action-icon ${compared ? 'compared' : ''}" data-compare="${g.id}" title="Compare side by side">${compared ? '✓' : '⇄'}</button>
            </div>
            <div class="card-res-strip mono">
              <span>${isOwnedForever(g.id) ? '♾ OWNED FOREVER' : rented ? 'OWNED PASS' : g.resolution}</span>
              <span>${g.pingMs}ms</span>
            </div>
          </div>
          <div class="card-body">
            <div class="card-meta-row">
              <span>${g.genre}${g.coop ? ' · Co-op' : ''}</span>
              <span class="mono">${g.releaseYear}</span>
            </div>
            <h3 class="card-title" data-open-game="${g.id}">${g.title}</h3>
            <div class="card-platforms">
              ${g.platforms.map(p => `<span class="plat-tag">${p}</span>`).join('')}
            </div>
            <div class="card-footer">
              <div class="price-block">
                <span class="price-from">${t.from} · <span class="cost-per-hr">${fmt(salePrice / 3)}/${t.hr}</span></span>
                <span class="price-val">
                  ${g.salePct > 0 ? `<span class="card-old-price">${fmt(g.basePrice3h)}</span>` : ''}
                  ${fmt(salePrice)} <span>/ 3${t.hr}</span>
                </span>
              </div>
              <div class="card-footer-btns">
                ${!rented ? `<button class="btn btn-ghost btn-sm" data-demo-game="${g.id}" title="Play 5-min Free Demo">5m</button>` : ''}
                <button class="btn ${rented ? 'btn-secondary' : 'btn-primary'} btn-sm" data-card-action="${g.id}">
                  ${rented ? t.play : t.rent}
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-open-game]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.card-quick-actions')) return;
        openGameModal(el.dataset.openGame);
      });
    });
    grid.querySelectorAll('[data-wish]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleWishlist(btn.dataset.wish);
      });
    });
    grid.querySelectorAll('[data-compare]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleCompare(btn.dataset.compare);
      });
    });
    grid.querySelectorAll('[data-demo-game]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        launchDemo(btn.dataset.demoGame);
      });
    });
    grid.querySelectorAll('[data-card-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cardAction;
        if (isOwnedForever(id)) {
          launchOwnedForever(id);
        } else if (isRented(id)) {
          const active = acc().rentals.find(r => r.gameId === id && (r.isFlex ? (r.remainingMs || 0) > 0 : r.expiresAt > Date.now()));
          launchStream(active.id);
        } else openGameModal(id);
      });
    });
  }

  function renderRecommended() {
    const strip = document.getElementById('recommendedStrip');
    if (!strip) return;
    const wishedGenres = (acc().wishlist || []).map(id => getGame(id)?.genre).filter(Boolean);
    const pool = getAllGames().filter(g => !isOwnedForever(g.id));
    const picks = (wishedGenres.length
      ? pool.filter(g => wishedGenres.includes(g.genre))
      : pool.filter(g => g.rating >= 4.8)
    ).slice(0, 8);
    strip.innerHTML = picks.map(g => `
      <button class="recent-chip" data-open-game="${g.id}">
        <img src="${g.image}" alt="${g.title}" />
        <div>
          <strong>${g.title}</strong>
          <span>${fmt(getPlanPrice(g, 'quick'))}/3h · ★${g.rating}</span>
        </div>
      </button>
    `).join('');
    strip.querySelectorAll('[data-open-game]').forEach(el => {
      el.addEventListener('click', () => openGameModal(el.dataset.openGame));
    });
  }

  function renderRecentlyViewed() {
    const wrap = document.getElementById('recentlyViewedWrap');
    const strip = document.getElementById('recentlyViewedStrip');
    if (!store.recentlyViewed.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    strip.innerHTML = store.recentlyViewed.map(id => {
      const g = getGame(id);
      if (!g) return '';
      return `
        <button class="recent-chip" data-open-game="${g.id}">
          <img src="${g.image}" alt="${g.title}" />
          <div>
            <strong>${g.title}</strong>
            <span>From ${fmt(getPlanPrice(g, 'quick'))} / 3h</span>
          </div>
        </button>
      `;
    }).join('');
    strip.querySelectorAll('[data-open-game]').forEach(el => {
      el.addEventListener('click', () => openGameModal(el.dataset.openGame));
    });
  }

  // ===================== WISHLIST & COMPARE =====================
  function toggleWishlist(gameId) {
    const a = acc();
    if (!a.wishlist) a.wishlist = [];
    const idx = a.wishlist.indexOf(gameId);
    const title = getGame(gameId).title;
    if (idx >= 0) {
      a.wishlist.splice(idx, 1);
      toast(`Removed ${title} from Wishlist.`, 'info');
    } else {
      a.wishlist.unshift(gameId);
      toast(`Saved ${title} to Wishlist! We'll track flash deals.`);
    }
    saveStore();
    updateHeaderBadges();
    renderCatalog();
    renderHero(heroIndex, false);
    if (currentView === 'account' && activeAccTab === 'wishlist') renderAccountTab();
  }

  function toggleCompare(gameId) {
    const idx = compareList.indexOf(gameId);
    if (idx >= 0) compareList.splice(idx, 1);
    else {
      if (compareList.length >= 3) {
        toast('You can compare up to 3 games side by side.', 'error');
        return;
      }
      compareList.push(gameId);
    }
    renderCompareBar();
    renderCatalog();
  }

  function renderCompareBar() {
    const bar = document.getElementById('compareBar');
    if (compareList.length === 0) { bar.hidden = true; return; }
    bar.hidden = false;
    document.getElementById('compareBarItems').innerHTML = compareList.map(id => `
      <span class="cmp-pill">${getGame(id).title} <button data-uncomp="${id}">×</button></span>
    `).join('');
    bar.querySelectorAll('[data-uncomp]').forEach(btn => {
      btn.addEventListener('click', () => toggleCompare(btn.dataset.uncomp));
    });
  }

  function openCompareModal() {
    if (compareList.length < 2) {
      toast('Select at least 2 games to compare.', 'info');
      return;
    }
    const games = compareList.map(getGame);
    const rows = [
      ['3-Hour Price', g => `${fmt(getPlanPrice(g, 'quick'))}${g.salePct ? ` (-${g.salePct}%)` : ''}`],
      ['24-Hour Day Pass', g => fmt(getPlanPrice(g, 'day'))],
      ['7-Day Week Pass', g => fmt(getPlanPrice(g, 'week'))],
      ['Buy Permanent', g => fmt(g.buyPrice)],
      ['Rating / Metacritic', g => `★ ${g.rating} · ${g.metacritic}/100`],
      ['Resolution', g => g.resolution],
      ['Disk Space Saved', g => g.sizeSaved],
      ['Edge Latency', g => `${g.pingMs} ms`],
      ['Co-Op / Multi', g => g.coop ? '✓ Yes' : 'Single Player'],
      ['Ray Tracing', g => g.rayTracing ? '✓ Supported' : 'Standard'],
      ['Platforms', g => g.platforms.join(', ')]
    ];
    document.getElementById('compareTableWrap').innerHTML = `
      <table class="compare-table">
        <thead>
          <tr>
            <th>Spec</th>
            ${games.map(g => `<th><img src="${g.image}" alt="${g.title}"/><div>${g.title}</div></th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map(([label, fn]) => `
            <tr>
              <td class="label-col">${label}</td>
              ${games.map(g => `<td class="mono">${fn(g)}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    document.getElementById('compareModal').hidden = false;
  }

  // ===================== COMING SOON =====================
  function renderComingSoon() {
    const grid = document.getElementById('comingSoonGrid');
    if (!grid || typeof COMING_SOON_GAMES === 'undefined') return;
    const t = getT(store.lang || 'en');
    const notified = acc().soonNotified || [];
    document.getElementById('soonCounter').textContent = `${COMING_SOON_GAMES.length} ${t.soonBadge}`;

    grid.innerHTML = COMING_SOON_GAMES.map(g => {
      const isNotif = notified.includes(g.id);
      let cdLabel = g.releaseLabel;
      if (g.releaseDate) {
        const days = Math.max(1, Math.ceil((new Date(g.releaseDate).getTime() - Date.now()) / 86400000));
        cdLabel = `${g.releaseLabel} · ${t.daysAway(days)}`;
      }
      return `
        <article class="soon-card">
          <div class="soon-media">
            <img src="${g.image}" onerror="this.onerror=null;this.src='${g.fallbackImage || g.image}'" alt="${g.title}" loading="lazy" />
            <span class="soon-badge">${t.soonBadge}</span>
            <span class="soon-countdown">${cdLabel}</span>
          </div>
          <div class="soon-body">
            <div class="card-meta-row"><span>${g.genre}</span><span class="mono">${(g.notifyCount + (isNotif ? 1 : 0)).toLocaleString()}</span></div>
            <h3>${g.title}</h3>
            <div class="card-platforms">${g.marketplaces.map(m => `<span class="plat-tag">${m}</span>`).join('')}</div>
            <div class="soon-foot">
              <div class="price-block">
                <span class="price-from">${t.estLabel}</span>
                <span class="price-val">${fmt(g.estPrice3h)} <span>/ 3${t.hr}</span></span>
              </div>
              <button class="btn ${isNotif ? 'soon-notify-btn active' : 'btn-secondary'} btn-sm" data-notify-soon="${g.id}">
                ${isNotif ? t.notified : t.notifyMe}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-notify-soon]').forEach(btn => {
      btn.addEventListener('click', () => {
        const a = acc();
        if (!a.soonNotified) a.soonNotified = [];
        const id = btn.dataset.notifySoon;
        const g = COMING_SOON_GAMES.find(x => x.id === id);
        if (a.soonNotified.includes(id)) {
          a.soonNotified = a.soonNotified.filter(x => x !== id);
          toast(`Removed release alert for ${g.title}.`, 'info');
        } else {
          a.soonNotified.push(id);
          toast(`🔔 You'll be notified on day 1 when ${g.title} drops!`);
        }
        saveStore();
        renderComingSoon();
      });
    });
  }

  // ===================== BUNDLES =====================
  function renderBundles() {
    const grid = document.getElementById('bundlesGrid');
    grid.innerHTML = GAME_BUNDLES.map(b => {
      const games = b.gameIds.map(getGame);
      const rawTotal = games.reduce((s, g) => s + getPlanPrice(g, b.durationId), 0);
      const bundlePrice = +(rawTotal * (1 - b.discountPct / 100)).toFixed(2);
      return `
        <article class="bundle-card">
          <div class="bundle-covers">
            ${games.map(g => `<img src="${g.image}" alt="${g.title}" />`).join('')}
          </div>
          <div class="bundle-meta">
            <span class="eyebrow-pill amber">${b.badge}</span>
            <h3>${b.title}</h3>
            <p>${b.tagline} · All 3 unlocked for 24 Hours</p>
          </div>
          <div class="bundle-foot">
            <div>
              <div class="bundle-price-old">${fmt(rawTotal)}</div>
              <div class="bundle-price-now">${fmt(bundlePrice)}</div>
            </div>
            <button class="btn btn-primary btn-sm" data-buy-bundle="${b.id}">${getT(store.lang || 'en').rentBundle}</button>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-buy-bundle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = GAME_BUNDLES.find(x => x.id === btn.dataset.buyBundle);
        const games = b.gameIds.map(getGame);
        const rawTotal = games.reduce((s, g) => s + getPlanPrice(g, b.durationId), 0);
        let cost = +(rawTotal * (1 - b.discountPct / 100)).toFixed(2);
        if (acc().membership) cost = +(cost * (1 - acc().membership.discountPct / 100)).toFixed(2);

        if (acc().wallet < cost) {
          toast(`Need ${fmt(cost)} wallet credit for this bundle. Top up or redeem VAULT10!`, 'error');
          document.getElementById('walletModal').hidden = false;
          return;
        }
        acc().wallet -= cost;
        games.forEach(g => createRental(g, b.durationId, [], +(cost / games.length).toFixed(2), b.title));
        const pts = Math.round(cost * 100 * getPointsMultiplier());
        acc().points += pts;
        saveStore();
        updateHeaderBadges();
        toast(`Unlocked ${b.title} (3 games for 24h) + earned ${pts} pts!`);
        switchView('library');
      });
    });
  }

  // ===================== GAME MODAL (EQUITY + GIFT + REVIEWS) =====================
  function openGameModal(gameId) {
    modalGameId = gameId;
    modalPlanId = 'day';
    modalSquadSize = 1;
    modalAddons = new Set();
    store.recentlyViewed = [gameId, ...store.recentlyViewed.filter(x => x !== gameId)].slice(0, 8);
    saveStore();
    renderRecentlyViewed();
    renderGameModal();
    document.getElementById('gameModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeGameModal() {
    document.getElementById('gameModal').hidden = true;
    document.body.style.overflow = '';
    modalGameId = null;
  }

  function getModalTotal() {
    const g = getGame(modalGameId);
    let total = getPlanPrice(g, modalPlanId);
    modalAddons.forEach(aid => {
      const a = ADDONS.find(x => x.id === aid);
      if (a) total += a.price;
    });
    if (acc().membership) total *= (1 - acc().membership.discountPct / 100);
    return +total.toFixed(2);
  }

  function renderGameModal() {
    const g = getGame(modalGameId);
    if (!g) return;
    const total = getModalTotal();
    const eq = (acc().equity && acc().equity[g.id]) || 0;
    const eqPct = Math.min(100, Math.round((eq / g.buyPrice) * 100));
    const revs = store.reviews[g.id] || [];
    const wished = isWished(g.id);

    document.getElementById('gameModalContent').innerHTML = `
      <div class="game-modal-grid">
        <div class="gm-poster-col">
          <img src="${g.image}" alt="${g.title}" />
          <div class="gm-mini-specs">
            <div class="gm-spec-tile"><small>Metacritic</small><span class="mono">${g.metacritic} / 100</span></div>
            <div class="gm-spec-tile"><small>Players</small><span>${g.players}</span></div>
            <div class="gm-spec-tile"><small>Disk Saved</small><span class="mono">${g.sizeSaved}</span></div>
            <div class="gm-spec-tile"><small>Cloud Rigs</small><span class="mono">${g.rigsAvailable}/${g.rigsTotal} Free</span></div>
          </div>
          <div class="equity-box">
            <div class="equity-head mono">
              <span>Rent-to-Own Equity</span>
              <span>${fmt(eq)} / ${fmt(g.buyPrice)} (${eqPct}%)</span>
            </div>
            <div class="equity-track"><div class="equity-fill" style="width:${eqPct}%"></div></div>
          </div>
          ${isOwnedForever(g.id)
            ? `<div class="lifetime-box"><div><strong>♾ Owned Forever</strong><small>Permanent PC &amp; Laptop license active.</small></div><button class="btn btn-primary btn-sm" id="gmPlayOwnedBtn">▶ Play</button></div>`
            : `<div class="lifetime-box"><div><strong>♾ Lifetime Ownership</strong><small>Buy once, own forever · PC/Laptop only</small></div><button class="btn btn-primary btn-sm" id="gmBuyForeverBtn">Buy ${fmt(Math.max(0.99, g.buyPrice - eq))}</button></div>`
          }
        </div>

        <div class="gm-info-col">
          <div class="gm-studio">${g.studio} · ${g.genre} ${g.salePct ? `· <span style="color:var(--amber)">FLASH -${g.salePct}%</span>` : ''}</div>
          <h2 class="gm-title">${g.title}</h2>
          <p class="gm-synopsis">${g.synopsis}</p>
          <ul class="gm-highlights">${g.highlights.map(h => `<li>${h}</li>`).join('')}</ul>

          <div class="gm-section-label">Choose Rental Duration (Flex pauses when you exit!)</div>
          <div class="plan-options four">
            ${RENTAL_PLANS.map(p => `
              <button class="plan-opt ${modalPlanId === p.id ? 'selected' : ''}" data-pick-plan="${p.id}">
                ${p.badge ? `<span class="plan-opt-badge">${p.badge}</span>` : ''}
                <div class="plan-opt-name">${p.shortLabel}</div>
                <div class="plan-opt-price">${fmt(getPlanPrice(g, p.id))}</div>
                <div class="cost-per-hr">${fmt(getPlanPrice(g, p.id) / p.hours)}/hr</div>
              </button>
            `).join('')}
          </div>

          ${g.coop ? `
            <div class="squad-box">
              <div class="squad-head">
                <strong>👥 Squad Split-Bill (Lobby Room Code)</strong>
                <div class="squad-pills">
                  ${[1, 2, 3, 4].map(n => `<button class="squad-pill ${modalSquadSize === n ? 'active' : ''}" data-squad="${n}">${n === 1 ? 'Solo' : `${n}x`}</button>`).join('')}
                </div>
              </div>
              <small style="color:var(--text-muted)">
                ${modalSquadSize === 1 ? 'Split the cost across friends and share one ROOM-PV code!' : `Your share: <strong class="mono accent-text">${fmt(total / modalSquadSize)}</strong> (${modalSquadSize} players splitting ${fmt(total)})`}
              </small>
            </div>
          ` : ''}

          <div class="gm-section-label">Optional Cloud Add-Ons</div>
          <div class="addon-list">
            ${ADDONS.map(a => `
              <label class="addon-item">
                <div class="addon-left">
                  <input type="checkbox" data-addon="${a.id}" ${modalAddons.has(a.id) ? 'checked' : ''} />
                  <div><strong>${a.name}</strong><small>${a.desc}</small></div>
                </div>
                <span class="addon-price">+${fmt(a.price)}</span>
              </label>
            `).join('')}
          </div>

          <div class="gm-actions">
            <button class="btn btn-primary btn-lg" id="gmRentNowBtn">
              ${modalSquadSize > 1 ? `Split & Play · ${fmt(total / modalSquadSize)}` : `Rent & Play · ${fmt(total)}`}
            </button>
            <button class="btn btn-secondary btn-lg" id="gmAddCartBtn">Add to Cart</button>
          </div>
          <div class="gm-extra-btns" style="flex-wrap:wrap">
            <button class="btn btn-ghost btn-sm" id="gmDemoBtn">▶ Try 5 Min Free</button>
            <a class="btn btn-ghost btn-sm" href="https://www.youtube.com/results?search_query=${encodeURIComponent(g.title + ' official gameplay trailer 4k')}" target="_blank" rel="noopener">🎬 Trailer</a>
            <button class="btn btn-ghost btn-sm" id="gmWishBtn">${wished ? '♥ Wishlisted' : '♡ Wishlist'}</button>
            <button class="btn btn-ghost btn-sm" id="gmGiftBtn">🎁 Gift Pass</button>
            <button class="btn btn-ghost btn-sm" id="gmCompareBtn">${compareList.includes(g.id) ? '✓ Comparing' : '⇄ Compare'}</button>
          </div>
          <div id="giftResultBox"></div>
        </div>
      </div>

      <!-- Verified Cloud Renter Reviews -->
      <div class="gm-reviews-wrap">
        <div class="reviews-header">
          <h3>Verified Cloud Reviews (${revs.length})</h3>
          <span class="mono" style="font-size:0.78rem;color:var(--accent)">Avg Stream Latency: ${g.pingMs}ms</span>
        </div>
        ${revs.length ? revs.map(r => `
          <div class="review-item">
            <div class="review-top">
              <div class="review-user"><span>${r.avatar}</span> ${r.user} <span style="color:var(--amber)">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span></div>
              <div class="review-latency">${r.latency} · ${r.date}</div>
            </div>
            <p class="review-text">${r.comment}</p>
          </div>
        `).join('') : '<p style="color:var(--text-muted);font-size:0.86rem">Be the first renter to leave a cloud performance review for this game!</p>'}

        <form class="review-form" id="reviewForm">
          <div class="review-form-row">
            <strong style="font-size:0.84rem">Write a Review as ${acc().name}:</strong>
            <select id="reviewStars" style="width:auto;padding:5px 9px;background:var(--surface);border:1px solid var(--border);border-radius:7px">
              <option value="5">★★★★★ (5/5)</option>
              <option value="4">★★★★☆ (4/5)</option>
              <option value="3">★★★☆☆ (3/5)</option>
              <option value="2">★★☆☆☆ (2/5)</option>
              <option value="1">★☆☆☆☆ (1/5)</option>
            </select>
          </div>
          <textarea id="reviewText" rows="2" placeholder="How was frame rate, input lag, and gameplay?" required></textarea>
          <button type="submit" class="btn btn-secondary btn-sm" style="align-self:flex-start">Post Review</button>
        </form>
      </div>
    `;

    const content = document.getElementById('gameModalContent');
    content.querySelectorAll('[data-pick-plan]').forEach(btn => {
      btn.addEventListener('click', () => { modalPlanId = btn.dataset.pickPlan; renderGameModal(); });
    });
    content.querySelectorAll('[data-addon]').forEach(cb => {
      cb.addEventListener('change', () => {
        cb.checked ? modalAddons.add(cb.dataset.addon) : modalAddons.delete(cb.dataset.addon);
        renderGameModal();
      });
    });

    const playOwnedBtn = document.getElementById('gmPlayOwnedBtn');
    if (playOwnedBtn) {
      playOwnedBtn.addEventListener('click', () => { closeGameModal(); launchOwnedForever(g.id); });
    }
    const buyForeverBtn = document.getElementById('gmBuyForeverBtn');
    if (buyForeverBtn) {
      buyForeverBtn.addEventListener('click', () => {
        const diff = Math.max(0.99, +(g.buyPrice - eq).toFixed(2));
        closeGameModal();
        openCheckout({
          lines: [{ label: `♾ ${g.title} — Lifetime Ownership (Own Forever)`, price: diff }],
          total: diff,
          onApprove: (methodLabel) => {
            const a = acc();
            if (!a.ownedGames) a.ownedGames = [];
            if (!a.ownedGames.includes(g.id)) a.ownedGames.push(g.id);
            a.equity[g.id] = g.buyPrice;
            const pts = Math.round(diff * 150 * getPointsMultiplier());
            a.points += pts;
            a.orders.unshift({ orderId: `LFT-${Date.now().toString().slice(-5)}`, title: `♾ ${g.title} (Lifetime)`, duration: 'Forever', total: diff, date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), method: methodLabel });
            saveStore(); updateHeaderBadges(); renderCatalog();
            return { pts, ownedGameId: g.id };
          }
        });
      });
    }

    content.querySelectorAll('[data-squad]').forEach(btn => {
      btn.addEventListener('click', () => { modalSquadSize = Number(btn.dataset.squad); renderGameModal(); });
    });
    document.getElementById('gmDemoBtn').addEventListener('click', () => {
      const id = g.id;
      closeGameModal();
      launchDemo(id);
    });
    document.getElementById('gmAddCartBtn').addEventListener('click', () => {
      addToCart(g.id, modalPlanId, [...modalAddons]);
      closeGameModal();
      openCart();
    });
    document.getElementById('gmRentNowBtn').addEventListener('click', () => {
      const fullPrice = getModalTotal();
      const myShare = +(fullPrice / (g.coop ? modalSquadSize : 1)).toFixed(2);
      const isSquad = g.coop && modalSquadSize > 1;
      closeGameModal();
      openCheckout({
        lines: [{ label: `${g.title} (${getPlanObj(modalPlanId).shortLabel}${isSquad ? ` · Split ${modalSquadSize}x` : ''})`, price: myShare }],
        total: myShare,
        onApprove: (methodLabel) => {
          const pts = Math.round(myShare * 100 * getPointsMultiplier());
          acc().points += pts;
          let roomCode = null;
          if (isSquad) {
            roomCode = `ROOM-PV-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
            if (!store.squadRooms) store.squadRooms = {};
            store.squadRooms[roomCode] = { gameId: g.id, planId: modalPlanId, label: `Squad (${modalSquadSize}p)` };
            unlockAchievement('squad-captain');
          }
          const rental = createRental(g, modalPlanId, [...modalAddons], myShare, roomCode ? `Squad ${roomCode}` : methodLabel);
          saveStore(); updateHeaderBadges(); renderCatalog();
          return { rentalId: rental.id, pts, roomCode };
        }
      });
    });

    document.getElementById('gmWishBtn').addEventListener('click', () => { toggleWishlist(g.id); renderGameModal(); });
    document.getElementById('gmCompareBtn').addEventListener('click', () => { toggleCompare(g.id); renderGameModal(); });

    document.getElementById('gmGiftBtn').addEventListener('click', () => {
      const price = getModalTotal();
      if (acc().wallet < price) {
        toast(`Need ${fmt(price)} wallet credit to generate a gift pass.`, 'error');
        return;
      }
      acc().wallet -= price;
      const code = `GIFT-PV-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      store.giftCodes[code] = { type: 'game-pass', gameId: g.id, planId: modalPlanId, label: `${g.title} (${getPlanObj(modalPlanId).shortLabel})` };
      acc().orders.unshift({
        orderId: `GFT-${Date.now().toString().slice(-5)}`,
        title: `Gift Pass: ${g.title}`,
        duration: getPlanObj(modalPlanId).shortLabel,
        total: price,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      });
      saveStore();
      updateHeaderBadges();
      document.getElementById('giftResultBox').innerHTML = `
        <div class="gift-code-result mono">
          🎁 Share this code with any account:<br/><strong style="font-size:1.1rem">${code}</strong><br/>
          <small>Redeem inside Wallet → Redeem or Switch Account!</small>
        </div>
      `;
      toast(`Generated gift code ${code}!`);
    });

    document.getElementById('reviewForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = document.getElementById('reviewText').value.trim();
      const stars = Number(document.getElementById('reviewStars').value);
      if (!txt) return;
      if (!store.reviews[g.id]) store.reviews[g.id] = [];
      store.reviews[g.id].unshift({
        user: acc().name,
        avatar: acc().avatar,
        rating: stars,
        latency: `${getRegionObj(acc().region).basePing}ms`,
        comment: txt,
        date: 'Just now',
        recommended: stars >= 3
      });
      saveStore();
      toast('Review posted! Thanks for helping fellow cloud gamers.');
      renderGameModal();
    });
  }

  function createRental(game, planId, addonIds, paidAmount, customSource = null) {
    const plan = getPlanObj(planId);
    const now = Date.now();
    const isFlex = !!plan.isFlex;
    const rental = {
      id: `RNT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      gameId: game.id,
      planId,
      isFlex,
      remainingMs: isFlex ? plan.hours * 3600 * 1000 : null,
      planLabel: customSource ? `${plan.shortLabel} · ${customSource}` : plan.shortLabel,
      addons: addonIds.map(id => ADDONS.find(a => a.id === id)?.name).filter(Boolean),
      startedAt: now,
      expiresAt: now + plan.hours * 3600 * 1000,
      paid: paidAmount
    };
    if (isFlex) unlockAchievement('flex-smart');
    const a = acc();
    a.rentals.unshift(rental);
    if (!a.equity) a.equity = {};
    if (paidAmount > 0) a.equity[game.id] = +(Math.min(game.buyPrice, (a.equity[game.id] || 0) + paidAmount)).toFixed(2);
    a.orders.unshift({
      orderId: `PV-${Date.now().toString().slice(-6)}`,
      title: customSource ? `${game.title} (${customSource})` : game.title,
      duration: plan.shortLabel,
      total: paidAmount,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    });
    return rental;
  }

  // ===================== CART & CHECKOUT =====================
  function addToCart(gameId, planId, addons = []) {
    store.cart.push({ uid: `${gameId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, gameId, planId, addons });
    saveStore();
    updateHeaderBadges();
    renderCart();
    toast(`Added ${getGame(gameId).title} to cart.`, 'info');
  }

  function calcCartTotals() {
    let subtotal = 0;
    store.cart.forEach(item => {
      const g = getGame(item.gameId);
      if (!g) return;
      subtotal += getPlanPrice(g, item.planId);
      item.addons.forEach(aid => { subtotal += ADDONS.find(x => x.id === aid)?.price || 0; });
    });
    const mDisc = acc().membership ? subtotal * (acc().membership.discountPct / 100) : 0;
    let pDisc = 0;
    if (store.promoCode && getAllPromos()[store.promoCode] && subtotal > 0) {
      const promo = getAllPromos()[store.promoCode];
      const base = subtotal - mDisc;
      pDisc = promo.type === 'percent' ? base * (promo.value / 100) : Math.min(base, promo.value);
    }
    const total = Math.max(0, +(subtotal - mDisc - pDisc).toFixed(2));
    return { subtotal, memberDiscount: mDisc, promoDiscount: pDisc, total };
  }

  function renderCart() {
    const body = document.getElementById('cartItems');
    const footer = document.getElementById('cartFooter');
    document.getElementById('cartHeaderSub').textContent = `${store.cart.length} ${store.cart.length === 1 ? 'pass' : 'passes'} selected`;

    if (store.cart.length === 0) {
      body.innerHTML = `<div class="cart-empty"><div class="empty-icon">🛒</div><h4>Your rental cart is empty</h4><p>Add any of our 24 games or bundles to start playing instantly.</p></div>`;
      footer.hidden = true;
      return;
    }

    footer.hidden = false;
    body.innerHTML = store.cart.map(item => {
      const g = getGame(item.gameId);
      const addonPrice = item.addons.reduce((s, id) => s + (ADDONS.find(a => a.id === id)?.price || 0), 0);
      const itemTotal = getPlanPrice(g, item.planId) + addonPrice;
      const addonNames = item.addons.map(id => ADDONS.find(a => a.id === id)?.name).filter(Boolean).join(', ');
      return `
        <div class="cart-item">
          <img src="${g.image}" alt="${g.title}" />
          <div class="cart-item-info">
            <h4>${g.title}</h4>
            <select class="cart-item-plan-select" data-change-plan="${item.uid}">
              ${RENTAL_PLANS.map(p => `<option value="${p.id}" ${item.planId === p.id ? 'selected' : ''}>${p.shortLabel} — ${fmt(getPlanPrice(g, p.id))}</option>`).join('')}
            </select>
            ${addonNames ? `<div class="cart-item-addons">+ ${addonNames}</div>` : ''}
          </div>
          <div class="cart-item-right">
            <span class="cart-item-price">${fmt(itemTotal)}</span>
            <button class="cart-remove-btn" data-remove-cart="${item.uid}">Remove</button>
          </div>
        </div>
      `;
    }).join('');

    body.querySelectorAll('[data-change-plan]').forEach(sel => {
      sel.addEventListener('change', () => {
        const it = store.cart.find(c => c.uid === sel.dataset.changePlan);
        if (it) it.planId = sel.value;
        saveStore(); renderCart();
      });
    });
    body.querySelectorAll('[data-remove-cart]').forEach(btn => {
      btn.addEventListener('click', () => {
        store.cart = store.cart.filter(c => c.uid !== btn.dataset.removeCart);
        saveStore(); updateHeaderBadges(); renderCart();
      });
    });

    const { subtotal, memberDiscount, promoDiscount, total } = calcCartTotals();
    document.getElementById('cartSubtotal').textContent = fmt(subtotal);
    document.getElementById('cartMemberRow').hidden = memberDiscount <= 0;
    document.getElementById('cartMemberDiscount').textContent = `-${fmt(memberDiscount)}`;
    document.getElementById('cartDiscountRow').hidden = promoDiscount <= 0;
    document.getElementById('cartDiscount').textContent = `-${fmt(promoDiscount)}`;
    document.getElementById('cartTotal').textContent = fmt(total);
    document.getElementById('cartPointsEarn').textContent = `+${Math.round(total * 100 * getPointsMultiplier())} pts`;

    const after = acc().wallet - total;
    const afterEl = document.getElementById('cartWalletAfter');
    afterEl.textContent = after >= 0 ? fmt(after) : `Short ${fmt(Math.abs(after))}`;
    afterEl.style.color = after >= 0 ? 'var(--accent)' : 'var(--danger)';

    const applied = document.getElementById('appliedPromo');
    if (store.promoCode && getAllPromos()[store.promoCode]) {
      applied.hidden = false;
      document.getElementById('appliedPromoText').textContent = `${store.promoCode}: ${getAllPromos()[store.promoCode].label}`;
    } else applied.hidden = true;
  }

  function openCart() {
    renderCart();
    document.getElementById('cartDrawer').classList.add('open');
    document.getElementById('cartDrawer').setAttribute('aria-hidden', 'false');
    document.getElementById('cartBackdrop').hidden = false;
  }
  function closeCart() {
    document.getElementById('cartDrawer').classList.remove('open');
    document.getElementById('cartDrawer').setAttribute('aria-hidden', 'true');
    document.getElementById('cartBackdrop').hidden = true;
  }

  // ===================== LIBRARY VIEW =====================
  function renderLibrary() {
    const a = acc();
    const activeRentals = a.rentals.filter(r => r.isFlex ? (r.remainingMs || 0) > 0 : r.expiresAt > Date.now());
    const ownedList = (a.ownedGames || []).map(id => getGame(id)).filter(Boolean);
    document.getElementById('statActiveCount').textContent = activeRentals.length + ownedList.length;
    document.getElementById('statWallet').textContent = fmt(a.wallet);
    document.getElementById('statPoints').textContent = a.points.toLocaleString();
    document.getElementById('statHoursPlayed').textContent = `${(a.totalMinutesPlayed / 60).toFixed(1)}h`;

    document.querySelectorAll('[data-libfilter]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.libfilter === libFilter);
      btn.onclick = () => { libFilter = btn.dataset.libfilter; renderLibrary(); };
    });

    const filteredRentals = a.rentals.filter(r => {
      const remMs = r.isFlex ? (r.remainingMs || 0) : (r.expiresAt - Date.now());
      if (libFilter === 'owned') return false;
      if (libFilter === 'active') return remMs > 0;
      if (libFilter === 'expired') return remMs <= 0;
      return true;
    });
    const showOwned = (libFilter === 'all' || libFilter === 'owned') ? ownedList : [];

    const grid = document.getElementById('activeRentalsGrid');
    const empty = document.getElementById('libraryEmpty');
    if (!filteredRentals.length && !showOwned.length) {
      grid.innerHTML = '';
      empty.hidden = false;
    } else {
      empty.hidden = true;
      const ownedHtml = showOwned.map(g => {
        const mins = (a.playtimeByGame && a.playtimeByGame[g.id]) || 0;
        return `
          <div class="rental-card">
            <img src="${g.image}" alt="${g.title}" />
            <div class="rental-info">
              <div>
                <div class="rental-title-row">
                  <h3>${g.title}</h3>
                  <span class="badge-owned">♾ OWNED FOREVER</span>
                </div>
                <div class="rental-addons-line">PC &amp; Laptop License · Playtime: ${(mins / 60).toFixed(1)}h</div>
              </div>
              <div class="rental-timer-box mono"><span>✓</span><span>Lifetime Access · Auto-Save Active</span></div>
              <div class="rental-btn-row">
                <button class="btn btn-primary btn-sm" data-owned-launch="${g.id}">▶ Launch Stream</button>
              </div>
            </div>
          </div>`;
      }).join('');
      grid.innerHTML = ownedHtml + filteredRentals.map(r => {
        const g = getGame(r.gameId);
        if (!g) return '';
        const remMs = r.isFlex ? (r.remainingMs || 0) : (r.expiresAt - Date.now());
        const expired = remMs <= 0;
        const low = !expired && remMs < 30 * 60 * 1000;
        return `
          <div class="rental-card ${expired ? 'expired' : ''}">
            <img src="${g.image}" alt="${g.title}" />
            <div class="rental-info">
              <div>
                <div class="rental-title-row">
                  <h3>${g.title}</h3>
                  ${r.isFlex ? '<span class="badge-flex">FLEX</span>' : `<span class="rental-pass-chip">${r.planLabel}</span>`}
                </div>
                <div class="rental-addons-line">${r.addons && r.addons.length ? `Add-ons: ${r.addons.join(', ')}` : `Ready on ${g.resolution} · ${getRegionObj(a.region).basePing}ms`}</div>
              </div>
              <div class="rental-timer-box mono ${expired ? 'expired' : low ? 'low' : ''}" data-timer-id="${r.id}">
                <span>${expired ? '●' : r.isFlex ? '⏸' : '⏱'}</span>
                <span class="timer-text">${getRentalDisplayTime(r)}</span>
              </div>
              <div class="rental-btn-row">
                ${expired
                  ? `<button class="btn btn-primary btn-sm" data-extend-id="${r.id}" data-hours="24" data-cost="${getPlanPrice(g, 'day')}">Re-Rent 24h (${fmt(getPlanPrice(g, 'day'))})</button>`
                  : `<button class="btn btn-primary btn-sm" data-launch-id="${r.id}">▶ Launch Stream</button>
                     <button class="btn btn-secondary btn-sm" data-extend-id="${r.id}" data-hours="3" data-cost="${getPlanPrice(g, 'quick')}">+3h (${fmt(getPlanPrice(g, 'quick'))})</button>`
                }
              </div>
            </div>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('[data-owned-launch]').forEach(btn => btn.addEventListener('click', () => launchOwnedForever(btn.dataset.ownedLaunch)));
      grid.querySelectorAll('[data-launch-id]').forEach(btn => btn.addEventListener('click', () => launchStream(btn.dataset.launchId)));
      grid.querySelectorAll('[data-extend-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cost = Number(btn.dataset.cost);
          const hours = Number(btn.dataset.hours);
          if (a.wallet < cost) {
            toast('Not enough wallet credit to extend.', 'error');
            document.getElementById('walletModal').hidden = false;
            return;
          }
          const r = a.rentals.find(x => x.id === btn.dataset.extendId);
          const g = getGame(r.gameId);
          a.wallet -= cost;
          a.points += Math.round(cost * 100 * getPointsMultiplier());
          r.expiresAt = Math.max(Date.now(), r.expiresAt) + hours * 3600 * 1000;
          a.equity[g.id] = +(Math.min(g.buyPrice, (a.equity[g.id] || 0) + cost)).toFixed(2);
          a.orders.unshift({ orderId: `EXT-${Date.now().toString().slice(-5)}`, title: `${g.title} (Extend)`, duration: `+${hours} Hours`, total: cost, date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) });
          saveStore(); updateHeaderBadges(); renderLibrary();
          toast(`Extended ${g.title} by +${hours} hours!`);
        });
      });
    }

    const histSection = document.getElementById('historySection');
    if (!a.orders.length) histSection.hidden = true;
    else {
      histSection.hidden = false;
      document.getElementById('historyBody').innerHTML = a.orders.map(o => `
        <tr><td class="mono">${o.orderId}</td><td><strong>${o.title}</strong></td><td class="mono">${o.duration}</td><td class="mono">${fmt(o.total)}</td><td>${o.date}</td></tr>
      `).join('');
    }
  }

  function makePlayerCallbacks(game, rentalId = null) {
    return {
      onScreenshot: (gameTitle, dataUrl) => {
        const a = acc();
        if (!a.screenshots) a.screenshots = [];
        a.screenshots.unshift({ title: gameTitle, dataUrl, date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
        a.screenshots = a.screenshots.slice(0, 12);
        unlockAchievement('snap-artist');
        saveStore();
        toast(`📸 Screenshot saved to Account → Gallery!`);
      },
      onExtend: (rid) => {
        const a = acc();
        const r = a.rentals.find(x => x.id === rid);
        if (!r) return;
        const g = getGame(r.gameId);
        const cost = +(getPlanPrice(g, 'quick') / 3).toFixed(2);
        if (a.wallet < cost) { toast(`Need ${fmt(cost)} credit to add +1 hour.`, 'error'); return; }
        a.wallet -= cost;
        if (r.isFlex) r.remainingMs = (r.remainingMs || 0) + 3600 * 1000;
        else r.expiresAt = Math.max(Date.now(), r.expiresAt) + 3600 * 1000;
        saveStore(); updateHeaderBadges();
        toast(`Added +1 Hour to ${g.title} mid-stream!`);
      },
      onScore: (mode, gameTitle, sc) => {
        if (!store.leaderboard) store.leaderboard = [];
        const a = acc();
        const existing = store.leaderboard.find(e => e.user === a.name && e.mode === mode);
        if (!existing || sc > existing.score) {
          if (existing) { existing.score = sc; existing.game = gameTitle; }
          else store.leaderboard.push({ user: a.name, avatar: a.avatar, mode, game: gameTitle, score: sc });
          store.leaderboard.sort((x, y) => y.score - x.score);
          store.leaderboard = store.leaderboard.slice(0, 12);
          saveStore();
        }
        if (mode === 'racer' && sc >= 500) unlockAchievement('racer-pro');
        if (mode === 'shooter' && sc >= 600) unlockAchievement('sharpshooter');
        if (mode === 'arena' && sc >= 500) unlockAchievement('relic-hunter');
      }
    };
  }

  function launchDemo(gameId) {
    const g = getGame(gameId);
    if (!g) return;
    unlockAchievement('first-stream');
    CloudPlayer.open(
      g,
      null,
      () => 'DEMO 05:00',
      (playedMinutes) => {
        acc().totalMinutesPlayed += playedMinutes;
        saveStore();
        toast(`Enjoyed the 5-min demo of ${g.title}? Rent a pass anytime!`);
      },
      { demoMode: true, ...makePlayerCallbacks(g, null) }
    );
  }

  function launchOwnedForever(gameId) {
    const g = getGame(gameId);
    if (!g) return;
    unlockAchievement('first-stream');
    CloudPlayer.open(
      g,
      `owned-${gameId}`,
      () => '♾ LIFETIME',
      (playedMinutes) => {
        const a = acc();
        a.totalMinutesPlayed += playedMinutes;
        if (!a.playtimeByGame) a.playtimeByGame = {};
        a.playtimeByGame[gameId] = (a.playtimeByGame[gameId] || 0) + playedMinutes;
        saveStore();
        if (currentView === 'library') renderLibrary();
        toast(`Saved ${g.title} progress to Cloud Save Vault.`, 'info');
      },
      makePlayerCallbacks(g, null)
    );
  }

  function launchStream(rentalId) {
    const rental = acc().rentals.find(r => r.id === rentalId);
    if (!rental) return;
    const remMs = rental.isFlex ? (rental.remainingMs || 0) : (rental.expiresAt - Date.now());
    if (remMs <= 0) {
      toast('Rental expired. Extend to keep playing!', 'error');
      return;
    }
    const g = getGame(rental.gameId);
    unlockAchievement('first-stream');
    CloudPlayer.open(
      g,
      rental.id,
      (rid) => {
        const rr = acc().rentals.find(x => x.id === rid);
        return rr ? `${rr.isFlex ? formatMs(rr.remainingMs) : formatRemaining(rr.expiresAt)} left` : '00:00:00 left';
      },
      (playedMinutes, elapsedSec) => {
        acc().totalMinutesPlayed += playedMinutes;
        if (rental.isFlex) {
          rental.remainingMs = Math.max(0, (rental.remainingMs || 0) - elapsedSec * 1000);
        }
        saveStore();
        if (currentView === 'library') renderLibrary();
        toast(rental.isFlex ? `Flex timer paused! Saved ${g.title} progress.` : `Saved ${g.title} progress to Cloud Save Vault.`, 'info');
      },
      makePlayerCallbacks(g, rental.id)
    );
  }

  // ===================== ACCOUNT DASHBOARD =====================
  function renderAccountView() {
    const a = acc();
    const lvl = Math.floor(a.points / 500) + 1;
    const xpPct = Math.round(((a.points % 500) / 500) * 100);
    document.getElementById('accHeroAvatar').textContent = a.avatar;
    document.getElementById('accHeroName').textContent = a.name;
    document.getElementById('accHeroTier').textContent = a.membership ? a.membership.name : 'Pay-As-You-Go';
    document.getElementById('accHeroTag').textContent = a.gamertag;
    document.getElementById('accHeroEmail').textContent = a.email;
    document.getElementById('accLevelText').textContent = `LVL ${lvl}`;
    document.getElementById('accPointsInline').textContent = `${a.points.toLocaleString()} pts (${getPointsMultiplier()}× earn)`;
    document.getElementById('accXpFill').style.width = `${xpPct}%`;

    document.querySelectorAll('.acc-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.acctab === activeAccTab);
    });
    renderAccountTab();
  }

  function renderAccountTab() {
    const a = acc();
    const panel = document.getElementById('accTabContent');

    if (activeAccTab === 'rewards') {
      panel.innerHTML = `
        <div class="rewards-grid">
          ${REWARD_ITEMS.map(item => `
            <div class="reward-card">
              <div>
                <h4>${item.title}</h4>
                <p>${item.desc}</p>
                <div class="mono" style="font-size:0.78rem;color:var(--accent);margin-top:6px">${item.cost.toLocaleString()} pts</div>
              </div>
              <button class="btn ${a.points >= item.cost ? 'btn-primary' : 'btn-secondary'} btn-sm" data-redeem-rew="${item.id}" ${a.points < item.cost ? 'disabled' : ''}>
                Redeem
              </button>
            </div>
          `).join('')}
        </div>
      `;
      panel.querySelectorAll('[data-redeem-rew]').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = REWARD_ITEMS.find(r => r.id === btn.dataset.redeemRew);
          if (a.points < item.cost) return;
          a.points -= item.cost;
          if (item.type === 'wallet') {
            a.wallet += item.value;
            toast(`Redeemed ${fmt(item.value)} Wallet Credit!`);
          } else if (item.type === 'random-pass') {
            const pick = GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)];
            createRental(pick, 'day', [], 0, 'Reward Pass');
            toast(`Bonus! Unlocked ${pick.title} for 24 Hours free!`);
          } else if (item.type === 'upgrade-pro') {
            a.membership = { id: 'pro', name: 'Pro Gamer', discountPct: 25, billing: 'reward' };
            toast('Upgraded to Pro Gamer (25% off every rental)!');
          }
          saveStore(); updateHeaderBadges(); renderAccountView(); renderPlans();
        });
      });
    } else if (activeAccTab === 'wishlist') {
      if (!a.wishlist || !a.wishlist.length) {
        panel.innerHTML = `<div class="empty-state"><div class="empty-icon">♡</div><h3>No wishlisted games yet</h3><p>Click the heart icon on any game card to track flash deals and quick-launch favorites here.</p></div>`;
        return;
      }
      panel.innerHTML = `<div class="games-grid">${a.wishlist.map(id => {
        const g = getGame(id);
        return `
          <article class="game-card">
            <div class="card-media" data-open-game="${g.id}">
              <img src="${g.image}" alt="${g.title}" />
              <div class="card-res-strip mono"><span>${g.salePct ? `-${g.salePct}% SALE` : g.resolution}</span><span>${fmt(getPlanPrice(g, 'quick'))}</span></div>
            </div>
            <div class="card-body">
              <h3 class="card-title" data-open-game="${g.id}">${g.title}</h3>
              <div class="card-footer">
                <button class="btn btn-primary btn-sm" data-open-game="${g.id}">Rent Now</button>
                <button class="btn btn-ghost btn-sm" data-unwish="${g.id}">Remove</button>
              </div>
            </div>
          </article>`;
      }).join('')}</div>`;
      panel.querySelectorAll('[data-open-game]').forEach(el => el.addEventListener('click', () => openGameModal(el.dataset.openGame)));
      panel.querySelectorAll('[data-unwish]').forEach(el => el.addEventListener('click', () => toggleWishlist(el.dataset.unwish)));
    } else if (activeAccTab === 'equity') {
      const entries = Object.entries(a.equity || {}).filter(([, amt]) => amt > 0);
      if (!entries.length) {
        panel.innerHTML = `<div class="empty-state"><div class="empty-icon">📈</div><h3>Start building Rent-to-Own Equity</h3><p>100% of what you spend renting a game counts toward permanently owning its license.</p></div>`;
        return;
      }
      panel.innerHTML = `<div class="equity-grid">${entries.map(([gid, eq]) => {
        const g = getGame(gid);
        const pct = Math.min(100, Math.round((eq / g.buyPrice) * 100));
        const rem = Math.max(0, +(g.buyPrice - eq).toFixed(2));
        return `
          <div class="equity-card">
            <img src="${g.image}" alt="${g.title}" />
            <div>
              <strong>${g.title}</strong>
              <div class="mono" style="font-size:0.75rem;color:var(--text-muted);margin:3px 0 6px">${fmt(eq)} / ${fmt(g.buyPrice)} (${pct}%)</div>
              <div class="equity-track"><div class="equity-fill" style="width:${pct}%"></div></div>
              <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">
                <small style="color:var(--text-dim)">${rem > 0 ? `Buy out for ${fmt(rem)}` : 'Ready to claim forever!'}</small>
                <button class="btn btn-secondary btn-sm" data-buyout="${gid}" data-rem="${rem}">${rem > 0 ? 'Pay Diff' : 'Claim'}</button>
              </div>
            </div>
          </div>`;
      }).join('')}</div>`;
      panel.querySelectorAll('[data-buyout]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rem = Number(btn.dataset.rem);
          const g = getGame(btn.dataset.buyout);
          if (a.wallet < rem) { toast(`Need ${fmt(rem)} wallet credit to complete buyout.`, 'error'); return; }
          a.wallet -= rem;
          a.equity[g.id] = g.buyPrice;
          createRental(g, 'week', [], rem, 'Owned License');
          saveStore(); updateHeaderBadges(); renderAccountView();
          toast(`Congratulations! You unlocked ${g.title} forever!`);
        });
      });
    } else if (activeAccTab === 'gifts') {
      panel.innerHTML = `
        <div class="settings-grid">
          <div class="settings-card">
            <h3>Redeem a Gift Code</h3>
            <p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:14px">Try <code>VAULT10</code> ($10 free), <code>WELCOME5</code> ($5 free), or any <code>GIFT-PV-...</code> pass generated inside a game modal!</p>
            <div class="promo-row">
              <input type="text" id="accGiftInput" placeholder="Enter gift code..." />
              <button class="btn btn-primary btn-sm" id="accGiftBtn">Redeem</button>
            </div>
          </div>
          <div class="settings-card">
            <h3>Available Demo Codes</h3>
            <div class="toggle-row"><code>VAULT10</code><span class="mono accent-text">$10.00 Wallet</span></div>
            <div class="toggle-row"><code>WELCOME5</code><span class="mono accent-text">$5.00 Wallet</span></div>
            <div class="toggle-row"><code>PLAY20</code><span class="mono">20% Cart Promo</span></div>
            <div class="toggle-row"><code>VIP30</code><span class="mono">30% Cart Promo</span></div>
          </div>
        </div>
      `;
      document.getElementById('accGiftBtn').addEventListener('click', () => redeemGiftCode(document.getElementById('accGiftInput').value));
    } else if (activeAccTab === 'gallery') {
      const shots = a.screenshots || [];
      const unlocked = a.achievements || [];
      const board = (store.leaderboard || []).slice(0, 8);
      panel.innerHTML = `
        <h3 style="font-family:var(--font-display);margin-bottom:12px">📸 In-Stream Screenshot Gallery (${shots.length})</h3>
        ${shots.length ? `<div class="gallery-grid">${shots.map(s => `<div class="shot-card"><img src="${s.dataUrl}" alt="${s.title}"/><div class="shot-meta"><strong>${s.title}</strong><span>${s.date}</span></div></div>`).join('')}</div>` : '<p style="color:var(--text-muted);font-size:0.86rem;margin-bottom:24px">Click the 📸 button inside any Cloud Stream to capture screenshots directly to your gallery.</p>'}

        <h3 style="font-family:var(--font-display);margin-bottom:12px">🏆 Achievements (${unlocked.length} / ${ACHIEVEMENTS_LIST.length})</h3>
        <div class="ach-grid">
          ${ACHIEVEMENTS_LIST.map(ch => `
            <div class="ach-card ${unlocked.includes(ch.id) ? 'unlocked' : ''}">
              <span class="ach-icon">${ch.icon}</span>
              <div><h5>${ch.title}</h5><p>${ch.desc}</p></div>
            </div>
          `).join('')}
        </div>

        <h3 style="font-family:var(--font-display);margin-bottom:12px">🌐 Global High-Score Leaderboard</h3>
        <div class="history-table-wrap">
          <table class="history-table">
            <thead><tr><th>#</th><th>Player</th><th>Game</th><th>Mode</th><th>Score</th></tr></thead>
            <tbody>
              ${board.map((row, i) => `<tr><td class="mono">${i + 1}</td><td>${row.avatar} <strong>${row.user}</strong></td><td>${row.game}</td><td class="mono">${row.mode}</td><td class="mono accent-text">${row.score.toLocaleString()}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (activeAccTab === 'community') {
      const friends = a.friends || [];
      const posts = store.communityPosts || [];
      panel.innerHTML = `
        <div class="settings-grid">
          <div class="settings-card">
            <h3>👥 Friends List (${friends.length})</h3>
            <form class="promo-row" id="addFriendForm" style="margin-bottom:14px">
              <input id="addFriendInput" placeholder="Add by gamertag (e.g. mike_uz)" required />
              <button type="submit" class="btn btn-primary btn-sm">Add</button>
            </form>
            ${friends.map(f => `
              <div class="friend-row">
                <div class="friend-left">
                  <span style="font-size:1.35rem">${f.avatar}</span>
                  <div>
                    <strong>@${f.gamertag}</strong> <span style="font-size:0.76rem;color:var(--text-dim)">${f.name}</span>
                    <div style="font-size:0.74rem;color:var(--text-muted)"><span class="${f.online ? 'dot-online' : 'dot-offline'}"></span> ${f.status}</div>
                  </div>
                </div>
                <button class="btn btn-ghost btn-sm" data-invite-friend="${f.gamertag}">Invite</button>
              </div>
            `).join('')}
          </div>

          <div class="settings-card">
            <h3>🌐 Community Feed</h3>
            <form class="review-form" id="communityPostForm" style="margin:0 0 14px">
              <textarea id="communityPostText" rows="2" placeholder="Share a screenshot, tip, or invite for tonight..." required></textarea>
              <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start">Post Update</button>
            </form>
            ${posts.map(p => `
              <div class="post-card">
                <div class="post-head"><strong>${p.avatar} @${p.user}</strong><span class="mono" style="color:var(--text-dim)">${p.time}</span></div>
                <p class="post-text">${p.text}</p>
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.76rem;color:var(--text-muted)">
                  <span>${p.game}</span>
                  <button class="btn btn-ghost btn-sm" data-like-post="${p.id}">♥ ${p.likes}</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      document.getElementById('addFriendForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const tag = document.getElementById('addFriendInput').value.trim().replace(/^@/, '');
        if (!tag) return;
        if (!a.friends) a.friends = [];
        a.friends.unshift({ gamertag: tag, name: tag, avatar: '🎮', status: 'Online · PlayVault PC', online: true });
        saveStore(); renderAccountTab();
        toast(`Added @${tag} to your Friends List!`);
      });
      panel.querySelectorAll('[data-invite-friend]').forEach(btn => {
        btn.addEventListener('click', () => toast(`Sent game invite to @${btn.dataset.inviteFriend}!`, 'info'));
      });
      document.getElementById('communityPostForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const txt = document.getElementById('communityPostText').value.trim();
        if (!txt) return;
        if (!store.communityPosts) store.communityPosts = [];
        store.communityPosts.unshift({ id: `post-${Date.now()}`, user: a.gamertag, avatar: a.avatar, text: txt, game: 'PlayVault Community', likes: 0, time: 'Just now' });
        saveStore(); renderAccountTab();
        toast('Posted to Community Feed!');
      });
      panel.querySelectorAll('[data-like-post]').forEach(btn => {
        btn.addEventListener('click', () => {
          const post = store.communityPosts.find(x => x.id === btn.dataset.likePost);
          if (post) { post.likes += 1; saveStore(); renderAccountTab(); }
        });
      });
    } else if (activeAccTab === 'settings') {
      panel.innerHTML = `
        <div class="settings-grid">
          <form class="settings-card auth-form" id="profileEditForm">
            <h3>Profile Preferences</h3>
            <div class="form-field"><label>Display Name</label><input id="editName" value="${a.name}" required /></div>
            <div class="form-field"><label>Gamertag</label><input id="editTag" value="${a.gamertag}" required /></div>
            <div class="form-field">
              <label>Preferred Cloud Region</label>
              <select id="editRegion">${CLOUD_REGIONS.map(r => `<option value="${r.id}" ${a.region === r.id ? 'selected' : ''}>${r.name} (~${r.basePing}ms)</option>`).join('')}</select>
            </div>
            <div class="form-field">
              <label>Controller Preference</label>
              <select id="editCtrl">${['Xbox Wireless', 'DualSense PS5', 'Mouse & Keyboard', 'Touch / Mobile'].map(c => `<option ${a.controllerPref === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
          </form>

          <div class="settings-card">
            <h3>Storefront Accent Theme</h3>
            <div class="theme-grid">
              ${THEME_PRESETS.map(t => `
                <button class="theme-swatch ${store.themeId === t.id ? 'active' : ''}" data-theme="${t.id}">
                  <span class="swatch-dot" style="background:${t.accent}"></span> ${t.name}
                </button>
              `).join('')}
            </div>

            <h3 style="margin-top:24px">Notifications</h3>
            <label class="toggle-row"><span>Wishlist flash deal alerts</span><input type="checkbox" id="notifPrice" ${a.notifications.priceDrops ? 'checked' : ''} /></label>
            <label class="toggle-row"><span>15-min rental expiry warning</span><input type="checkbox" id="notifTimer" ${a.notifications.timerAlerts ? 'checked' : ''} /></label>
            <label class="toggle-row"><span>Weekly free trial reminder</span><input type="checkbox" id="notifFree" ${a.notifications.weeklyFree ? 'checked' : ''} /></label>
          </div>
        </div>
      `;
      document.getElementById('profileEditForm').addEventListener('submit', (e) => {
        e.preventDefault();
        a.name = document.getElementById('editName').value.trim();
        a.gamertag = document.getElementById('editTag').value.trim();
        a.region = document.getElementById('editRegion').value;
        a.controllerPref = document.getElementById('editCtrl').value;
        saveStore(); updateHeaderBadges(); renderAccountView();
        toast('Profile saved!');
      });
      panel.querySelectorAll('[data-theme]').forEach(btn => {
        btn.addEventListener('click', () => {
          applyTheme(btn.dataset.theme);
          renderAccountTab();
          toast('Theme updated!');
        });
      });
      ['notifPrice', 'notifTimer', 'notifFree'].forEach((id, i) => {
        const key = ['priceDrops', 'timerAlerts', 'weeklyFree'][i];
        document.getElementById(id).addEventListener('change', (e) => { a.notifications[key] = e.target.checked; saveStore(); });
      });
    } else if (activeAccTab === 'orders') {
      panel.innerHTML = `
        <div class="settings-grid">
          <div class="settings-card">
            <h3>Active Device Sessions</h3>
            ${(a.devices || []).map(d => `<div class="toggle-row"><div><strong>${d.name}</strong><div style="font-size:0.76rem;color:var(--text-dim)">${d.location}</div></div><span class="mono accent-text" style="font-size:0.74rem">${d.status}</span></div>`).join('')}
          </div>
          <div class="settings-card">
            <h3>Recent Receipts (${a.orders.length})</h3>
            ${a.orders.length ? a.orders.slice(0, 6).map(o => `<div class="toggle-row"><div><strong>${o.title}</strong><div style="font-size:0.74rem;color:var(--text-dim)">${o.orderId} · ${o.date}</div></div><span class="mono">${fmt(o.total)}</span></div>`).join('') : '<p style="color:var(--text-muted);font-size:0.86rem">No orders yet.</p>'}
          </div>
        </div>
      `;
    }
  }

  function redeemGiftCode(raw) {
    const code = (raw || '').trim().toUpperCase();
    if (!code) return;
    const gift = store.giftCodes[code];
    if (!gift) { toast('Invalid gift code. Try VAULT10 or WELCOME5.', 'error'); return; }
    const a = acc();
    if (!store.redeemedGifts[a.id]) store.redeemedGifts[a.id] = [];
    if (store.redeemedGifts[a.id].includes(code)) { toast('You already redeemed that code on this account.', 'error'); return; }
    store.redeemedGifts[a.id].push(code);

    if (gift.type === 'wallet') {
      a.wallet += gift.value;
      toast(`Redeemed ${code}: +${fmt(gift.value)} added to ${a.name}'s wallet!`);
    } else if (gift.type === 'game-pass') {
      const g = getGame(gift.gameId);
      createRental(g, gift.planId, [], 0, 'Gift Pass');
      delete store.giftCodes[code];
      toast(`Gift Pass redeemed! Unlocked ${g.title} in My Rentals!`);
    }
    saveStore(); updateHeaderBadges();
    if (currentView === 'account') renderAccountView();
  }

  // ===================== AUTH / SWITCH ACCOUNT MODAL =====================
  function openAuthModal(mode = 'switch') {
    authMode = mode;
    renderAuthModal();
    document.getElementById('authModal').hidden = false;
  }
  function renderAuthModal() {
    document.getElementById('authTabSwitch').classList.toggle('active', authMode === 'switch');
    document.getElementById('authTabCreate').classList.toggle('active', authMode === 'create');
    document.getElementById('authTabLogin').classList.toggle('active', authMode === 'login');
    const body = document.getElementById('authBody');

    if (authMode === 'switch') {
      body.innerHTML = `
        <div class="auth-account-list">
          ${store.accounts.map(a => `
            <button class="auth-acc-row ${a.id === store.currentAccountId ? 'current' : ''}" data-switch-acc="${a.id}">
              <div class="auth-acc-left">
                <span class="auth-acc-emoji">${a.avatar}</span>
                <div>
                  <strong>${a.name}</strong> <span class="mono" style="font-size:0.74rem;color:var(--text-muted)">@${a.gamertag}</span>
                  <div style="font-size:0.76rem;color:var(--text-dim)">${a.membership ? a.membership.name : 'Pay-As-You-Go'} · ${a.rentals.length} passes · ${a.points} pts</div>
                </div>
              </div>
              <span class="mono accent-text">${fmt(a.wallet)}</span>
            </button>
          `).join('')}
        </div>
      `;
      body.querySelectorAll('[data-switch-acc]').forEach(btn => {
        btn.addEventListener('click', () => {
          store.currentAccountId = btn.dataset.switchAcc;
          saveStore();
          document.getElementById('authModal').hidden = true;
          updateHeaderBadges(); renderWeeklyFree(); renderCatalog(); renderPlans();
          if (currentView === 'library') renderLibrary();
          if (currentView === 'account') renderAccountView();
          toast(`Switched to ${acc().name} (@${acc().gamertag})`);
        });
      });
    } else if (authMode === 'create') {
      let pickedAvatar = '🎮';
      body.innerHTML = `
        <form class="auth-form" id="createAccForm">
          <div class="form-field"><label>Pick Avatar</label><div class="avatar-picker">${AVATAR_OPTIONS.map((av, i) => `<button type="button" class="avatar-opt ${i === 0 ? 'active' : ''}" data-av="${av}">${av}</button>`).join('')}</div></div>
          <div class="form-field"><label>Full Name</label><input id="newName" placeholder="e.g. Omar Khan" required /></div>
          <div class="form-field"><label>Gamertag</label><input id="newTag" placeholder="e.g. omar_gg" required /></div>
          <div class="form-field"><label>Email</label><input id="newEmail" type="email" placeholder="you@example.com" required /></div>
          <div class="form-field"><label>Password</label><input id="newPass" type="password" placeholder="Create password" required /></div>
          <div class="form-field"><label>Region</label><select id="newRegion">${CLOUD_REGIONS.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select></div>
          <button type="submit" class="btn btn-primary btn-block">Create Account (+ $25 Free Credit)</button>
        </form>
      `;
      body.querySelectorAll('[data-av]').forEach(btn => {
        btn.addEventListener('click', () => {
          pickedAvatar = btn.dataset.av;
          body.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('active', x === btn));
        });
      });
      document.getElementById('createAccForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const tagClean = document.getElementById('newTag').value.trim().replace(/^@/, '');
        if (tagClean.toLowerCase() === 'admin') {
          toast('The username "admin" is reserved for the sole platform administrator.', 'error');
          return;
        }
        const newAcc = {
          id: `acc-${Date.now()}`,
          name: document.getElementById('newName').value.trim(),
          gamertag: tagClean,
          role: 'user',
          email: document.getElementById('newEmail').value.trim(),
          password: document.getElementById('newPass').value,
          avatar: pickedAvatar,
          region: document.getElementById('newRegion').value,
          wallet: 25.00,
          points: 500,
          membership: null,
          wishlist: [],
          ownedGames: [],
          playtimeByGame: {},
          friends: [],
          claimedFreeTrial: false,
          equity: {},
          totalMinutesPlayed: 0,
          controllerPref: 'Xbox Wireless',
          notifications: { priceDrops: true, timerAlerts: true, weeklyFree: true },
          rentals: [],
          orders: [],
          devices: [{ name: 'Current Browser Session', location: getRegionObj(document.getElementById('newRegion').value).name, status: 'Active Now' }]
        };
        store.accounts.push(newAcc);
        store.currentAccountId = newAcc.id;
        saveStore();
        document.getElementById('authModal').hidden = true;
        updateHeaderBadges(); renderWeeklyFree(); renderCatalog(); renderPlans();
        toast(`Welcome ${newAcc.name}! $25.00 credit & 500 pts added.`);
        switchView('account');
      });
    } else {
      body.innerHTML = `
        <form class="auth-form" id="loginForm">
          <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px">Demo logins: <code>alex@playvault.demo</code>, <code>maya@playvault.demo</code> (password: <code>demo</code>)</p>
          <div class="form-field"><label>Email</label><input id="loginEmail" type="email" value="alex@playvault.demo" required /></div>
          <div class="form-field"><label>Password</label><input id="loginPass" type="password" value="demo" required /></div>
          <button type="submit" class="btn btn-primary btn-block">Sign In</button>
        </form>
      `;
      document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const em = document.getElementById('loginEmail').value.trim().toLowerCase();
        const pw = document.getElementById('loginPass').value;
        const found = store.accounts.find(a => a.email.toLowerCase() === em && a.password === pw);
        if (!found) { toast('Invalid email or password. Try demo account credentials.', 'error'); return; }
        store.currentAccountId = found.id;
        saveStore();
        document.getElementById('authModal').hidden = true;
        updateHeaderBadges(); renderWeeklyFree(); renderCatalog(); renderPlans();
        toast(`Signed in as ${found.name}!`);
      });
    }
  }

  // ===================== CLOUD SPEED & PING TEST =====================
  function openSpeedTest() {
    document.getElementById('speedModal').hidden = false;
    const body = document.getElementById('speedTestBody');
    body.innerHTML = `<div style="text-align:center;padding:24px"><div class="boot-spinner" style="margin:0 auto 14px"></div><p class="mono">Pinging global RTX 4090 edge servers...</p></div>`;
    setTimeout(() => {
      const results = CLOUD_REGIONS.map(r => ({
        ...r,
        ping: r.basePing + Math.floor(Math.random() * 5 - 1)
      })).sort((a, b) => a.ping - b.ping);
      const best = results[0];
      const rec = best.ping < 18 ? '4K / 120 FPS HDR · Ultra Path Tracing Ready' : '1440p / 60 FPS HDR · Smooth Play Ready';
      body.innerHTML = `
        ${results.map(r => `
          <div class="ping-row">
            <div class="ping-head">
              <strong>${r.name}</strong>
              <span class="mono" style="color:${r.ping < 18 ? 'var(--accent)' : 'var(--amber)'}">${r.ping} ms · ${r.servers}</span>
            </div>
            <div class="ping-track"><div class="ping-fill" style="width:${Math.max(20, 100 - r.ping * 2)}%"></div></div>
          </div>
        `).join('')}
        <div class="ping-rec">✅ Recommended: <strong>${rec}</strong> via <strong>${best.name}</strong></div>
        <button class="btn btn-primary btn-block" id="useBestRegionBtn">Set ${best.name} as My Default Region</button>
      `;
      document.getElementById('useBestRegionBtn').addEventListener('click', () => {
        acc().region = best.id;
        saveStore(); updateHeaderBadges();
        document.getElementById('speedModal').hidden = true;
        toast(`Region switched to ${best.name} (${best.ping}ms)`);
      });
    }, 900);
  }

  // ===================== COMMAND PALETTE (Ctrl+K / /) =====================
  function openCmd() {
    document.getElementById('cmdModal').hidden = false;
    const inp = document.getElementById('cmdInput');
    inp.value = '';
    renderCmdResults('');
    setTimeout(() => inp.focus(), 40);
  }
  function renderCmdResults(q) {
    const query = q.trim().toLowerCase();
    const shortcuts = [
      { label: 'Switch or Create Account', sub: 'Accounts', action: () => openAuthModal('switch') },
      { label: 'Account Rewards & Rent-to-Own Equity', sub: 'Dashboard', action: () => switchView('account') },
      { label: 'Run Cloud Latency Speed Test', sub: 'Diagnostics', action: openSpeedTest },
      { label: 'Open My Rentals Library', sub: 'Library', action: () => switchView('library') }
    ].filter(s => !query || s.label.toLowerCase().includes(query));

    const games = getAllGames().filter(g => !query || `${g.title} ${g.genre} ${g.studio}`.toLowerCase().includes(query)).slice(0, 6);

    const res = document.getElementById('cmdResults');
    res.innerHTML = [
      ...games.map(g => `<button class="cmd-item" data-cmd-game="${g.id}"><div class="cmd-item-left"><img src="${g.image}" alt=""/><div><strong>${g.title}</strong><div style="font-size:0.74rem;color:var(--text-dim)">${g.genre} · ★ ${g.rating}</div></div></div><small>${fmt(getPlanPrice(g, 'quick'))}/3h</small></button>`),
      ...shortcuts.map((s, i) => `<button class="cmd-item" data-cmd-act="${i}"><div class="cmd-item-left"><span>⚡</span><strong>${s.label}</strong></div><small>${s.sub}</small></button>`)
    ].join('') || '<p style="padding:18px;text-align:center;color:var(--text-dim)">No results found</p>';

    res.querySelectorAll('[data-cmd-game]').forEach(btn => {
      btn.addEventListener('click', () => { document.getElementById('cmdModal').hidden = true; openGameModal(btn.dataset.cmdGame); });
    });
    res.querySelectorAll('[data-cmd-act]').forEach(btn => {
      btn.addEventListener('click', () => { document.getElementById('cmdModal').hidden = true; shortcuts[Number(btn.dataset.cmdAct)].action(); });
    });
  }

  // ===================== MEMBERSHIPS & FAQ =====================
  function renderPlans() {
    const grid = document.getElementById('plansGrid');
    const t = getT(store.lang || 'en');
    grid.innerHTML = MEMBERSHIP_PLANS.map(p => {
      const price = billingInterval === 'annual' ? p.annual : p.monthly;
      const isCur = acc().membership && acc().membership.id === p.id;
      const loc = t.plansLocal && t.plansLocal[p.id];
      const badgeTxt = p.badge ? ((t.planBadges && t.planBadges[p.badge]) || p.badge) : null;
      const taglineTxt = loc ? loc.tagline : p.tagline;
      const featList = loc ? loc.features : p.features;
      return `
        <article class="plan-card ${p.id === 'pro' ? 'popular' : ''}">
          ${badgeTxt ? `<span class="plan-badge">${badgeTxt}</span>` : ''}
          <h3 class="plan-name">${p.name}</h3>
          <p class="plan-tagline">${taglineTxt}</p>
          <div class="plan-price">${fmt(price)} <span>${billingInterval === 'annual' ? t.perMoYearly : t.perMo}</span></div>
          <ul class="plan-features">${featList.map(f => `<li>${f}</li>`).join('')}</ul>
          <button class="btn ${isCur ? 'btn-secondary' : p.id === 'pro' ? 'btn-primary' : 'btn-secondary'} btn-block" data-sub-plan="${p.id}">
            ${isCur ? t.activePlan : `${t.activate} ${p.name}`}
          </button>
        </article>
      `;
    }).join('');
    grid.querySelectorAll('[data-sub-plan]').forEach(btn => {
      btn.addEventListener('click', () => {
        const plan = MEMBERSHIP_PLANS.find(x => x.id === btn.dataset.subPlan);
        acc().membership = { id: plan.id, name: plan.name, discountPct: plan.discountPct, billing: billingInterval };
        saveStore(); renderPlans(); updateHeaderBadges();
        toast(`${plan.name} active! ${plan.discountPct}% off rentals + ${getPointsMultiplier()}× points.`);
      });
    });
  }

  function renderFaqs() {
    const list = document.getElementById('faqList');
    const t = getT(store.lang || 'en');
    const items = t.faqsLocal || FAQS;
    list.innerHTML = items.map((f, i) => `
      <div class="faq-item ${i === 0 ? 'open' : ''}">
        <button class="faq-q"><span>${f.q}</span><span class="faq-chevron">+</span></button>
        <div class="faq-a"><div class="faq-a-inner">${f.a}</div></div>
      </div>
    `).join('');
    list.querySelectorAll('.faq-q').forEach(btn => btn.addEventListener('click', () => btn.parentElement.classList.toggle('open')));
  }

  // ===================== SMART GAME RECOMMENDER QUIZ =====================
  function openQuiz() {
    quizAnswers = {};
    document.getElementById('quizModal').hidden = false;
    renderQuiz();
  }
  function renderQuiz() {
    const body = document.getElementById('quizBody');
    if (!quizAnswers.time) {
      body.innerHTML = `
        <div class="quiz-step-label">Step 1 of 3</div>
        <div class="quiz-question">How much time do you have?</div>
        <div class="quiz-options">
          <button class="quiz-opt" data-qt="short"><strong>⚡ Quick Session (1–2h)</strong><small>Fast action & easy pickup</small></button>
          <button class="quiz-opt" data-qt="evening"><strong>🌙 Full Evening (3–5h)</strong><small>Deep story or squad night</small></button>
          <button class="quiz-opt" data-qt="weekend"><strong>🔥 All Weekend</strong><small>Huge open worlds & epics</small></button>
          <button class="quiz-opt" data-qt="flex"><strong>⏸ Pause Anytime (Flex)</strong><small>Play 10 hours on my schedule</small></button>
        </div>`;
      body.querySelectorAll('[data-qt]').forEach(b => b.addEventListener('click', () => { quizAnswers.time = b.dataset.qt; renderQuiz(); }));
    } else if (!quizAnswers.mood) {
      body.innerHTML = `
        <div class="quiz-step-label">Step 2 of 3</div>
        <div class="quiz-question">What vibe are you in the mood for?</div>
        <div class="quiz-options">
          <button class="quiz-opt" data-qm="story"><strong>📖 Epic Story</strong><small>Cinematic RPGs & worlds</small></button>
          <button class="quiz-opt" data-qm="adrenaline"><strong>💥 Pure Adrenaline</strong><small>Shooters, racing, fighting</small></button>
          <button class="quiz-opt" data-qm="friends"><strong>👥 With Friends</strong><small>Co-op & couch multiplayer</small></button>
          <button class="quiz-opt" data-qm="chill"><strong>🌿 Relax & Build</strong><small>Sandbox, strategy, sports</small></button>
        </div>`;
      body.querySelectorAll('[data-qm]').forEach(b => b.addEventListener('click', () => { quizAnswers.mood = b.dataset.qm; renderQuiz(); }));
    } else if (!quizAnswers.budget) {
      body.innerHTML = `
        <div class="quiz-step-label">Step 3 of 3</div>
        <div class="quiz-question">What's your budget for 3 hours?</div>
        <div class="quiz-options">
          <button class="quiz-opt" data-qb="low"><strong>💸 Under $2.50</strong><small>Best value & flash deals</small></button>
          <button class="quiz-opt" data-qb="any"><strong>👑 Any Price</strong><small>Show me the best RTX hits</small></button>
        </div>`;
      body.querySelectorAll('[data-qb]').forEach(b => b.addEventListener('click', () => { quizAnswers.budget = b.dataset.qb; renderQuiz(); }));
    } else {
      const scored = getAllGames().map(g => {
        let s = g.rating * 10 + (g.salePct > 0 ? 6 : 0);
        if (quizAnswers.budget === 'low' && getPlanPrice(g, 'quick') <= 2.50) s += 25;
        if (quizAnswers.mood === 'friends' && g.coop) s += 30;
        if (quizAnswers.mood === 'story' && ['RPG', 'Open World', 'Action'].includes(g.genre)) s += 26;
        if (quizAnswers.mood === 'adrenaline' && ['Shooter', 'Racing', 'Fighting', 'Horror'].includes(g.genre)) s += 28;
        if (quizAnswers.mood === 'chill' && ['Sandbox', 'Strategy', 'Sports'].includes(g.genre)) s += 28;
        if (quizAnswers.time === 'weekend' && parseInt(g.sizeSaved) > 80) s += 10;
        return { g, s: Math.min(99, Math.round(s)) };
      }).sort((a, b) => b.s - a.s).slice(0, 3);

      body.innerHTML = `
        <div class="quiz-step-label">Top Matches For You</div>
        <div class="quiz-results">
          ${scored.map(({ g, s }) => `
            <div class="quiz-match-card">
              <img src="${g.image}" alt="${g.title}"/>
              <div>
                <strong>${g.title}</strong>
                <div class="mono" style="font-size:0.74rem;color:var(--accent)">${s}% Match · ${fmt(getPlanPrice(g, 'quick'))}/3h</div>
                <small style="color:var(--text-dim)">${g.genre} · ★ ${g.rating} · ${g.resolution}</small>
              </div>
              <div style="display:flex;flex-direction:column;gap:5px">
                <button class="btn btn-primary btn-sm" data-quiz-rent="${g.id}">Rent</button>
                <button class="btn btn-ghost btn-sm" data-quiz-demo="${g.id}">5m Demo</button>
              </div>
            </div>
          `).join('')}
        </div>
        <button class="btn btn-secondary btn-sm btn-block" style="margin-top:14px" id="quizRestartBtn">↻ Retake Quiz</button>
      `;
      body.querySelectorAll('[data-quiz-rent]').forEach(b => b.addEventListener('click', () => { document.getElementById('quizModal').hidden = true; openGameModal(b.dataset.quizRent); }));
      body.querySelectorAll('[data-quiz-demo]').forEach(b => b.addEventListener('click', () => { document.getElementById('quizModal').hidden = true; launchDemo(b.dataset.quizDemo); }));
      document.getElementById('quizRestartBtn').addEventListener('click', () => { quizAnswers = {}; renderQuiz(); });
    }
  }

  // ===================== ADMIN / OWNER DASHBOARD =====================
  function makePosterDataUri(title, genre, accent) {
    const safeTitle = title.replace(/[<>&]/g, '').toUpperCase().slice(0, 22);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b1220"/><stop offset="100%" stop-color="${accent}"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><rect x="20" y="20" width="560" height="760" rx="14" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2"/><text x="42" y="700" fill="#fde68a" font-family="monospace" font-size="18" font-weight="700">${genre.toUpperCase()}</text><text x="42" y="748" fill="#ffffff" font-family="system-ui" font-size="38" font-weight="800">${safeTitle}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function renderAdminDashboard() {
    const wrap = document.getElementById('adminDashboardContent');
    const totalRevenue = store.accounts.reduce((s, a) => s + a.orders.reduce((oSum, o) => oSum + Number(o.total || 0), 0), 0);
    const totalRentals = store.accounts.reduce((s, a) => s + a.rentals.length, 0);
    const allGames = getAllGames();
    const regionUsage = CLOUD_REGIONS.map(r => ({
      name: r.name,
      pct: Math.min(99, r.capacity)
    }));

    wrap.innerHTML = `
      <div class="library-stats">
        <div class="stat-box"><span class="stat-label">Total Revenue</span><span class="stat-val mono accent-text">${fmt(totalRevenue)}</span></div>
        <div class="stat-box"><span class="stat-label">Catalog Games</span><span class="stat-val mono">${allGames.length}</span></div>
        <div class="stat-box"><span class="stat-label">Total Accounts</span><span class="stat-val mono">${store.accounts.length}</span></div>
        <div class="stat-box"><span class="stat-label">Active Passes</span><span class="stat-val mono">${totalRentals}</span></div>
      </div>

      <div class="admin-chart">
        <h3 style="font-family:var(--font-display)">Live RTX 4090 Rig Utilization</h3>
        <div class="bar-chart">
          ${regionUsage.map(r => `
            <div class="bar-row">
              <span>${r.name}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${r.pct}%"></div></div>
              <span class="mono">${r.pct}%</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="settings-grid">
        <form class="settings-card auth-form" id="adminAddGameForm">
          <h3>+ Add New Game to Store</h3>
          <div class="form-field"><label>Title</label><input id="admTitle" placeholder="e.g. Hades II" required /></div>
          <div class="form-field"><label>Studio</label><input id="admStudio" placeholder="e.g. Supergiant Games" required /></div>
          <div class="form-field"><label>Genre</label>
            <select id="admGenre">
              ${['Action', 'RPG', 'Open World', 'Shooter', 'Racing', 'Sports', 'Horror', 'Strategy', 'Co-Op', 'Sandbox'].map(g => `<option>${g}</option>`).join('')}
            </select>
          </div>
          <div class="review-form-row">
            <div class="form-field" style="flex:1"><label>3h Price ($)</label><input id="admPrice" type="number" step="0.5" value="2.49" required /></div>
            <div class="form-field" style="flex:1"><label>Flash Sale %</label><input id="admSale" type="number" min="0" max="70" value="0" /></div>
          </div>
          <label class="toggle-row"><span>Co-Op / Multiplayer Support</span><input type="checkbox" id="admCoop" /></label>
          <button type="submit" class="btn btn-primary btn-block" style="margin-top:10px">Publish Game to Store</button>
        </form>

        <div class="settings-card">
          <h3>Create Custom Promo Code</h3>
          <form class="auth-form" id="adminPromoForm" style="margin-bottom:20px">
            <div class="review-form-row">
              <input id="admPromoCode" placeholder="CODE (e.g. SAVE40)" required style="text-transform:uppercase" />
              <input id="admPromoVal" type="number" min="5" max="80" value="25" style="width:90px" required />
            </div>
            <button type="submit" class="btn btn-secondary btn-sm btn-block" style="margin-top:8px">Add % Discount Promo Code</button>
          </form>

          <h3>Live Flash-Sale Editor</h3>
          <div class="admin-sales-list">
            ${allGames.slice(0, 12).map(g => `
              <div class="admin-sale-row">
                <strong>${g.title}</strong>
                <select data-admin-sale="${g.id}">
                  ${[0, 15, 20, 25, 30, 40, 50].map(pct => `<option value="${pct}" ${g.salePct === pct ? 'selected' : ''}>${pct === 0 ? 'No Sale' : `-${pct}% OFF`}</option>`).join('')}
                </select>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('adminAddGameForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('admTitle').value.trim();
      const studio = document.getElementById('admStudio').value.trim();
      const genre = document.getElementById('admGenre').value;
      const p3 = Number(document.getElementById('admPrice').value) || 2.49;
      const salePct = Number(document.getElementById('admSale').value) || 0;
      const coop = document.getElementById('admCoop').checked;
      const id = `custom-${Date.now()}`;
      if (!store.customGames) store.customGames = [];
      store.customGames.push({
        id, title, studio, genre, tags: [genre, 'New'],
        rating: 4.8, metacritic: 89, releaseYear: 2026,
        basePrice3h: p3, dayPrice: +(p3 * 1.65).toFixed(2), weekPrice: +(p3 * 4.8).toFixed(2), buyPrice: 49.99,
        salePct, coop, rayTracing: true, fps120: true,
        image: makePosterDataUri(title, genre, '#22e59b'),
        platforms: ['Cloud PC', 'PS5 Stream'],
        resolution: '4K · 60 FPS HDR', sizeSaved: '60 GB', players: coop ? '1–4 Co-op' : 'Single Player',
        rigsAvailable: 20, rigsTotal: 24, pingMs: 11, featured: false, miniGame: 'arena', accent: '#22e59b',
        synopsis: `Freshly published on PlayVault by Admin! Stream ${title} from ${studio} instantly in your browser.`,
        highlights: ['Added live via Admin Console', 'Instant cloud streaming ready', 'Full Rent-to-Own equity enabled']
      });
      saveStore();
      renderGenres(); renderCatalog(); renderFlashDeals(); renderAdminDashboard();
      toast(`Published "${title}" live to the storefront!`);
    });

    document.getElementById('adminPromoForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = document.getElementById('admPromoCode').value.trim().toUpperCase();
      const val = Number(document.getElementById('admPromoVal').value);
      if (!store.customPromos) store.customPromos = {};
      store.customPromos[code] = { type: 'percent', value: val, label: `${val}% off (Admin Promo)` };
      saveStore();
      document.getElementById('admPromoCode').value = '';
      toast(`Promo code ${code} (${val}% OFF) is now live in Cart!`);
    });

    wrap.querySelectorAll('[data-admin-sale]').forEach(sel => {
      sel.addEventListener('change', () => {
        if (!store.saleOverrides) store.saleOverrides = {};
        store.saleOverrides[sel.dataset.adminSale] = Number(sel.value);
        saveStore();
        renderFlashDeals(); renderCatalog();
        toast(`Updated flash sale for ${getGame(sel.dataset.adminSale).title} to ${sel.value}% OFF!`);
      });
    });
  }

  // Live 1-second timer tick (My Rentals + Flash Deal banner)
  setInterval(() => {
    const diff = Math.max(0, store.dealEndsAt - Date.now());
    if (diff <= 0) { store.dealEndsAt = Date.now() + 12 * 3600 * 1000; saveStore(); }
    document.getElementById('flashDealTimer').textContent = formatRemaining(store.dealEndsAt);
    if (currentView === 'library') {
      document.querySelectorAll('[data-timer-id]').forEach(el => {
        const r = acc().rentals.find(x => x.id === el.dataset.timerId);
        if (r) el.querySelector('.timer-text').textContent = getRentalDisplayTime(r);
      });
    }
  }, 1000);

  // ===================== REALISTIC CHECKOUT & RECEIPT MODAL =====================
  function openCheckout({ lines, total, onApprove }) {
    const modal = document.getElementById('checkoutModal');
    const body = document.getElementById('checkoutModalBody');
    let method = acc().wallet >= total ? 'wallet' : 'uzcard';
    modal.hidden = false;

    function formatCard(val) {
      return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    }

    function renderForm() {
      const needCard = method !== 'wallet';
      const walletShort = acc().wallet < total;
      body.innerHTML = `
        <span class="eyebrow-pill">Secure Checkout · 256-bit TLS</span>
        <h2 class="modal-heading">Complete Purchase</h2>

        <div class="checkout-summary-box">
          ${lines.map(l => `<div class="checkout-summary-item"><span>${l.label}</span><span class="mono">${fmt(l.price)}</span></div>`).join('')}
          <div class="checkout-summary-item total"><span>Total Due</span><span class="mono accent-text">${fmt(total)}</span></div>
        </div>

        <div class="pay-methods">
          <button type="button" class="pay-method-btn ${method === 'wallet' ? 'active' : ''}" data-pm="wallet">💰 Wallet<br/><small class="mono">${fmt(acc().wallet)}</small></button>
          <button type="button" class="pay-method-btn ${method === 'uzcard' ? 'active' : ''}" data-pm="uzcard">💳 UZCARD<br/><small>HUMO</small></button>
          <button type="button" class="pay-method-btn ${method === 'visa' ? 'active' : ''}" data-pm="visa">🌐 Visa / MC<br/><small>Global</small></button>
        </div>

        <form class="auth-form" id="realCheckoutForm">
          <div class="card-row-2">
            <div class="form-field"><label>Email Address *</label><input id="chkEmail" type="email" value="${acc().email}" required /></div>
            <div class="form-field"><label>Phone Number *</label><input id="chkPhone" type="tel" value="${acc().phone || '+998 90 123 45 67'}" placeholder="+998 90 123 45 67" required /></div>
          </div>
          <div class="card-row-2">
            <div class="form-field"><label>Full Name / Cardholder *</label><input id="chkHolder" value="${acc().name}" required /></div>
            <div class="form-field"><label>Country / Billing City *</label><input id="chkCity" placeholder="Uzbekistan, Tashkent" required /></div>
          </div>
          ${needCard ? `
            <div class="form-field"><label>${method === 'uzcard' ? 'UZCARD / HUMO Number (8600 / 9860) *' : 'Bank Card Number *'}</label><input id="chkCardNum" placeholder="${method === 'uzcard' ? '8600 1234 5678 9012' : '4532 1234 5678 9012'}" maxlength="19" required /></div>
            <div class="card-row-2">
              <div class="form-field"><label>Expiry Date (MM/YY) *</label><input id="chkExp" placeholder="09/29" maxlength="5" required /></div>
              <div class="form-field"><label>${method === 'visa' ? 'CVV / CVC *' : 'Postal Code *'}</label><input id="chkCvc" placeholder="${method === 'visa' ? '742' : '100000'}" maxlength="6" required /></div>
            </div>
            <p style="font-size:0.71rem;color:var(--text-dim);margin:-4px 0 8px">Simulated checkout — raw card numbers &amp; CVV are <strong>never saved</strong> and no real funds are charged.</p>
          ` : walletShort ? `<p style="font-size:0.8rem;color:var(--danger);margin-bottom:10px">Not enough wallet balance (${fmt(acc().wallet)}). Choose UZCARD / Visa or top up first.</p>` : `<p style="font-size:0.8rem;color:var(--accent);margin-bottom:10px">✓ Instant payment from your PlayVault Wallet balance.</p>`}

          <div class="policy-checks">
            <label><input type="checkbox" required /> <span>I confirm that PlayVault games can <strong>only be played on PC &amp; laptops</strong>.</span></label>
            <label><input type="checkbox" required /> <span>I understand and agree that <strong>all payments are non-refundable</strong>.</span></label>
          </div>

          <button type="submit" class="btn btn-primary btn-block btn-lg" ${method === 'wallet' && walletShort ? 'disabled' : ''}>
            Pay ${fmt(total)} Securely
          </button>
          <div class="secure-badge">🔒 Encrypted simulated payment · Auto-save on disconnect · Non-refundable</div>
        </form>
      `;

      body.querySelectorAll('[data-pm]').forEach(btn => {
        btn.addEventListener('click', () => { method = btn.dataset.pm; renderForm(); });
      });

      const numInp = document.getElementById('chkCardNum');
      if (numInp) numInp.addEventListener('input', () => { numInp.value = formatCard(numInp.value); });
      const expInp = document.getElementById('chkExp');
      if (expInp) expInp.addEventListener('input', () => {
        const d = expInp.value.replace(/\D/g, '').slice(0, 4);
        expInp.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
      });

      document.getElementById('realCheckoutForm').addEventListener('submit', (e) => {
        e.preventDefault();
        let last4 = 'WALLET';
        if (needCard) {
          const digits = document.getElementById('chkCardNum').value.replace(/\D/g, '');
          if (digits.length < 16) { toast('Please enter a 16-digit card number.', 'error'); return; }
          last4 = `${method === 'uzcard' ? 'UZCARD' : 'VISA'} •••• ${digits.slice(-4)}`;
        } else {
          if (acc().wallet < total) { toast('Insufficient wallet credit.', 'error'); return; }
          acc().wallet = +(acc().wallet - total).toFixed(2);
          last4 = 'PlayVault Wallet';
        }

        // Realistic processing animation
        body.innerHTML = `<div style="text-align:center;padding:38px 18px"><div class="boot-spinner" style="margin:0 auto 16px"></div><h3 id="chkStepTitle">Connecting to Payment Gateway...</h3><p class="mono" style="color:var(--text-muted);font-size:0.8rem;margin-top:6px" id="chkStepSub">${last4}</p></div>`;
        setTimeout(() => {
          const t1 = document.getElementById('chkStepTitle');
          if (t1) t1.textContent = 'Verifying 3D Secure & Fraud Check...';
        }, 650);
        setTimeout(() => {
          const orderId = `PV-2026-${Math.floor(10000 + Math.random() * 89999)}`;
          const result = onApprove(last4) || {};
          const nowStr = new Date().toLocaleString();
          body.innerHTML = `
            <div style="text-align:center">
              <div class="receipt-check">✓</div>
              <h2 class="modal-heading">Payment Approved!</h2>
              <p class="modal-desc">Receipt sent to <strong>${document.getElementById('chkEmail')?.value || acc().email}</strong></p>
            </div>
            <div class="receipt-card mono">
              <div class="receipt-row"><span>Order ID</span><strong>${orderId}</strong></div>
              <div class="receipt-row"><span>Payment</span><span>${last4}</span></div>
              <div class="receipt-row"><span>Total Paid</span><strong class="accent-text">${fmt(total)}</strong></div>
              <div class="receipt-row"><span>Date</span><span>${nowStr}</span></div>
              ${result.pts ? `<div class="receipt-row"><span>Rewards Earned</span><span class="accent-text">+${result.pts} pts</span></div>` : ''}
              ${result.roomCode ? `<div class="receipt-row"><span>Squad Room Code</span><strong class="accent-text">${result.roomCode}</strong></div>` : ''}
            </div>
            <div class="gm-actions">
              <button class="btn btn-secondary btn-lg" id="rcpPrintBtn">🖨 Print Receipt</button>
              <button class="btn btn-primary btn-lg" id="rcpLaunchBtn">${result.rentalId ? '▶ Launch Stream' : 'Done'}</button>
            </div>
          `;
          document.getElementById('rcpPrintBtn').addEventListener('click', () => window.print());
          document.getElementById('rcpLaunchBtn').addEventListener('click', () => {
            modal.hidden = true;
            if (result.rentalId) launchStream(result.rentalId);
            else switchView('library');
          });
        }, 1450);
      });
    }
    renderForm();
  }

  document.getElementById('closeCheckoutModal').addEventListener('click', () => { document.getElementById('checkoutModal').hidden = true; });

  // ===================== EVENT BINDINGS =====================
  document.getElementById('brandHome').addEventListener('click', (e) => { e.preventDefault(); switchView('store'); });
  document.getElementById('navStore').addEventListener('click', () => switchView('store'));
  document.getElementById('navLibrary').addEventListener('click', () => switchView('library'));
  document.getElementById('navAccount').addEventListener('click', () => switchView('account'));
  document.getElementById('navAdmin').addEventListener('click', () => switchView('admin'));
  document.getElementById('adminBackToStoreBtn').addEventListener('click', () => switchView('store'));
  document.getElementById('openQuizBtn').addEventListener('click', openQuiz);
  document.getElementById('surpriseMeBtn').addEventListener('click', () => {
    const all = getAllGames();
    const pick = all[Math.floor(Math.random() * all.length)];
    toast(`🎰 Lucky Pick: ${pick.title}!`);
    openGameModal(pick.id);
  });
  document.getElementById('loadMoreBtn').addEventListener('click', () => {
    visibleCount += 25;
    renderCatalog();
  });
  document.getElementById('closeQuizModal').addEventListener('click', () => document.getElementById('quizModal').hidden = true);
  document.getElementById('joinRoomBtn').addEventListener('click', () => {
    const code = document.getElementById('joinRoomInput').value.trim().toUpperCase();
    const room = store.squadRooms && store.squadRooms[code];
    if (!room) { toast('Room code not found. Create a Split-Bill Squad rental on any Co-Op game!', 'error'); return; }
    const g = getGame(room.gameId);
    createRental(g, room.planId, [], 0, `Joined ${code}`);
    document.getElementById('joinRoomInput').value = '';
    saveStore(); updateHeaderBadges(); renderLibrary();
    toast(`Joined Squad Room ${code} for ${g.title}!`);
  });
  document.getElementById('accountPillBtn').addEventListener('click', () => openAuthModal('switch'));
  document.getElementById('openSwitchAccountBtn').addEventListener('click', () => openAuthModal('switch'));
  document.getElementById('openWishlistNavBtn').addEventListener('click', () => { activeAccTab = 'wishlist'; switchView('account'); });
  document.getElementById('backToStoreBtn').addEventListener('click', () => switchView('store'));
  document.getElementById('exploreFromEmptyBtn').addEventListener('click', () => { switchView('store'); setTimeout(() => document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' }), 90); });

  document.querySelectorAll('[data-scroll]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tid = link.dataset.scroll;
      if (currentView !== 'store') switchView('store');
      setTimeout(() => document.getElementById(tid)?.scrollIntoView({ behavior: 'smooth' }), 80);
    });
  });

  // Hero buttons
  document.getElementById('heroPrev').addEventListener('click', () => { renderHero(heroIndex - 1); restartHeroAuto(); });
  document.getElementById('heroNext').addEventListener('click', () => { renderHero(heroIndex + 1); restartHeroAuto(); });
  document.getElementById('heroRentBtn').addEventListener('click', () => openGameModal(featuredGames[heroIndex].id));
  document.getElementById('heroDetailsBtn').addEventListener('click', () => openGameModal(featuredGames[heroIndex].id));
  document.getElementById('heroWishlistBtn').addEventListener('click', () => toggleWishlist(featuredGames[heroIndex].id));

  // Search, price slider, smart filters
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  searchInput.addEventListener('input', () => { searchClear.hidden = !searchInput.value; renderCatalog(); });
  searchClear.addEventListener('click', () => { searchInput.value = ''; searchClear.hidden = true; renderCatalog(); });
  document.getElementById('platformFilter').addEventListener('change', renderCatalog);
  document.getElementById('sortSelect').addEventListener('change', renderCatalog);
  const priceRange = document.getElementById('maxPriceRange');
  priceRange.addEventListener('input', () => {
    maxPrice = Number(priceRange.value);
    document.getElementById('maxPriceLabel').textContent = fmt(maxPrice);
    renderCatalog();
  });
  document.querySelectorAll('[data-smart]').forEach(btn => {
    btn.addEventListener('click', () => {
      smartFilter = smartFilter === btn.dataset.smart ? null : btn.dataset.smart;
      document.querySelectorAll('[data-smart]').forEach(x => x.classList.toggle('active', x.dataset.smart === smartFilter));
      renderCatalog();
    });
  });
  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    searchInput.value = ''; searchClear.hidden = true; selectedGenre = 'All'; smartFilter = null; maxPrice = 5.0; visibleCount = 24;
    priceRange.value = 5.0; document.getElementById('maxPriceLabel').textContent = '$5.00';
    document.getElementById('platformFilter').value = 'all'; document.getElementById('sortSelect').value = 'featured';
    document.querySelectorAll('[data-smart]').forEach(x => x.classList.remove('active'));
    renderGenres(); renderCatalog();
  });
  document.getElementById('clearRecentBtn').addEventListener('click', () => { store.recentlyViewed = []; saveStore(); renderRecentlyViewed(); });

  // Compare
  document.getElementById('clearCompareBtn').addEventListener('click', () => { compareList = []; renderCompareBar(); renderCatalog(); });
  document.getElementById('openCompareModalBtn').addEventListener('click', openCompareModal);
  document.getElementById('closeCompareModal').addEventListener('click', () => document.getElementById('compareModal').hidden = true);

  // Account tabs
  document.querySelectorAll('.acc-tab').forEach(btn => {
    btn.addEventListener('click', () => { activeAccTab = btn.dataset.acctab; renderAccountView(); });
  });
  document.getElementById('accTopUpBtn').addEventListener('click', () => document.getElementById('walletModal').hidden = false);

  // Billing toggle
  document.getElementById('billMonthly').addEventListener('click', () => { billingInterval = 'monthly'; document.getElementById('billMonthly').classList.add('active'); document.getElementById('billAnnual').classList.remove('active'); renderPlans(); });
  document.getElementById('billAnnual').addEventListener('click', () => { billingInterval = 'annual'; document.getElementById('billAnnual').classList.add('active'); document.getElementById('billMonthly').classList.remove('active'); renderPlans(); });

  // Modals
  document.getElementById('closeGameModal').addEventListener('click', closeGameModal);
  document.getElementById('closeAuthModal').addEventListener('click', () => document.getElementById('authModal').hidden = true);
  document.getElementById('authTabSwitch').addEventListener('click', () => { authMode = 'switch'; renderAuthModal(); });
  document.getElementById('authTabCreate').addEventListener('click', () => { authMode = 'create'; renderAuthModal(); });
  document.getElementById('authTabLogin').addEventListener('click', () => { authMode = 'login'; renderAuthModal(); });

  document.getElementById('walletBtn').addEventListener('click', () => document.getElementById('walletModal').hidden = false);
  document.getElementById('closeWalletModal').addEventListener('click', () => document.getElementById('walletModal').hidden = true);
  document.querySelectorAll('.topup-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const amt = Number(btn.dataset.amount);
      acc().wallet += amt; saveStore(); updateHeaderBadges(); renderCart();
      if (currentView === 'library') renderLibrary();
      toast(`Added ${fmt(amt)} credit to ${acc().name}'s wallet!`);
    });
  });
  document.getElementById('walletRedeemBtn').addEventListener('click', () => {
    redeemGiftCode(document.getElementById('walletRedeemInput').value);
    document.getElementById('walletRedeemInput').value = '';
  });

  // Speed test & Command Palette
  document.getElementById('openSpeedTestBtn').addEventListener('click', openSpeedTest);
  document.getElementById('closeSpeedModal').addEventListener('click', () => document.getElementById('speedModal').hidden = true);
  document.getElementById('openCmdBtn').addEventListener('click', openCmd);
  document.getElementById('closeCmdModal').addEventListener('click', () => document.getElementById('cmdModal').hidden = true);
  document.getElementById('cmdInput').addEventListener('input', (e) => renderCmdResults(e.target.value));

  // Backdrop click closes any modal
  ['gameModal', 'authModal', 'walletModal', 'compareModal', 'speedModal', 'cmdModal', 'quizModal', 'checkoutModal'].forEach(id => {
    document.getElementById(id).addEventListener('click', (e) => {
      if (e.target.id === id) {
        if (id === 'gameModal') closeGameModal();
        else document.getElementById(id).hidden = true;
      }
    });
  });

  // Cart
  document.getElementById('openCartBtn').addEventListener('click', openCart);
  document.getElementById('closeCartBtn').addEventListener('click', closeCart);
  document.getElementById('cartBackdrop').addEventListener('click', closeCart);
  document.getElementById('applyPromoBtn').addEventListener('click', () => {
    const code = document.getElementById('promoInput').value.trim().toUpperCase();
    if (!getAllPromos()[code]) { toast('Try PLAY20, FIRSTFREE, WEEKEND15, or VIP30.', 'error'); return; }
    store.promoCode = code; document.getElementById('promoInput').value = ''; saveStore(); renderCart();
    toast(`Promo ${code} applied!`);
  });
  document.getElementById('removePromoBtn').addEventListener('click', () => { store.promoCode = null; saveStore(); renderCart(); });
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (!store.cart.length) return;
    const { subtotal, total } = calcCartTotals();
    const snapshot = [...store.cart];
    const lines = snapshot.map(it => {
      const g = getGame(it.gameId);
      const addonPrice = it.addons.reduce((s, id) => s + (ADDONS.find(a => a.id === id)?.price || 0), 0);
      return { label: `${g.title} (${getPlanObj(it.planId).shortLabel})`, price: getPlanPrice(g, it.planId) + addonPrice };
    });
    closeCart();
    openCheckout({
      lines,
      total,
      onApprove: (methodLabel) => {
        const pts = Math.round(total * 100 * getPointsMultiplier());
        acc().points += pts;
        const ratio = subtotal > 0 ? total / subtotal : 1;
        let lastRentalId = null;
        snapshot.forEach(item => {
          const g = getGame(item.gameId);
          const addonPrice = item.addons.reduce((s, id) => s + (ADDONS.find(a => a.id === id)?.price || 0), 0);
          const r = createRental(g, item.planId, item.addons, +((getPlanPrice(g, item.planId) + addonPrice) * ratio).toFixed(2), methodLabel);
          lastRentalId = r.id;
        });
        store.cart = []; store.promoCode = null;
        saveStore(); updateHeaderBadges();
        return { rentalId: lastRentalId, pts };
      }
    });
  });

  // Footer
  document.getElementById('footerOpenAccount').addEventListener('click', () => switchView('account'));
  document.getElementById('footerOpenSpeedTest').addEventListener('click', openSpeedTest);
  document.getElementById('footerOpenCmd').addEventListener('click', openCmd);
  document.getElementById('footerResetDemo').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    store = createDefaultStore();
    compareList = [];
    applyTheme('emerald');
    saveStore(); updateHeaderBadges(); renderWeeklyFree(); renderFlashDeals(); renderCatalog(); renderPlans(); renderRecentlyViewed(); renderCompareBar();
    if (currentView === 'library') renderLibrary();
    if (currentView === 'account') renderAccountView();
    toast('Demo data reset to fresh accounts!', 'info');
  });

  // Global keyboard shortcuts (Ctrl+K, /, Escape)
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); openCmd();
    } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      e.preventDefault(); openCmd();
    } else if (e.key === 'Escape') {
      ['gameModal', 'authModal', 'walletModal', 'compareModal', 'speedModal', 'cmdModal', 'quizModal', 'checkoutModal'].forEach(id => {
        if (!document.getElementById(id).hidden) {
          if (id === 'gameModal') closeGameModal();
          else document.getElementById(id).hidden = true;
        }
      });
      if (document.getElementById('cartDrawer').classList.contains('open')) closeCart();
    }
  });

  // 2-tier safe image error handler (Steam header.jpg -> generated SVG poster)
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'IMG') return;
    const src = el.getAttribute('src') || '';
    if (!el.dataset.fbStep) {
      el.dataset.fbStep = '1';
      const match = [...getAllGames(), ...(typeof COMING_SOON_GAMES !== 'undefined' ? COMING_SOON_GAMES : [])].find(g => g.image === src);
      if (match && match.fallbackImage && match.fallbackImage !== src) {
        el.src = match.fallbackImage;
        return;
      }
    }
    if (el.dataset.fbStep !== '2') {
      el.dataset.fbStep = '2';
      const title = el.getAttribute('alt') || 'PLAYVAULT';
      el.src = makePosterDataUri(title, 'PLAYVAULT', '#22e59b');
    }
  }, true);

  // Language Switcher (EN / RU / UZ)
  const langSelect = document.getElementById('langSelect');
  if (langSelect) {
    langSelect.value = store.lang || 'en';
    langSelect.addEventListener('change', () => {
      store.lang = langSelect.value;
      saveStore();
      const t = applyLanguage(store.lang);
      renderHero(heroIndex, false);
      renderWeeklyFree();
      renderCatalog();
      renderComingSoon();
      renderBundles();
      renderPlans();
      renderFaqs();
      if (currentView === 'library') renderLibrary();
      if (currentView === 'account') renderAccountView();
      if (currentView === 'admin') renderAdminDashboard();
      toast(t.langChanged, 'info');
    });
  }

  // Notifications Modal & Donate Button
  document.getElementById('openNotifBtn').addEventListener('click', () => {
    document.getElementById('notifModal').hidden = false;
    document.getElementById('notifBadge').hidden = true;
    document.getElementById('notifListBody').innerHTML = (typeof GAME_UPDATES !== 'undefined' ? GAME_UPDATES : []).map(u => `
      <div class="notif-item">
        <div class="notif-head"><strong>${u.game} · <span class="accent-text mono">${u.version}</span></strong><small class="mono" style="color:var(--text-dim)">${u.time}</small></div>
        <p>${u.note}</p>
      </div>
    `).join('');
  });
  document.getElementById('closeNotifModal').addEventListener('click', () => { document.getElementById('notifModal').hidden = true; });
  document.getElementById('footerDonateBtn').addEventListener('click', () => {
    openCheckout({
      lines: [{ label: '♥ Support PlayVault Development (Donation)', price: 5.00 }],
      total: 5.00,
      onApprove: (methodLabel) => {
        const pts = 500;
        acc().points += pts;
        acc().orders.unshift({ orderId: `DON-${Date.now().toString().slice(-5)}`, title: '♥ PlayVault Donation', duration: 'Support', total: 5.00, date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), method: methodLabel });
        saveStore(); updateHeaderBadges();
        toast('Thank you for supporting PlayVault! +500 pts badge bonus.');
        return { pts };
      }
    });
  });

  // Real Browser Offline / Online Auto-Save Protection
  window.addEventListener('offline', () => {
    saveStore();
    const b = document.getElementById('offlineBanner');
    if (b) b.hidden = false;
    toast('⚡ Connection interrupted — progress auto-saved to Cloud Vault!', 'error');
  });
  window.addEventListener('online', () => {
    const b = document.getElementById('offlineBanner');
    if (b) b.hidden = true;
    toast('✅ Connection restored! Cloud save synced.', 'success');
  });

  // Init
  applyTheme(store.themeId);
  applyLanguage(store.lang || 'en');
  renderHero(0, false);
  restartHeroAuto();
  renderWeeklyFree();
  renderFlashDeals();
  renderGenres();
  renderCatalog();
  renderComingSoon();
  renderBundles();
  renderPlans();
  renderFaqs();
  renderRecommended();
  renderRecentlyViewed();
  updateHeaderBadges();
})();
