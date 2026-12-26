/* ============================================================
   GIMPZ — ADMIN REVIEWS & CUSTOM RATINGS
   Works inside admin.html dashboard using Supabase Auth token
   ============================================================ */
(function () {
  'use strict';

  var SB_URL = 'https://qyzevydprpkjslnesrxq.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5emV2eWRwcnBranNsbmVzcnhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1MTk2NDksImV4cCI6MjEwNzA5NTY0OX0.BE-ijSGGNmkQjaeSZ8RX6mQGMW5dY2Y2Gzj9vitRK0g';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getAdminToken() {
    try {
      var raw = localStorage.getItem('sb-qyzevydprpkjslnesrxq-auth-token');
      if (!raw) return null;
      var obj = JSON.parse(raw);
      return obj && obj.access_token ? obj.access_token : null;
    } catch (e) { return null; }
  }

  async function sbFetch(path, options) {
    options = options || {};
    var token = getAdminToken() || SB_KEY;
    var headers = Object.assign({
      'apikey': SB_KEY,
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    }, options.headers || {});
    var res = await fetch(SB_URL + path, Object.assign({}, options, { headers: headers }));
    if (!res.ok) {
      var txt = await res.text();
      throw new Error(txt || ('HTTP ' + res.status));
    }
    if (res.status === 204) return null;
    var ct = res.headers.get('content-type') || '';
    if (ct.indexOf('application/json') !== -1) return res.json();
    return res.text();
  }

  var productsCache = [];

  async function loadReviewsTab() {
    if (!$('tab-reviews')) return;
    await Promise.all([loadRatingsTable(), loadReviewsTable()]);
    await fillProductDropdowns();
  }

  /* ---------- PRODUCTS + CUSTOM RATINGS ---------- */
  async function fillProductDropdowns() {
    try {
      var rows = await sbFetch('/rest/v1/products?select=id,name,rating,stock&order=id.asc');
      productsCache = Array.isArray(rows) ? rows : [];
      var selAdd = $('arv-product-select');
      var selFilter = $('arv-filter-product');
      if (selAdd) {
        var cur = selAdd.value;
        selAdd.innerHTML = '<option value="">Choose product...</option>' +
          productsCache.map(function (p) {
            return '<option value="' + p.id + '">#' + p.id + ' — ' + esc(p.name) + '</option>';
          }).join('');
        if (cur) selAdd.value = cur;
      }
      if (selFilter) {
        var curF = selFilter.value;
        selFilter.innerHTML = '<option value="">All Products</option>' +
          productsCache.map(function (p) {
            return '<option value="' + p.id + '">#' + p.id + ' — ' + esc(p.name) + '</option>';
          }).join('');
        if (curF) selFilter.value = curF;
      }
    } catch (e) { console.error('Dropdown load failed:', e); }
  }

  async function loadRatingsTable() {
    var body = $('arv-ratings-body');
    if (!body) return;
    body.innerHTML = '<tr><td colspan="4" class="admin-empty">Loading products...</td></tr>';
    try {
      var rows = await sbFetch('/rest/v1/products?select=id,name,rating&order=id.asc');
      productsCache = Array.isArray(rows) ? rows : [];
      if (!productsCache.length) {
        body.innerHTML = '<tr><td colspan="4" class="admin-empty">No products found</td></tr>';
        return;
      }
      body.innerHTML = productsCache.map(function (p) {
        var val = (p.rating === null || p.rating === undefined) ? '' : p.rating;
        return '<tr>' +
          '<td>#' + p.id + '</td>' +
          '<td><strong>' + esc(p.name) + '</strong></td>' +
          '<td><input type="number" min="0" max="5" step="0.1" value="' + esc(val) + '" placeholder="e.g. 4.6" data-rating-input="' + p.id + '" style="width:96px;padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px;"></td>' +
          '<td><button type="button" class="admin-btn-sm" data-save-rating="' + p.id + '">Save Rating</button></td>' +
        '</tr>';
      }).join('');

      body.querySelectorAll('[data-save-rating]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var id = btn.getAttribute('data-save-rating');
          var inp = body.querySelector('[data-rating-input="' + id + '"]');
          var raw = inp ? inp.value.trim() : '';
          var ratingVal = raw === '' ? null : Number(raw);
          if (ratingVal !== null && (isNaN(ratingVal) || ratingVal < 0 || ratingVal > 5)) {
            alert('Rating must be between 0 and 5');
            return;
          }
          btn.disabled = true;
          btn.textContent = 'Saving...';
          try {
            await sbFetch('/rest/v1/products?id=eq.' + encodeURIComponent(id), {
              method: 'PATCH',
              headers: { 'Prefer': 'return=minimal' },
              body: JSON.stringify({ rating: ratingVal })
            });
            btn.textContent = '✓ Saved';
            setTimeout(function () { btn.textContent = 'Save Rating'; btn.disabled = false; }, 1200);
          } catch (err) {
            console.error(err);
            alert('Could not save rating');
            btn.textContent = 'Save Rating';
            btn.disabled = false;
          }
        });
      });
    } catch (err) {
      console.error(err);
      body.innerHTML = '<tr><td colspan="4" class="admin-empty">Failed to load products</td></tr>';
    }
  }

  /* ---------- REVIEWS / COMMENTS ---------- */
  async function loadReviewsTable() {
    var body = $('arv-reviews-body');
    if (!body) return;
    body.innerHTML = '<tr><td colspan="6" class="admin-empty">Loading reviews...</td></tr>';
    try {
      var filterPid = $('arv-filter-product') ? $('arv-filter-product').value : '';
      var url = '/rest/v1/reviews?select=*&order=created_at.desc';
      if (filterPid) url += '&product_id=eq.' + encodeURIComponent(filterPid);
      var rows = await sbFetch(url);
      rows = Array.isArray(rows) ? rows : [];
      if (!rows.length) {
        body.innerHTML = '<tr><td colspan="6" class="admin-empty">No reviews yet</td></tr>';
        return;
      }
      var nameMap = {};
      productsCache.forEach(function (p) { nameMap[String(p.id)] = p.name; });

      body.innerHTML = rows.map(function (r) {
        var pName = nameMap[String(r.product_id)] || ('Product #' + r.product_id);
        var stars = '★'.repeat(Math.max(1, Math.min(5, Math.round(Number(r.rating) || 5))));
        var dt = '';
        try { dt = new Date(r.created_at).toLocaleDateString('en-IN'); } catch (e) {}
        var badge = r.status === 'Published'
          ? '<span class="status-pill status-delivered">Published</span>'
          : '<span class="status-pill status-pending">Hidden</span>';
        return '<tr>' +
          '<td><small>#' + esc(r.product_id) + '</small><br><strong>' + esc(pName) + '</strong></td>' +
          '<td><strong>' + esc(r.user_name || 'Anonymous') + '</strong></td>' +
          '<td><span style="color:#f59e0b">' + stars + '</span><br><small>' + esc(r.rating) + '/5</small></td>' +
          '<td><strong>' + esc(r.title || '') + '</strong><br><small>' + esc(r.comment || '') + '</small></td>' +
          '<td>' + badge + '<br><small>' + esc(dt) + '</small></td>' +
          '<td style="text-align:right;white-space:nowrap">' +
            '<button type="button" class="admin-btn-sm" data-toggle-review="' + r.id + '" data-status="' + (r.status === 'Published' ? 'Hidden' : 'Published') + '">' + (r.status === 'Published' ? 'Hide' : 'Publish') + '</button> ' +
            '<button type="button" class="admin-btn-sm" data-delete-review="' + r.id + '" style="background:#fee2e2;color:#b91c1c;border-color:#fecaca;">Delete</button>' +
          '</td>' +
        '</tr>';
      }).join('');

      body.querySelectorAll('[data-toggle-review]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var id = btn.getAttribute('data-toggle-review');
          var st = btn.getAttribute('data-status');
          btn.disabled = true;
          try {
            await sbFetch('/rest/v1/reviews?id=eq.' + encodeURIComponent(id), {
              method: 'PATCH',
              headers: { 'Prefer': 'return=minimal' },
              body: JSON.stringify({ status: st })
            });
            await loadReviewsTable();
          } catch (e) { alert('Could not update review'); btn.disabled = false; }
        });
      });

      body.querySelectorAll('[data-delete-review]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          if (!confirm('Delete this review?')) return;
          var id = btn.getAttribute('data-delete-review');
          btn.disabled = true;
          try {
            await sbFetch('/rest/v1/reviews?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
            await loadReviewsTable();
          } catch (e) { alert('Could not delete review'); btn.disabled = false; }
        });
      });
    } catch (err) {
      console.error(err);
      body.innerHTML = '<tr><td colspan="6" class="admin-empty">Failed to load reviews</td></tr>';
    }
  }

  async function handleAddReview(e) {
    e.preventDefault();
    var btn = $('arv-add-btn');
    var st = $('arv-add-status');
    var pid = $('arv-product-select').value;
    var name = ($('arv-name').value || '').trim();
    var rating = Number($('arv-rating').value);
    var title = ($('arv-title').value || '').trim();
    var comment = ($('arv-comment').value || '').trim();
    var alsoSetProduct = $('arv-set-product-rating') && $('arv-set-product-rating').checked;

    st.textContent = '';
    st.className = 'admin-form-status';
    if (!pid) { st.textContent = 'Select a product'; st.className = 'admin-form-status err'; return; }
    if (!name) { st.textContent = 'Enter reviewer name'; st.className = 'admin-form-status err'; return; }
    if (isNaN(rating) || rating < 1 || rating > 5) { st.textContent = 'Rating must be 1 to 5'; st.className = 'admin-form-status err'; return; }
    if (!comment) { st.textContent = 'Enter comment'; st.className = 'admin-form-status err'; return; }

    btn.disabled = true;
    btn.textContent = 'Adding...';
    try {
      await sbFetch('/rest/v1/reviews', {
        method: 'POST',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          product_id: Number(pid),
          user_id: 'admin',
          user_name: name,
          rating: rating,
          title: title || null,
          comment: comment,
          status: 'Published'
        })
      });
      if (alsoSetProduct) {
        await sbFetch('/rest/v1/products?id=eq.' + encodeURIComponent(pid), {
          method: 'PATCH',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({ rating: rating })
        });
      }
      st.textContent = '✓ Review added';
      st.className = 'admin-form-status ok';
      $('arv-name').value = '';
      $('arv-title').value = '';
      $('arv-comment').value = '';
      await loadReviewsTable();
      await loadRatingsTable();
    } catch (err) {
      console.error(err);
      st.textContent = 'Could not add review';
      st.className = 'admin-form-status err';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Add Comment / Review';
    }
  }

  function bindEvents() {
    var addForm = $('arv-add-form');
    if (addForm) addForm.addEventListener('submit', handleAddReview);
    var filterSel = $('arv-filter-product');
    if (filterSel) filterSel.addEventListener('change', loadReviewsTable);
    var refreshBtn = $('arv-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', loadReviewsTab);
  }

  /* Hook into admin tab switching */
  function init() {
    bindEvents();
    document.querySelectorAll('.admin-nav-btn[data-tab="reviews"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTimeout(loadReviewsTab, 50);
      });
    });
    var obs = new MutationObserver(function () {
      var dash = $('dashboard');
      if (dash && dash.style.display !== 'none' && !window._arvBooted) {
        window._arvBooted = true;
        if ($('tab-reviews') && $('tab-reviews').style.display !== 'none') loadReviewsTab();
      }
    });
    var dashEl = $('dashboard');
    if (dashEl) obs.observe(dashEl, { attributes: true, attributeFilter: ['style'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
