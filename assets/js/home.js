/* ============================================================
   ONLINE HUB — Home Page JavaScript (home.js)
   Handles: typing effect, parallax, flash sale countdown,
   counter animation, reviews carousel, product rendering,
   brand marquee, newsletter subscription.
   ============================================================ */

const HomePage = (() => {

  /* ── Typing Effect ───────────────────────────────────────── */
  const typingWords = ['Electronics', 'Fashion', 'Home & Living', 'Beauty', 'Sports', 'Books'];
  let typingIndex   = 0;
  let charIndex     = 0;
  let isDeleting    = false;
  let typingTimer   = null;

  function initTypingEffect() {
    const el = document.getElementById('typing-text');
    if (!el) return;

    function type() {
      const currentWord = typingWords[typingIndex];

      if (isDeleting) {
        el.textContent = currentWord.substring(0, charIndex - 1);
        charIndex--;
      } else {
        el.textContent = currentWord.substring(0, charIndex + 1);
        charIndex++;
      }

      let delay = isDeleting ? 60 : 100;

      if (!isDeleting && charIndex === currentWord.length) {
        delay = 2200;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        typingIndex = (typingIndex + 1) % typingWords.length;
        delay = 400;
      }

      typingTimer = setTimeout(type, delay);
    }

    type();
  }

  /* ── Parallax Effect ─────────────────────────────────────── */
  function initParallax() {
    const hero = document.querySelector('.hero');
    const heroVisual = document.querySelector('.hero-visual');
    if (!hero || !heroVisual) return;

    window.addEventListener('scroll', App.throttle(() => {
      const scrolled = window.scrollY;
      const heroBottom = hero.offsetTop + hero.offsetHeight;
      if (scrolled < heroBottom) {
        heroVisual.style.transform = `translateY(${scrolled * 0.06}px)`;
      }
    }, 16), { passive: true });
  }

  /* ── Flash Sale Countdown ────────────────────────────────── */
  function initFlashSaleCountdown() {
    const hoursEl   = document.getElementById('sale-hours');
    const minutesEl = document.getElementById('sale-minutes');
    const secondsEl = document.getElementById('sale-seconds');
    if (!hoursEl) return;

    // Flash sale ends in 8 hours from page load
    const saleEndKey = 'oh_flash_sale_end';
    let endTime = parseInt(localStorage.getItem(saleEndKey));

    if (!endTime || endTime < Date.now()) {
      endTime = Date.now() + 8 * 60 * 60 * 1000; // 8 hours
      localStorage.setItem(saleEndKey, endTime);
    }

    function updateCountdown() {
      const remaining = endTime - Date.now();

      if (remaining <= 0) {
        hoursEl.textContent   = '00';
        minutesEl.textContent = '00';
        secondsEl.textContent = '00';
        return;
      }

      const hours   = Math.floor(remaining / (1000 * 60 * 60));
      const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((remaining % (1000 * 60)) / 1000);

      hoursEl.textContent   = String(hours).padStart(2, '0');
      minutesEl.textContent = String(minutes).padStart(2, '0');
      secondsEl.textContent = String(seconds).padStart(2, '0');
    }

    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  /* ── Stats Counter Animation ─────────────────────────────── */
  function initCounterAnimation() {
    const counters = document.querySelectorAll('[data-counter]');
    if (!counters.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !entry.target.dataset.counted) {
          entry.target.dataset.counted = 'true';
          const target  = parseInt(entry.target.dataset.counter);
          const suffix  = entry.target.dataset.suffix || '';
          UI.animateCounter(entry.target, target, 2200, suffix);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    counters.forEach(el => observer.observe(el));
  }

  /* ── Reviews Carousel ────────────────────────────────────── */
  let carouselIndex = 0;
  let carouselTimer = null;
  let reviewsPerSlide = 3;

  function initReviewsCarousel() {
    const track   = document.getElementById('reviews-track');
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    const dotsContainer = document.getElementById('carousel-dots');

    if (!track) return;

    // Render reviews
    track.innerHTML = SeedData.reviews.map(review => `
      <div class="review-card reveal">
        <div class="review-header">
          <div class="review-quote">"</div>
          <div class="stars">${UI.renderStars(review.rating)}</div>
        </div>
        <p class="review-text">${UI.escapeHtml(review.text)}</p>
        <div class="review-footer">
          <div class="review-avatar">${UI.escapeHtml(review.avatar)}</div>
          <div>
            <div class="review-name">${UI.escapeHtml(review.name)}</div>
            <div class="review-meta">${UI.escapeHtml(review.location)} · ${UI.escapeHtml(review.date)}</div>
          </div>
        </div>
      </div>
    `).join('');

    // Update per slide based on viewport
    updateReviewsPerSlide();
    window.addEventListener('resize', App.debounce(updateReviewsPerSlide, 300));

    // Generate dots
    const totalSlides = Math.ceil(SeedData.reviews.length / reviewsPerSlide);
    if (dotsContainer) {
      dotsContainer.innerHTML = Array.from({ length: totalSlides }, (_, i) =>
        `<button class="carousel-dot ${i === 0 ? 'active' : ''}" data-slide="${i}" aria-label="Go to slide ${i+1}"></button>`
      ).join('');

      dotsContainer.querySelectorAll('.carousel-dot').forEach(dot => {
        dot.addEventListener('click', () => goToSlide(parseInt(dot.dataset.slide)));
      });
    }

    if (prevBtn) prevBtn.addEventListener('click', prevSlide);
    if (nextBtn) nextBtn.addEventListener('click', nextSlide);

    // Auto-play
    startCarouselAutoplay();

    // Pause on hover
    track.closest('.reviews-carousel')?.addEventListener('mouseenter', stopCarouselAutoplay);
    track.closest('.reviews-carousel')?.addEventListener('mouseleave', startCarouselAutoplay);
  }

  function updateReviewsPerSlide() {
    if (window.innerWidth < 768)  reviewsPerSlide = 1;
    else if (window.innerWidth < 1024) reviewsPerSlide = 2;
    else reviewsPerSlide = 3;
  }

  function goToSlide(index) {
    const track = document.getElementById('reviews-track');
    if (!track) return;
    const cards = track.querySelectorAll('.review-card');
    const totalSlides = Math.ceil(cards.length / reviewsPerSlide);
    carouselIndex = Math.max(0, Math.min(index, totalSlides - 1));

    const cardWidth = cards[0]?.offsetWidth || 0;
    const gap = 24; // --space-6
    track.style.transform = `translateX(-${carouselIndex * (cardWidth + gap) * reviewsPerSlide}px)`;

    // Update dots
    document.querySelectorAll('.carousel-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === carouselIndex);
    });
  }

  function nextSlide() {
    const cards = document.querySelectorAll('.review-card');
    const totalSlides = Math.ceil(cards.length / reviewsPerSlide);
    goToSlide((carouselIndex + 1) % totalSlides);
  }

  function prevSlide() {
    const cards = document.querySelectorAll('.review-card');
    const totalSlides = Math.ceil(cards.length / reviewsPerSlide);
    goToSlide((carouselIndex - 1 + totalSlides) % totalSlides);
  }

  function startCarouselAutoplay() {
    stopCarouselAutoplay();
    carouselTimer = setInterval(nextSlide, 4500);
  }

  function stopCarouselAutoplay() {
    clearInterval(carouselTimer);
  }

  /* ── Best Sellers ────────────────────────────────────────── */
  function renderBestSellers() {
    const grid = document.getElementById('best-sellers-grid');
    if (!grid) return;

    UI.renderSkeletonGrid(4, grid);

    setTimeout(() => {
      const products = Store.getProducts()
        .filter(p => p.isBestSeller)
        .slice(0, 8);

      if (!products.length) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon"><i class="fa-solid fa-box-open"></i></div><div class="empty-state-title">No products found</div></div>';
        return;
      }

      grid.innerHTML = products.map((p, i) =>
        UI.renderProductCard(p, { delay: (i % 4) + 1 })
      ).join('');

      UI.initTiltEffect('#best-sellers-grid .product-card');
    }, 500);
  }

  /* ── Trending Products ───────────────────────────────────── */
  function renderTrending() {
    const grid = document.getElementById('trending-grid');
    if (!grid) return;

    UI.renderSkeletonGrid(4, grid);

    setTimeout(() => {
      const products = Store.getProducts()
        .filter(p => p.isTrending)
        .slice(0, 8);

      grid.innerHTML = products.map((p, i) =>
        UI.renderProductCard(p, { delay: (i % 4) + 1 })
      ).join('');

      UI.initTiltEffect('#trending-grid .product-card');
    }, 600);
  }

  /* ── Flash Sale Products ─────────────────────────────────── */
  function renderFlashSale() {
    const grid = document.getElementById('flash-sale-grid');
    if (!grid) return;

    const products = Store.getProducts()
      .filter(p => p.isFlashSale)
      .slice(0, 4);

    if (!products.length) {
      grid.parentElement.style.display = 'none';
      return;
    }

    grid.innerHTML = products.map(p => {
      const soldPercent = Math.floor(40 + Math.random() * 45);
      return `
        <div class="flash-product-card reveal" data-product-id="${p.id}">
          ${p.images && p.images[0]
            ? `<img class="flash-product-image" src="${p.images[0]}" alt="${UI.escapeHtml(p.name)}" loading="lazy" onerror="this.style.display='none'">`
            : `<div class="flash-product-image-placeholder"><i class="${UI.getCategoryIcon(p.category)}"></i></div>`
          }
          <div class="flash-product-body">
            <div class="flash-product-name">${UI.escapeHtml(p.name)}</div>
            <div class="flash-product-prices">
              <span class="flash-price-current">$${(p.flashSalePrice || p.price).toFixed(2)}</span>
              ${p.originalPrice > p.price ? `<span class="flash-price-original">$${p.originalPrice.toFixed(2)}</span>` : ''}
              <span class="flash-price-badge">-${p.discount}%</span>
            </div>
            <div class="flash-product-stock">
              <div class="flash-stock-text">
                <span>${soldPercent}% sold</span>
                <span>${p.stock} left</span>
              </div>
              <div class="flash-progress">
                <div class="flash-progress-fill" style="width:${soldPercent}%;"></div>
              </div>
            </div>
            <button class="flash-add-btn" onclick="addToCartAction('${p.id}')">
              <i class="fa-solid fa-bolt"></i> Grab Deal
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ── Categories ──────────────────────────────────────────── */
  function renderCategories() {
    const grid = document.getElementById('categories-grid');
    if (!grid) return;

    grid.innerHTML = SeedData.categories.map((cat, i) => `
      <a href="pages/shop.html?category=${cat.id}" class="category-card--icon reveal reveal-delay-${i + 1}" aria-label="${UI.escapeHtml(cat.name)}">
        <div class="cat-icon"><i class="${cat.icon}"></i></div>
        <div class="cat-name">${UI.escapeHtml(cat.name)}</div>
        <div class="cat-count">${cat.count} products</div>
      </a>
    `).join('');
  }

  /* ── Brand Marquee ───────────────────────────────────────── */
  function initBrandMarquee() {
    const track = document.getElementById('brand-marquee');
    if (!track) return;

    // Duplicate for seamless loop
    const brands = [...SeedData.brands, ...SeedData.brands];
    track.innerHTML = brands.map(b => `
      <div class="marquee-item">
        <span class="marquee-dot"></span>
        ${UI.escapeHtml(b)}
      </div>
    `).join('');
  }

  /* ── Newsletter Form ─────────────────────────────────────── */
  function initNewsletter() {
    const form = document.getElementById('newsletter-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const email = input?.value.trim();

      if (!email || !isValidEmail(email)) {
        UI.toast('Please enter a valid email address', 'error', 'Invalid Email');
        return;
      }

      // Prevent duplicate submissions
      const btn = form.querySelector('button[type="submit"]');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Subscribed!';
      }

      UI.toast('Welcome! You\'ve subscribed to our newsletter.', 'success', '🎉 Subscribed!');
      if (input) input.value = '';
      setTimeout(() => {
        if (btn) { btn.disabled = false; btn.innerHTML = 'Subscribe'; }
      }, 3000);
    });
  }

  /* ── Scroll to top on hero CTA ───────────────────────────── */
  function initHeroScroll() {
    const scrollBtn = document.getElementById('hero-scroll-btn');
    if (!scrollBtn) return;
    scrollBtn.addEventListener('click', () => {
      const categories = document.getElementById('categories-section');
      if (categories) categories.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ── Helper: Email Validation ────────────────────────────── */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /* ── Initialize Home Page ────────────────────────────────── */
  function init() {
    renderCategories();
    renderBestSellers();
    renderTrending();
    renderFlashSale();
    initTypingEffect();
    initParallax();
    initFlashSaleCountdown();
    initCounterAnimation();
    initReviewsCarousel();
    initBrandMarquee();
    initNewsletter();
    initHeroScroll();
  }

  return { init };
})();

/* ── Auto-init on DOM ready ──────────────────────────────────── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', HomePage.init);
} else {
  HomePage.init();
}
