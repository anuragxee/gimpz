(function () {
  var CART_KEYS = ['gimpz_cart', 'cart'];
  if (!document.getElementById('gimpz-buy-now-styles')) {
    var style = document.createElement('style');
    style.id = 'gimpz-buy-now-styles';
    style.textContent =
      '.gimpz-card-actions{display:flex!important;gap:6px!important;margin-top:8px!important;width:100%!important}' +
      '.gimpz-card-actions>button,.gimpz-card-actions>a{flex:1 1 0%!important;margin:0!important;padding:8px 4px!important;font-size:.72rem!important;font-weight:700!important;white-space:nowrap!important;border-radius:8px!important;cursor:pointer!important;text-align:center!important;display:inline-flex!important;align-items:center!important;justify-content:center!important}' +
      '.btn-buy-now{background:linear-gradient(135deg,#2563eb,#1d4ed8)!important;color:#fff!important;border:none!important;box-shadow:0 3px 10px rgba(37,99,235,.28)!important;transition:.18s ease!important}' +
      '.btn-buy-now:hover{background:linear-gradient(135deg,#1d4ed8,#1e40af)!important;transform:translateY(-1px)!important;box-shadow:0 6px 14px rgba(37,99,235,.38)!important}' +
      '.btn-buy-now-lg{background:linear-gradient(135deg,#2563eb,#1d4ed8)!important;color:#fff!important;border:none!important;font-weight:700!important;box-shadow:0 6px 18px rgba(37,99,235,.3)!important;padding:12px 20px!important;border-radius:10px!important;cursor:pointer!important}' +
      '.btn-buy-now-lg:hover{background:linear-gradient(135deg,#1d4ed8,#1e40af)!important;transform:translateY(-1px)!important}';
    document.head.appendChild(style);
  }
  function readCart() {
    for (var i = 0; i < CART_KEYS.length; i++) {
      try {
        var raw = localStorage.getItem(CART_KEYS[i]);
        if (!raw) continue;
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map(function (x) { return { id: Number(x.id != null ? x.id : x.product_id), qty: Number(x.qty != null ? x.qty : (x.quantity != null ? x.quantity : 1)) }; }).filter(function (x) { return x.id && x.qty > 0; });
        }
        if (parsed && typeof parsed === 'object') {
          return Object.keys(parsed).map(function (k) { var v = parsed[k]; return { id: Number(k), qty: Number(typeof v === 'object' ? (v.qty != null ? v.qty : (v.quantity != null ? v.quantity : 1)) : v) }; }).filter(function (x) { return x.id && x.qty > 0; });
        }
      } catch (e) {}
    }
    return [];
  }
  function saveCart(items) {
    var clean = items.map(function (x) { return { id: Number(x.id), qty: Number(x.qty) }; });
    CART_KEYS.forEach(function (k) { try { localStorage.setItem(k, JSON.stringify(clean)); } catch (e) {} });
    updateBadges(clean);
  }
  function updateBadges(items) {
    var list = items || readCart(), count = list.reduce(function (s, x) { return s + x.qty; }, 0);
    document.querySelectorAll('.cart-badge').forEach(function (b) { b.textContent = String(count); b.style.display = count > 0 ? 'inline-flex' : 'none'; });
  }
  function addItemToCart(id, qty) {
    id = Number(id); qty = Number(qty || 1); if (!id) return false;
    var items = readCart(), ex = items.find(function (x) { return x.id === id; });
    if (ex) ex.qty += qty; else items.push({ id: id, qty: qty });
    saveCart(items); return true;
  }
  function buyNow(id) { if (!id) return; addItemToCart(id, 1); window.location.href = 'cart.html'; }
  function findProductId(btn) {
    if (!btn) return null;
    if (btn.dataset) { if (btn.dataset.id) return Number(btn.dataset.id); if (btn.dataset.productId) return Number(btn.dataset.productId); }
    var oc = btn.getAttribute('onclick') || '', m = oc.match(/\((\d+)/); if (m) return Number(m[1]);
    var holder = btn.closest('[data-id],[data-product-id],.product-card,.product-item,article');
    if (holder) { if (holder.dataset.id) return Number(holder.dataset.id); if (holder.dataset.productId) return Number(holder.dataset.productId); }
    var scope = btn.closest('.product-card,.product-item,article,.card,div');
    if (scope) {
      var link = scope.querySelector('a[href*="product.html?id="],a[href*="?id="]');
      if (link) { try { var u = new URL(link.getAttribute('href'), window.location.origin), id = u.searchParams.get('id'); if (id) return Number(id); } catch (e) {} }
    }
    if (window.location.pathname.indexOf('product.html') !== -1) { var id = new URLSearchParams(window.location.search).get('id'); if (id) return Number(id); }
    return null;
  }
  function isAddToCartButton(btn) {
    if (!btn || btn.dataset.buyNowAdded === '1') return false;
    if (btn.classList.contains('btn-buy-now') || btn.classList.contains('btn-buy-now-lg')) return false;
    var t = (btn.textContent || '').trim().toLowerCase();
    if (t === 'add to cart' || t.indexOf('add to cart') !== -1) return true;
    if (btn.classList.contains('add-to-cart-btn') || btn.classList.contains('add-to-cart')) return true;
    return false;
  }
  function enhanceButtons() {
    var root = document.querySelector('#productGrid,.product-grid,main') || document.body;
    root.querySelectorAll('button,a').forEach(function (btn) {
      if (!isAddToCartButton(btn)) return;
      var parent = btn.parentElement; if (!parent) return;
      btn.dataset.buyNowAdded = '1';
      var isDetail = window.location.pathname.indexOf('product.html') !== -1, wrap = parent;
      if (!isDetail && !parent.classList.contains('gimpz-card-actions')) {
        wrap = document.createElement('div'); wrap.className = 'gimpz-card-actions';
        parent.insertBefore(wrap, btn); wrap.appendChild(btn);
      }
      var buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = isDetail ? 'btn btn-primary btn-buy-now-lg' : 'btn-buy-now';
      buyBtn.textContent = isDetail ? '⚡ Buy Now' : 'Buy Now';
      buyBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var id = findProductId(btn) || findProductId(buyBtn);
        if (!id) { alert('Could not detect product ID. Please open the product page.'); return; }
        buyNow(id);
      });
      if (isDetail) parent.insertBefore(buyBtn, btn.nextSibling); else wrap.appendChild(buyBtn);
    });
  }
  var timer = null;
  function schedule() { clearTimeout(timer); timer = setTimeout(enhanceButtons, 60); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule); else schedule();
  setTimeout(schedule, 400); setTimeout(schedule, 1200);
  var grid = document.querySelector('#productGrid,.product-grid');
  if (grid) new MutationObserver(schedule).observe(grid, { childList: true, subtree: true });
  window.gimpzBuyNow = buyNow; window.gimpzAddToCartStorage = addItemToCart;
  updateBadges();
})();
