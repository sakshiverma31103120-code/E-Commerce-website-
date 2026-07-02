/* ============================================================
   ONLINE HUB — LocalStorage Manager (store.js)
   Global state management using localStorage.
   All keys prefixed with 'oh_' to avoid conflicts.
   ============================================================ */

const Store = (() => {

  /* ── Storage Keys ────────────────────────────────────────── */
  const KEYS = {
    CART:            'oh_cart',
    WISHLIST:        'oh_wishlist',
    USER:            'oh_user',
    USERS:           'oh_users',
    ORDERS:          'oh_orders',
    PRODUCTS:        'oh_products',
    RECENTLY_VIEWED: 'oh_recently_viewed',
    ADDRESSES:       'oh_addresses',
    NOTIFICATIONS:   'oh_notifications',
    SEARCH_HISTORY:  'oh_search_history',
    SAVED_FOR_LATER: 'oh_saved_later',
    COMPARE:         'oh_compare',
    COUPONS:         'oh_coupons',
    SETTINGS:        'oh_settings',
    SEEDED:          'oh_seeded',
  };

  /* ── Core LocalStorage Operations ───────────────────────── */
  function get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.error('[Store] Error reading:', key, e);
      return null;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('[Store] Error writing:', key, e);
      return false;
    }
  }

  function remove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* noop */ }
  }

  function clear() {
    Object.values(KEYS).forEach(k => remove(k));
  }

  /* ── Utility ─────────────────────────────────────────────── */
  function generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  function generateOrderId() {
    const num = Math.floor(100000 + Math.random() * 900000);
    return `OH${num}`;
  }

  /* ── Cart Operations ─────────────────────────────────────── */
  function getCart() {
    return get(KEYS.CART) || [];
  }

  function addToCart(product, quantity = 1, selectedSize = null, selectedColor = null) {
    const cart = getCart();
    // Check for existing item with same product, size & color
    const existingIdx = cart.findIndex(item =>
      item.productId === product.id &&
      item.selectedSize === selectedSize &&
      item.selectedColor === selectedColor
    );

    if (existingIdx > -1) {
      cart[existingIdx].quantity += quantity;
    } else {
      cart.push({
        id:            generateId('ci'),
        productId:     product.id,
        name:          product.name,
        price:         product.price,
        originalPrice: product.originalPrice,
        image:         (product.images && product.images[0]) || '',
        category:      product.categoryName || product.category,
        brand:         product.brand,
        selectedSize,
        selectedColor,
        quantity,
        addedAt:       new Date().toISOString(),
      });
    }
    set(KEYS.CART, cart);
    return cart;
  }

  function removeFromCart(itemId) {
    const cart = getCart().filter(item => item.id !== itemId);
    set(KEYS.CART, cart);
    return cart;
  }

  function updateCartQuantity(itemId, quantity) {
    const cart = getCart();
    const idx = cart.findIndex(item => item.id === itemId);
    if (idx > -1) {
      if (quantity <= 0) {
        cart.splice(idx, 1);
      } else {
        cart[idx].quantity = quantity;
      }
    }
    set(KEYS.CART, cart);
    return cart;
  }

  function clearCart() {
    set(KEYS.CART, []);
  }

  function getCartCount() {
    return getCart().reduce((sum, item) => sum + item.quantity, 0);
  }

  function getCartSubtotal() {
    return getCart().reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  function getCartTotal(couponDiscount = 0, shippingCost = 0, taxRate = 0.18) {
    const subtotal  = getCartSubtotal();
    const discount  = couponDiscount;
    const taxable   = Math.max(subtotal - discount, 0);
    const tax       = taxable * taxRate;
    const total     = taxable + tax + shippingCost;
    return { subtotal, discount, tax, shippingCost, total };
  }

  /* ── Wishlist Operations ─────────────────────────────────── */
  function getWishlist() {
    return get(KEYS.WISHLIST) || [];
  }

  function addToWishlist(product) {
    const list = getWishlist();
    if (!list.find(p => p.id === product.id)) {
      list.push({ ...product, savedAt: new Date().toISOString() });
      set(KEYS.WISHLIST, list);
    }
    return list;
  }

  function removeFromWishlist(productId) {
    const list = getWishlist().filter(p => p.id !== productId);
    set(KEYS.WISHLIST, list);
    return list;
  }

  function isInWishlist(productId) {
    return getWishlist().some(p => p.id === productId);
  }

  function toggleWishlist(product) {
    if (isInWishlist(product.id)) {
      removeFromWishlist(product.id);
      return false;
    } else {
      addToWishlist(product);
      return true;
    }
  }

  function getWishlistCount() {
    return getWishlist().length;
  }

  /* ── Authentication ──────────────────────────────────────── */
  function getUser() {
    return get(KEYS.USER);
  }

  function setUser(user) {
    set(KEYS.USER, { ...user, lastLogin: new Date().toISOString() });
  }

  function logout() {
    remove(KEYS.USER);
  }

  function isLoggedIn() {
    return !!getUser();
  }

  function isAdmin() {
    const user = getUser();
    return user && user.role === 'admin';
  }

  /* ── Users DB ────────────────────────────────────────────── */
  function getUsers() {
    return get(KEYS.USERS) || [];
  }

  function getUserByEmail(email) {
    return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  function registerUser(userData) {
    const users = getUsers();
    // Check duplicate email
    if (getUserByEmail(userData.email)) {
      return { success: false, error: 'Email already registered.' };
    }
    const newUser = {
      id:        generateId('usr'),
      name:      userData.name,
      email:     userData.email,
      password:  userData.password, // In real app: hashed
      phone:     userData.phone || '',
      avatar:    userData.avatar || '',
      role:      'user',
      createdAt: new Date().toISOString(),
      orders:    [],
    };
    users.push(newUser);
    set(KEYS.USERS, users);
    return { success: true, user: newUser };
  }

  function loginUser(email, password) {
    const user = getUserByEmail(email);
    if (!user) return { success: false, error: 'No account found with this email.' };
    if (user.password !== password) return { success: false, error: 'Incorrect password.' };
    setUser(user);
    return { success: true, user };
  }

  function updateUserProfile(updates) {
    const currentUser = getUser();
    if (!currentUser) return false;
    const users = getUsers();
    const idx = users.findIndex(u => u.id === currentUser.id);
    if (idx > -1) {
      users[idx] = { ...users[idx], ...updates };
      set(KEYS.USERS, users);
      setUser(users[idx]);
      return true;
    }
    return false;
  }

  /* ── Products ────────────────────────────────────────────── */
  function getProducts() {
    return get(KEYS.PRODUCTS) || [];
  }

  function setProducts(products) {
    set(KEYS.PRODUCTS, products);
  }

  function getProductById(id) {
    return getProducts().find(p => p.id === id) || null;
  }

  function addProduct(product) {
    const products = getProducts();
    const newProduct = {
      ...product,
      id: generateId('p'),
      createdAt: new Date().toISOString(),
    };
    products.unshift(newProduct);
    setProducts(products);
    return newProduct;
  }

  function updateProduct(id, updates) {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx > -1) {
      products[idx] = { ...products[idx], ...updates, updatedAt: new Date().toISOString() };
      setProducts(products);
      return products[idx];
    }
    return null;
  }

  function deleteProduct(id) {
    const products = getProducts().filter(p => p.id !== id);
    setProducts(products);
    return products;
  }

  function searchProducts(query) {
    if (!query || !query.trim()) return getProducts();
    const q = query.toLowerCase().trim();
    return getProducts().filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
    );
  }

  function filterProducts({ category, minPrice, maxPrice, minRating, tags, inStock }) {
    return getProducts().filter(p => {
      if (category && p.category !== category) return false;
      if (minPrice !== undefined && p.price < minPrice) return false;
      if (maxPrice !== undefined && p.price > maxPrice) return false;
      if (minRating !== undefined && p.rating < minRating) return false;
      if (inStock && p.stock <= 0) return false;
      if (tags && tags.length > 0) {
        if (!tags.some(t => p.tags && p.tags.includes(t))) return false;
      }
      return true;
    });
  }

  function sortProducts(products, sortBy) {
    const arr = [...products];
    switch (sortBy) {
      case 'price-asc':   return arr.sort((a,b) => a.price - b.price);
      case 'price-desc':  return arr.sort((a,b) => b.price - a.price);
      case 'rating':      return arr.sort((a,b) => b.rating - a.rating);
      case 'name-asc':    return arr.sort((a,b) => a.name.localeCompare(b.name));
      case 'name-desc':   return arr.sort((a,b) => b.name.localeCompare(a.name));
      case 'newest':      return arr.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      case 'popular':     return arr.sort((a,b) => b.reviewCount - a.reviewCount);
      default:            return arr;
    }
  }

  /* ── Orders ──────────────────────────────────────────────── */
  function getOrders() {
    return get(KEYS.ORDERS) || [];
  }

  function addOrder(orderData) {
    const orders = getOrders();
    const newOrder = {
      id:          generateOrderId(),
      ...orderData,
      status:      'Pending',
      statusHistory: [
        { status: 'Pending', date: new Date().toISOString(), note: 'Order placed successfully' }
      ],
      createdAt:   new Date().toISOString(),
      estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    };
    orders.unshift(newOrder);
    set(KEYS.ORDERS, orders);
    return newOrder;
  }

  function getOrderById(orderId) {
    return getOrders().find(o => o.id === orderId) || null;
  }

  function updateOrderStatus(orderId, status, note = '') {
    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
      orders[idx].status = status;
      orders[idx].statusHistory = orders[idx].statusHistory || [];
      orders[idx].statusHistory.push({
        status,
        date: new Date().toISOString(),
        note,
      });
      set(KEYS.ORDERS, orders);
      return orders[idx];
    }
    return null;
  }

  function getUserOrders() {
    const user = getUser();
    if (!user) return [];
    return getOrders().filter(o => o.userId === user.id);
  }

  /* ── Recently Viewed ─────────────────────────────────────── */
  function addRecentlyViewed(product) {
    let list = get(KEYS.RECENTLY_VIEWED) || [];
    list = list.filter(p => p.id !== product.id);
    list.unshift({ ...product, viewedAt: new Date().toISOString() });
    list = list.slice(0, 20); // keep last 20
    set(KEYS.RECENTLY_VIEWED, list);
    return list;
  }

  function getRecentlyViewed() {
    return get(KEYS.RECENTLY_VIEWED) || [];
  }

  /* ── Addresses ───────────────────────────────────────────── */
  function getAddresses() {
    const user = getUser();
    if (!user) return [];
    return get(KEYS.ADDRESSES + '_' + user.id) || [];
  }

  function addAddress(address) {
    const user = getUser();
    if (!user) return false;
    const addresses = getAddresses();
    const newAddr = { id: generateId('addr'), ...address, createdAt: new Date().toISOString() };
    addresses.push(newAddr);
    set(KEYS.ADDRESSES + '_' + user.id, addresses);
    return newAddr;
  }

  function deleteAddress(addrId) {
    const user = getUser();
    if (!user) return;
    const addresses = getAddresses().filter(a => a.id !== addrId);
    set(KEYS.ADDRESSES + '_' + user.id, addresses);
    return addresses;
  }

  /* ── Search History ──────────────────────────────────────── */
  function addSearchHistory(query) {
    if (!query || !query.trim()) return;
    let history = get(KEYS.SEARCH_HISTORY) || [];
    history = history.filter(q => q.toLowerCase() !== query.toLowerCase());
    history.unshift(query.trim());
    history = history.slice(0, 10);
    set(KEYS.SEARCH_HISTORY, history);
  }

  function getSearchHistory() {
    return get(KEYS.SEARCH_HISTORY) || [];
  }

  function clearSearchHistory() {
    remove(KEYS.SEARCH_HISTORY);
  }

  /* ── Saved For Later ─────────────────────────────────────── */
  function getSavedForLater() {
    return get(KEYS.SAVED_FOR_LATER) || [];
  }

  function saveForLater(cartItem) {
    const saved = getSavedForLater();
    if (!saved.find(i => i.productId === cartItem.productId)) {
      saved.push({ ...cartItem, savedAt: new Date().toISOString() });
      set(KEYS.SAVED_FOR_LATER, saved);
    }
    return saved;
  }

  function removeSavedForLater(itemId) {
    const saved = getSavedForLater().filter(i => i.id !== itemId);
    set(KEYS.SAVED_FOR_LATER, saved);
    return saved;
  }

  /* ── Coupons ─────────────────────────────────────────────── */
  function getCoupons() {
    return get(KEYS.COUPONS) || [
      { code: 'SAVE10',   type: 'percent', value: 10,  minOrder: 50,  label: '10% OFF' },
      { code: 'FLAT50',   type: 'fixed',   value: 50,  minOrder: 200, label: '$50 OFF' },
      { code: 'FREESHIP', type: 'shipping',value: 100, minOrder: 0,   label: 'Free Shipping' },
      { code: 'WELCOME20',type: 'percent', value: 20,  minOrder: 0,   label: '20% OFF' },
    ];
  }

  function validateCoupon(code, subtotal) {
    const coupons = getCoupons();
    const coupon  = coupons.find(c => c.code.toUpperCase() === code.toUpperCase());
    if (!coupon) return { valid: false, error: 'Invalid coupon code.' };
    if (subtotal < coupon.minOrder) {
      return { valid: false, error: `Minimum order of $${coupon.minOrder} required.` };
    }
    let discount = 0;
    if (coupon.type === 'percent')  discount = subtotal * (coupon.value / 100);
    if (coupon.type === 'fixed')    discount = coupon.value;
    if (coupon.type === 'shipping') discount = coupon.value; // applies to shipping
    return { valid: true, coupon, discount: Math.round(discount * 100) / 100 };
  }

  /* ── Notifications ───────────────────────────────────────── */
  function getNotifications() {
    const user = getUser();
    if (!user) return [];
    return get(KEYS.NOTIFICATIONS + '_' + user.id) || [];
  }

  function addNotification(notification) {
    const user = getUser();
    if (!user) return;
    const notifications = getNotifications();
    notifications.unshift({
      id:        generateId('notif'),
      ...notification,
      read:      false,
      createdAt: new Date().toISOString(),
    });
    set(KEYS.NOTIFICATIONS + '_' + user.id, notifications.slice(0, 50));
  }

  function markNotificationRead(notifId) {
    const user = getUser();
    if (!user) return;
    const notifications = getNotifications();
    const idx = notifications.findIndex(n => n.id === notifId);
    if (idx > -1) notifications[idx].read = true;
    set(KEYS.NOTIFICATIONS + '_' + user.id, notifications);
  }

  function getUnreadNotificationCount() {
    return getNotifications().filter(n => !n.read).length;
  }

  /* ── Analytics (for admin) ───────────────────────────────── */
  function getAnalytics() {
    const orders   = getOrders();
    const products = getProducts();
    const users    = getUsers();

    const totalRevenue = orders
      .filter(o => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.total || 0), 0);

    const totalOrders   = orders.length;
    const totalProducts = products.length;
    const totalCustomers = users.filter(u => u.role !== 'admin').length;

    const lowStock = products.filter(p => p.stock > 0 && p.stock <= 5);
    const outOfStock = products.filter(p => p.stock === 0);

    // Revenue last 7 days
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toDateString();
      const dayRevenue = orders
        .filter(o => new Date(o.createdAt).toDateString() === dateStr && o.status !== 'Cancelled')
        .reduce((sum, o) => sum + (o.total || 0), 0);
      last7Days.push({ date: dateStr, revenue: dayRevenue });
    }

    // Category distribution
    const categoryMap = {};
    products.forEach(p => {
      categoryMap[p.categoryName || p.category] = (categoryMap[p.categoryName || p.category] || 0) + 1;
    });

    return {
      totalRevenue,
      totalOrders,
      totalProducts,
      totalCustomers,
      lowStock,
      outOfStock,
      last7Days,
      categoryMap,
    };
  }

  /* ── Seeding flag ────────────────────────────────────────── */
  function isSeeded() {
    return !!get(KEYS.SEEDED);
  }

  function markSeeded() {
    set(KEYS.SEEDED, true);
  }

  /* ── Public API ──────────────────────────────────────────── */
  return {
    KEYS,
    // Core
    get, set, remove, clear,
    generateId, generateOrderId,
    // Cart
    getCart, addToCart, removeFromCart, updateCartQuantity,
    clearCart, getCartCount, getCartSubtotal, getCartTotal,
    // Wishlist
    getWishlist, addToWishlist, removeFromWishlist, isInWishlist,
    toggleWishlist, getWishlistCount,
    // Auth
    getUser, setUser, logout, isLoggedIn, isAdmin,
    // Users
    getUsers, getUserByEmail, registerUser, loginUser, updateUserProfile,
    // Products
    getProducts, setProducts, getProductById, addProduct, updateProduct,
    deleteProduct, searchProducts, filterProducts, sortProducts,
    // Orders
    getOrders, addOrder, getOrderById, updateOrderStatus, getUserOrders,
    // Recently viewed
    addRecentlyViewed, getRecentlyViewed,
    // Addresses
    getAddresses, addAddress, deleteAddress,
    // Search
    addSearchHistory, getSearchHistory, clearSearchHistory,
    // Saved for later
    getSavedForLater, saveForLater, removeSavedForLater,
    // Coupons
    getCoupons, validateCoupon,
    // Notifications
    getNotifications, addNotification, markNotificationRead, getUnreadNotificationCount,
    // Analytics
    getAnalytics,
    // Seed
    isSeeded, markSeeded,
  };
})();
