/* ============================================================
   ONLINE HUB — App Initialization (app.js)
   Entry point that bootstraps the entire application.
   Handles: seed data, global events, page transitions.
   ============================================================ */

const App = (() => {

  /* ── Bootstrap ───────────────────────────────────────────── */
  function init() {
    // 1. Seed database if first-time visitor
    SeedData.seed();

    // 2. Initialize UI utilities
    UI.initScrollReveal();
    UI.initBackToTop();

    // 3. Initialize navbar
    if (typeof Navbar !== 'undefined') Navbar.init();

    // 4. Hide page loader
    UI.hidePageLoader();

    // 5. Initialize lazy loading
    UI.initLazyLoading();

    // 6. Initialize buttons ripple
    document.querySelectorAll('.btn-primary, .btn-secondary').forEach(btn => {
      UI.addRippleEffect(btn);
    });

    // 7. Apply tilt effect to product cards
    setTimeout(() => UI.initTiltEffect(), 800);

    // 8. Global close modal handlers
    document.querySelectorAll('.modal-close').forEach(btn => {
      const backdrop = btn.closest('.modal-backdrop');
      if (backdrop) {
        btn.addEventListener('click', () => {
          backdrop.classList.remove('active');
          document.body.style.overflow = '';
        });
      }
    });

    console.log('[App] Online Hub initialized successfully.');
  }

  /* ── Page-specific initializers ─────────────────────────── */
  function getPageName() {
    const path = window.location.pathname;
    if (path.includes('shop'))      return 'shop';
    if (path.includes('product'))   return 'product';
    if (path.includes('cart'))      return 'cart';
    if (path.includes('checkout'))  return 'checkout';
    if (path.includes('dashboard')) return 'dashboard';
    if (path.includes('admin'))     return 'admin';
    if (path.includes('login'))     return 'login';
    if (path.includes('wishlist'))  return 'wishlist';
    if (path.includes('track'))     return 'track';
    if (path.includes('order-success')) return 'order-success';
    return 'home';
  }

  /* ── Utility: Get URL Params ─────────────────────────────── */
  function getUrlParam(param) {
    return new URLSearchParams(window.location.search).get(param);
  }

  /* ── Utility: Format date ────────────────────────────────── */
  function formatDate(dateStr, options = {}) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
      ...options,
    });
  }

  /* ── Utility: Debounce ───────────────────────────────────── */
  function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  /* ── Utility: Throttle ───────────────────────────────────── */
  function throttle(fn, limit = 100) {
    let lastCall = 0;
    return (...args) => {
      const now = Date.now();
      if (now - lastCall >= limit) {
        lastCall = now;
        fn(...args);
      }
    };
  }

  return { init, getPageName, getUrlParam, formatDate, debounce, throttle };
})();

/* ── Auto-init on DOM ready ─────────────────────────────────── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', App.init);
} else {
  App.init();
}
