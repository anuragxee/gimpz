/* ============================================================
   GIMPZ — BUY NOW SCRIPT
   Adds "Buy Now" button beside every "Add to Cart" button.
   ============================================================ */
(function () {
  const CART_KEYS = ['gimpz_cart', 'cart'];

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
    const count = (items || readCart()).reduce((sum, x) => sum + x.qty, 0);
    document.querySelectorAll('.cart-badge').forEach(b => {
      b.textContent = String(count);
      b.style.display = count > 0 ? 'inline-flex' : 'none';
    });
  }

  function addItemToCart(id, qty) {
    id = Number(id);
    qty = Number(qty || 1);
    if (!id) return;

    const items = readCart();
    const existing = items.find(x => x.id === id);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({ id: id, qty: qty });
    }
    saveCart(items);
  }

  function buyNow(id) {
    if (!id) return;
    addItemToCart(id, 1);
    window.location.href = 'cart.html';
  }

  function findProductId(btn) {
    // 1. Check button attributes
    if (btn.dataset.id) return Number(btn.dataset.id);
    if (btn.dataset.productId) return Number(btn.dataset.productId);

    // 2. Check closest card/section attributes
    const holder = btn.closest('[data-id], [data-product-id], .product-card, .product-item, article, .product-info');
    if (holder) {
      if (holder.dataset.id) return Number(holder.dataset.id);
      if (holder.dataset.productId) return Number(holder.dataset.productId);
    }

    // 3. Check link to product.html?id=...
    const card = btn.closest('.product-card, .product-item, article, li, div');
    if (card) {
      const link = card.querySelector('a[href*="product.html?id="]');
      if (link) {
        try {
          const url = new URL(link.getAttribute('href'), window.location.origin);
          const id = url.searchParams.get('id');
          if (id) return Number(id);
        } catch (e) {}
      }
    }

    // 4. On product.html read from URL
    if (window.location.pathname.includes('product.html')) {
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id');
      if (id) return Number(id);
    }

    return null;
  }

  function isAddToCartButton(btn) {
    if (!btn || btn.classList.contains('btn-buy-now') || btn.classList.contains('btn-buy-now-lg')) return false;
    const text = (btn.textContent || '').trim().toLowerCase();
    if (text === 'add to cart' || text.includes('add to cart')) return true;
    if (btn.dataset.addToCart !== undefined) return true;
    if (btn.classList.contains('add-to-cart-btn') || btn.classList.contains('add-to-cart')) return true;
    return false;
  }

  function enhanceButtons() {
    document.querySelectorAll('button, a.btn').forEach(btn => {
      if (!isAddToCartButton(btn)) return;
      if (btn.dataset.buyNowAdded === '1') return;

      const parent = btn.parentElement;
      if (!parent) return;

      // Mark as processed
      btn.dataset.buyNowAdded = '1';

      // Wrap in action row if not already
      let actionWrap = parent;
      const isOnDetailPage = window.location.pathname.includes('product.html');
      if (!isOnDetailPage && !parent.classList.contains('gimpz-card-actions')) {
        actionWrap = document.createElement('div');
        actionWrap.className = 'gimpz-card-actions';
        parent.insertBefore(actionWrap, btn);
        actionWrap.appendChild(btn);
      }

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.textContent = isOnDetailPage ? '⚡ Buy Now' : 'Buy Now';
      buyBtn.className = isOnDetailPage ? 'btn btn-primary btn-buy-now-lg' : 'btn-buy-now';

      buyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = findProductId(btn) || findProductId(buyBtn) || (isOnDetailPage ? new URLSearchParams(window.location.search).get('id') : null);
        if (!id) {
          alert('Could not detect product ID.');
          return;
        }
        buyNow(id);
      });

      actionWrap.appendChild(buyBtn);
    });
  }

  // Run after DOM loads and also whenever Supabase re-renders products
  window.addEventListener('DOMContentLoaded', enhanceButtons);
  setTimeout(enhanceButtons, 500);
  setTimeout(enhanceButtons, 1500);

  const observer = new MutationObserver(() => {
    enhanceButtons();
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Expose helper globally
  window.gimpzBuyNow = buyNow;
  window.gimpzAddToCartStorage = addItemToCart;

  updateBadges();
})();
