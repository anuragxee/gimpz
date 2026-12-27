/* ============================================================
   GIMPZ — ADMIN: UPI SETTINGS (self-injecting, standalone)
   Adds a "UPI Settings" tab to the admin panel without touching
   admin.js / admin.css / admin-reviews.js.
   Reads and writes the Supabase table: site_settings (id = 1).
   ============================================================ */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://qyzevydprpkjslnesrxq.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5emV2eWRwcnBranNsbmVzcnhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1MTk2NDksImV4cCI6MjEwNzA5NTY0OX0.BE-ijSGGNmkQjaeSZ8RX6mQGMW5dY2Y2Gzj9vitRK0g';
  var AUTH_KEY = 'gimpz_admin_session';

  var injected = false;
  var refreshInFlight = null;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getSession() {
    try {
      var raw = localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function refreshSession(session) {
    if (!session || !session.refresh_token) return Promise.reject(new Error('No refresh token'));
    if (refreshInFlight) return refreshInFlight;

    refreshInFlight = fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { 'apikey': SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data.error_description || data.msg || 'Refresh failed');
          return data;
        });
      })
      .then(function (data) {
        var newSession = {
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          user: {
            id: (data.user && data.user.id) || (session.user && session.user.id),
            email: (data.user && data.user.email) || (session.user && session.user.email)
          }
        };
        try { localStorage.setItem(AUTH_KEY, JSON.stringify(newSession)); } catch (e) {}
        refreshInFlight = null;
        return newSession;
      })
      .catch(function (err) {
        refreshInFlight = null;
        throw err;
      });

    return refreshInFlight;
  }

  function apiHeaders() {
    var session = getSession();
    var token = (session && session.access_token) ? session.access_token : SUPABASE_ANON_KEY;
    return {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  }

  function authFetch(url, options) {
    options = options || {};
    return fetch(url, options).then(function (res) {
      if (res.status !== 401) return res;
      var session = getSession();
      if (!session || !session.refresh_token) return res;
      return refreshSession(session).then(function (newSession) {
        var newOptions = {};
        for (var k in options) if (Object.prototype.hasOwnProperty.call(options, k)) newOptions[k] = options[k];
        newOptions.headers = {};
        var oh = options.headers || {};
        for (var hk in oh) if (Object.prototype.hasOwnProperty.call(oh, hk)) newOptions.headers[hk] = oh[hk];
        newOptions.headers['Authorization'] = 'Bearer ' + newSession.access_token;
        newOptions.headers['apikey'] = SUPABASE_ANON_KEY;
        return fetch(url, newOptions);
      }).catch(function () { return res; });
    });
  }

  function showStatus(el, msg, type) {
    if (!el) return;
    el.textContent = msg;
    el.className = el.className.replace(/\b(ok|err)\b/g, '').trim();
    if (type) el.classList.add(type);
  }

  var NAV_ICON =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="2" y="5" width="20" height="14" rx="2"/>' +
      '<path d="M2 10h20"/>' +
      '<circle cx="7" cy="15" r="1.2" fill="currentColor" stroke="none"/>' +
      '<circle cx="11" cy="15" r="1.2" fill="currentColor" stroke="none"/>' +
    '</svg>';

  function inject() {
    if (injected) return;
    var nav = document.querySelector('.admin-nav');
    if (!nav) return;
    if (nav.querySelector('[data-tab="settings"]')) { injected = true; return; }

    var btn = document.createElement('button');
    btn.className = 'admin-nav-btn';
    btn.setAttribute('data-tab', 'settings');
    btn.type = 'button';
    btn.innerHTML = NAV_ICON + 'UPI Settings';
    nav.appendChild(btn);

    var main = document.querySelector('.admin-main');
    if (main) {
      var section = document.createElement('section');
      section.className = 'admin-tab';
      section.id = 'tab-settings';
      section.style.display = 'none';
      section.innerHTML =
        '<div class="admin-card">' +
          '<div class="admin-card-head">' +
            '<h2>UPI Payment Settings</h2>' +
            '<button class="admin-btn-sm" id="gz-upi-refresh-btn" type="button">Refresh</button>' +
          '</div>' +
          '<div style="padding:14px 22px;background:#fafbfd;border-bottom:1px solid #e2e8f0;">' +
            '<p style="margin:0;font-size:.83rem;color:#475569;">' +
              'Set the UPI ID and optional QR image shown to customers who choose UPI payment. ' +
              'These values appear on the order-success page. Changes take effect immediately for new orders.' +
            '</p>' +
          '</div>' +
          '<form id="gz-upi-form" class="admin-form" style="padding:22px;">' +
            '<div class="admin-field">' +
              '<label for="gz-upi-id">UPI ID *</label>' +
              '<input type="text" id="gz-upi-id" placeholder="yourname@ybl" autocomplete="off" required>' +
              '<small>Example: yourname@ybl or 9876543210@paytm. This is the UPI address customers pay to.</small>' +
            '</div>' +
            '<div class="admin-field">' +
              '<label for="gz-upi-qr-url">Custom QR Image URL (optional)</label>' +
              '<input type="url" id="gz-upi-qr-url" placeholder="https://..." autocomplete="off">' +
              '<small>Leave empty to auto-generate a QR code from the UPI ID. If you already have a QR image uploaded somewhere, paste its direct image URL here.</small>' +
            '</div>' +
            '<div class="admin-field">' +
              '<label>Live Preview</label>' +
              '<div id="gz-upi-preview" style="border:1px dashed #cbd5e1;border-radius:10px;padding:18px;text-align:center;background:#fafbfd;min-height:120px;">' +
                '<p style="color:#94a3b8;font-size:.85rem;margin:0;">Enter a UPI ID to see the QR preview</p>' +
              '</div>' +
            '</div>' +
            '<div class="admin-form-actions">' +
              '<button type="button" class="admin-btn-ghost" id="gz-upi-cancel">Cancel</button>' +
              '<button type="submit" class="btn btn-primary" id="gz-upi-save">Save UPI Settings</button>' +
            '</div>' +
            '<p class="admin-form-status" id="gz-upi-status"></p>' +
          '</form>' +
        '</div>';
      main.appendChild(section);
    }

    btn.addEventListener('click', function () {
      document.querySelectorAll('.admin-nav-btn').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      document.querySelectorAll('.admin-tab').forEach(function (t) {
        t.style.display = 'none';
      });
      var sec = $('tab-settings');
      if (sec) sec.style.display = 'block';
      var titleEl = $('pageTitle');
      if (titleEl) titleEl.textContent = 'UPI Settings';
      var sb = $('adminSidebar');
      if (sb) sb.classList.remove('open');
      loadSettings();
    });

    var form = $('gz-upi-form');
    if (form) form.addEventListener('submit', saveSettings);
    var refreshBtn = $('gz-upi-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', loadSettings);
    var cancelBtn = $('gz-upi-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', function () {
      var st = $('gz-upi-status'); if (st) showStatus(st, '', '');
      loadSettings();
    });
    var idInput = $('gz-upi-id');
    var qrInput = $('gz-upi-qr-url');
    if (idInput) idInput.addEventListener('input', updatePreview);
    if (qrInput) qrInput.addEventListener('input', updatePreview);

    injected = true;
  }

  function loadSettings() {
    var idEl = $('gz-upi-id'), qrEl = $('gz-upi-qr-url'), st = $('gz-upi-status');
    if (!idEl) return;
    if (st) showStatus(st, 'Loading...', '');
    authFetch(SUPABASE_URL + '/rest/v1/site_settings?select=upi_id,qr_image_url&id=eq.1&limit=1', {
      headers: apiHeaders()
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + (t || '')); });
      return r.json();
    }).then(function (rows) {
      var row = Array.isArray(rows) && rows[0] ? rows[0] : {};
      idEl.value = row.upi_id || '';
      if (qrEl) qrEl.value = row.qr_image_url || '';
      updatePreview();
      if (st) showStatus(st, row.upi_id ? 'Loaded current settings.' : 'No UPI ID saved yet. Enter one and click Save.', row.upi_id ? 'ok' : '');
    }).catch(function (err) {
      console.error('[GIMPZ admin-settings] load failed:', err);
      if (st) showStatus(st, 'Could not load settings. Make sure the site_settings table exists (run the SQL in Supabase).', 'err');
    });
  }

  function updatePreview() {
    var preview = $('gz-upi-preview');
    if (!preview) return;
    var idEl = $('gz-upi-id'), qrEl = $('gz-upi-qr-url');
    var upiId = idEl ? idEl.value.trim() : '';
    var qrUrl = qrEl ? qrEl.value.trim() : '';
    if (!upiId && !qrUrl) {
      preview.innerHTML = '<p style="color:#94a3b8;font-size:.85rem;margin:0;">Enter a UPI ID to see the QR preview</p>';
      return;
    }
    var qrSrc;
    if (qrUrl) {
      qrSrc = qrUrl;
    } else {
      var upiUri = 'upi://pay?pa=' + encodeURIComponent(upiId) + '&pn=GIMPZ&cu=INR';
      qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(upiUri);
    }
    preview.innerHTML =
      '<img id="gz-upi-preview-img" src="' + esc(qrSrc) + '" alt="UPI QR preview" style="width:200px;height:200px;display:block;margin:0 auto;border-radius:8px;background:#fff;">' +
      '<p style="margin:10px 0 0;font-size:.85rem;color:#475569;"><strong>UPI ID:</strong> ' + esc(upiId || '(using custom QR)') + '</p>';
    var img = $('gz-upi-preview-img');
    if (img) img.addEventListener('error', function () {
      preview.innerHTML = '<p style="color:#dc2626;font-size:.85rem;margin:0;">Could not load QR image. Check the URL (must be a direct image link).</p>';
    });
  }

  function saveSettings(e) {
    e.preventDefault();
    var btn = $('gz-upi-save'), st = $('gz-upi-status');
    var idEl = $('gz-upi-id'), qrEl = $('gz-upi-qr-url');
    if (!idEl) return;
    var upiId = idEl.value.trim();
    var qrUrl = qrEl ? qrEl.value.trim() : '';
    if (!upiId) { showStatus(st, 'UPI ID is required.', 'err'); return; }
    if (upiId.indexOf('@') === -1) { showStatus(st, 'UPI ID must contain "@" (e.g. name@bank).', 'err'); return; }
    if (qrUrl && !/^https?:\/\//i.test(qrUrl)) { showStatus(st, 'QR Image URL must start with http:// or https://', 'err'); return; }
    var session = getSession();
    var adminEmail = (session && session.user && session.user.email) || null;
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }
    showStatus(st, '', '');
    authFetch(SUPABASE_URL + '/rest/v1/site_settings', {
      method: 'POST',
      headers: (function () {
        var h = apiHeaders();
        h['Prefer'] = 'resolution=merge-duplicates,return=representation';
        return h;
      })(),
      body: JSON.stringify({
        id: 1,
        upi_id: upiId,
        qr_image_url: qrUrl || null,
        updated_at: new Date().toISOString(),
        updated_by: adminEmail
      })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + (t || '')); });
      return r.json();
    }).then(function () {
      showStatus(st, '✓ UPI settings saved. Order-success page will use these for new UPI orders.', 'ok');
      updatePreview();
      setTimeout(function () { if (st) showStatus(st, '', ''); }, 5000);
    }).catch(function (err) {
      console.error('[GIMPZ admin-settings] save failed:', err);
      var msg = String((err && err.message) || 'Save failed');
      if (msg.indexOf('404') !== -1 || msg.indexOf('42P01') !== -1 || msg.indexOf('site_settings') !== -1) {
        msg = 'Save failed: site_settings table missing. Run the SQL in Supabase.';
      } else if (msg.indexOf('401') !== -1 || msg.indexOf('403') !== -1) {
        msg = 'Save failed: admin session expired. Please sign out and sign in again.';
      }
      showStatus(st, msg, 'err');
    }).then(function () {
      if (btn) { btn.disabled = false; btn.textContent = 'Save UPI Settings'; }
    });
  }

  function boot() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { setTimeout(inject, 0); });
    } else {
      setTimeout(inject, 0);
    }
    setTimeout(inject, 500);
  }

  boot();
})();
