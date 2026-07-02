/* ============================================================
   ONLINE HUB — UI Utilities (ui.js)
   Toast notifications, modals, skeleton loading,
   ripple effects, quick view, and general UI helpers.
   ============================================================ */

const UI = (() => {

  /* ── Path Resolver ───────────────────────────────────────── */
  // window.OH_ROOT is set per-page: '' for root, '../' for pages/ subdir
  function resolvePath(path) {
    if (!path || path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
    const root = (typeof window !== 'undefined' && window.OH_ROOT) ? window.OH_ROOT : '';
    return root + path;
  }

  /* ── Toast Notifications ─────────────────────────────────── */
  let toastContainer = null;

  function getToastContainer() {
    if (!toastContainer) {
      toastContainer = document.getElementById('toast-container');
      if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        toastContainer.className = 'toast-container';
        document.body.appendChild(toastContainer);
      }
    }
    return toastContainer;
  }

  /**
   * Show a toast notification.
   * @param {string} message - Main message text
   * @param {string} [type='success'] - 'success' | 'error' | 'warning' | 'info'
   * @param {string} [title=''] - Optional bold title
   * @param {number} [duration=3500] - Duration in ms
   */
  function toast(message, type = 'success', title = '', duration = 3500) {
    const container = getToastContainer();

    const icons = {
      success: 'fa-solid fa-circle-check',
      error:   'fa-solid fa-circle-xmark',
      warning: 'fa-solid fa-triangle-exclamation',
      info:    'fa-solid fa-circle-info',
    };

    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.style.setProperty('--toast-duration', `${duration}ms`);
    el.setAttribute('role', 'alert');
    el.setAttribute('aria-live', 'assertive');

    el.innerHTML = `
      <div class="toast-icon"><i class="${icons[type] || icons.success}"></i></div>
      <div class="toast-body">
        ${title ? `<div class="toast-title">${escapeHtml(title)}</div>` : ''}
        <div class="toast-message">${escapeHtml(message)}</div>
      </div>
      <button class="toast-close" aria-label="Close notification"><i class="fa-solid fa-xmark"></i></button>
    `;

    // Close button
    el.querySelector('.toast-close').addEventListener('click', () => dismissToast(el));

    container.appendChild(el);

    // Auto-dismiss
    const timer = setTimeout(() => dismissToast(el), duration);
    el.dataset.timer = timer;

    return el;
  }

  function dismissToast(el) {
    if (!el || el.classList.contains('toast-exit')) return;
    clearTimeout(Number(el.dataset.timer));
    el.classList.add('toast-exit');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }

  /* ── Modal Management ────────────────────────────────────── */
  function openModal(modalId) {
    const backdrop = document.getElementById(modalId);
    if (!backdrop) return;
    backdrop.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Close on backdrop click
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(modalId);
    }, { once: true });

    // Close on Escape
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        closeModal(modalId);
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  }

  function closeModal(modalId) {
    const backdrop = document.getElementById(modalId);
    if (!backdrop) return;
    backdrop.classList.remove('active');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.active').forEach(m => {
      m.classList.remove('active');
    });
    document.body.style.overflow = '';
  }

  /* ── Quick View Modal ────────────────────────────────────── */
  function showQuickView(product) {
    const modal = document.getElementById('quick-view-modal');
    if (!modal) return;

    const isWishlisted = Store.isInWishlist(product.id);
    const stars = renderStars(product.rating);
    const discount = product.discount > 0
      ? `<span class="price-discount">-${product.discount}%</span>` : '';
    const originalPrice = product.originalPrice > product.price
      ? `<span class="price-original">$${product.originalPrice.toFixed(2)}</span>` : '';

    modal.querySelector('.modal-body').innerHTML = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:2rem; align-items:start;">
        <div class="qv-image-wrapper" style="border-radius:1rem; overflow:hidden; background:var(--color-bg-secondary); aspect-ratio:1/1;">
          ${product.images && product.images[0]
            ? `<img src="${resolvePath(product.images[0])}" alt="${escapeHtml(product.name)}" style="width:100%;height:100%;object-fit:cover;">`
            : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:4rem;color:var(--color-border);"><i class="${getCategoryIcon(product.category)}"></i></div>`
          }
        </div>
        <div class="qv-details">
          <div style="font-size:.75rem;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:.1em;margin-bottom:.5rem;">${escapeHtml(product.brand)}</div>
          <h3 style="font-size:1.25rem;font-weight:700;color:var(--color-text-primary);margin-bottom:.75rem;line-height:1.3;">${escapeHtml(product.name)}</h3>
          <div class="rating-wrapper">
            <div class="stars">${stars}</div>
            <span class="rating-value">${product.rating}</span>
            <span class="rating-count">(${product.reviewCount.toLocaleString()} reviews)</span>
          </div>
          <div class="product-card__price" style="margin-bottom:1rem;align-items:baseline;">
            <span class="price-current">$${product.price.toFixed(2)}</span>
            ${originalPrice}
            ${discount}
          </div>
          <p style="font-size:.875rem;color:var(--color-text-secondary);line-height:1.65;margin-bottom:1.5rem;">${escapeHtml(product.description.substring(0, 200))}...</p>
          ${product.colors && product.colors.length > 0 ? `
          <div style="margin-bottom:1rem;">
            <div style="font-size:.75rem;font-weight:600;margin-bottom:.5rem;">Color</div>
            <div style="display:flex;flex-wrap:wrap;gap:.5rem;">
              ${product.colors.map(c => `<span class="tag">${escapeHtml(c)}</span>`).join('')}
            </div>
          </div>` : ''}
          ${product.sizes && product.sizes.length > 0 ? `
          <div style="margin-bottom:1.5rem;">
            <div style="font-size:.75rem;font-weight:600;margin-bottom:.5rem;">Size</div>
            <div style="display:flex;flex-wrap:wrap;gap:.5rem;">
              ${product.sizes.map(s => `<span class="tag">${escapeHtml(s)}</span>`).join('')}
            </div>
          </div>` : ''}
          <div style="display:flex;gap:.75rem;flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="addToCartAction('${product.id}')" style="flex:1;">
              <i class="fa-solid fa-bag-shopping"></i> Add to Cart
            </button>
            <button class="btn btn-secondary btn-icon" onclick="toggleWishlistAction('${product.id}', this)" aria-label="Wishlist">
              <i class="fa-${isWishlisted ? 'solid' : 'regular'} fa-heart"></i>
            </button>
          </div>
          <a href="${resolvePath('pages/product.html')}?id=${product.id}" style="display:block;text-align:center;margin-top:.75rem;font-size:.875rem;color:var(--color-text-muted);">
            View full details <i class="fa-solid fa-arrow-right" style="font-size:.75rem;"></i>
          </a>
        </div>
      </div>
    `;

    openModal('quick-view-modal');
  }

  /* ── Product Card Renderer ───────────────────────────────── */
  function renderProductCard(product, options = {}) {
    const { showFlashPrice = false, animate = true, delay = 0 } = options;
    const isWishlisted = Store.isInWishlist(product.id);
    const stars = renderStars(product.rating);
    const price = showFlashPrice && product.flashSalePrice ? product.flashSalePrice : product.price;
    const discount = product.discount > 0
      ? `<span class="price-discount">-${product.discount}%</span>` : '';
    const originalPrice = product.originalPrice > price
      ? `<span class="price-original">$${product.originalPrice.toFixed(2)}</span>` : '';

    const badges = [];
    if (product.isBestSeller) badges.push('<span class="badge badge-sale">Best Seller</span>');
    if (product.isNewArrival)  badges.push('<span class="badge badge-new">New</span>');
    if (product.isTrending)    badges.push('<span class="badge badge-trending">Trending</span>');
    if (product.isFlashSale)   badges.push('<span class="badge badge-flash"><i class="fa-solid fa-bolt"></i> Flash</span>');

    const revealClass = animate ? `reveal reveal-delay-${Math.min(delay, 5)}` : '';

    return `
      <div class="product-card ${revealClass}" data-product-id="${product.id}" role="article" aria-label="${escapeHtml(product.name)}">
        <div class="product-card__image-wrapper">
          ${product.images && product.images[0]
            ? `<img class="product-card__image" src="${resolvePath(product.images[0])}" alt="${escapeHtml(product.name)}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'product-card__image-placeholder\\'><i class=\\'${getCategoryIcon(product.category)}\\'></i></div>'">`
            : `<div class="product-card__image-placeholder"><i class="${getCategoryIcon(product.category)}"></i></div>`
          }
          ${badges.length ? `<div class="product-card__badges">${badges.join('')}</div>` : ''}
          <div class="product-card__actions">
            <button class="action-btn ${isWishlisted ? 'active' : ''}" onclick="toggleWishlistAction('${product.id}', this)" aria-label="Add to wishlist" title="Wishlist">
              <i class="fa-${isWishlisted ? 'solid' : 'regular'} fa-heart"></i>
            </button>
            <button class="action-btn" onclick="showQuickViewAction('${product.id}')" aria-label="Quick view" title="Quick view">
              <i class="fa-regular fa-eye"></i>
            </button>
            <button class="action-btn" onclick="addToCompare('${product.id}')" aria-label="Compare" title="Compare">
              <i class="fa-solid fa-code-compare"></i>
            </button>
          </div>
          <button class="product-card__add-to-cart" onclick="addToCartAction('${product.id}')">
            <i class="fa-solid fa-bag-shopping"></i> Add to Cart
          </button>
        </div>
        <div class="product-card__body">
          <div class="product-card__category">${escapeHtml(product.categoryName || product.category)}</div>
          <div class="product-card__name">${escapeHtml(product.name)}</div>
          <div class="rating-wrapper">
            <div class="stars">${stars}</div>
            <span class="rating-value">${product.rating}</span>
            <span class="rating-count">(${product.reviewCount.toLocaleString()})</span>
          </div>
          <div class="product-card__price">
            <span class="price-current">$${price.toFixed(2)}</span>
            ${originalPrice}
            ${discount}
          </div>
        </div>
      </div>
    `;
  }

  /* ── Skeleton Card ───────────────────────────────────────── */
  function renderSkeletonCard() {
    return `
      <div class="skeleton-card card">
        <div class="skeleton skeleton-image"></div>
        <div style="padding:1rem;">
          <div class="skeleton skeleton-line skeleton-line--short" style="margin-bottom:.75rem;height:10px;"></div>
          <div class="skeleton skeleton-line skeleton-line--long" style="margin-bottom:.5rem;height:14px;"></div>
          <div class="skeleton skeleton-line skeleton-line--full" style="margin-bottom:.5rem;height:14px;"></div>
          <div class="skeleton skeleton-line skeleton-line--short" style="height:20px;"></div>
        </div>
      </div>
    `;
  }

  /* ── Skeleton Grid ───────────────────────────────────────── */
  function renderSkeletonGrid(count = 4, container) {
    if (!container) return;
    container.innerHTML = Array(count).fill(renderSkeletonCard()).join('');
  }

  /* ── Stars Renderer ──────────────────────────────────────── */
  function renderStars(rating, maxStars = 5) {
    let html = '';
    for (let i = 1; i <= maxStars; i++) {
      if (i <= Math.floor(rating)) {
        html += '<i class="fa-solid fa-star filled"></i>';
      } else if (i - 0.5 <= rating) {
        html += '<i class="fa-solid fa-star-half-stroke filled"></i>';
      } else {
        html += '<i class="fa-regular fa-star"></i>';
      }
    }
    return html;
  }

  /* ── Category Icon Helper ────────────────────────────────── */
  function getCategoryIcon(category) {
    const icons = {
      electronics: 'fa-solid fa-laptop',
      fashion:     'fa-solid fa-shirt',
      home:        'fa-solid fa-couch',
      beauty:      'fa-solid fa-spa',
      sports:      'fa-solid fa-dumbbell',
      books:       'fa-solid fa-book-open',
    };
    return icons[category] || 'fa-solid fa-box';
  }

  /* ── Ripple Effect ───────────────────────────────────────── */
  function addRippleEffect(button) {
    button.addEventListener('click', function(e) {
      const rect = this.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const ripple = document.createElement('span');
      ripple.style.cssText = `
        position:absolute; border-radius:50%; background:rgba(255,255,255,0.35);
        transform:scale(0); animation:rippleEffect .6s linear;
        left:${x}px; top:${y}px;
        width:20px; height:20px; margin-left:-10px; margin-top:-10px;
        pointer-events:none; z-index:0;
      `;
      this.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  }

  /* ── Confirmation Dialog ─────────────────────────────────── */
  function confirm(message, onConfirm, options = {}) {
    const { title = 'Are you sure?', confirmText = 'Confirm', cancelText = 'Cancel', danger = false } = options;

    const modal = document.createElement('div');
    modal.className = 'modal-backdrop active';
    modal.id = 'confirm-modal-' + Date.now();
    modal.style.zIndex = 'calc(var(--z-toast) + 10)';

    modal.innerHTML = `
      <div class="modal modal--narrow" role="dialog" aria-labelledby="confirm-title" aria-modal="true">
        <div class="modal-header">
          <h3 class="modal-title" id="confirm-title">${escapeHtml(title)}</h3>
          <button class="modal-close" aria-label="Close">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-body">
          <p style="color:var(--color-text-secondary);line-height:1.65;">${escapeHtml(message)}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary btn-cancel">${escapeHtml(cancelText)}</button>
          <button class="btn btn-${danger ? 'primary' : 'primary'} btn-confirm" style="${danger ? 'background:#dc2626;border-color:#dc2626;' : ''}">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    function close() {
      modal.classList.remove('active');
      setTimeout(() => { modal.remove(); document.body.style.overflow = ''; }, 300);
    }

    modal.querySelector('.btn-cancel').addEventListener('click', close);
    modal.querySelector('.modal-close').addEventListener('click', close);
    modal.querySelector('.btn-confirm').addEventListener('click', () => {
      close();
      onConfirm();
    });
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  }

  /* ── Scroll Reveal (IntersectionObserver) ─────────────────── */
  let revealObserver = null;

  function initScrollReveal() {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    function observeElements() {
      document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale')
        .forEach(el => {
          if (!el.classList.contains('revealed')) revealObserver.observe(el);
        });
    }

    observeElements();

    // Watch for dynamically added elements
    const mutationObserver = new MutationObserver(() => observeElements());
    mutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  /* ── Format Currency ─────────────────────────────────────── */
  function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  }

  /* ── Format Number ───────────────────────────────────────── */
  function formatNumber(num) {
    return new Intl.NumberFormat('en-US').format(num);
  }

  /* ── Escape HTML ─────────────────────────────────────────── */
  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /* ── Update Navbar Counts ────────────────────────────────── */
  function updateNavCounts() {
    const cartCount = Store.getCartCount();
    const wishlistCount = Store.getWishlistCount();

    document.querySelectorAll('.cart-count').forEach(el => {
      el.textContent = cartCount;
      el.style.display = cartCount > 0 ? 'flex' : 'none';
    });

    document.querySelectorAll('.wishlist-count').forEach(el => {
      el.textContent = wishlistCount;
      el.style.display = wishlistCount > 0 ? 'flex' : 'none';
    });
  }

  /* ── Animate Counter ─────────────────────────────────────── */
  function animateCounter(element, target, duration = 2000, suffix = '') {
    const start = 0;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const current = Math.floor(eased * target);
      element.textContent = formatNumber(current) + suffix;
      if (progress < 1) requestAnimationFrame(update);
      else element.textContent = formatNumber(target) + suffix;
    }

    requestAnimationFrame(update);
  }

  /* ── Page Loader ─────────────────────────────────────────── */
  function hidePageLoader() {
    const loader = document.getElementById('page-loader');
    if (loader) {
      setTimeout(() => {
        loader.classList.add('hidden');
      }, 600);
    }
  }

  /* ── Lazy Loading Images ─────────────────────────────────── */
  function initLazyLoading() {
    if ('loading' in HTMLImageElement.prototype) return; // native lazy loading supported

    const lazyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          lazyObserver.unobserve(img);
        }
      });
    });

    document.querySelectorAll('img[data-src]').forEach(img => lazyObserver.observe(img));
  }

  /* ── Back To Top ─────────────────────────────────────────── */
  function initBackToTop() {
    const btn = document.getElementById('back-to-top');
    if (!btn) return;

    window.addEventListener('scroll', () => {
      if (window.scrollY > 400) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ── Tilt Effect on product cards ───────────────────────── */
  function initTiltEffect(selector = '.product-card') {
    document.querySelectorAll(selector).forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = ((y - centerY) / centerY) * -4;
        const rotateY = ((x - centerX) / centerX) * 4;
        card.style.transform = `translateY(-6px) perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ── Global Action Handlers ──────────────────────────────── */
  // These are called from inline onclick attributes in rendered HTML

  window.addToCartAction = function(productId) {
    const product = Store.getProductById(productId);
    if (!product) return;
    Store.addToCart(product);
    updateNavCounts();
    toast(`${product.name} added to cart!`, 'success', 'Added to Cart');
    // Animate cart icon
    const cartBtn = document.querySelector('.cart-count');
    if (cartBtn) {
      cartBtn.style.animation = 'none';
      setTimeout(() => { cartBtn.style.animation = ''; }, 10);
    }
  };

  window.toggleWishlistAction = function(productId, button) {
    const product = Store.getProductById(productId);
    if (!product) return;
    const added = Store.toggleWishlist(product);
    updateNavCounts();

    // Update all wishlist buttons for this product
    document.querySelectorAll(`[data-product-id="${productId}"] .action-btn:first-child`).forEach(btn => {
      const icon = btn.querySelector('i');
      if (added) {
        btn.classList.add('active');
        if (icon) { icon.classList.remove('fa-regular'); icon.classList.add('fa-solid'); }
      } else {
        btn.classList.remove('active');
        if (icon) { icon.classList.remove('fa-solid'); icon.classList.add('fa-regular'); }
      }
    });

    // Update the button passed directly
    if (button) {
      const icon = button.querySelector('i');
      if (added) {
        button.classList.add('active');
        if (icon) { icon.classList.remove('fa-regular'); icon.classList.add('fa-solid'); }
        icon.style.animation = 'heartbeat .8s ease-in-out';
        setTimeout(() => { if(icon) icon.style.animation = ''; }, 800);
      } else {
        button.classList.remove('active');
        if (icon) { icon.classList.remove('fa-solid'); icon.classList.add('fa-regular'); }
      }
    }

    toast(
      added ? `${product.name} saved to wishlist` : `${product.name} removed from wishlist`,
      added ? 'success' : 'info',
      added ? 'Added to Wishlist' : 'Removed from Wishlist'
    );
  };

  window.showQuickViewAction = function(productId) {
    const product = Store.getProductById(productId);
    if (!product) return;
    showQuickView(product);
    Store.addRecentlyViewed(product);
  };

  window.addToCompare = function(productId) {
    let compare = Store.get('oh_compare') || [];
    if (compare.includes(productId)) {
      toast('Already in compare list', 'info');
      return;
    }
    if (compare.length >= 4) {
      toast('You can compare up to 4 products', 'warning');
      return;
    }
    compare.push(productId);
    Store.set('oh_compare', compare);
    toast('Added to compare', 'success');
  };

  /* ── Public API ──────────────────────────────────────────── */
  return {
    toast,
    dismissToast,
    openModal,
    closeModal,
    closeAllModals,
    showQuickView,
    renderProductCard,
    renderSkeletonCard,
    renderSkeletonGrid,
    renderStars,
    getCategoryIcon,
    addRippleEffect,
    confirm,
    initScrollReveal,
    formatCurrency,
    formatNumber,
    escapeHtml,
    updateNavCounts,
    animateCounter,
    hidePageLoader,
    initLazyLoading,
    initBackToTop,
    initTiltEffect,
  };
})();

/* ── Add ripple keyframe dynamically ────────────────────────── */
(function() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes rippleEffect {
      to { transform: scale(30); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
})();
