/* GIMPZ — deferred chat + marquee clone + year */
(function () {
  function init() {
    var yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    var track = document.querySelector('.topbar-marquee-track');
    if (track && track.dataset.cloned !== '1') {
      track.dataset.cloned = '1';
      track.innerHTML += track.innerHTML;
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  var tawkLoaded = false;
  function loadTawk() {
    if (tawkLoaded) return;
    tawkLoaded = true;
    var Tawk_API = window.Tawk_API || {}, Tawk_LoadStart = new Date();
    window.Tawk_API = Tawk_API;
    var s1 = document.createElement('script');
    var s0 = document.getElementsByTagName('script')[0];
    s1.async = true;
    s1.src = 'https://embed.tawk.to/6ad24d45a5f76b34ccd3a1b5/1k52nrmqj';
    s1.charset = 'UTF-8';
    s1.setAttribute('crossorigin', '*');
    s0.parentNode.insertBefore(s1, s0);
  }

  function removeListeners() {
    window.removeEventListener('scroll', triggerLoad);
    window.removeEventListener('click', triggerLoad);
    window.removeEventListener('touchstart', triggerLoad);
    window.removeEventListener('keydown', triggerLoad);
    window.removeEventListener('mousemove', triggerLoad);
  }
  function triggerLoad() {
    loadTawk();
    removeListeners();
  }

  window.addEventListener('scroll', triggerLoad, { passive: true });
  window.addEventListener('click', triggerLoad, { passive: true });
  window.addEventListener('touchstart', triggerLoad, { passive: true });
  window.addEventListener('keydown', triggerLoad, { passive: true });
  window.addEventListener('mousemove', triggerLoad, { passive: true });
  setTimeout(triggerLoad, 12000);
})();
