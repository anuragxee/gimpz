/* ============================================================
   GIMPZ — MAIN SCRIPT
   (public store helpers; secure checkout lives in cart.html RPC)
   ============================================================ */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://qyzevydprpkjslnesrxq.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5emV2eWRwcnBranNsbmVzcnhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1MTk2NDksImV4cCI6MjEwNzA5NTY0OX0.BE-ijSGGNmkQjaeSZ8RX6mQGMW5dY2Y2Gzj9vitRK0g';
  var CART_KEY = 'gimpz_cart';
  var WISHLIST_KEY = 'gimpz_wishlist';
  var RECENT_KEY = 'gimpz_recent';
  var COUPON_KEY = 'gimpz_coupon';
  var MAX_RECENT = 8;

  var CACHE_KEY = 'gimpz_products_cache_v3';
  var CACHE_TTL = 30 * 60 * 1000;
  var PLACEHOLDER_IMG = 'assets/products/placeholder.svg';

  // ⚠️ Edit these with your real business details
  var BUSINESS = {
    name: 'GIMPZ',
    address: 'Patna, Bihar, India',
    phone: '+91-XXXXXXXXXX',
    gstin: '',
    grievance: 'Anurag Kumar',
    email: 'thegimpzzstore@gmail.com'
  };

  var PRODUCTS = [];

  /* ============ META / LEGAL / COOKIE / BREADCRUMB HELPERS ============ */
  function ensureMetaAndLinks() {
    try {
      if (!document.querySelector('meta[name="author"]')) {
        var m = document.createElement('meta');
        m.name = 'author';
        m.content = 'GIMPZ Product Team';
        document.head.appendChild(m);
      }
      if (!document.querySelector('link[rel="llms"]')) {
        var l = document.createElement('link');
        l.rel = 'llms';
        l.href = 'llms.txt';
        document.head.appendChild(l);
      }
    } catch (e) {}
  }
  function ensureLegalFooterLinks() {
    try {
      var footer = document.querySelector('.site-footer');
      if (!footer) return;
      var grid = footer.querySelector('.footer-grid');

      // 1. Legal column
      if (grid && !footer.querySelector('a[href="privacy.html"]')) {
        var col = document.createElement('div');
        col.className = 'footer-col';
        col.innerHTML = '<h3>Legal</h3><ul>' +
          '<li><a href="about.html">About Us</a></li>' +
          '<li><a href="editorial-policy.html">Editorial Policy</a></li>' +
          '<li><a href="privacy.html">Privacy Policy</a></li>' +
          '<li><a href="terms.html">Terms of Service</a></li>' +
        '</ul>';
        grid.appendChild(col);
      }

      // 2. Follow Us column
      if (grid && !footer.querySelector('.social-row')) {
        var follow = document.createElement('div');
        follow.className = 'footer-col';
        follow.innerHTML = '<h3>Follow Us</h3><div class="social-row">' +
          '<a class="social-link" href="https://www.instagram.com/thegimpzz" target="_blank" rel="noopener" aria-label="Follow GIMPZ on Instagram"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg><span class="sr-only">Follow GIMPZ on Instagram</span></a>' +
          '<a class="social-link" href="https://x.com/TGimpzz49730" target="_blank" rel="noopener" aria-label="Follow GIMPZ on X"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-7.5 8.5L23 22h-6.9l-5.4-6.6L4.5 22H1.4l8-9.1L1 2h7.1l4.9 6.1L18.9 2zm-1.1 18h1.9L7.3 4H5.3l12.5 16z"/></svg><span class="sr-only">Follow GIMPZ on X</span></a>' +
          '<a class="social-link" href="https://www.linkedin.com/in/gimpz" target="_blank" rel="noopener" aria-label="GIMPZ on LinkedIn"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM10 9h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.5 4.7 5.9V21h-4v-5.6c0-1.3 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V21h-4z"/></svg><span class="sr-only">GIMPZ on LinkedIn</span></a>' +
        '</div><p class="social-note">Follow us for updates and offers</p>';
        grid.appendChild(follow);
      }

      // 3. Business line
      var fb = footer.querySelector('.footer-bottom');
      if (fb) {
        var hasBiz = fb.querySelector('.gz-business-line') || /Business:\s*GIMPZ/i.test(fb.textContent || '');
        if (!hasBiz) {
          var p = document.createElement('p');
          p.className = 'gz-business-line';
          p.style.cssText = 'font-size:.74rem;color:#94a3b8;text-align:center;width:100%;margin-top:8px';
          p.innerHTML = 'Business: ' + BUSINESS.name + ' · ' + BUSINESS.address + ' · Phone: ' + BUSINESS.phone +
            (BUSINESS.gstin ? ' · GSTIN: ' + BUSINESS.gstin : '') +
            ' · Grievance Officer: ' + BUSINESS.grievance + ' · ' +
            '<a href="mailto:' + BUSINESS.email + '" style="color:#cbd5e1;text-decoration:underline">' + BUSINESS.email + '</a>';
          fb.appendChild(p);
        }
      }

      // 4. Newsletter block on every page
      if (!footer.querySelector('.newsletter-block')) {
        var nb = document.createElement('div');
        nb.className = 'newsletter-block';
        nb.innerHTML = '<div class="newsletter-inner"><div class="newsletter-copy"><h3>📬 Get exclusive deals</h3><p>Subscribe for offers, new arrivals, and sales — no spam, ever.</p></div><form class="newsletter-form" id="newsletterForm" novalidate><label for="newsletterEmail" class="sr-only">Email address</label><input type="email" id="newsletterEmail" placeholder="your@email.com" autocomplete="email" required><button type="submit" id="newsletterBtn">Subscribe</button><p class="newsletter-status" id="newsletterStatus" role="status"></p></form></div>';
        var before = footer.querySelector('.footer-bottom');
        if (before) footer.insertBefore(nb, before);
        else footer.appendChild(nb);
      }
    } catch (e) {}
  }
  function initCookieConsent() {
    try {
      if (localStorage.getItem('gimpz_cookie_consent')) return;
      if (document.getElementById('gimpzCookieBanner')) return;
      var style = document.createElement('style');
      style.textContent = '#gimpzCookieBanner{position:fixed;left:16px;right:16px;bottom:16px;max-width:720px;margin:0 auto;background:#0a2540;color:#ffffff;padding:16px 18px;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.35);z-index:9999;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;font-size:.84rem;line-height:1.5}#gimpzCookieBanner a{color:#7dd3fc;text-decoration:underline}#gimpzCookieBanner button{padding:9px 16px;border-radius:9px;border:0;font-weight:700;font-size:.82rem;cursor:pointer}#gimpzCookieAccept{background:#22d3ee;color:#0a2540}#gimpzCookieDecline{background:#0a2540;color:#ffffff;border:1px solid rgba(255,255,255,.7)}@media(max-width:640px){#gimpzCookieBanner{left:10px;right:10px;bottom:10px;padding:14px}}';
      document.head.appendChild(style);
      var b = document.createElement('div');
      b.id = 'gimpzCookieBanner';
      b.setAttribute('role', 'dialog');
      b.setAttribute('aria-modal', 'true');
      b.setAttribute('aria-label', 'Cookie consent');
      b.innerHTML = '<div style="flex:1;min-width:220px">We use cookies to improve your shopping experience and analyze traffic. Read our <a href="privacy.html">Privacy Policy</a>.</div>' +
        '<div style="display:flex;gap:8px;flex-shrink:0"><button type="button" id="gimpzCookieAccept">Accept</button><button type="button" id="gimpzCookieDecline">Decline</button></div>';
      document.body.appendChild(b);
      document.body.classList.add('gimpz-cookie-open');
      b.querySelector('#gimpzCookieAccept').addEventListener('click', function () {
        try {
          localStorage.setItem('gimpz_cookie_consent', 'accepted');
          if (typeof window.gtag === 'function') window.gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
        } catch (e) {}
        b.remove();
        document.body.classList.remove('gimpz-cookie-open');
      });
      b.querySelector('#gimpzCookieDecline').addEventListener('click', function () {
        try {
          localStorage.setItem('gimpz_cookie_consent', 'declined');
          if (typeof window.gtag === 'function') window.gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
        } catch (e) {}
        b.remove();
        document.body.classList.remove('gimpz-cookie-open');
      });
    } catch (e) {}
  }
  function ensureBreadcrumb() {
    try {
      var path = location.pathname.replace(/\/+$/, '');
      if (!path || path === '/gimpz' || path.endsWith('/index.html')) return;
      var has = false;
      document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
        if ((s.textContent || '').indexOf('"BreadcrumbList"') !== -1) has = true;
      });
      if (has) return;
      var title = (document.title || 'Page').split('—')[0].trim();
      var ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://anuragxee.github.io/gimpz/" },
          { "@type": "ListItem", "position": 2, "name": title, "item": location.href.split('?')[0] }
        ]
      });
      document.head.appendChild(ld);
    } catch (e) {}
  }

  /* ============ ANALYTICS ============ */
  function track(eventName, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', eventName, params || {}); } catch (e) {}
  }
  function trackViewItemList(listName, products) {
    if (!products || !products.length) return;
    track('view_item_list', {
      item_list_name: listName,
      items: products.slice(0, 10).map(function (p, i) {
        return { item_id: String(p.id), item_name: p.name, item_brand: p.brand || '', item_category: p.category || '', price: Number(p.price) || 0, index: i };
      })
    });
  }

  /* ============ HELPERS ============ */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtPrice(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function mapRow(row) {
    var ratingVal = (row.rating === null || row.rating === undefined || row.rating === '') ? null : Number(row.rating);
    if (ratingVal !== null && isNaN(ratingVal)) ratingVal = null;
    return {
      id: row.id, name: row.name, brand: row.brand, category: row.category,
      price: row.price, mrp: row.mrp,
      rating: ratingVal,
      stock: row.stock || 0, description: row.description || '',
      image_url: row.image_url || '',
      folder: row.image_folder ? ('assets/products/' + row.image_folder) : '',
      image_folder: row.image_folder || '',
      created_at: row.created_at || null,
      is_new_arrival: row.is_new_arrival === true,
      is_best_seller: row.is_best_seller === true
    };
  }

  /* ============ CACHE ============ */
  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || !obj.ts || !Array.isArray(obj.products)) return null;
      if (Date.now() - obj.ts > CACHE_TTL) return null;
      return obj.products;
    } catch (e) { return null; }
  }
  function writeCache(products) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), products: products })); } catch (e) {}
  }

  /* ============ FETCH ============ */
  function fetchProducts() {
    var full = SUPABASE_URL + '/rest/v1/products?select=id,name,brand,category,price,mrp,rating,stock,description,image_folder,image_url,created_at,is_new_arrival,is_best_seller&active=eq.true&order=id.asc';
    var noFlags = SUPABASE_URL + '/rest/v1/products?select=id,name,brand,category,price,mrp,rating,stock,description,image_folder,image_url&active=eq.true&order=id.asc';
    var base = SUPABASE_URL + '/rest/v1/products?select=id,name,brand,category,price,mrp,rating,stock,description,image_folder&active=eq.true&order=id.asc';
    function get(url) {
      return fetch(url, {
        headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY, 'Accept': 'application/json' }
      });
    }
    return get(full)
      .then(function (r) { if (!r.ok) return get(noFlags); return r; })
      .then(function (r) { if (!r.ok) return get(base); return r; })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (rows) {
        if (!Array.isArray(rows)) rows = [];
        PRODUCTS = rows.map(mapRow);
        writeCache(PRODUCTS);
        try { window.dispatchEvent(new CustomEvent('gimpz:products-loaded', { detail: PRODUCTS })); } catch (e) {}
        return PRODUCTS;
      })
      .catch(function (err) { console.error('[GIMPZ] Fetch failed:', err); return []; });
  }
  function fetchSingleProduct(id) {
    var url = SUPABASE_URL + '/rest/v1/products?select=*&active=eq.true&id=eq.' + encodeURIComponent(id) + '&limit=1';
    return fetch(url, {
      headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY, 'Accept': 'application/json' }
    })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) { if (!Array.isArray(rows) || !rows.length) return null; return mapRow(rows[0]); });
  }

  /* ============ WISHLIST ============ */
  function getWishlist() {
    try { var raw = localStorage.getItem(WISHLIST_KEY); return raw ? JSON.parse(raw) : []; }
    catch (e) { return []; }
  }
  function saveWishlist(list) {
    try { localStorage.setItem(WISHLIST_KEY, JSON.stringify(list)); } catch (e) {}
    updateWishlistBadge();
  }
  function isWishlisted(id) {
    var list = getWishlist();
    for (var i = 0; i < list.length; i++) if (list[i] === id) return true;
    return false;
  }
  function toggleWishlist(id) {
    var list = getWishlist();
    var idx = list.indexOf(id);
    var added = false;
    if (idx === -1) { list.push(id); added = true; }
    else { list.splice(idx, 1); }
    saveWishlist(list);
    document.querySelectorAll('[data-wishlist-id="' + id + '"]').forEach(function (btn) {
      btn.classList.toggle('active', added);
      btn.setAttribute('aria-pressed', added ? 'true' : 'false');
      btn.setAttribute('aria-label', added ? 'Remove from wishlist' : 'Add to wishlist');
      var svg = btn.querySelector('svg');
      if (svg) svg.setAttribute('fill', added ? 'currentColor' : 'none');
    });
    if (added) {
      showToast('❤️ Added to wishlist');
      track('add_to_wishlist', { currency: 'INR', value: 0, items: [{ item_id: String(id) }] });
    } else {
      showToast('Removed from wishlist');
      track('remove_from_wishlist', { items: [{ item_id: String(id) }] });
    }
  }
  function updateWishlistBadge() {
    var count = getWishlist().length;
    document.querySelectorAll('.wishlist-badge').forEach(function (b) {
      b.textContent = count;
      b.style.display = count > 0 ? 'grid' : 'none';
    });
  }

  /* ============ RECENTLY VIEWED ============ */
  function getRecent() {
    try { var raw = localStorage.getItem(RECENT_KEY); return raw ? JSON.parse(raw) : []; }
    catch (e) { return []; }
  }
  function addToRecent(id) {
    var list = getRecent().filter(function (x) { return x !== id; });
    list.unshift(id);
    if (list.length > MAX_RECENT) list = list.slice(0, MAX_RECENT);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function renderRecentlyViewed() {
    var section = $('recentlyViewedSection');
    var grid = $('recentlyViewedGrid');
    if (!section || !grid) return;
    var recentIds = getRecent();
    if (!recentIds.length) { section.style.display = 'none'; return; }
    var currentId = null;
    if ($('productDetail')) {
      try { currentId = parseInt(new URLSearchParams(location.search).get('id'), 10); } catch (e) {}
    }
    var items = recentIds
      .filter(function (id) { return id !== currentId; })
      .map(function (id) { return getProduct(id); })
      .filter(Boolean)
      .slice(0, 6);
    if (!items.length) { section.style.display = 'none'; return; }
    section.style.display = 'block';
    renderGrid(grid, items);
    trackViewItemList('Recently Viewed', items);
  }

  /* ============ CART BADGE ============ */
  function getCart() {
    try { var raw = localStorage.getItem(CART_KEY); return raw ? JSON.parse(raw) : []; }
    catch (e) { return []; }
  }
  function saveCart(cart) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
    updateCartBadge();
  }
  function addToCart(productOrId, qty) {
    qty = qty || 1;
    var product = (typeof productOrId === 'object' && productOrId) ? productOrId : getProduct(productOrId);
    if (!product) return;
    var cart = getCart();
    var existing = null;
    for (var i = 0; i < cart.length; i++) if (cart[i].id === product.id) { existing = cart[i]; break; }
    if (existing) {
      existing.qty += qty;
      existing.name = product.name; existing.brand = product.brand;
      existing.price = product.price; existing.mrp = product.mrp;
      existing.image_folder = product.image_folder;
      existing.image_url = product.image_url || '';
    } else {
      cart.push({
        id: product.id, name: product.name, brand: product.brand,
        price: product.price, mrp: product.mrp,
        image_folder: product.image_folder || '',
        image_url: product.image_url || '',
        qty: qty
      });
    }
    saveCart(cart);
    track('add_to_cart', {
      currency: 'INR', value: (Number(product.price) || 0) * qty,
      items: [{ item_id: String(product.id), item_name: product.name, item_brand: product.brand || '', item_category: product.category || '', price: Number(product.price) || 0, quantity: qty }]
    });
  }
  function removeFromCart(productId) {
    saveCart(getCart().filter(function (item) { return item.id !== productId; }));
    track('remove_from_cart', { currency: 'INR', items: [{ item_id: String(productId) }] });
  }
  function getProduct(id) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return null;
  }
  function cartItemCount() {
    var cart = getCart(); var n = 0;
    for (var i = 0; i < cart.length; i++) n += Number(cart[i].qty) || 0;
    return n;
  }
  function updateCartBadge() {
    var count = cartItemCount();
    document.querySelectorAll('.cart-badge').forEach(function (b) {
      b.textContent = count > 0 ? String(count) : '';
      b.style.display = count > 0 ? 'grid' : 'none';
    });
    document.querySelectorAll('.cart-icon-btn').forEach(function (a) {
      a.setAttribute('aria-label', count > 0 ? (count + 'Shopping Cart') : 'Shopping Cart');
    });
  }

  /* ============ IMAGES ============ */
  function getCoverImage(p) {
    if (p && p.image_url) return p.image_url;
    return PLACEHOLDER_IMG;
  }
  function attachImageFallbacks(container) {
    if (!container) return;
    container.querySelectorAll('img').forEach(function (img) {
      if (img.dataset.fb) return;
      img.dataset.fb = '1';
      img.addEventListener('error', function () {
        var src = img.getAttribute('src') || '';
        if (src.indexOf('placeholder.svg') !== -1) return;
        img.setAttribute('src', PLACEHOLDER_IMG);
      });
    });
  }

  /* ============ PRODUCT CARD / GRID ============ */
  function renderProductCard(p) {
    var discount = Number(p.mrp) > Number(p.price) ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
    var cover = getCoverImage(p);
    var rating = (typeof p.rating === 'number' && !isNaN(p.rating)) ? p.rating : null;
    var wished = isWishlisted(p.id);
    return '<article class="product-card">' +
      '<button class="wishlist-btn' + (wished ? ' active' : '') + '" data-wishlist-id="' + p.id + '" type="button" aria-label="' + (wished ? 'Remove from wishlist' : 'Add to wishlist') + '" aria-pressed="' + (wished ? 'true' : 'false') + '">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="' + (wished ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>' +
        '</svg>' +
      '</button>' +
      '<a class="product-card-link" href="product.html?id=' + p.id + '">' +
        '<div class="product-card-thumb">' +
          '<img src="' + cover + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'' + PLACEHOLDER_IMG + '\'">' +
          (discount > 0 ? '<span class="discount-tag">' + discount + '% OFF</span>' : '') +
        '</div>' +
        '<div class="product-card-body">' +
          '<span class="product-brand">' + esc(p.brand || '') + '</span>' +
          '<h3 class="product-name">' + esc(p.name) + '</h3>' +
          (rating !== null ? '<div class="product-rating"><span class="rating-pill">' + rating.toFixed(1) + ' <span aria-hidden="true">★</span></span></div>' : '') +
          '<div class="product-price-row">' +
            '<span class="price">' + fmtPrice(p.price) + '</span>' +
            (Number(p.mrp) > Number(p.price) ? '<span class="mrp">' + fmtPrice(p.mrp) + '</span>' : '') +
          '</div>' +
        '</div>' +
      '</a>' +
      '<button class="add-cart-btn" data-id="' + p.id + '">Add to Cart</button>' +
    '</article>';
  }
  function renderGrid(grid, list) {
    if (!grid) return;
    if (!list || !list.length) { grid.innerHTML = '<div class="no-products">No products found.</div>'; return; }
    var html = '';
    list.forEach(function (p) { html += renderProductCard(p); });
    grid.innerHTML = html;
    attachImageFallbacks(grid);
    grid.querySelectorAll('.add-cart-btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var id = parseInt(btn.getAttribute('data-id'), 10);
        addToCart(getProduct(id) || id, 1);
        showToast('Added to cart');
      });
    });
    grid.querySelectorAll('[data-wishlist-id]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        toggleWishlist(parseInt(btn.getAttribute('data-wishlist-id'), 10));
      });
    });
  }

  function applyFilters() {
    var grid = $('productGrid');
    if (!grid) return;
    var active = document.querySelector('.category-filter.active');
    var cat = active ? active.getAttribute('data-cat') : 'all';
    var searchInput = $('searchInput');
    var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var filtered = PRODUCTS.filter(function (p) {
      var catOk = cat === 'all' || p.category === cat;
      var sOk = !q || (p.name || '').toLowerCase().indexOf(q) !== -1 || (p.brand || '').toLowerCase().indexOf(q) !== -1 || (p.category || '').toLowerCase().indexOf(q) !== -1;
      return catOk && sOk;
    });
    var sortSel = $('sortSelect');
    var s = sortSel ? sortSel.value : 'popular';
    if (s === 'price-asc') filtered.sort(function (a, b) { return a.price - b.price; });
    else if (s === 'price-desc') filtered.sort(function (a, b) { return b.price - a.price; });
    else if (s === 'rating') filtered.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });

    if (!filtered.length) {
      grid.innerHTML = '<div class="no-products">' +
        (q ? 'No products match your search. <button type="button" id="clearSearchBtn" class="btn btn-outline btn-sm" style="margin-left:8px">Clear search</button>' : 'No products found.') +
      '</div>';
      var csb = document.getElementById('clearSearchBtn');
      if (csb) csb.addEventListener('click', function () {
        if (searchInput) searchInput.value = '';
        applyFilters();
      });
    } else {
      renderGrid(grid, filtered);
    }

    var ce = $('productsCount');
    if (ce) {
      ce.textContent = filtered.length
        ? ('Showing ' + filtered.length + ' product' + (filtered.length === 1 ? '' : 's'))
        : (q ? 'No products match your search' : 'No products found');
    }

    if (filtered.length) trackViewItemList(cat === 'all' ? 'All Products' : cat, filtered);
  }

  function updateHeroPrice() {
    var p = getProduct(1) || PRODUCTS[0];
    if (!p) return;
    var nowEl = document.getElementById('heroFeatPrice');
    var mrpEl = document.getElementById('heroFeatMrp');
    if (nowEl) nowEl.textContent = fmtPrice(p.price);
    if (mrpEl) {
      if (Number(p.mrp) > Number(p.price)) { mrpEl.textContent = fmtPrice(p.mrp); mrpEl.style.display = ''; }
      else { mrpEl.style.display = 'none'; }
    }
  }

  function showToast(msg) {
    var t = $('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  /* ============ PRODUCT DETAIL ============ */
  function showProductSkeleton(container) {
    if (!container) return;
    container.innerHTML =
      '<div class="pd-skeleton">' +
        '<div class="pd-skel-gallery"><div class="pd-skel-image"></div></div>' +
        '<div class="pd-skel-info">' +
          '<div class="pd-skel-line short"></div><div class="pd-skel-line title"></div>' +
          '<div class="pd-skel-line medium"></div><div class="pd-skel-line price"></div>' +
          '<div class="pd-skel-line"></div><div class="pd-skel-line"></div><div class="pd-skel-btn"></div>' +
        '</div>' +
      '</div>';
  }

  function renderProductDetail(overrideProduct) {
    var container = $('productDetail');
    if (!container) return;
    var p = overrideProduct;
    if (!p) {
      var params = new URLSearchParams(window.location.search);
      p = getProduct(parseInt(params.get('id'), 10));
    }
    if (!p) { container.innerHTML = '<p style="text-align:center;padding:60px 20px;">Product not found. <a href="index.html" style="color:#2563eb;">Back to store</a></p>'; return; }
    document.title = p.name + ' — GIMPZ';

    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && p.description) {
      metaDesc.setAttribute('content', (p.name + ' — ' + String(p.description).replace(/\s+/g, ' ').slice(0, 130) + ' Buy at GIMPZ.').slice(0, 160));
    }

    var crumbs = document.querySelectorAll('.breadcrumb span');
    if (crumbs && crumbs.length) {
      var lastCrumb = crumbs[crumbs.length - 1];
      if (lastCrumb) lastCrumb.textContent = p.name;
    }

    track('view_item', {
      currency: 'INR', value: Number(p.price) || 0,
      items: [{ item_id: String(p.id), item_name: p.name, item_brand: p.brand || '', item_category: p.category || '', price: Number(p.price) || 0, quantity: 1 }]
    });

    addToRecent(p.id);

    var discount = Number(p.mrp) > Number(p.price) ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
    var cover = getCoverImage(p);
    var rating = (typeof p.rating === 'number' && !isNaN(p.rating)) ? p.rating : null;
    var wished = isWishlisted(p.id);

    var shareUrl = encodeURIComponent(window.location.href);
    var shareTitle = encodeURIComponent(p.name + ' — GIMPZ');
    var shareHtml = '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<span style="font-size:.8rem;font-weight:700;color:#475569">Share:</span>' +
      '<a href="https://twitter.com/intent/tweet?url=' + shareUrl + '&text=' + shareTitle + '" target="_blank" rel="noopener" style="padding:6px 10px;border:1px solid #e2e8f0;border-radius:8px;font-size:.78rem;font-weight:600;color:#0a2540;text-decoration:none">X</a>' +
      '<a href="https://www.facebook.com/sharer/sharer.php?u=' + shareUrl + '" target="_blank" rel="noopener" style="padding:6px 10px;border:1px solid #e2e8f0;border-radius:8px;font-size:.78rem;font-weight:600;color:#0a2540;text-decoration:none">Facebook</a>' +
      '<a href="https://www.linkedin.com/sharing/share-offsite/?url=' + shareUrl + '" target="_blank" rel="noopener" style="padding:6px 10px;border:1px solid #e2e8f0;border-radius:8px;font-size:.78rem;font-weight:600;color:#0a2540;text-decoration:none">LinkedIn</a>' +
      '<a href="https://wa.me/?text=' + shareTitle + '%20' + shareUrl + '" target="_blank" rel="noopener" style="padding:6px 10px;border:1px solid #e2e8f0;border-radius:8px;font-size:.78rem;font-weight:600;color:#0a2540;text-decoration:none">WhatsApp</a>' +
    '</div>';

    container.innerHTML = '' +
      '<div class="pd-grid">' +
        '<div class="pd-gallery">' +
          '<div class="pd-image">' +
            '<img id="pdMainImage" src="' + cover + '" alt="' + esc(p.name) + '" onerror="this.onerror=null;this.src=\'' + PLACEHOLDER_IMG + '\'">' +
            '<span class="pd-img-count" id="pdImgCount" style="display:none">0 photos</span>' +
          '</div>' +
          '<div class="pd-thumbs" id="pdThumbs" style="display:none"></div>' +
        '</div>' +
        '<div class="pd-info">' +
          '<div class="pd-brand-row">' +
            '<span class="pd-brand">' + esc(p.brand || '') + '</span>' +
            '<button class="pd-wishlist-btn' + (wished ? ' active' : '') + '" data-wishlist-id="' + p.id + '" type="button" aria-label="' + (wished ? 'Remove from wishlist' : 'Add to wishlist') + '" aria-pressed="' + (wished ? 'true' : 'false') + '">' +
              '<svg viewBox="0 0 24 24" width="20" height="20" fill="' + (wished ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>' +
              '</svg>' +
            '</button>' +
          '</div>' +
          '<h1 class="pd-title">' + esc(p.name) + '</h1>' +
          '<div class="pd-rating">' +
            (rating !== null ? '<span class="rating-pill">' + rating.toFixed(1) + ' <span aria-hidden="true">★</span></span>' : '') +
            '<span class="pd-stock">' + (p.stock > 0 ? 'In Stock' : 'Out of Stock') + '</span>' +
          '</div>' +
          '<div class="pd-price">' +
            '<span class="pd-now">' + fmtPrice(p.price) + '</span>' +
            (Number(p.mrp) > Number(p.price) ? '<span class="pd-mrp">' + fmtPrice(p.mrp) + '</span><span class="pd-disc">' + discount + '% OFF</span>' : '') +
          '</div>' +
          '<p class="pd-desc">' + esc(p.description || '') + '</p>' +
          '<div class="pd-actions">' +
            '<button class="btn btn-outline" id="pdAddCart">Add to Cart</button>' +
          '</div>' +
          shareHtml +
        '</div>' +
      '</div>';

    attachImageFallbacks(container);

    var addBtn = $('pdAddCart');
    if (addBtn) addBtn.addEventListener('click', function () { addToCart(p, 1); showToast('Added to cart'); });

    var wBtn = container.querySelector('.pd-wishlist-btn');
    if (wBtn) wBtn.addEventListener('click', function (e) { e.preventDefault(); toggleWishlist(p.id); });

    loadReviews(p.id);
    setupReviewForm(p.id);
    renderRelatedProducts(p);
    renderRecentlyViewed();
  }

  /* ============ REVIEWS ============ */
  function loadReviews(productId) {
    var section = $('reviewsSection');
    var list = $('reviewsList');
    var summary = $('reviewsSummary');
    if (!section || !list) return;
    section.style.display = 'block';
    fetch(SUPABASE_URL + '/rest/v1/reviews?product_id=eq.' + productId + '&status=eq.Published&order=created_at.desc', {
      headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY }
    })
      .then(function (r) { return r.json(); })
      .then(function (rows) {
        if (!Array.isArray(rows)) rows = [];
        if (summary) {
          if (rows.length) {
            var total = 0;
            rows.forEach(function (r) { total += Number(r.rating) || 0; });
            var avg = total / rows.length;
            summary.innerHTML =
              '<div class="review-avg-block">' +
                '<span class="review-avg-num">' + avg.toFixed(1) + '</span>' +
                '<div class="review-avg-stars" aria-hidden="true">' + starHtml(Math.round(avg)) + '</div>' +
                '<span class="review-avg-count">' + rows.length + ' review' + (rows.length === 1 ? '' : 's') + '</span>' +
              '</div>';
          } else {
            summary.innerHTML = '';
          }
        }
        if (!rows.length) {
          list.innerHTML = '<div class="reviews-empty">No reviews yet. Be the first to review this product!</div>';
          return;
        }
        var html = '';
        rows.forEach(function (r) {
          var rawName = String(r.user_name || 'Customer');
          var displayName = rawName.indexOf('@') !== -1 ? rawName.split('@')[0] : rawName;
          var initial = (displayName.charAt(0) || '?').toUpperCase();
          html += '<div class="review-card">' +
            '<div class="review-head">' +
              '<div class="review-avatar" aria-hidden="true">' + initial + '</div>' +
              '<div class="review-meta">' +
                '<strong>' + esc(displayName) + '</strong>' +
                '<div class="review-stars" aria-label="' + (Number(r.rating) || 0) + ' out of 5 stars">' + starHtml(r.rating) + '</div>' +
              '</div>' +
              '<div class="review-date">' + formatDateShort(r.created_at) + '</div>' +
            '</div>' +
            (r.title ? '<div class="review-title">' + esc(r.title) + '</div>' : '') +
            '<div class="review-body">' + esc(r.comment || '').replace(/\n/g, '<br>') + '</div>' +
          '</div>';
        });
        list.innerHTML = html;
      })
      .catch(function () {
        list.innerHTML = '<div class="reviews-empty">Could not load reviews.</div>';
      });
  }
  function starHtml(n) {
    var full = Math.max(0, Math.min(5, Math.round(n || 0)));
    var out = '';
    for (var i = 0; i < 5; i++) out += '<span class="star ' + (i < full ? 'full' : '') + '" aria-hidden="true">★</span>';
    return out;
  }
  function formatDateShort(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) { return ''; }
  }

  function getUser() {
    try { var raw = localStorage.getItem('gimpz_user'); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }

  function setupReviewForm(productId) {
    var form = $('reviewForm');
    var signedOut = $('reviewSignedOut');
    var signInBtn = $('reviewSignInBtn');
    var starPicker = $('starPicker');
    var ratingInput = $('reviewRating');
    var status = $('reviewStatus');
    if (!form || !starPicker) return;
    var user = getUser();
    if (!user || !user.uid) {
      form.style.display = 'none';
      if (signedOut) signedOut.style.display = 'block';
      if (signInBtn) signInBtn.href = 'login.html?redirect=' + encodeURIComponent('product.html?id=' + productId);
      return;
    }
    if (signedOut) signedOut.style.display = 'none';
    form.style.display = 'block';

    starPicker.querySelectorAll('.star-btn').forEach(function (btn, i) {
      btn.addEventListener('mouseenter', function () {
        starPicker.querySelectorAll('.star-btn').forEach(function (b, j) { b.classList.toggle('hover', j <= i); });
      });
      btn.addEventListener('mouseleave', function () {
        starPicker.querySelectorAll('.star-btn').forEach(function (b) { b.classList.remove('hover'); });
      });
      btn.addEventListener('click', function () {
        var v = parseInt(btn.getAttribute('data-star'), 10);
        ratingInput.value = v;
        starPicker.querySelectorAll('.star-btn').forEach(function (b, j) { b.classList.toggle('filled', j < v); });
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var rating = parseInt(ratingInput.value, 10) || 0;
      var title = $('reviewTitle').value.trim();
      var comment = $('reviewComment').value.trim();
      if (rating < 1) { status.textContent = 'Please select a rating'; status.className = 'form-status err'; return; }
      if (comment.length < 5) { status.textContent = 'Review must be at least 5 characters'; status.className = 'form-status err'; return; }
      var btn = $('reviewSubmitBtn');
      btn.disabled = true;
      btn.textContent = 'Submitting...';
      status.textContent = '';
      fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + encodeURIComponent(user.uid) + '&select=full_name,email', {
        headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY }
      })
        .then(function (r) { return r.json(); })
        .then(function (rows) {
          var fallback = user.email ? String(user.email).split('@')[0] : 'Customer';
          var name = (rows[0] && rows[0].full_name) || fallback;
          return fetch(SUPABASE_URL + '/rest/v1/reviews', {
            method: 'POST',
            headers: {
              'apikey': SUPABASE_ANON_KEY,
              'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
              'Content-Type': 'application/json',
              'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
              product_id: productId, user_id: user.uid, user_name: name,
              rating: rating, title: title || null, comment: comment, status: 'Published'
            })
          });
        })
        .then(function (r) {
          if (!r.ok) return r.text().then(function () { throw new Error('Submit failed'); });
          status.textContent = '✓ Review published! Thank you.';
          status.className = 'form-status ok';
          form.reset();
          ratingInput.value = 0;
          starPicker.querySelectorAll('.star-btn').forEach(function (b) { b.classList.remove('filled'); });
          loadReviews(productId);
          track('review_submitted', { product_id: productId, rating: rating });
        })
        .catch(function (err) {
          status.textContent = err.message || 'Could not submit. Try again.';
          status.className = 'form-status err';
        })
        .finally(function () { btn.disabled = false; btn.textContent = 'Submit Review'; });
    });
  }

  /* ============ SEARCH AUTOCOMPLETE ============ */
  var searchState = { input: null, dropdown: null, results: [], activeIndex: -1 };
  function initSearchAutocomplete() {
    var form = document.querySelector('.header-search');
    var input = $('searchInput');
    if (!form || !input) return;
    searchState.input = input;
    var dropdown = document.createElement('div');
    dropdown.className = 'search-suggestions';
    dropdown.style.display = 'none';
    form.appendChild(dropdown);
    searchState.dropdown = dropdown;
    form.style.position = 'relative';
    var debounceTimer = null;
    input.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () { handleSearchInput(input.value.trim()); }, 120);
    });
    input.addEventListener('focus', function () {
      if (input.value.trim().length >= 1) handleSearchInput(input.value.trim());
    });
    input.addEventListener('keydown', handleSearchKeydown);
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) closeSearchDropdown(); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeSearchDropdown(); input.blur(); } });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (searchState.activeIndex >= 0 && searchState.results[searchState.activeIndex]) {
        window.location.href = 'product.html?id=' + searchState.results[searchState.activeIndex].id;
        return;
      }
      closeSearchDropdown();
      if (typeof applyFilters === 'function') applyFilters();
      var grid = $('productGrid');
      if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function handleSearchInput(q) {
    if (!q || q.length < 1) { closeSearchDropdown(); return; }
    var query = q.toLowerCase();
    var results = PRODUCTS.filter(function (p) {
      return (p.name && p.name.toLowerCase().indexOf(query) !== -1) ||
             (p.brand && p.brand.toLowerCase().indexOf(query) !== -1) ||
             (p.category && p.category.toLowerCase().indexOf(query) !== -1);
    }).slice(0, 6);
    results.sort(function (a, b) {
      var aStarts = (a.name || '').toLowerCase().indexOf(query) === 0;
      var bStarts = (b.name || '').toLowerCase().indexOf(query) === 0;
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return 0;
    });
    searchState.results = results;
    searchState.activeIndex = -1;
    if (!results.length) renderSearchEmpty(q);
    else renderSearchResults(results, query);
  }
  function renderSearchResults(results, query) {
    var dd = searchState.dropdown;
    if (!dd) return;
    var html = '';
    results.forEach(function (p, i) {
      var cover = getCoverImage(p);
      var nameHtml = highlightMatch(p.name, query);
      var brandHtml = p.brand ? highlightMatch(p.brand, query) : '';
      html += '<a class="search-item" href="product.html?id=' + p.id + '" data-index="' + i + '">' +
        '<div class="search-item-thumb"><img src="' + cover + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' + PLACEHOLDER_IMG + '\'"></div>' +
        '<div class="search-item-info">' +
          '<div class="search-item-name">' + nameHtml + '</div>' +
          (brandHtml ? '<div class="search-item-brand">' + brandHtml + '</div>' : '') +
        '</div>' +
        '<div class="search-item-price">' + fmtPrice(p.price) + '</div>' +
      '</a>';
    });
    html += '<div class="search-footer">Press <kbd>Enter</kbd> for all results for "<b>' + esc(query) + '</b>"</div>';
    dd.innerHTML = html;
    dd.style.display = 'block';
    dd.querySelectorAll('.search-item').forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        searchState.activeIndex = parseInt(el.getAttribute('data-index'), 10);
        updateActiveSearchItem();
      });
    });
  }
  function renderSearchEmpty(q) {
    var dd = searchState.dropdown;
    if (!dd) return;
    dd.innerHTML = '<div class="search-empty"><div class="search-empty-icon" aria-hidden="true">🔍</div><div>No products found for "<b>' + esc(q) + '</b>"</div></div>';
    dd.style.display = 'block';
  }
  function highlightMatch(text, query) {
    var safe = esc(text || '');
    if (!query) return safe;
    var safeQuery = esc(query);
    var idx = safe.toLowerCase().indexOf(safeQuery.toLowerCase());
    if (idx === -1) return safe;
    return safe.substring(0, idx) + '<mark>' + safe.substring(idx, idx + safeQuery.length) + '</mark>' + safe.substring(idx + safeQuery.length);
  }
  function handleSearchKeydown(e) {
    var dd = searchState.dropdown;
    if (!dd || dd.style.display === 'none') return;
    var items = dd.querySelectorAll('.search-item');
    if (!items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); searchState.activeIndex = (searchState.activeIndex + 1) % items.length; updateActiveSearchItem(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); searchState.activeIndex = (searchState.activeIndex - 1 + items.length) % items.length; updateActiveSearchItem(); }
    else if (e.key === 'Enter' && searchState.activeIndex >= 0) { e.preventDefault(); items[searchState.activeIndex].click(); }
  }
  function updateActiveSearchItem() {
    var dd = searchState.dropdown;
    if (!dd) return;
    dd.querySelectorAll('.search-item').forEach(function (el, i) { el.classList.toggle('active', i === searchState.activeIndex); });
    var active = dd.querySelector('.search-item.active');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }
  function closeSearchDropdown() {
    if (searchState.dropdown) {
      searchState.dropdown.style.display = 'none';
      searchState.dropdown.innerHTML = '';
    }
    searchState.activeIndex = -1;
    searchState.results = [];
  }

  /* ============ RELATED PRODUCTS ============ */
  function getRelatedProducts(currentProduct, count) {
    count = count || 4;
    if (!currentProduct) return [];
    var currentId = currentProduct.id, currentCat = currentProduct.category, currentPrice = Number(currentProduct.price) || 0;
    var sameCat = PRODUCTS.filter(function (p) { return p.id !== currentId && p.category === currentCat; })
      .sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
    var result = sameCat.slice(0, count);
    if (result.length < count) {
      var others = PRODUCTS.filter(function (p) { return p.id !== currentId && p.category !== currentCat; })
        .sort(function (a, b) {
          var aDiff = Math.abs(Number(a.price) - currentPrice);
          var bDiff = Math.abs(Number(b.price) - currentPrice);
          if (aDiff !== bDiff) return aDiff - bDiff;
          return (b.rating || 0) - (a.rating || 0);
        });
      for (var i = 0; i < others.length && result.length < count; i++) {
        var exists = result.some(function (r) { return r.id === others[i].id; });
        if (!exists) result.push(others[i]);
      }
    }
    return result;
  }
  function renderRelatedProducts(currentProduct) {
    var section = $('relatedProductsSection');
    var grid = $('relatedProductsGrid');
    var title = $('relatedProductsTitle');
    if (!section || !grid) return;
    var related = getRelatedProducts(currentProduct, 4);
    if (!related.length) { section.style.display = 'none'; return; }
    if (title) title.textContent = 'More from ' + (currentProduct.category || 'this store');
    section.style.display = 'block';
    renderGrid(grid, related);
    trackViewItemList('Related Products', related);
  }

  /* ============ EXPORTS ============ */
  window.gimpzRenderGrid = renderGrid;
  window.gimpzFindProduct = function (id) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return null;
  };
  window.gimpzAllProducts = function () { return PRODUCTS; };

  /* ============ INIT ============ */
  function init() {
    ensureMetaAndLinks();
    ensureLegalFooterLinks();
    initCookieConsent();
    ensureBreadcrumb();
    updateCartBadge();
    updateWishlistBadge();

    var detailContainer = $('productDetail');
    if (detailContainer) {
      var params = new URLSearchParams(window.location.search);
      var id = parseInt(params.get('id'), 10);
      if (!id) { detailContainer.innerHTML = '<p style="text-align:center;padding:60px 20px;">No product specified. <a href="index.html" style="color:#2563eb;">Back to store</a></p>'; return; }
      var cached = readCache();
      var cachedProduct = null;
      if (cached) for (var i = 0; i < cached.length; i++) if (cached[i].id === id) { cachedProduct = cached[i]; break; }
      if (cachedProduct) {
        PRODUCTS = cached;
        renderProductDetail(cachedProduct);
        setTimeout(fetchProducts, 600);
        return;
      }
      showProductSkeleton(detailContainer);
      fetchSingleProduct(id)
        .then(function (p) {
          if (!p) { detailContainer.innerHTML = '<p style="text-align:center;padding:60px 20px;">Product not found. <a href="index.html" style="color:#2563eb;">Back to store</a></p>'; return; }
          if (!getProduct(p.id)) PRODUCTS.push(p);
          renderProductDetail(p);
        })
        .catch(function () { detailContainer.innerHTML = '<p style="text-align:center;padding:60px 20px;">Could not load product. <a href="index.html" style="color:#2563eb;">Back to store</a></p>'; });
      fetchProducts();
      return;
    }

    if ($('orderSuccessContent')) {
      try {
        var raw = localStorage.getItem('gimpz_last_order');
        if (raw) {
          var d = JSON.parse(raw);
          if ($('orderCustomerName') && d.name) $('orderCustomerName').textContent = d.name;
          if ($('orderTotalAmount') && d.total) $('orderTotalAmount').textContent = fmtPrice(d.total);
          if ($('orderSuccessNumber') && d.orderNumber) $('orderSuccessNumber').textContent = d.orderNumber;
        }
      } catch (e) {}
      return;
    }

    if ($('wishlistGrid')) {
      var cachedW = readCache();
      if (cachedW) { PRODUCTS = cachedW; }
      fetchProducts().then(function () {});
      return;
    }

    var isHomeGrid = $('productGrid') && $('searchInput') && document.querySelector('.category-filter');
    if (isHomeGrid) {
      var cachedHome = readCache();
      if (cachedHome) {
        PRODUCTS = cachedHome;
        applyFilters();
        updateHeroPrice();
        renderRecentlyViewed();
        initSearchAutocomplete();
        fetchProducts().then(function () { applyFilters(); updateHeroPrice(); renderRecentlyViewed(); });
      } else {
        fetchProducts().then(function () {
          applyFilters();
          updateHeroPrice();
          renderRecentlyViewed();
          initSearchAutocomplete();
        });
      }

      var searchInput = $('searchInput');
      if (searchInput) {
        var searchTimer = null;
        searchInput.addEventListener('input', function () {
          clearTimeout(searchTimer);
          searchTimer = setTimeout(applyFilters, 150);
        });
      }
      var sortSel = $('sortSelect');
      if (sortSel) sortSel.addEventListener('change', applyFilters);
      document.querySelectorAll('.category-filter').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('.category-filter').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          applyFilters();
          var prodSection = document.getElementById('products');
          if (prodSection) {
            prodSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });
    } else if ($('productGrid')) {
      fetchProducts();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ============ IMAGE ZOOM ============ */
  function openImageZoom(src) {
    var existing = document.querySelector('.img-zoom-overlay');
    if (existing) existing.remove();
    var overlay = document.createElement('div');
    overlay.className = 'img-zoom-overlay';
    overlay.innerHTML =
      '<button class="img-zoom-close" aria-label="Close ×"><span aria-hidden="true">×</span></button>' +
      '<div class="img-zoom-hint">Pinch or scroll to zoom · Tap outside to close</div>' +
      '<img src="' + src + '" class="img-zoom-img" alt="Zoomed product image">';
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.classList.contains('img-zoom-close') || e.target.closest('.img-zoom-close')) {
        overlay.remove();
        document.body.style.overflow = '';
      }
    });
    document.addEventListener('keydown', function escHandler(e) {
      if (e.key === 'Escape') {
        overlay.remove();
        document.body.style.overflow = '';
        document.removeEventListener('keydown', escHandler);
      }
    });
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
  }
  document.addEventListener('click', function (e) {
    var img = e.target.closest('#pdMainImage');
    if (img && img.src && img.src.indexOf('placeholder.svg') === -1) openImageZoom(img.src);
  });

  /* ============ PWA ============ */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
  var deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    var btn = document.getElementById('pwaInstallBtn');
    if (btn) btn.style.display = 'flex';
  });
  window.gimpzInstallApp = function () {
    if (!deferredInstallPrompt) return false;
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(function () { deferredInstallPrompt = null; });
    return true;
  };

  /* ============ NEWSLETTER (event delegation for all pages) ============ */
  (function () {
    document.addEventListener('submit', function (e) {
      var form = e.target;
      if (!form || form.id !== 'newsletterForm') return;
      e.preventDefault();
      var input = form.querySelector('#newsletterEmail') || form.querySelector('input[type="email"]');
      var btn = form.querySelector('button[type="submit"]');
      var status = form.querySelector('.newsletter-status');
      var email = input ? (input.value || '').trim().toLowerCase() : '';
      if (status) { status.textContent = ''; status.className = 'newsletter-status'; }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (status) { status.textContent = 'Please enter a valid email address'; status.className = 'newsletter-status err'; }
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = 'Subscribing...'; }
      fetch(SUPABASE_URL + '/rest/v1/newsletter_subscribers', {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal,resolution=merge-duplicates'
        },
        body: JSON.stringify({ email: email, source: 'footer', unsubscribed: false })
      })
        .then(function (r) {
          if (!r.ok) {
            return r.text().then(function (txt) {
              if (txt.indexOf('23505') !== -1 || txt.indexOf('duplicate') !== -1) return 'duplicate';
              throw new Error('Subscribe failed');
            });
          }
          return 'ok';
        })
        .then(function (result) {
          if (status) {
            status.textContent = result === 'duplicate' ? '✓ You\'re already subscribed!' : '✓ Subscribed! Check your inbox for offers.';
            status.className = 'newsletter-status ok';
          }
          form.reset();
          if (typeof window.gtag === 'function') {
            window.gtag('event', 'newsletter_signup', { email_domain: email.split('@')[1] || '' });
          }
        })
        .catch(function () {
          if (status) { status.textContent = 'Something went wrong. Try again.'; status.className = 'newsletter-status err'; }
        })
        .finally(function () {
          if (btn) { btn.disabled = false; btn.textContent = 'Subscribe'; }
        });
    });
  })();

  /* ============ HOVER PREFETCH ============ */
  (function () {
    var prefetched = {};
    function prefetch(href) {
      if (!href || prefetched[href]) return;
      prefetched[href] = 1;
      var link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      document.head.appendChild(link);
    }
    function bind(el) {
      if (el.dataset.pfBound) return;
      el.dataset.pfBound = '1';
      function go() { prefetch(el.getAttribute('href')); }
      el.addEventListener('mouseenter', go, { passive: true });
      el.addEventListener('touchstart', go, { passive: true });
      el.addEventListener('focus', go, { passive: true });
    }
    function scan() {
      document.querySelectorAll(
        'a[href^="product.html?id="], a[href="cart.html"], a[href="account.html"], a[href="login.html"]'
      ).forEach(bind);
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', scan);
    } else {
      scan();
    }
    var mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
  })();

})();
