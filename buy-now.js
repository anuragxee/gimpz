/* ============================================================
   GIMPZ — BUY NOW + ADD TO CART (Optimized v2)
   Works on index.html, new-arrivals.html, best-sellers.html,
   and product.html with dynamically loaded Supabase products.
   ============================================================ */
(function () {
  const CART_KEYS = ['gimpz_cart', 'cart'];

  /* ---------- Inject Styles ---------- */
  if (!document.getElementById('gimpz-buy-now-styles')) {
    const style = document.createElement('style');
    style.id = 'gimpz-buy-now-styles';
    style.textContent = `
      .gimpz-card-actions {
        display: flex !important;
        gap: 6px !important;
        margin-top: 8px !important;
        width: 100% !important;
      }
      .gimpz-card-actions > button,
      .gimpz-card-actions > a {
        flex: 1 1 0% !important;
        margin: 0 !important;
        padding: 8px 4px !important;
        font-size: 0.72rem !important;
        font-weight: 700 !important;
        white-space: nowrap !important;
        border-radius: 8px !important;
        cursor: pointer !important;
        text-align: center !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      .btn-buy-now {
        background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
        color: #ffffff !important;
        border: none !important;
        box-shadow: 0 3px 10px rgba(37, 99, 235, 0.28) !important;
        transition: 0.18s ease !important;
      }
      .btn-buy-now:hover {
        background: linear-gradient(135deg, #1d4ed8, #1e40af) !important;
        transform: translateY(-1px) !important;
        box-shadow: 0 6px 14px rgba(37, 99, 235, 0.38) !important;
      }
      .btn-buy-now-lg {
        background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
        color: #ffffff !important;
        border: none !important;
        font-weight: 700 !important;
        box-shadow: 0 6px 18px rgba(37, 99, 235, 0.3) !important;
        transition: 0.18s ease !important;
        padding: 12px 20px !important;
        border-radius: 10px !important;
        cursor: pointer !important;
      }
      .btn-buy-now-lg:hover {
        background: linear-gradient(135deg, #1d4ed8, #1e40af) !important;
        transform: translateY(-1px) !important;
      }
    `;
    document.head.appendChild(style);
  }

  /* ---------- Cart Storage ---------- */
  function readCart() {
    for (const k of CART_KEYS) {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map(x => ({
            id: Number(x.id ?? x.product_id),
            qty: Number(x.qty ?? x.quantity ?? 1)
          })).filter(x => x.id && x.qty > 0);
        }
        if (parsed && typeof parsed === 'object') {
          return Object.entries(parsed).map(([key, val]) => ({
            id: Number(key),
            qty: Number(typeof val === 'object' ? (val.qty ?? val.quantity ?? 1) : val)
          })).filter(x => x.id && x.qty > 0);
        }
      } catch (e) {}
    }
    return [];
  }

  function saveCart(items) {
    const clean = items.map(x => ({ id: Number(x.id), qty: Number(x.qty) }));
    CART_KEYS.forEach(k => {
      try { localStorage.setItem(k, JSON.stringify(clean)); } catch (e) {}
    });
    updateBadges(clean);
  }

  function updateBadges(items) {
    const list = items || readCart();
    const count = list.reduce((sum, x) => sum + x.qty, 0);
    document.querySelectorAll('.cart-badge').forEach(b => {
      b.textContent = String(count);
      b.style.display = count > 0 ? 'inline-flex' : 'none';
    });
  }

  function addItemToCart(id, qty) {
    id = Number(id);
    qty = Number(qty || 1);
    if (!id) return false;
    const items = readCart();
    const existing = items.find(x => x.id === id);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({ id, qty });
    }
    saveCart(items);
    return true;
  }

  function buyNow(id) {
    if (!id) return;
    addItemToCart(id, 1);
    window.location.href = 'cart.html';
  }

  /* ---------- Find Product ID ---------- */
  function findProductId(btn) {
    if (!btn) return null;

    if (btn.dataset) {
      if (btn.dataset.id) return Number(btn.dataset.id);
      if (btn.dataset.productId) return Number(btn.dataset.productId);
    }

    const onclickStr = btn.getAttribute('onclick') || '';
    const match = onclickStr.match(/\((\d+)/);
    if (match) return Number(match[1]);

    const holder = btn.closest('[data-id], [data-product-id], .product-card, .product-item, article');
    if (holder) {
      if (holder.dataset.id) return Number(holder.dataset.id);
      if (holder.dataset.productId) return Number(holder.dataset.productId);
    }

    const scope = btn.closest('.product-card, .product-item, article, .card, div');
    if (scope) {
      const link = scope.querySelector('a[href*="product.html?id="], a[href*="?id="]');
      if (link) {
        try {
          const url = new URL(link.getAttribute('href'), window.location.origin);
          const id = url.searchParams.get('id');
          if (id) return Number(id);
        } catch (e) {}
      }
    }

    if (window.location.pathname.includes('product.html')) {
      const id = new URLSearchParams(window.location.search).get('id');
      if (id) return Number(id);
    }

    return null;
  }

  function isAddToCartButton(btn) {
    if (!btn) return false;
    if (btn.dataset.buyNowAdded === '1') return false;
    if (btn.classList.contains('btn-buy-now') || btn.classList.contains('btn-buy-now-lg')) return false;

    const text = (btn.textContent || '').trim().toLowerCase();
    if (text === 'add to cart' || text.includes('add to cart')) return true;
    if (btn.classList.contains('add-to-cart-btn') || btn.classList.contains('add-to-cart')) return true;
    return false;
  }

  /* ---------- Enhance Buttons ---------- */
  function enhanceButtons() {
    const root = document.querySelector('#productGrid, .product-grid, main') || document.body;
    root.querySelectorAll('button, a').forEach(btn => {
      if (!isAddToCartButton(btn)) return;

      const parent = btn.parentElement;
      if (!parent) return;

      btn.dataset.buyNowAdded = '1';
      const isDetailPage = window.location.pathname.includes('product.html');
      let actionWrap = parent;

      if (!isDetailPage && !parent.classList.contains('gimpz-card-actions')) {
        actionWrap = document.createElement('div');
        actionWrap.className = 'gimpz-card-actions';
        parent.insertBefore(actionWrap, btn);
        actionWrap.appendChild(btn);
      }

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = isDetailPage ? 'btn btn-primary btn-buy-now-lg' : 'btn-buy-now';
      buyBtn.textContent = isDetailPage ? '⚡ Buy Now' : 'Buy Now';

      buyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = findProductId(btn) || findProductId(buyBtn);
        if (!id) {
          alert('Could not detect product ID. Please open the product page.');
          return;
        }
        buyNow(id);
      });

      if (isDetailPage) {
        parent.insertBefore(buyBtn, btn.nextSibling);
      } else {
        actionWrap.appendChild(buyBtn);
      }
    });
  }

  /* ---------- Debounced Run + Scoped Observer ---------- */
  let timer = null;
  function scheduleEnhance() {
    clearTimeout(timer);
    timer = setTimeout(enhanceButtons, 60);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleEnhance);
  } else {
    scheduleEnhance();
  }

  setTimeout(scheduleEnhance, 400);
  setTimeout(scheduleEnhance, 1200);

  const targetGrid = document.querySelector('#productGrid, .product-grid');
  if (targetGrid) {
    const gridObs = new MutationObserver(scheduleEnhance);
    gridObs.observe(targetGrid, { childList: true, subtree: true });
  }

  window.gimpzBuyNow = buyNow;
  window.gimpzAddToCartStorage = addItemToCart;
  updateBadges();
})();
