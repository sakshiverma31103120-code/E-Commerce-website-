/* ============================================================
   ONLINE HUB — Cart Page JavaScript (cart.js)
   Depends on: store.js, ui.js, app.js, navbar.js
   Handles: render, qty, remove, save-for-later, coupon,
            shipping, tax, totals, checkout redirect.
   ============================================================ */

const CartPage = (() => {

  /* ── Constants ───────────────────────────────────────────── */
  const FREE_SHIPPING_THRESHOLD = 99;
  const STANDARD_SHIPPING       = 9.99;
  const EXPRESS_SHIPPING        = 19.99;
  const TAX_RATE                = 0.18; // 18%

  /* ── State ───────────────────────────────────────────────── */
  let state = {
    cart:            [],
    savedForLater:   [],
    coupon:          null,
    couponDiscount:  0,
    shippingCost:    0,
  };

  /* ── DOM Refs ────────────────────────────────────────────── */
  const $ = id => document.getElementById(id);

  /* ── Init ────────────────────────────────────────────────── */
  function init() {
    SeedData.seed(); // ensure data is seeded

    state.cart          = Store.getCart();
    state.savedForLater = Store.getSavedForLater();

    // Restore coupon from session
    const savedCoupon = sessionStorage.getItem('oh_active_coupon');
    if (savedCoupon) {
      try { restoreCoupon(JSON.parse(savedCoupon)); } catch(e) {}
    }

    renderAll();
    bindEvents();
    UI.updateNavCounts();
    UI.initScrollReveal();
  }

  /* ── Master Render ───────────────────────────────────────── */
  function renderAll() {
    if (state.cart.length === 0 && state.savedForLater.length === 0) {
      showEmptyState();
      return;
    }

    hideEmptyState();
    renderCartItems();
    renderSavedForLater();
    recalculate();
  }

  /* ── Empty State ─────────────────────────────────────────── */
  function showEmptyState() {
    const layout = $('cart-layout');
    const empty  = $('empty-cart-state');
    if (layout) layout.style.display = 'none';
    if (empty)  empty.classList.add('visible');
  }

  function hideEmptyState() {
    const layout = $('cart-layout');
    const empty  = $('empty-cart-state');
    if (layout) layout.style.display = 'grid';
    if (empty)  empty.classList.remove('visible');
  }

  /* ── Render Cart Items ───────────────────────────────────── */
  function renderCartItems() {
    const list      = $('cart-items-list');
    const countEl   = $('cart-item-count');
    const titleBadge = document.querySelector('.cart-item-count-badge');

    if (!list) return;

    const totalQty = Store.getCartCount();
    if (countEl)    countEl.textContent   = state.cart.length;
    if (titleBadge) titleBadge.textContent = totalQty;

    if (state.cart.length === 0) {
      list.innerHTML = `
        <div style="text-align:center;padding:2.5rem;color:var(--color-text-muted);font-size:.9rem;">
          <i class="fa-regular fa-bag-shopping" style="font-size:2rem;margin-bottom:.75rem;display:block;opacity:.3;"></i>
          Your cart is empty.
          <a href="shop.html" style="display:block;margin-top:.75rem;font-weight:700;color:var(--color-text-primary);">Browse Products →</a>
        </div>
      `;
      // Check if also no saved items
      if (state.savedForLater.length === 0) showEmptyState();
      return;
    }

    list.innerHTML = state.cart.map(item => renderCartItemHTML(item)).join('');
    bindItemEvents();
  }

  function renderCartItemHTML(item) {
    const root = window.OH_ROOT || '';
    const imgSrc = item.image ? root + item.image : '';
    const subtotal = item.price * item.quantity;
    const savings  = item.originalPrice ? (item.originalPrice - item.price) * item.quantity : 0;

    return `
      <div class="cart-item" id="cart-item-${item.id}" role="listitem">
        <!-- Image -->
        <a href="product.html?id=${item.productId}" class="cart-item-image-link">
          ${imgSrc
            ? `<img class="cart-item-image" src="${imgSrc}" alt="${UI.escapeHtml(item.name)}" loading="lazy" onerror="this.outerHTML='<div class=\\'cart-item-image-placeholder\\'><i class=\\'fa-solid fa-image\\'></i></div>'">`
            : `<div class="cart-item-image-placeholder"><i class="fa-solid fa-image"></i></div>`
          }
        </a>

        <!-- Info -->
        <div class="cart-item-info">
          <div class="cart-item-category">${UI.escapeHtml(item.category || '')}</div>
          <a class="cart-item-name" href="product.html?id=${item.productId}">${UI.escapeHtml(item.name)}</a>

          <div class="cart-item-meta">
            ${item.brand   ? `<span class="cart-item-meta-tag">${UI.escapeHtml(item.brand)}</span>` : ''}
            ${item.selectedSize  ? `<span class="cart-item-meta-tag">Size: ${UI.escapeHtml(item.selectedSize)}</span>` : ''}
            ${item.selectedColor ? `<span class="cart-item-meta-tag">${UI.escapeHtml(item.selectedColor)}</span>` : ''}
          </div>

          <div class="cart-item-unit-price">
            <strong>$${item.price.toFixed(2)}</strong> each
            ${item.originalPrice && item.originalPrice > item.price
              ? `<span style="margin-left:.5rem;text-decoration:line-through;font-size:.75rem;color:var(--color-text-muted);">$${item.originalPrice.toFixed(2)}</span>`
              : ''}
          </div>

          <!-- Actions row -->
          <div class="cart-item-actions">
            <!-- Quantity -->
            <div class="qty-control" role="group" aria-label="Quantity">
              <button class="qty-btn qty-decrease" data-id="${item.id}" data-qty="${item.quantity}" aria-label="Decrease quantity" ${item.quantity <= 1 ? 'disabled' : ''}>
                <i class="fa-solid fa-minus" style="font-size:.625rem;"></i>
              </button>
              <span class="qty-value" id="qty-val-${item.id}">${item.quantity}</span>
              <button class="qty-btn qty-increase" data-id="${item.id}" data-qty="${item.quantity}" aria-label="Increase quantity">
                <i class="fa-solid fa-plus" style="font-size:.625rem;"></i>
              </button>
            </div>

            <button class="cart-item-btn save-btn" data-id="${item.id}" aria-label="Save for later">
              <i class="fa-regular fa-bookmark"></i> Save
            </button>

            <button class="cart-item-btn remove-btn" data-id="${item.id}" aria-label="Remove from cart">
              <i class="fa-regular fa-trash-can"></i> Remove
            </button>
          </div>
        </div>

        <!-- Subtotal -->
        <div class="cart-item-subtotal">
          <span class="cart-item-price">$${subtotal.toFixed(2)}</span>
          ${item.originalPrice && item.originalPrice > item.price
            ? `<span class="cart-item-original-price">$${(item.originalPrice * item.quantity).toFixed(2)}</span>` : ''}
          ${savings > 0
            ? `<span class="cart-item-saving"><i class="fa-solid fa-tag" style="font-size:.5rem;"></i> Save $${savings.toFixed(2)}</span>` : ''}
        </div>
      </div>
    `;
  }

  /* ── Bind Item Events ────────────────────────────────────── */
  function bindItemEvents() {
    // Decrease qty
    document.querySelectorAll('.qty-decrease').forEach(btn => {
      btn.addEventListener('click', () => {
        const id  = btn.dataset.id;
        const qty = parseInt(btn.dataset.qty);
        if (qty > 1) updateQty(id, qty - 1);
        else removeItem(id);
      });
    });

    // Increase qty
    document.querySelectorAll('.qty-increase').forEach(btn => {
      btn.addEventListener('click', () => {
        const id  = btn.dataset.id;
        const qty = parseInt(btn.dataset.qty);
        updateQty(id, qty + 1);
      });
    });

    // Remove
    document.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', () => removeItem(btn.dataset.id));
    });

    // Save for later
    document.querySelectorAll('.save-btn').forEach(btn => {
      btn.addEventListener('click', () => saveItemForLater(btn.dataset.id));
    });
  }

  /* ── Update Quantity ─────────────────────────────────────── */
  function updateQty(itemId, newQty) {
    Store.updateCartQuantity(itemId, newQty);
    state.cart = Store.getCart();

    // Update button data-qty attributes
    document.querySelectorAll(`[data-id="${itemId}"].qty-decrease, [data-id="${itemId}"].qty-increase`).forEach(btn => {
      btn.dataset.qty = newQty;
    });

    // Update decrease disabled state
    const decBtn = document.querySelector(`[data-id="${itemId}"].qty-decrease`);
    if (decBtn) decBtn.disabled = newQty <= 1;

    // Animate qty value
    const qtyVal = $(`qty-val-${itemId}`);
    if (qtyVal) {
      qtyVal.textContent = newQty;
      qtyVal.classList.remove('bump');
      void qtyVal.offsetWidth; // reflow
      qtyVal.classList.add('bump');
    }

    // Update subtotal in item card
    const item = state.cart.find(i => i.id === itemId);
    if (item) {
      const card = $(`cart-item-${itemId}`);
      if (card) {
        const priceEl = card.querySelector('.cart-item-price');
        if (priceEl) priceEl.textContent = `$${(item.price * newQty).toFixed(2)}`;
        const origEl = card.querySelector('.cart-item-original-price');
        if (origEl && item.originalPrice) origEl.textContent = `$${(item.originalPrice * newQty).toFixed(2)}`;
        const savingEl = card.querySelector('.cart-item-saving');
        if (savingEl && item.originalPrice && item.originalPrice > item.price) {
          const savings = (item.originalPrice - item.price) * newQty;
          savingEl.innerHTML = `<i class="fa-solid fa-tag" style="font-size:.5rem;"></i> Save $${savings.toFixed(2)}`;
        }
      }
    }

    recalculate();
    UI.updateNavCounts();
  }

  /* ── Remove Item ─────────────────────────────────────────── */
  function removeItem(itemId, animate = true) {
    const card = $(`cart-item-${itemId}`);

    const doRemove = () => {
      Store.removeFromCart(itemId);
      state.cart = Store.getCart();
      renderCartItems();
      recalculate();
      UI.updateNavCounts();
      UI.toast('Item removed from cart', 'info');

      // If cart is now empty
      if (state.cart.length === 0 && state.savedForLater.length === 0) {
        showEmptyState();
      }
    };

    if (animate && card) {
      card.classList.add('removing');
      card.addEventListener('animationend', doRemove, { once: true });
    } else {
      doRemove();
    }
  }

  /* ── Save For Later ──────────────────────────────────────── */
  function saveItemForLater(itemId) {
    const item = state.cart.find(i => i.id === itemId);
    if (!item) return;

    Store.saveForLater(item);
    Store.removeFromCart(itemId);

    state.cart          = Store.getCart();
    state.savedForLater = Store.getSavedForLater();

    renderAll();
    UI.toast(`${item.name} saved for later`, 'info', 'Saved');
    UI.updateNavCounts();
  }

  /* ── Move Back To Cart ───────────────────────────────────── */
  function moveToCart(savedItemId) {
    const saved = state.savedForLater.find(i => i.id === savedItemId);
    if (!saved) return;

    const product = Store.getProductById(saved.productId);
    if (product) {
      Store.addToCart(product, 1, saved.selectedSize, saved.selectedColor);
    } else {
      // Fallback: add from saved data directly
      const cart = Store.getCart();
      const exists = cart.find(ci => ci.productId === saved.productId);
      if (exists) { Store.updateCartQuantity(exists.id, exists.quantity + 1); }
      else {
        const cartArr = Store.getCart();
        cartArr.push({ ...saved, id: Store.generateId('ci'), quantity: 1, addedAt: new Date().toISOString() });
        Store.set(Store.KEYS.CART, cartArr);
      }
    }

    Store.removeSavedForLater(savedItemId);

    state.cart          = Store.getCart();
    state.savedForLater = Store.getSavedForLater();

    renderAll();
    UI.toast(`${saved.name} moved to cart!`, 'success');
    UI.updateNavCounts();
  }

  /* ── Render Saved For Later ──────────────────────────────── */
  function renderSavedForLater() {
    const section = $('saved-for-later-section');
    if (!section) return;

    state.savedForLater = Store.getSavedForLater();

    if (state.savedForLater.length === 0) {
      section.style.display = 'none';
      return;
    }

    section.style.display = 'block';
    const countEl = section.querySelector('.saved-count');
    if (countEl) countEl.textContent = state.savedForLater.length;

    const grid = $('saved-for-later-grid');
    if (!grid) return;

    const root = window.OH_ROOT || '';

    grid.innerHTML = state.savedForLater.map(item => `
      <div class="saved-item-card" id="saved-item-${item.id}">
        ${item.image
          ? `<img class="saved-item-image" src="${root + item.image}" alt="${UI.escapeHtml(item.name)}" loading="lazy" onerror="this.outerHTML='<div class=\\'saved-item-image-placeholder\\'><i class=\\'fa-solid fa-image\\'></i></div>'">`
          : `<div class="saved-item-image-placeholder"><i class="fa-solid fa-image"></i></div>`
        }
        <div class="saved-item-body">
          <div class="saved-item-name" title="${UI.escapeHtml(item.name)}">${UI.escapeHtml(item.name)}</div>
          <div class="saved-item-price">$${item.price.toFixed(2)}</div>
          <div class="saved-item-actions">
            <button class="saved-item-btn move-btn" data-saved-id="${item.id}" aria-label="Move to cart">
              <i class="fa-solid fa-cart-plus"></i> Add to Cart
            </button>
            <button class="saved-item-btn delete-btn" data-saved-id="${item.id}" aria-label="Remove from saved">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </div>
      </div>
    `).join('');

    // Bind saved item events
    grid.querySelectorAll('.move-btn').forEach(btn => {
      btn.addEventListener('click', () => moveToCart(btn.dataset.savedId));
    });

    grid.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        Store.removeSavedForLater(btn.dataset.savedId);
        state.savedForLater = Store.getSavedForLater();
        renderSavedForLater();
        if (state.cart.length === 0 && state.savedForLater.length === 0) showEmptyState();
      });
    });
  }

  /* ── Coupon ──────────────────────────────────────────────── */
  function applyCoupon() {
    const input  = $('coupon-input');
    const status = $('coupon-status');
    if (!input || !status) return;

    const code = input.value.trim().toUpperCase();
    if (!code) {
      showCouponStatus('error', 'Please enter a coupon code');
      return;
    }

    const subtotal = Store.getCartSubtotal();
    const result   = Store.validateCoupon(code, subtotal);

    if (!result.valid) {
      showCouponStatus('error', result.error);
      state.coupon = null;
      state.couponDiscount = 0;
    } else {
      state.coupon = result.coupon;
      state.couponDiscount = result.discount;
      sessionStorage.setItem('oh_active_coupon', JSON.stringify({ coupon: result.coupon, discount: result.discount }));
      showCouponStatus('success', `✓ ${result.coupon.label} applied! You save $${result.discount.toFixed(2)}`);
      renderAppliedCouponBadge();
      input.disabled = true;
      const applyBtn = $('coupon-apply-btn');
      if (applyBtn) applyBtn.disabled = true;
      UI.toast(`Coupon "${code}" applied! You save $${result.discount.toFixed(2)}`, 'success', 'Coupon Applied!');
    }

    recalculate();
  }

  function restoreCoupon(saved) {
    if (!saved || !saved.coupon) return;
    state.coupon         = saved.coupon;
    state.couponDiscount = saved.discount;
  }

  function removeCoupon() {
    state.coupon = null;
    state.couponDiscount = 0;
    sessionStorage.removeItem('oh_active_coupon');

    const input    = $('coupon-input');
    const applyBtn = $('coupon-apply-btn');
    const status   = $('coupon-status');
    const badge    = $('applied-coupon-badge');

    if (input)    { input.value = ''; input.disabled = false; }
    if (applyBtn) applyBtn.disabled = false;
    if (status)   { status.textContent = ''; status.className = 'coupon-status'; }
    if (badge)    badge.remove();

    recalculate();
    UI.toast('Coupon removed', 'info');
  }

  function showCouponStatus(type, msg) {
    const status = $('coupon-status');
    if (!status) return;
    status.className = `coupon-status ${type}`;
    status.innerHTML = `<i class="fa-solid fa-${type === 'success' ? 'check-circle' : 'circle-xmark'}"></i> ${UI.escapeHtml(msg)}`;
  }

  function renderAppliedCouponBadge() {
    const couponCard = $('coupon-card');
    if (!couponCard || !state.coupon) return;
    const existing = $('applied-coupon-badge');
    if (existing) existing.remove();

    const badge = document.createElement('div');
    badge.className = 'coupon-applied-badge';
    badge.id = 'applied-coupon-badge';
    badge.innerHTML = `
      <i class="fa-solid fa-tag"></i>
      <span>${UI.escapeHtml(state.coupon.code)}</span>
      <span style="font-weight:400;opacity:.7;">• ${UI.escapeHtml(state.coupon.label)}</span>
      <button onclick="CartPage.removeCoupon()" aria-label="Remove coupon">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;
    couponCard.appendChild(badge);
  }

  /* ── Recalculate Totals ──────────────────────────────────── */
  function recalculate() {
    const subtotal = Store.getCartSubtotal();

    // Shipping: free if subtotal >= FREE_SHIPPING_THRESHOLD after discount
    const afterDiscount = Math.max(subtotal - state.couponDiscount, 0);
    let shipping = 0;
    if (state.coupon && state.coupon.type === 'shipping') {
      shipping = 0; // free shipping coupon
    } else {
      shipping = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
    }
    state.shippingCost = shipping;

    const tax   = afterDiscount * TAX_RATE;
    const total = afterDiscount + tax + shipping;

    // Render summary rows
    setText('summary-subtotal',  `$${subtotal.toFixed(2)}`);
    setText('summary-qty',       Store.getCartCount());
    setText('summary-tax',       `$${tax.toFixed(2)}`);

    // Discount row
    const discRow = $('summary-discount-row');
    const discVal = $('summary-discount');
    if (discRow) discRow.style.display = state.couponDiscount > 0 ? 'flex' : 'none';
    if (discVal) discVal.textContent = `-$${state.couponDiscount.toFixed(2)}`;

    // Shipping
    const shipEl = $('summary-shipping');
    if (shipEl) {
      if (shipping === 0) {
        shipEl.innerHTML = '<span class="summary-row-value free">Free</span>';
      } else {
        shipEl.textContent = `$${shipping.toFixed(2)}`;
      }
    }

    // Free shipping progress bar
    const freeShipEl = $('free-shipping-bar');
    const freeShipText = $('free-shipping-text');
    if (freeShipEl && freeShipText) {
      if (shipping === 0) {
        freeShipText.innerHTML = `<i class="fa-solid fa-circle-check" style="color:var(--color-success);"></i> You've unlocked free shipping!`;
        freeShipEl.style.display = 'none';
      } else {
        const needed = FREE_SHIPPING_THRESHOLD - subtotal;
        const pct    = Math.min((subtotal / FREE_SHIPPING_THRESHOLD) * 100, 100);
        freeShipText.textContent = `Add $${Math.max(needed, 0).toFixed(2)} more for free shipping`;
        freeShipEl.style.display = 'block';
        const fill = freeShipEl.querySelector('.free-ship-fill');
        if (fill) fill.style.width = `${pct}%`;
      }
    }

    // Grand total
    setText('summary-total', `$${total.toFixed(2)}`);

    // Checkout button enabled state
    const checkoutBtn = $('checkout-btn');
    if (checkoutBtn) checkoutBtn.disabled = state.cart.length === 0;

    // Restore coupon badge if coupon active
    if (state.coupon) {
      renderAppliedCouponBadge();
      const input    = $('coupon-input');
      const applyBtn = $('coupon-apply-btn');
      if (input) { input.value = state.coupon.code; input.disabled = true; }
      if (applyBtn) applyBtn.disabled = true;
    }
  }

  /* ── Checkout ────────────────────────────────────────────── */
  function proceedToCheckout() {
    if (state.cart.length === 0) {
      UI.toast('Your cart is empty', 'warning');
      return;
    }

    const btn = $('checkout-btn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<div class="spinner" style="width:18px;height:18px;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:spin .6s linear infinite;"></div> Processing...`;
    }

    setTimeout(() => {
      window.location.href = 'checkout.html';
    }, 600);
  }

  /* ── Clear Cart ──────────────────────────────────────────── */
  function clearCart() {
    UI.confirm('Remove all items from your cart?', () => {
      Store.clearCart();
      state.cart = [];
      state.coupon = null;
      state.couponDiscount = 0;
      sessionStorage.removeItem('oh_active_coupon');
      renderAll();
      UI.updateNavCounts();
      UI.toast('Cart cleared', 'info');
    }, { title: 'Clear Cart', confirmText: 'Clear All', danger: true });
  }

  /* ── Coupon Hint Click ───────────────────────────────────── */
  function fillCouponCode(code) {
    const input = $('coupon-input');
    if (input) { input.value = code; input.focus(); }
  }

  /* ── Bind Global Events ──────────────────────────────────── */
  function bindEvents() {
    // Clear cart
    const clearBtn = $('clear-cart-btn');
    if (clearBtn) clearBtn.addEventListener('click', clearCart);

    // Apply coupon
    const applyBtn = $('coupon-apply-btn');
    if (applyBtn) applyBtn.addEventListener('click', applyCoupon);

    // Coupon input enter key
    const couponInput = $('coupon-input');
    if (couponInput) {
      couponInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') applyCoupon();
      });
    }

    // Coupon hint codes
    document.querySelectorAll('.coupon-hint-code').forEach(el => {
      el.addEventListener('click', () => fillCouponCode(el.dataset.code));
    });

    // Checkout button
    const checkoutBtn = $('checkout-btn');
    if (checkoutBtn) checkoutBtn.addEventListener('click', proceedToCheckout);
  }

  /* ── Helper ──────────────────────────────────────────────── */
  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  /* ── Public API ──────────────────────────────────────────── */
  return { init, removeCoupon, fillCouponCode };
})();

/* Expose global for coupon badge button */
window.CartPage = CartPage;

/* ── Auto-init ──────────────────────────────────────────────── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', CartPage.init);
} else {
  CartPage.init();
}
