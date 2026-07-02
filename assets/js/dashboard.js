/* ============================================================
   ONLINE HUB — Advanced Dashboard JavaScript
   ============================================================ */

const Dashboard = (() => {
  let user = null;
  let currentSection = 'home';
  
  // DOM Elements
  const els = {
    navItems: document.querySelectorAll('.nav-item[data-target]'),
    sections: document.querySelectorAll('.dashboard-section'),
    logoutBtn: document.getElementById('logout-btn')
  };

  /* ── Init ────────────────────────────────────────────────── */
  function init() {
    user = Store.getUser();
    if (!user) {
      UI.toast('Please log in first', 'warning');
      window.location.href = 'login.html';
      return;
    }

    bindEvents();
    renderCommon();
    
    // Hash routing for tabs
    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById(`section-${hash}`)) {
      showSection(hash);
    } else {
      showSection('home');
    }
  }

  /* ── Events ──────────────────────────────────────────────── */
  function bindEvents() {
    els.navItems.forEach(item => {
      item.addEventListener('click', () => {
        showSection(item.dataset.target);
      });
    });

    if (els.logoutBtn) {
      els.logoutBtn.addEventListener('click', () => {
        Store.logout();
        window.location.href = 'login.html';
      });
    }

    // Forms
    const profileForm = document.getElementById('form-profile');
    if (profileForm) {
      profileForm.addEventListener('submit', handleProfileUpdate);
    }
    
    const passwordForm = document.getElementById('form-password');
    if (passwordForm) {
      passwordForm.addEventListener('submit', handlePasswordUpdate);
    }
  }

  /* ── Routing ─────────────────────────────────────────────── */
  function showSection(sectionId) {
    els.sections.forEach(sec => sec.classList.remove('active'));
    els.navItems.forEach(nav => nav.classList.remove('active'));
    
    const targetSec = document.getElementById(`section-${sectionId}`);
    const targetNav = document.querySelector(`.nav-item[data-target="${sectionId}"]`);
    
    if (targetSec) targetSec.classList.add('active');
    if (targetNav) targetNav.classList.add('active');
    
    currentSection = sectionId;
    window.location.hash = sectionId;

    // Trigger render for specific sections if needed
    switch (sectionId) {
      case 'home': renderHome(); break;
      case 'profile': renderProfile(); break;
      case 'orders': renderOrders(); break;
      case 'wishlist': renderWishlist(); break;
      case 'addresses': renderAddresses(); break;
      case 'notifications': renderNotifications(); break;
      case 'settings': renderSettings(); break;
    }
  }

  /* ── Common Renders ──────────────────────────────────────── */
  function renderCommon() {
    document.querySelectorAll('.user-name-display').forEach(el => el.textContent = user.name);
    document.querySelectorAll('.user-email-display').forEach(el => el.textContent = user.email);
    
    const initials = user.name.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase();
    document.querySelectorAll('.user-avatar-text').forEach(el => {
      if (user.avatar) {
        el.innerHTML = `<img src="${user.avatar}" alt="Avatar">`;
      } else {
        el.textContent = initials;
      }
    });

    // Update badges
    const wishlistCount = Store.getWishlistCount();
    const notifCount = 3; // Demo notifications count
    
    const wBadge = document.getElementById('nav-badge-wishlist');
    const nBadge = document.getElementById('nav-badge-notifications');
    
    if (wBadge) { wBadge.textContent = wishlistCount; wBadge.style.display = wishlistCount > 0 ? 'inline-block' : 'none'; }
    if (nBadge) { nBadge.textContent = notifCount; nBadge.style.display = notifCount > 0 ? 'inline-block' : 'none'; }
  }

  /* ── Section Renders ─────────────────────────────────────── */
  
  // Home
  function renderHome() {
    const ordersCount = user.orders ? user.orders.length : 0;
    const wishlistCount = Store.getWishlistCount();
    
    const elOrders = document.getElementById('stat-orders');
    const elWishlist = document.getElementById('stat-wishlist');
    
    if(elOrders) elOrders.textContent = ordersCount;
    if(elWishlist) elWishlist.textContent = wishlistCount;
    
    // Recent activity mockup
    const activityContainer = document.getElementById('recent-activity-container');
    if (activityContainer) {
      if (ordersCount === 0) {
        activityContainer.innerHTML = '<p class="text-muted">No recent activity.</p>';
      } else {
        const latestOrder = user.orders[user.orders.length - 1];
        activityContainer.innerHTML = `
          <div class="notification-item" style="padding:0; border:none;">
            <div class="notif-icon order"><i class="fa-solid fa-box"></i></div>
            <div class="notif-content">
              <div class="notif-title">Order Placed: #${latestOrder.id}</div>
              <div class="notif-desc">Your order is currently ${latestOrder.status}.</div>
              <div class="notif-time">${new Date(latestOrder.date).toLocaleDateString()}</div>
            </div>
          </div>
        `;
      }
    }
  }

  // Profile
  function renderProfile() {
    const nameInput = document.getElementById('profile-name');
    const emailInput = document.getElementById('profile-email');
    const phoneInput = document.getElementById('profile-phone');
    
    if (nameInput) nameInput.value = user.name || '';
    if (emailInput) emailInput.value = user.email || '';
    if (phoneInput) phoneInput.value = user.phone || '';
  }

  function handleProfileUpdate(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    
    const name = document.getElementById('profile-name').value;
    const phone = document.getElementById('profile-phone').value;
    
    setTimeout(() => {
      Store.updateUserProfile({ name, phone });
      user = Store.getUser(); // refresh
      renderCommon();
      UI.toast('Profile updated successfully', 'success');
      btn.disabled = false;
      btn.textContent = 'Save Changes';
    }, 800);
  }

  function handlePasswordUpdate(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const curr = document.getElementById('pass-current').value;
    const newPass = document.getElementById('pass-new').value;
    
    if (curr !== user.password) {
      UI.toast('Current password is incorrect', 'error');
      return;
    }
    
    btn.disabled = true;
    btn.textContent = 'Updating...';
    
    setTimeout(() => {
      Store.updateUserProfile({ password: newPass });
      user = Store.getUser();
      e.target.reset();
      UI.toast('Password updated successfully', 'success');
      btn.disabled = false;
      btn.textContent = 'Update Password';
    }, 800);
  }

  // Orders
  function renderOrders() {
    const container = document.getElementById('orders-list');
    if (!container) return;

    const orders = user.orders || [];
    if (orders.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding: 3rem 1rem;">
          <i class="fa-solid fa-box-open" style="font-size:3rem; color:var(--color-border); margin-bottom:1rem;"></i>
          <h3 style="font-size:1.125rem; font-weight:700; margin-bottom:0.5rem;">No orders yet</h3>
          <p style="color:var(--color-text-muted); font-size:0.875rem;">When you place an order, it will appear here.</p>
          <a href="shop.html" class="btn btn-primary" style="margin-top:1rem; display:inline-block;">Start Shopping</a>
        </div>
      `;
      return;
    }

    container.innerHTML = orders.reverse().map(order => {
      // Mock tracking progress
      const steps = ['Pending', 'Confirmed', 'Shipped', 'Delivered'];
      let currentStepIndex = steps.indexOf(order.status);
      if (currentStepIndex === -1) currentStepIndex = 0; // fallback
      
      const timelineHTML = steps.map((step, idx) => `
        <div class="timeline-step ${idx <= currentStepIndex ? 'completed' : ''}">
          <div class="step-icon"><i class="fa-solid fa-check"></i></div>
          <div class="step-label">${step}</div>
        </div>
      `).join('');

      return `
        <div class="order-card">
          <div class="order-header">
            <div class="order-meta">
              <span class="order-id">Order #${order.id}</span>
              <span class="order-date">Placed on ${new Date(order.date).toLocaleDateString()}</span>
              <span class="order-total-lbl">Total: $${order.total.toFixed(2)}</span>
            </div>
            <div class="order-status-badge ${order.status.toLowerCase()}">${order.status}</div>
          </div>
          
          <div class="order-timeline">
            <div class="timeline-line"></div>
            <div class="timeline-progress" style="width: ${currentStepIndex * 33.33}%"></div>
            ${timelineHTML}
          </div>
          
          <div class="order-items-preview">
            ${order.items.map(item => `
              <img src="${window.OH_ROOT || '../'}${item.image}" class="order-item-img" title="${item.name} x${item.quantity}" onerror="this.src='../assets/images/cat_electronics.png'">
            `).join('')}
          </div>
          
          <div class="order-actions">
            <button class="btn btn-secondary btn-sm" onclick="UI.toast('Downloading Invoice...', 'info')">Invoice</button>
            <button class="btn btn-primary btn-sm" onclick="Dashboard.reorder('${order.id}')">Reorder</button>
          </div>
        </div>
      `;
    }).join('');
  }
  
  function reorder(orderId) {
    const orders = user.orders || [];
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    
    order.items.forEach(item => {
      const product = Store.getProductById(item.productId);
      if (product) Store.addToCart(product, item.quantity, item.selectedSize, item.selectedColor);
    });
    
    UI.toast('Items added to cart', 'success');
    UI.updateNavCounts();
  }

  // Wishlist
  function renderWishlist() {
    const container = document.getElementById('wishlist-grid');
    if (!container) return;
    
    const wishlistItems = Store.getWishlist();
    if (wishlistItems.length === 0) {
      container.parentElement.innerHTML = `
        <div class="section-header">
          <h1 class="section-title">My Wishlist</h1>
        </div>
        <div style="text-align:center; padding: 3rem 1rem;">
          <i class="fa-regular fa-heart" style="font-size:3rem; color:var(--color-border); margin-bottom:1rem;"></i>
          <h3 style="font-size:1.125rem; font-weight:700; margin-bottom:0.5rem;">Your wishlist is empty</h3>
          <p style="color:var(--color-text-muted); font-size:0.875rem;">Save items you love here.</p>
        </div>
      `;
      return;
    }
    
    // Quick render of product cards (using inline HTML for dashboard)
    container.innerHTML = wishlistItems.map(item => `
      <div class="dash-card" style="padding:1rem; display:flex; gap:1rem; align-items:center;">
        <img src="${window.OH_ROOT || '../'}${item.images[0]}" style="width:80px; height:80px; border-radius:8px; object-fit:cover; background:var(--color-bg-secondary);">
        <div style="flex:1;">
          <div style="font-weight:600; font-size:0.9375rem;">${item.name}</div>
          <div style="font-weight:700; color:var(--color-accent); margin-top:0.25rem;">$${item.price.toFixed(2)}</div>
        </div>
        <div style="display:flex; flex-direction:column; gap:0.5rem;">
          <button class="btn btn-primary btn-sm" onclick="Dashboard.moveToCart('${item.id}')">Add to Cart</button>
          <button class="btn btn-secondary btn-sm" onclick="Dashboard.removeWishlist('${item.id}')">Remove</button>
        </div>
      </div>
    `).join('');
  }

  function moveToCart(productId) {
    const product = Store.getProductById(productId);
    if (product) {
      Store.addToCart(product, 1);
      Store.removeFromWishlist(productId);
      UI.toast('Moved to cart', 'success');
      UI.updateNavCounts();
      renderWishlist();
      renderCommon();
    }
  }

  function removeWishlist(productId) {
    Store.removeFromWishlist(productId);
    UI.toast('Removed from wishlist', 'info');
    renderWishlist();
    renderCommon();
  }

  // Addresses
  function renderAddresses() {
    const container = document.getElementById('address-list');
    if (!container) return;
    
    // Mock addresses for demo since store.js user model doesn't have an addresses array by default
    const addresses = user.addresses || [
      { id: 'a1', name: user.name, phone: user.phone || '123-456-7890', street: '123 Apple Park Way', city: 'Cupertino', state: 'CA', zip: '95014', isDefault: true },
      { id: 'a2', name: user.name, phone: user.phone || '123-456-7890', street: 'One Microsoft Way', city: 'Redmond', state: 'WA', zip: '98052', isDefault: false }
    ];

    container.innerHTML = addresses.map(addr => `
      <div class="address-card ${addr.isDefault ? 'default' : ''}">
        ${addr.isDefault ? '<div class="address-badge">Default</div>' : ''}
        <div class="address-name">${addr.name}</div>
        <div class="address-text">${addr.street}<br>${addr.city}, ${addr.state} ${addr.zip}</div>
        <div class="address-phone"><i class="fa-solid fa-phone" style="margin-right:0.375rem; font-size:0.75rem;"></i> ${addr.phone}</div>
        <div class="address-actions">
          <button>Edit</button>
          <button>Delete</button>
        </div>
      </div>
    `).join('');
  }

  // Notifications
  function renderNotifications() {
    const container = document.getElementById('notif-list');
    if (!container) return;
    
    // Demo notifications
    const notifs = [
      { type: 'order', title: 'Order Shipped', desc: 'Your order #ORD-1234 has been shipped and is on its way.', time: '2 hours ago' },
      { type: 'offer', title: 'Flash Sale! 30% Off', desc: 'Get 30% off on all electronics this weekend. Use code TECH30.', time: '1 day ago' },
      { type: 'order', title: 'Order Delivered', desc: 'Your order #ORD-0987 has been delivered. Enjoy!', time: '3 days ago' }
    ];
    
    container.innerHTML = notifs.map(n => `
      <div class="notification-item">
        <div class="notif-icon ${n.type}"><i class="fa-solid ${n.type === 'order' ? 'fa-box' : 'fa-tag'}"></i></div>
        <div class="notif-content">
          <div class="notif-title">${n.title}</div>
          <div class="notif-desc">${n.desc}</div>
          <div class="notif-time">${n.time}</div>
        </div>
      </div>
    `).join('');
  }

  // Settings
  function renderSettings() {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      const isDark = document.body.getAttribute('data-theme') === 'dark';
      themeToggle.checked = isDark;
      
      themeToggle.onchange = (e) => {
        if (e.target.checked) {
          document.body.setAttribute('data-theme', 'dark');
          localStorage.setItem('oh_theme', 'dark');
        } else {
          document.body.removeAttribute('data-theme');
          localStorage.setItem('oh_theme', 'light');
        }
      };
    }
  }

  return { init, reorder, moveToCart, removeWishlist };
})();

// Expose globally for inline onclick handlers
window.Dashboard = Dashboard;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', Dashboard.init);
} else {
  Dashboard.init();
}
