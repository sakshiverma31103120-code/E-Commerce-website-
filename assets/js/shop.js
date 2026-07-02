/* ============================================================
   ONLINE HUB — Shop Page JavaScript (shop.js)
   Handles: product filtering, search, sorting, pagination,
   wishlist toggle, add-to-cart, URL sync, mobile drawer.
   ============================================================ */

const ShopPage = (() => {

  /* ── Constants ───────────────────────────────────────────── */
  const PER_PAGE     = 12;
  const MAX_PRICE    = 1600;
  const SORT_OPTIONS = {
    popular:      'Most Popular',
    newest:       'Newest First',
    'price-asc':  'Price: Low to High',
    'price-desc': 'Price: High to Low',
    rating:       'Top Rated',
    'name-asc':   'Name: A–Z',
  };

  const CATEGORIES = [
    { id: '',            label: 'All Categories', icon: '🛍️' },
    { id: 'electronics', label: 'Electronics',    icon: '💻' },
    { id: 'fashion',     label: 'Fashion',        icon: '👕' },
    { id: 'home',        label: 'Home & Living',  icon: '🛋️' },
    { id: 'beauty',      label: 'Beauty',         icon: '✨' },
    { id: 'sports',      label: 'Sports',         icon: '🏋️' },
    { id: 'books',       label: 'Books',          icon: '📚' },
  ];

  /* ── State ───────────────────────────────────────────────── */
  let state = {
    allProducts: [],
    filtered:    [],
    page:        1,
    view:        'grid',   // 'grid' | 'list'
    sort:        'popular',
    filters: {
      category: '',
      search:   '',
      minPrice: 0,
      maxPrice: MAX_PRICE,
      rating:   0,
      inStock:  false,
    },
  };

  /* ── DOM Refs ────────────────────────────────────────────── */
  const dom = {};

  function cacheDOM() {
    dom.grid          = document.getElementById('shop-products-grid');
    dom.pagination    = document.getElementById('shop-pagination');
    dom.resultsCount  = document.getElementById('results-count');
    dom.sortSelect    = document.getElementById('sort-select');
    dom.viewGrid      = document.getElementById('view-grid');
    dom.viewList      = document.getElementById('view-list');
    dom.activeFilters = document.getElementById('active-filters-bar');
    dom.activeChips   = document.getElementById('active-filter-chips');
    dom.noResults     = document.getElementById('shop-no-results');
    dom.perPageInfo   = document.getElementById('per-page-info');
    dom.clearAllBtn   = document.getElementById('sidebar-clear-all');
    dom.mobileFilterBtn = document.getElementById('mobile-filter-btn');
    dom.filterDrawer  = document.getElementById('filter-drawer');
    dom.filterOverlay = document.getElementById('filter-drawer-overlay');
    // Sidebar inputs
    dom.sidebarSearch    = document.getElementById('sidebar-search');
    dom.priceMin         = document.getElementById('price-range-min');
    dom.priceMax         = document.getElementById('price-range-max');
    dom.priceMinInput    = document.getElementById('price-min-input');
    dom.priceMaxInput    = document.getElementById('price-max-input');
    dom.priceMinLabel    = document.getElementById('price-label-min');
    dom.priceMaxLabel    = document.getElementById('price-label-max');
    dom.rangeFill        = document.getElementById('range-fill');
    dom.inStockToggle    = document.getElementById('instock-toggle');
    dom.shopBannerTitle  = document.getElementById('shop-banner-title');
    dom.shopBannerCrumb  = document.getElementById('shop-banner-crumb');
    dom.drawerClearBtn   = document.getElementById('drawer-clear-all');
    dom.drawerApplyBtn   = document.getElementById('drawer-apply-filters');
  }

  /* ── Init ────────────────────────────────────────────────── */
  function init() {
    cacheDOM();
    state.allProducts = Store.getProducts();

    // Read URL params and set initial state
    readUrlParams();

    // Render sidebar
    renderCategoryList();
    renderSortOptions();
    syncSidebarUI();

    // Run initial filter + render
    applyFilters();

    // Bind events
    bindEvents();

    // Update nav counts
    UI.updateNavCounts();
  }

  /* ── Read URL Params ─────────────────────────────────────── */
  function readUrlParams() {
    const params = new URLSearchParams(window.location.search);

    if (params.get('category'))  state.filters.category = params.get('category');
    if (params.get('q'))         state.filters.search   = params.get('q');
    if (params.get('sort'))      state.sort             = params.get('sort');
    if (params.get('page'))      state.page             = parseInt(params.get('page')) || 1;
    if (params.get('maxPrice'))  state.filters.maxPrice = parseInt(params.get('maxPrice'));
    if (params.get('minPrice'))  state.filters.minPrice = parseInt(params.get('minPrice'));
    if (params.get('rating'))    state.filters.rating   = parseFloat(params.get('rating'));
    if (params.get('inStock'))   state.filters.inStock  = params.get('inStock') === 'true';

    // Special filter presets via ?filter=
    const preset = params.get('filter');
    if (preset === 'sale')       state.filters.tag = 'flashSale';
    if (preset === 'new')        state.filters.newArrival = true;
    if (preset === 'bestseller') state.filters.bestSeller  = true;
    if (preset === 'trending')   state.filters.trending   = true;

    // Update banner text based on category
    updateBannerText();
  }

  function updateBannerText() {
    if (!dom.shopBannerTitle) return;
    const cat = CATEGORIES.find(c => c.id === state.filters.category);
    if (cat && cat.id) {
      dom.shopBannerTitle.textContent = cat.label;
      if (dom.shopBannerCrumb) dom.shopBannerCrumb.textContent = cat.label;
    } else if (state.filters.search) {
      dom.shopBannerTitle.textContent = `Results for "${state.filters.search}"`;
    }
  }

  /* ── Apply Filters ───────────────────────────────────────── */
  function applyFilters() {
    const { category, search, minPrice, maxPrice, rating, inStock,
            newArrival, bestSeller, trending } = state.filters;

    let results = [...state.allProducts];

    // Category filter
    if (category) {
      results = results.filter(p => p.category === category);
    }

    // Preset filters
    if (state.filters.tag === 'flashSale') results = results.filter(p => p.isFlashSale);
    if (newArrival)  results = results.filter(p => p.isNewArrival);
    if (bestSeller)  results = results.filter(p => p.isBestSeller);
    if (trending)    results = results.filter(p => p.isTrending);

    // Search filter
    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      results = results.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
      );
    }

    // Price filter
    results = results.filter(p => p.price >= minPrice && p.price <= maxPrice);

    // Rating filter
    if (rating > 0) {
      results = results.filter(p => p.rating >= rating);
    }

    // In-stock filter
    if (inStock) {
      results = results.filter(p => p.stock > 0);
    }

    // Sort
    results = Store.sortProducts(results, state.sort);

    state.filtered = results;

    // Reset to page 1 if filters changed (unless we're loading from URL)
    if (!state._urlLoad) state.page = 1;
    state._urlLoad = false;

    renderProducts();
    renderPagination();
    renderActiveFilters();
    renderResultsCount();
    updateUrl();
  }

  /* ── Render Products ─────────────────────────────────────── */
  function renderProducts() {
    if (!dom.grid) return;

    const start = (state.page - 1) * PER_PAGE;
    const end   = start + PER_PAGE;
    const page  = state.filtered.slice(start, end);

    // Show/hide no-results
    if (state.filtered.length === 0) {
      dom.grid.innerHTML = '';
      if (dom.noResults) dom.noResults.classList.add('visible');
      if (dom.pagination) dom.pagination.innerHTML = '';
      if (dom.perPageInfo) dom.perPageInfo.style.display = 'none';
      return;
    }

    if (dom.noResults) dom.noResults.classList.remove('visible');

    // Animate out
    dom.grid.classList.add('loading');

    setTimeout(() => {
      dom.grid.innerHTML = page.map((p, i) =>
        UI.renderProductCard(p, { delay: (i % 4) + 1 })
      ).join('');

      // Apply view class
      dom.grid.className = `shop-products-grid ${state.view === 'list' ? 'list-view' : ''}`;

      dom.grid.classList.remove('loading');
      UI.initScrollReveal();
      UI.initTiltEffect('#shop-products-grid .product-card');

      // Update per-page info
      if (dom.perPageInfo) {
        const showing = Math.min(end, state.filtered.length);
        dom.perPageInfo.innerHTML = `Showing <strong>${start + 1}–${showing}</strong> of <strong>${state.filtered.length}</strong> products`;
        dom.perPageInfo.style.display = 'flex';
      }

      // Smooth scroll to top of grid on page change
      if (state.page > 1) {
        dom.grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);
  }

  /* ── Render Pagination ───────────────────────────────────── */
  function renderPagination() {
    if (!dom.pagination || state.filtered.length <= PER_PAGE) {
      if (dom.pagination) dom.pagination.innerHTML = '';
      return;
    }

    const totalPages = Math.ceil(state.filtered.length / PER_PAGE);
    const current    = state.page;
    let html = '<div class="pagination-wrapper">';

    // Prev button
    html += `<button class="page-btn ${current === 1 ? 'disabled' : ''}" data-page="${current - 1}" aria-label="Previous page">
      <i class="fa-solid fa-chevron-left" style="font-size:.7rem;"></i>
    </button>`;

    // Page numbers with ellipsis
    const pages = buildPageRange(current, totalPages);
    pages.forEach(p => {
      if (p === '...') {
        html += '<span class="page-dots">…</span>';
      } else {
        html += `<button class="page-btn ${p === current ? 'active' : ''}" data-page="${p}" aria-label="Page ${p}" aria-current="${p === current ? 'page' : 'false'}">${p}</button>`;
      }
    });

    // Next button
    html += `<button class="page-btn ${current === totalPages ? 'disabled' : ''}" data-page="${current + 1}" aria-label="Next page">
      <i class="fa-solid fa-chevron-right" style="font-size:.7rem;"></i>
    </button>`;

    html += '</div>';
    dom.pagination.innerHTML = html;

    // Bind pagination click
    dom.pagination.querySelectorAll('.page-btn:not(.disabled)').forEach(btn => {
      btn.addEventListener('click', () => {
        state.page = parseInt(btn.dataset.page);
        renderProducts();
        renderPagination();
        updateUrl();
      });
    });
  }

  function buildPageRange(current, total) {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];
    let l;

    for (let i = 1; i <= total; i++) {
      if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
        range.push(i);
      }
    }

    range.forEach(i => {
      if (l) {
        if (i - l === 2) rangeWithDots.push(l + 1);
        else if (i - l !== 1) rangeWithDots.push('...');
      }
      rangeWithDots.push(i);
      l = i;
    });

    return rangeWithDots;
  }

  /* ── Render Active Filter Chips ──────────────────────────── */
  function renderActiveFilters() {
    if (!dom.activeFilters || !dom.activeChips) return;

    const chips = [];
    const { category, search, minPrice, maxPrice, rating, inStock } = state.filters;

    if (category) {
      const cat = CATEGORIES.find(c => c.id === category);
      chips.push({ label: cat ? cat.label : category, key: 'category' });
    }
    if (search) chips.push({ label: `"${search}"`, key: 'search' });
    if (minPrice > 0 || maxPrice < MAX_PRICE) {
      chips.push({ label: `$${minPrice} – $${maxPrice}`, key: 'price' });
    }
    if (rating > 0) chips.push({ label: `${rating}★ & up`, key: 'rating' });
    if (inStock) chips.push({ label: 'In Stock', key: 'inStock' });

    const hasFilters = chips.length > 0;
    dom.activeFilters.classList.toggle('has-filters', hasFilters);
    if (dom.clearAllBtn) dom.clearAllBtn.classList.toggle('visible', hasFilters);
    if (dom.mobileFilterBtn) dom.mobileFilterBtn.classList.toggle('has-filters', hasFilters);

    if (!hasFilters) {
      dom.activeChips.innerHTML = '';
      return;
    }

    dom.activeChips.innerHTML = chips.map(chip => `
      <button class="filter-chip" data-key="${chip.key}" aria-label="Remove ${chip.label} filter">
        ${UI.escapeHtml(chip.label)} <i class="fa-solid fa-xmark"></i>
      </button>
    `).join('') + `
      <button class="filter-chip-clear-all" id="chip-clear-all">
        <i class="fa-solid fa-xmark"></i> Clear All
      </button>
    `;

    // Bind chip removal
    dom.activeChips.querySelectorAll('.filter-chip[data-key]').forEach(chip => {
      chip.addEventListener('click', () => removeFilter(chip.dataset.key));
    });

    const clearAllChip = document.getElementById('chip-clear-all');
    if (clearAllChip) clearAllChip.addEventListener('click', clearAllFilters);
  }

  function removeFilter(key) {
    if (key === 'category')  { state.filters.category = ''; renderCategoryList(); }
    if (key === 'search')    { state.filters.search = ''; if (dom.sidebarSearch) dom.sidebarSearch.value = ''; }
    if (key === 'price')     { state.filters.minPrice = 0; state.filters.maxPrice = MAX_PRICE; syncPriceSlider(); }
    if (key === 'rating')    { state.filters.rating = 0; syncRatingUI(); }
    if (key === 'inStock')   { state.filters.inStock = false; if (dom.inStockToggle) dom.inStockToggle.checked = false; }
    applyFilters();
    updateBannerText();
  }

  function clearAllFilters() {
    state.filters = { category: '', search: '', minPrice: 0, maxPrice: MAX_PRICE, rating: 0, inStock: false };
    delete state.filters.tag;
    delete state.filters.newArrival;
    delete state.filters.bestSeller;
    delete state.filters.trending;
    state.sort = 'popular';
    state.page = 1;
    if (dom.sidebarSearch)   dom.sidebarSearch.value = '';
    if (dom.inStockToggle)   dom.inStockToggle.checked = false;
    if (dom.sortSelect)      dom.sortSelect.value = 'popular';
    syncPriceSlider();
    syncRatingUI();
    renderCategoryList();
    updateBannerText();
    applyFilters();
  }

  /* ── Results Count ───────────────────────────────────────── */
  function renderResultsCount() {
    if (!dom.resultsCount) return;
    const count = state.filtered.length;
    dom.resultsCount.innerHTML = `<strong>${count.toLocaleString()}</strong> product${count !== 1 ? 's' : ''} found`;
  }

  /* ── Render Category List ────────────────────────────────── */
  function renderCategoryList() {
    const container = document.getElementById('category-filter-list');
    if (!container) return;

    // Count products per category
    const counts = {};
    state.allProducts.forEach(p => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });

    container.innerHTML = CATEGORIES.map(cat => {
      const count = cat.id ? (counts[cat.id] || 0) : state.allProducts.length;
      const isActive = state.filters.category === cat.id;
      return `
        <button class="category-item ${isActive ? 'active' : ''}" data-category="${cat.id}" aria-pressed="${isActive}">
          <div class="category-item-left">
            <span class="category-item-icon">${cat.icon}</span>
            <span>${UI.escapeHtml(cat.label)}</span>
          </div>
          <span class="category-item-count">${count}</span>
        </button>
      `;
    }).join('');

    container.querySelectorAll('.category-item').forEach(btn => {
      btn.addEventListener('click', () => {
        state.filters.category = btn.dataset.category;
        renderCategoryList();
        updateBannerText();
        applyFilters();
      });
    });
  }

  /* ── Render Sort Options ─────────────────────────────────── */
  function renderSortOptions() {
    if (!dom.sortSelect) return;
    dom.sortSelect.innerHTML = Object.entries(SORT_OPTIONS).map(([val, label]) =>
      `<option value="${val}" ${state.sort === val ? 'selected' : ''}>${UI.escapeHtml(label)}</option>`
    ).join('');
  }

  /* ── Sync Sidebar UI to current state ───────────────────── */
  function syncSidebarUI() {
    // Search
    if (dom.sidebarSearch) dom.sidebarSearch.value = state.filters.search;

    // Price slider
    syncPriceSlider();

    // Rating
    syncRatingUI();

    // In-stock
    if (dom.inStockToggle) dom.inStockToggle.checked = state.filters.inStock;

    // Sort
    if (dom.sortSelect) dom.sortSelect.value = state.sort;
  }

  /* ── Price Slider Sync ───────────────────────────────────── */
  function syncPriceSlider() {
    const minVal = state.filters.minPrice;
    const maxVal = state.filters.maxPrice;

    if (dom.priceMin)       dom.priceMin.value = minVal;
    if (dom.priceMax)       dom.priceMax.value = maxVal;
    if (dom.priceMinInput)  dom.priceMinInput.value = minVal;
    if (dom.priceMaxInput)  dom.priceMaxInput.value = maxVal;
    if (dom.priceMinLabel)  dom.priceMinLabel.textContent = `$${minVal}`;
    if (dom.priceMaxLabel)  dom.priceMaxLabel.textContent = `$${maxVal}`;
    updateRangeFill();
  }

  function updateRangeFill() {
    if (!dom.rangeFill || !dom.priceMin || !dom.priceMax) return;
    const min = parseInt(dom.priceMin.value);
    const max = parseInt(dom.priceMax.value);
    const pctLeft  = (min / MAX_PRICE) * 100;
    const pctRight = (max / MAX_PRICE) * 100;
    dom.rangeFill.style.left  = `${pctLeft}%`;
    dom.rangeFill.style.width = `${pctRight - pctLeft}%`;
  }

  /* ── Rating UI Sync ──────────────────────────────────────── */
  function syncRatingUI() {
    document.querySelectorAll('.rating-filter-item').forEach(item => {
      item.classList.toggle('active', parseFloat(item.dataset.rating) === state.filters.rating);
    });
  }

  /* ── URL Sync ────────────────────────────────────────────── */
  function updateUrl() {
    const params = new URLSearchParams();
    if (state.filters.category)              params.set('category', state.filters.category);
    if (state.filters.search)               params.set('q', state.filters.search);
    if (state.sort !== 'popular')           params.set('sort', state.sort);
    if (state.page > 1)                     params.set('page', state.page);
    if (state.filters.minPrice > 0)         params.set('minPrice', state.filters.minPrice);
    if (state.filters.maxPrice < MAX_PRICE) params.set('maxPrice', state.filters.maxPrice);
    if (state.filters.rating > 0)          params.set('rating', state.filters.rating);
    if (state.filters.inStock)              params.set('inStock', 'true');

    const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
    window.history.replaceState({}, '', newUrl);
  }

  /* ── Bind All Events ─────────────────────────────────────── */
  function bindEvents() {
    // Sort
    if (dom.sortSelect) {
      dom.sortSelect.addEventListener('change', () => {
        state.sort = dom.sortSelect.value;
        applyFilters();
      });
    }

    // View toggle
    if (dom.viewGrid) {
      dom.viewGrid.addEventListener('click', () => setView('grid'));
    }
    if (dom.viewList) {
      dom.viewList.addEventListener('click', () => setView('list'));
    }

    // Search (with debounce)
    if (dom.sidebarSearch) {
      let searchTimer;
      dom.sidebarSearch.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.filters.search = dom.sidebarSearch.value.trim();
          if (state.filters.search) Store.addSearchHistory(state.filters.search);
          updateBannerText();
          applyFilters();
        }, 350);
      });
      dom.sidebarSearch.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          clearTimeout(searchTimer);
          state.filters.search = dom.sidebarSearch.value.trim();
          if (state.filters.search) Store.addSearchHistory(state.filters.search);
          updateBannerText();
          applyFilters();
        }
      });
    }

    // Price range sliders
    if (dom.priceMin) {
      dom.priceMin.addEventListener('input', () => {
        let minVal = parseInt(dom.priceMin.value);
        let maxVal = parseInt(dom.priceMax.value);
        if (minVal >= maxVal) { minVal = maxVal - 1; dom.priceMin.value = minVal; }
        state.filters.minPrice = minVal;
        if (dom.priceMinInput) dom.priceMinInput.value = minVal;
        if (dom.priceMinLabel) dom.priceMinLabel.textContent = `$${minVal}`;
        updateRangeFill();
        applyFiltersDebounced();
      });
    }

    if (dom.priceMax) {
      dom.priceMax.addEventListener('input', () => {
        let minVal = parseInt(dom.priceMin.value);
        let maxVal = parseInt(dom.priceMax.value);
        if (maxVal <= minVal) { maxVal = minVal + 1; dom.priceMax.value = maxVal; }
        state.filters.maxPrice = maxVal;
        if (dom.priceMaxInput) dom.priceMaxInput.value = maxVal;
        if (dom.priceMaxLabel) dom.priceMaxLabel.textContent = `$${maxVal}`;
        updateRangeFill();
        applyFiltersDebounced();
      });
    }

    // Price number inputs
    if (dom.priceMinInput) {
      dom.priceMinInput.addEventListener('change', () => {
        let val = Math.max(0, Math.min(parseInt(dom.priceMinInput.value) || 0, state.filters.maxPrice - 1));
        state.filters.minPrice = val;
        if (dom.priceMin) dom.priceMin.value = val;
        if (dom.priceMinLabel) dom.priceMinLabel.textContent = `$${val}`;
        dom.priceMinInput.value = val;
        updateRangeFill();
        applyFilters();
      });
    }

    if (dom.priceMaxInput) {
      dom.priceMaxInput.addEventListener('change', () => {
        let val = Math.max(state.filters.minPrice + 1, Math.min(parseInt(dom.priceMaxInput.value) || MAX_PRICE, MAX_PRICE));
        state.filters.maxPrice = val;
        if (dom.priceMax) dom.priceMax.value = val;
        if (dom.priceMaxLabel) dom.priceMaxLabel.textContent = `$${val}`;
        dom.priceMaxInput.value = val;
        updateRangeFill();
        applyFilters();
      });
    }

    // Rating filter
    document.querySelectorAll('.rating-filter-item').forEach(item => {
      item.addEventListener('click', () => {
        const val = parseFloat(item.dataset.rating);
        state.filters.rating = (state.filters.rating === val) ? 0 : val; // toggle
        syncRatingUI();
        applyFilters();
      });
    });

    // In-stock toggle
    if (dom.inStockToggle) {
      dom.inStockToggle.addEventListener('change', () => {
        state.filters.inStock = dom.inStockToggle.checked;
        applyFilters();
      });
    }

    // Sidebar clear all
    if (dom.clearAllBtn) {
      dom.clearAllBtn.addEventListener('click', clearAllFilters);
    }

    // Filter accordion toggles
    document.querySelectorAll('.filter-group-header').forEach(header => {
      header.addEventListener('click', () => {
        const group = header.closest('.filter-group');
        if (group) group.classList.toggle('open');
      });
    });

    // Mobile filter drawer
    if (dom.mobileFilterBtn) {
      dom.mobileFilterBtn.addEventListener('click', openMobileFilter);
    }
    if (dom.filterOverlay) {
      dom.filterOverlay.addEventListener('click', closeMobileFilter);
    }

    const drawerClose = document.getElementById('filter-drawer-close');
    if (drawerClose) drawerClose.addEventListener('click', closeMobileFilter);
    if (dom.drawerClearBtn) dom.drawerClearBtn.addEventListener('click', () => { clearAllFilters(); closeMobileFilter(); });
    if (dom.drawerApplyBtn) dom.drawerApplyBtn.addEventListener('click', closeMobileFilter);

    // Keyboard escape on drawer
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.filterDrawer && dom.filterDrawer.classList.contains('open')) {
        closeMobileFilter();
      }
    });
  }

  /* ── Debounced filter for sliders ───────────────────────── */
  let filterDebounceTimer;
  function applyFiltersDebounced() {
    clearTimeout(filterDebounceTimer);
    filterDebounceTimer = setTimeout(applyFilters, 400);
  }

  /* ── View Toggle ─────────────────────────────────────────── */
  function setView(view) {
    state.view = view;
    if (dom.viewGrid) dom.viewGrid.classList.toggle('active', view === 'grid');
    if (dom.viewList) dom.viewList.classList.toggle('active', view === 'list');
    if (dom.grid) {
      dom.grid.className = `shop-products-grid ${view === 'list' ? 'list-view' : ''}`;
      UI.initTiltEffect('#shop-products-grid .product-card');
    }
  }

  /* ── Mobile Filter Drawer ────────────────────────────────── */
  function openMobileFilter() {
    if (dom.filterDrawer) dom.filterDrawer.classList.add('open');
    if (dom.filterOverlay) dom.filterOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileFilter() {
    if (dom.filterDrawer) dom.filterDrawer.classList.remove('open');
    if (dom.filterOverlay) dom.filterOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  return { init, clearAllFilters };
})();

/* ── Auto-init ──────────────────────────────────────────────── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', ShopPage.init);
} else {
  ShopPage.init();
}
