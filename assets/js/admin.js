/* ============================================================
   ONLINE HUB — Admin Dashboard JS (admin.js)
   ============================================================ */

const Admin = (() => {

  let user = null;
  let allProducts = [];
  let allOrders = []; 
  let allUsers = [];
  let allCoupons = [];
  let allReviews = [];
  
  const els = {
    navItems: document.querySelectorAll('.admin-nav-item[data-target]'),
    sections: document.querySelectorAll('.admin-section'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    sidebar: document.getElementById('admin-sidebar'),
    sidebarOverlay: document.getElementById('sidebar-overlay'),
  };

  /* ── Init ────────────────────────────────────────────────── */
  function init() {
    if (typeof SeedData !== 'undefined') SeedData.seed();
    
    user = Store.getUser();
    if (!user || user.role !== 'admin') {
      if (!user) {
        user = { name: 'Admin Demo', email: 'admin@demo.com', role: 'admin' };
        Store.set(Store.KEYS.USER, user);
      } else {
        user.role = 'admin';
        Store.set(Store.KEYS.USER, user);
      }
    }
    
    document.getElementById('header-admin-name').textContent = user.name;
    
    // Seed mock coupons and reviews if empty
    allCoupons = Store.get('oh_coupons') || [
      { id: 'c1', code: 'WELCOME10', discount: 10, expiry: '2027-12-31', status: 'Active' },
      { id: 'c2', code: 'TECH30', discount: 30, expiry: '2026-11-30', status: 'Active' }
    ];
    Store.set('oh_coupons', allCoupons);

    allReviews = Store.get('oh_reviews') || [
      { id: 'r1', product: 'ProBook Ultra 16 Laptop', customer: 'Alice Smith', rating: 5, comment: 'Amazing laptop!', status: 'Pending' },
      { id: 'r2', product: 'Quantum X Pro Headphones', customer: 'Bob Jones', rating: 4, comment: 'Good sound quality.', status: 'Approved' }
    ];
    Store.set('oh_reviews', allReviews);

    fetchData();
    bindEvents();
    
    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById(`section-${hash}`)) {
      showSection(hash);
    } else {
      showSection('overview');
    }
  }

  function fetchData() {
    allProducts = Store.getProducts();
    allUsers = Store.get(Store.KEYS.USERS) || [];
    
    allOrders = [];
    allUsers.forEach(u => {
      if (u.orders) {
        u.orders.forEach(o => {
          allOrders.push({ ...o, customerName: u.name, customerEmail: u.email, userId: u.id });
        });
      }
    });
    allOrders.sort((a,b) => new Date(b.date) - new Date(a.date));
    allCoupons = Store.get('oh_coupons') || [];
    allReviews = Store.get('oh_reviews') || [];
  }

  /* ── Events & Routing ────────────────────────────────────── */
  function bindEvents() {
    els.navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        if(item.getAttribute('href').startsWith('#')) {
          e.preventDefault();
          showSection(item.dataset.target);
          if (window.innerWidth <= 1024) toggleSidebar(false);
        }
      });
    });

    if (els.sidebarToggle) els.sidebarToggle.addEventListener('click', () => toggleSidebar(true));
    if (els.sidebarOverlay) els.sidebarOverlay.addEventListener('click', () => toggleSidebar(false));
    
    // Filters
    document.getElementById('product-search')?.addEventListener('input', renderProductsTable);
    document.getElementById('product-category-filter')?.addEventListener('change', renderProductsTable);
    document.getElementById('order-search')?.addEventListener('input', renderOrdersTable);
    document.getElementById('order-status-filter')?.addEventListener('change', renderOrdersTable);
    document.getElementById('customer-search')?.addEventListener('input', renderCustomersTable);
  }

  function toggleSidebar(show) {
    if (show) {
      els.sidebar.classList.add('open');
      els.sidebarOverlay.classList.add('active');
    } else {
      els.sidebar.classList.remove('open');
      els.sidebarOverlay.classList.remove('active');
    }
  }

  function showSection(sectionId) {
    els.sections.forEach(sec => sec.classList.remove('active'));
    els.navItems.forEach(nav => nav.classList.remove('active'));
    
    const targetSec = document.getElementById(`section-${sectionId}`);
    const targetNav = document.querySelector(`.admin-nav-item[data-target="${sectionId}"]`);
    
    if (targetSec) targetSec.classList.add('active');
    if (targetNav) targetNav.classList.add('active');
    
    window.location.hash = sectionId;

    if (sectionId === 'overview') renderOverview();
    if (sectionId === 'products') { populateCategoryFilter(); renderProductsTable(); }
    if (sectionId === 'orders') renderOrdersTable();
    if (sectionId === 'customers') renderCustomersTable();
    if (sectionId === 'inventory') renderInventoryTable();
    if (sectionId === 'coupons') renderCouponsTable();
    if (sectionId === 'reviews') renderReviewsTable();
    if (sectionId === 'analytics') renderAnalytics();
  }

  function showModal(id) { document.getElementById(id)?.classList.add('active'); }
  function closeModal(id) { document.getElementById(id)?.classList.remove('active'); }
  function getStatusClass(status) {
    const s = status.toLowerCase();
    if (s === 'delivered' || s === 'approved' || s === 'active') return 'status-success';
    if (s === 'cancelled' || s === 'refunded' || s === 'rejected' || s === 'blocked') return 'status-danger';
    if (s === 'shipped' || s === 'out for delivery' || s === 'low stock') return 'status-warning';
    if (s === 'confirmed' || s === 'packed' || s === 'pending') return 'status-info';
    return 'status-neutral';
  }

  /* ── Overview ────────────────────────────────────────────── */
  function renderOverview() {
    fetchData();
    const totalRev = allOrders.reduce((sum, o) => sum + o.total, 0);
    
    document.getElementById('overview-revenue').textContent = `$${totalRev.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}`;
    document.getElementById('overview-orders').textContent = allOrders.length;
    document.getElementById('overview-customers').textContent = allUsers.length;
    document.getElementById('overview-products').textContent = allProducts.length;

    const rOrdersTbody = document.getElementById('overview-recent-orders');
    if (rOrdersTbody) {
      rOrdersTbody.innerHTML = allOrders.slice(0, 5).map(o => `
        <tr>
          <td><span style="font-family:monospace;">#${o.id.substring(0,8)}</span></td>
          <td>${o.customerName}</td>
          <td><span class="status-badge ${getStatusClass(o.status)}">${o.status}</span></td>
          <td style="font-weight:700;">$${o.total.toFixed(2)}</td>
        </tr>
      `).join('');
    }

    const lowStockTbody = document.getElementById('overview-low-stock');
    if (lowStockTbody) {
      const lowStock = allProducts.filter(p => p.stock < 10).sort((a,b) => a.stock - b.stock).slice(0,5);
      lowStockTbody.innerHTML = lowStock.map(p => `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <img src="${window.OH_ROOT || '../'}${p.images[0]}" style="width:32px; height:32px; border-radius:4px; object-fit:cover; background:#eee;">
              <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:150px;">${p.name}</span>
            </div>
          </td>
          <td style="font-weight:700; color:${p.stock===0?'var(--admin-danger)':'var(--admin-warning)'}">${p.stock}</td>
          <td><span class="status-badge ${p.stock===0?'status-danger':'status-warning'}">${p.stock===0?'Out of Stock':'Low Stock'}</span></td>
        </tr>
      `).join('');
    }
  }

  /* ── Products ────────────────────────────────────────────── */
  function populateCategoryFilter() {
    const cats = [...new Set(allProducts.map(p => p.categoryName))];
    const select = document.getElementById('product-category-filter');
    if (select && select.options.length <= 1) {
      cats.forEach(c => select.innerHTML += `<option value="${c}">${c}</option>`);
    }
  }

  function renderProductsTable() {
    fetchData();
    const tbody = document.getElementById('products-tbody');
    if (!tbody) return;

    const searchTerm = (document.getElementById('product-search')?.value || '').toLowerCase();
    const filterCat = document.getElementById('product-category-filter')?.value || 'all';

    const filtered = allProducts.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(searchTerm);
      const matchCat = filterCat === 'all' || p.categoryName === filterCat;
      return matchSearch && matchCat;
    });

    tbody.innerHTML = filtered.map(p => `
      <tr>
        <td><input type="checkbox" value="${p.id}"></td>
        <td>
          <div style="display:flex; align-items:center; gap:0.75rem;">
            <img src="${window.OH_ROOT || '../'}${p.images[0]}" style="width:40px; height:40px; border-radius:6px; object-fit:cover; background:#eee;">
            <div style="display:flex; flex-direction:column;">
              <span style="font-weight:600; color:var(--admin-text-main);">${p.name}</span>
              <span style="font-size:0.75rem; color:var(--admin-text-muted);">ID: ${p.id}</span>
            </div>
          </div>
        </td>
        <td>${p.categoryName}</td>
        <td style="font-weight:700;">$${p.price.toFixed(2)}</td>
        <td>${p.stock}</td>
        <td><span class="status-badge ${p.stock > 10 ? 'status-success' : (p.stock > 0 ? 'status-warning' : 'status-danger')}">${p.stock > 0 ? 'Active' : 'Out of Stock'}</span></td>
        <td>
          <div class="action-btns">
            <button class="btn-icon edit" onclick="Admin.editProduct('${p.id}')"><i class="fa-solid fa-pen"></i></button>
            <button class="btn-icon delete" onclick="Admin.deleteProduct('${p.id}')"><i class="fa-regular fa-trash-can"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function saveProduct() {
    const id = document.getElementById('product-id').value;
    const name = document.getElementById('product-name').value;
    const price = parseFloat(document.getElementById('product-price').value);
    const cat = document.getElementById('product-category').value;
    const stock = parseInt(document.getElementById('product-stock').value);
    const img = document.getElementById('product-image').value;
    
    if (!name || isNaN(price) || isNaN(stock)) return UI.toast('Please fill all required fields', 'error');
    
    const productData = { name, price, stock, category: cat, categoryName: document.getElementById('product-category').options[document.getElementById('product-category').selectedIndex].text, images: [img, img] };

    if (id) {
      const idx = allProducts.findIndex(x => x.id === id);
      if(idx > -1) { allProducts[idx] = { ...allProducts[idx], ...productData }; Store.set(Store.KEYS.PRODUCTS, allProducts); UI.toast('Product updated', 'success'); }
    } else {
      productData.id = Store.generateId('p');
      productData.rating = 0; productData.reviewCount = 0;
      allProducts.unshift(productData); Store.set(Store.KEYS.PRODUCTS, allProducts); UI.toast('Product added', 'success');
    }
    closeModal('product-modal'); renderProductsTable();
  }

  function editProduct(id) {
    const p = allProducts.find(x => x.id === id);
    if (!p) return;
    document.getElementById('product-id').value = p.id;
    document.getElementById('product-name').value = p.name;
    document.getElementById('product-price').value = p.price;
    document.getElementById('product-stock').value = p.stock;
    document.getElementById('product-image').value = p.images[0];
    showModal('product-modal');
  }

  function deleteProduct(id) {
    UI.confirm('Delete this product?', () => {
      allProducts = allProducts.filter(p => p.id !== id);
      Store.set(Store.KEYS.PRODUCTS, allProducts);
      UI.toast('Product deleted', 'info'); renderProductsTable();
    }, { danger: true });
  }

  /* ── Orders ──────────────────────────────────────────────── */
  function renderOrdersTable() {
    fetchData();
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;

    const searchTerm = (document.getElementById('order-search')?.value || '').toLowerCase();
    const filterStatus = document.getElementById('order-status-filter')?.value || 'all';

    const filtered = allOrders.filter(o => {
      const matchSearch = o.id.toLowerCase().includes(searchTerm) || o.customerName.toLowerCase().includes(searchTerm);
      const matchStatus = filterStatus === 'all' || o.status === filterStatus;
      return matchSearch && matchStatus;
    });

    tbody.innerHTML = filtered.map(o => `
      <tr>
        <td style="font-family:monospace; font-weight:600;">#${o.id.substring(0,8)}</td>
        <td>${new Date(o.date).toLocaleDateString()}</td>
        <td>
          <div style="display:flex; flex-direction:column;">
            <span style="font-weight:600;">${o.customerName}</span>
            <span style="font-size:0.75rem; color:var(--admin-text-muted);">${o.customerEmail}</span>
          </div>
        </td>
        <td style="font-weight:700;">$${o.total.toFixed(2)}</td>
        <td><span class="status-badge ${getStatusClass(o.status)}">${o.status}</span></td>
        <td>
          <div class="action-btns">
            <button class="btn-icon edit" onclick="Admin.editOrderStatus('${o.id}')"><i class="fa-solid fa-pen"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function editOrderStatus(orderId) {
    const order = allOrders.find(o => o.id === orderId);
    if(!order) return;
    document.getElementById('edit-order-id').value = order.id;
    document.getElementById('edit-order-status').value = order.status;
    showModal('order-modal');
  }

  function saveOrderStatus() {
    const orderId = document.getElementById('edit-order-id').value;
    const newStatus = document.getElementById('edit-order-status').value;
    const users = Store.get(Store.KEYS.USERS) || [];
    let updated = false;
    
    users.forEach(u => {
      if (u.orders) {
        const oIdx = u.orders.findIndex(o => o.id === orderId);
        if (oIdx > -1) { u.orders[oIdx].status = newStatus; updated = true; }
      }
    });
    
    if (updated) {
      Store.set(Store.KEYS.USERS, users); UI.toast(`Order updated`, 'success');
      closeModal('order-modal'); renderOrdersTable();
    }
  }

  /* ── Customers ───────────────────────────────────────────── */
  function renderCustomersTable() {
    fetchData();
    const tbody = document.getElementById('customers-tbody');
    if (!tbody) return;
    const search = (document.getElementById('customer-search')?.value || '').toLowerCase();
    
    const filtered = allUsers.filter(u => u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search));
    
    tbody.innerHTML = filtered.map(u => {
      const orderCount = u.orders ? u.orders.length : 0;
      const totalSpent = u.orders ? u.orders.reduce((sum, o) => sum + o.total, 0) : 0;
      const status = u.role === 'blocked' ? 'Blocked' : 'Active';
      return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:0.75rem;">
              <div class="admin-avatar">${u.name[0].toUpperCase()}</div>
              <div style="display:flex; flex-direction:column;">
                <span style="font-weight:600;">${u.name}</span>
                <span style="font-size:0.75rem; color:var(--admin-text-muted);">${u.email}</span>
              </div>
            </div>
          </td>
          <td>${orderCount}</td>
          <td style="font-weight:700;">$${totalSpent.toFixed(2)}</td>
          <td><span class="status-badge ${getStatusClass(status)}">${status}</span></td>
          <td>
            <div class="action-btns">
              <button class="btn-icon ${u.role==='blocked'?'edit':'delete'}" onclick="Admin.toggleCustomerBlock('${u.id}', '${u.role}')"><i class="fa-solid ${u.role==='blocked'?'fa-unlock':'fa-ban'}"></i></button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function toggleCustomerBlock(id, role) {
    const users = Store.get(Store.KEYS.USERS) || [];
    const idx = users.findIndex(u => u.id === id);
    if(idx > -1) {
      users[idx].role = role === 'blocked' ? 'user' : 'blocked';
      Store.set(Store.KEYS.USERS, users);
      UI.toast(users[idx].role === 'blocked' ? 'Customer blocked' : 'Customer unblocked', 'info');
      renderCustomersTable();
    }
  }

  /* ── Inventory ───────────────────────────────────────────── */
  function renderInventoryTable() {
    fetchData();
    const tbody = document.getElementById('inventory-tbody');
    if (!tbody) return;
    
    // Sort by stock ascending
    const sorted = [...allProducts].sort((a,b) => a.stock - b.stock);
    
    tbody.innerHTML = sorted.map(p => `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:0.75rem;">
            <img src="${window.OH_ROOT || '../'}${p.images[0]}" style="width:40px; height:40px; border-radius:6px; object-fit:cover; background:#eee;">
            <span style="font-weight:600;">${p.name}</span>
          </div>
        </td>
        <td>${p.categoryName}</td>
        <td style="font-weight:700; color:${p.stock===0?'var(--admin-danger)':(p.stock<10?'var(--admin-warning)':'var(--admin-text-main)')}">${p.stock}</td>
        <td><span class="status-badge ${p.stock > 10 ? 'status-success' : (p.stock > 0 ? 'status-warning' : 'status-danger')}">${p.stock > 10 ? 'In Stock' : (p.stock > 0 ? 'Low Stock' : 'Out of Stock')}</span></td>
        <td>
          <button class="btn btn-secondary btn-sm" onclick="Admin.editProduct('${p.id}')">Update Stock</button>
        </td>
      </tr>
    `).join('');
  }

  /* ── Coupons ─────────────────────────────────────────────── */
  function renderCouponsTable() {
    fetchData();
    const tbody = document.getElementById('coupons-tbody');
    if (!tbody) return;
    tbody.innerHTML = allCoupons.map(c => `
      <tr>
        <td style="font-weight:700; font-family:monospace; font-size:1.125rem;">${c.code}</td>
        <td style="font-weight:700;">${c.discount}%</td>
        <td>${c.expiry}</td>
        <td><span class="status-badge ${getStatusClass(c.status)}">${c.status}</span></td>
        <td>
          <button class="btn-icon delete" onclick="Admin.deleteCoupon('${c.id}')"><i class="fa-regular fa-trash-can"></i></button>
        </td>
      </tr>
    `).join('');
  }
  
  function saveCoupon() {
    const code = document.getElementById('coupon-code').value.toUpperCase();
    const discount = parseInt(document.getElementById('coupon-discount').value);
    const expiry = document.getElementById('coupon-expiry').value;
    if(!code || isNaN(discount)) return UI.toast('Fill all fields', 'error');
    
    allCoupons.push({ id: Store.generateId('c'), code, discount, expiry, status: 'Active' });
    Store.set('oh_coupons', allCoupons);
    UI.toast('Coupon added', 'success');
    closeModal('coupon-modal');
    renderCouponsTable();
  }
  
  function deleteCoupon(id) {
    allCoupons = allCoupons.filter(c => c.id !== id);
    Store.set('oh_coupons', allCoupons);
    UI.toast('Coupon deleted', 'info');
    renderCouponsTable();
  }

  /* ── Reviews ─────────────────────────────────────────────── */
  function renderReviewsTable() {
    fetchData();
    const tbody = document.getElementById('reviews-tbody');
    if (!tbody) return;
    tbody.innerHTML = allReviews.map(r => `
      <tr>
        <td>${r.product}</td>
        <td>${r.customer}</td>
        <td style="color:var(--color-warning); font-size:0.75rem;">
          ${Array(5).fill(0).map((_,i) => `<i class="fa-${i<r.rating?'solid':'regular'} fa-star"></i>`).join('')}
        </td>
        <td style="font-size:0.875rem;">"${r.comment}"</td>
        <td><span class="status-badge ${getStatusClass(r.status)}">${r.status}</span></td>
        <td>
          <div class="action-btns">
            ${r.status === 'Pending' ? `
              <button class="btn-icon edit" onclick="Admin.updateReview('${r.id}', 'Approved')" style="color:var(--admin-success);"><i class="fa-solid fa-check"></i></button>
              <button class="btn-icon delete" onclick="Admin.updateReview('${r.id}', 'Rejected')"><i class="fa-solid fa-xmark"></i></button>
            ` : `
              <button class="btn-icon delete" onclick="Admin.deleteReview('${r.id}')"><i class="fa-regular fa-trash-can"></i></button>
            `}
          </div>
        </td>
      </tr>
    `).join('');
  }

  function updateReview(id, status) {
    const idx = allReviews.findIndex(r => r.id === id);
    if(idx > -1) {
      allReviews[idx].status = status;
      Store.set('oh_reviews', allReviews);
      UI.toast(`Review ${status}`, 'success');
      renderReviewsTable();
    }
  }

  function deleteReview(id) {
    allReviews = allReviews.filter(r => r.id !== id);
    Store.set('oh_reviews', allReviews);
    UI.toast('Review deleted', 'info');
    renderReviewsTable();
  }

  /* ── Analytics (CSS Bars Mockup) ───────────────────────── */
  function renderAnalytics() {
    // Just ensuring section is visible, CSS handles the mockup bars in HTML
  }

  return { 
    init, showSection, showModal, closeModal,
    saveProduct, editProduct, deleteProduct,
    editOrderStatus, saveOrderStatus,
    toggleCustomerBlock,
    saveCoupon, deleteCoupon,
    updateReview, deleteReview
  };

})();

window.Admin = Admin;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', Admin.init);
} else {
  Admin.init();
}
