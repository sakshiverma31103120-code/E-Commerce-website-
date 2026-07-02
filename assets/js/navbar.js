/* ============================================================
   ONLINE HUB — Navbar JavaScript (navbar.js)
   Handles sticky scroll behavior, mega menu, search
   suggestions, mobile menu, profile dropdown, and
   announcement bar.
   ============================================================ */

const Navbar = (() => {

  let lastScrollY = 0;
  let searchDebounceTimer = null;

  /* ── Initialize ─────────────────────────────────────────── */
  function init() {
    setupScrollBehavior();
    setupMobileMenu();
    setupSearch();
    setupProfileDropdown();
    setupAnnouncementBar();
    setupNavLinks();
    UI.updateNavCounts();
  }

  /* ── Scroll Behavior ─────────────────────────────────────── */
  function setupScrollBehavior() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    function onScroll() {
      const currentScrollY = window.scrollY;

      if (currentScrollY > 60) {
        navbar.classList.add('navbar-scrolled');
        navbar.classList.remove('navbar-transparent');
      } else {
        navbar.classList.remove('navbar-scrolled');
        // Only transparent on homepage hero
        if (navbar.dataset.transparent === 'true') {
          navbar.classList.add('navbar-transparent');
        }
      }
      lastScrollY = currentScrollY;
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); // run once on init
  }

  /* ── Mobile Menu ─────────────────────────────────────────── */
  function setupMobileMenu() {
    const toggle  = document.getElementById('mobile-menu-toggle');
    const menu    = document.getElementById('mobile-menu');
    const closeBtn = document.getElementById('mobile-menu-close');

    if (!toggle || !menu) return;

    function openMenu() {
      menu.classList.add('open');
      document.body.style.overflow = 'hidden';
      toggle.setAttribute('aria-expanded', 'true');
    }

    function closeMenu() {
      menu.classList.remove('open');
      document.body.style.overflow = '';
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', openMenu);
    if (closeBtn) closeBtn.addEventListener('click', closeMenu);

    // Close on overlay click (outside menu content)
    menu.addEventListener('click', (e) => {
      if (e.target === menu) closeMenu();
    });

    // Close on link click (for SPA-like navigation)
    menu.querySelectorAll('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('open')) closeMenu();
    });
  }

  /* ── Search ──────────────────────────────────────────────── */
  function setupSearch() {
    const searchInput  = document.getElementById('navbar-search-input');
    const suggestions  = document.getElementById('search-suggestions');

    if (!searchInput) return;

    searchInput.addEventListener('input', () => {
      clearTimeout(searchDebounceTimer);
      const query = searchInput.value.trim();

      if (query.length < 1) {
        hideSuggestions(suggestions);
        return;
      }

      searchDebounceTimer = setTimeout(() => {
        showSuggestions(query, suggestions);
      }, 200);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && searchInput.value.trim()) {
        const query = searchInput.value.trim();
        Store.addSearchHistory(query);
        hideSuggestions(suggestions);
        window.location.href = `pages/shop.html?q=${encodeURIComponent(query)}`;
      }
    });

    // Show recent searches on focus
    searchInput.addEventListener('focus', () => {
      if (!searchInput.value.trim()) {
        showRecentSearches(suggestions);
      }
    });

    // Hide on click outside
    document.addEventListener('click', (e) => {
      if (!searchInput.closest('.navbar-search').contains(e.target)) {
        hideSuggestions(suggestions);
      }
    });
  }

  function showSuggestions(query, container) {
    if (!container) return;
    const results = Store.searchProducts(query).slice(0, 6);
    const trendingSearches = ['iPhone 16', 'Wireless Headphones', 'Running Shoes', 'Skincare'];

    if (!results.length) {
      container.innerHTML = `
        <div class="search-suggestions-header">No results for "${UI.escapeHtml(query)}"</div>
        <div class="search-suggestion-item">
          <span class="search-suggestion-icon"><i class="fa-solid fa-magnifying-glass"></i></span>
          <span class="search-suggestion-text">Try browsing all categories</span>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="search-suggestions-header">Products</div>
        ${results.map(p => `
          <button class="search-suggestion-item" onclick="window.location.href='pages/product.html?id=${p.id}'">
            <span class="search-suggestion-icon"><i class="fa-solid fa-magnifying-glass"></i></span>
            <span class="search-suggestion-text">${highlightMatch(UI.escapeHtml(p.name), query)}</span>
            <span class="search-suggestion-category">$${p.price.toFixed(2)}</span>
          </button>
        `).join('')}
        <div style="border-top:1px solid var(--color-border-light);padding:.5rem 1rem;">
          <button class="search-suggestion-item" onclick="window.location.href='pages/shop.html?q=${encodeURIComponent(query)}'" style="font-weight:600;color:var(--color-accent);">
            <span class="search-suggestion-icon"><i class="fa-solid fa-arrow-right"></i></span>
            <span class="search-suggestion-text">See all results for "${UI.escapeHtml(query)}"</span>
          </button>
        </div>
      `;
    }

    container.classList.add('has-results');
    container.style.display = 'block';
  }

  function showRecentSearches(container) {
    if (!container) return;
    const history = Store.getSearchHistory();
    const trending = ['Wireless Headphones', 'Running Shoes', 'Vitamin C Serum', 'Smartwatch'];

    let html = '';

    if (history.length > 0) {
      html += `
        <div class="search-suggestions-header">Recent Searches</div>
        ${history.slice(0, 4).map(q => `
          <button class="search-suggestion-item" onclick="document.getElementById('navbar-search-input').value='${UI.escapeHtml(q)}';Navbar.triggerSearch('${UI.escapeHtml(q)}')">
            <span class="search-suggestion-icon"><i class="fa-solid fa-clock-rotate-left"></i></span>
            <span class="search-suggestion-text">${UI.escapeHtml(q)}</span>
          </button>
        `).join('')}
      `;
    }

    html += `
      <div class="search-suggestions-header">Trending</div>
      ${trending.map(q => `
        <button class="search-suggestion-item" onclick="window.location.href='pages/shop.html?q=${encodeURIComponent(q)}'">
          <span class="search-suggestion-icon"><i class="fa-solid fa-fire"></i></span>
          <span class="search-suggestion-text">${UI.escapeHtml(q)}</span>
        </button>
      `).join('')}
    `;

    container.innerHTML = html;
    container.classList.add('has-results');
    container.style.display = 'block';
  }

  function hideSuggestions(container) {
    if (!container) return;
    container.classList.remove('has-results');
    container.style.display = 'none';
  }

  function highlightMatch(text, query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.replace(new RegExp(escaped, 'gi'), match => `<mark>${match}</mark>`);
  }

  /* ── Profile Dropdown ────────────────────────────────────── */
  function setupProfileDropdown() {
    const profileBtn = document.getElementById('profile-btn');
    const dropdown   = document.getElementById('profile-dropdown');
    if (!profileBtn || !dropdown) return;

    profileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('open');
    });

    document.addEventListener('click', () => dropdown.classList.remove('open'));
    dropdown.addEventListener('click', (e) => e.stopPropagation());

    // Update profile state
    const user = Store.getUser();
    updateProfileUI(user, profileBtn, dropdown);
  }

  function updateProfileUI(user, profileBtn, dropdown) {
    if (!profileBtn) return;

    if (user) {
      const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
      const avatarEl = profileBtn.querySelector('.profile-avatar-small');
      if (avatarEl) avatarEl.textContent = initials;

      if (dropdown) {
        dropdown.innerHTML = `
          <div style="padding:.75rem 1rem;border-bottom:1px solid var(--color-border-light);">
            <div style="font-size:.875rem;font-weight:600;color:var(--color-text-primary);">${UI.escapeHtml(user.name)}</div>
            <div style="font-size:.75rem;color:var(--color-text-muted);">${UI.escapeHtml(user.email)}</div>
          </div>
          <a href="pages/dashboard.html" class="dropdown-item"><i class="fa-regular fa-user"></i> My Account</a>
          <a href="pages/dashboard.html#orders" class="dropdown-item"><i class="fa-regular fa-bag-shopping"></i> My Orders</a>
          <a href="pages/wishlist.html" class="dropdown-item"><i class="fa-regular fa-heart"></i> Wishlist</a>
          ${user.role === 'admin' ? '<a href="pages/admin.html" class="dropdown-item"><i class="fa-solid fa-gauge"></i> Admin Dashboard</a>' : ''}
          <div class="dropdown-divider"></div>
          <button class="dropdown-item danger" onclick="logoutAction()"><i class="fa-solid fa-arrow-right-from-bracket"></i> Sign Out</button>
        `;
      }
    } else {
      if (dropdown) {
        dropdown.innerHTML = `
          <a href="pages/login.html" class="dropdown-item"><i class="fa-regular fa-user"></i> Sign In</a>
          <a href="pages/login.html#signup" class="dropdown-item"><i class="fa-solid fa-user-plus"></i> Create Account</a>
          <div class="dropdown-divider"></div>
          <a href="pages/login.html" class="dropdown-item"><i class="fa-brands fa-google"></i> Continue with Google</a>
        `;
      }
    }
  }

  /* ── Announcement Bar ────────────────────────────────────── */
  function setupAnnouncementBar() {
    const bar = document.getElementById('announcement-bar');
    const closeBtn = document.getElementById('announcement-close');
    if (!bar || !closeBtn) return;

    const dismissed = sessionStorage.getItem('oh_announcement_dismissed');
    if (dismissed) {
      bar.style.display = 'none';
    }

    closeBtn.addEventListener('click', () => {
      bar.style.animation = 'fadeUp .3s ease reverse forwards';
      setTimeout(() => {
        bar.style.display = 'none';
        sessionStorage.setItem('oh_announcement_dismissed', '1');
      }, 300);
    });
  }

  /* ── Active nav link ─────────────────────────────────────── */
  function setupNavLinks() {
    const path = window.location.pathname;
    document.querySelectorAll('.nav-link').forEach(link => {
      const href = link.getAttribute('href');
      if (href && path.includes(href) && href !== '/') {
        link.classList.add('active');
      }
    });
    // Home
    if (path === '/' || path.endsWith('index.html')) {
      const homeLink = document.querySelector('.nav-link[href="index.html"]') ||
                       document.querySelector('.nav-link[href="/"]');
      if (homeLink) homeLink.classList.add('active');
    }
  }

  /* ── Trigger search from outside ────────────────────────── */
  function triggerSearch(query) {
    const suggestions = document.getElementById('search-suggestions');
    showSuggestions(query, suggestions);
  }

  /* ── Logout action ───────────────────────────────────────── */
  window.logoutAction = function() {
    UI.confirm('Are you sure you want to sign out?', () => {
      Store.logout();
      UI.toast('Signed out successfully', 'info', 'Goodbye!');
      setTimeout(() => {
        window.location.href = window.location.origin + '/index.html';
      }, 1200);
    }, { title: 'Sign Out', confirmText: 'Sign Out', danger: false });
  };

  return { init, triggerSearch };
})();
