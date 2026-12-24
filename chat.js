/* GIMPZ — Lazy-load Tawk.to chat after page load to improve LCP & Performance */
window.addEventListener('load', function () {
  setTimeout(function () {
    var Tawk_API = Tawk_API || {}, Tawk_LoadStart = new Date();
    var s1 = document.createElement('script');
    var s0 = document.getElementsByTagName('script')[0];
    s1.async = true;
    s1.src = 'https://embed.tawk.to/6ad24d45a5f76b34ccd3a1b5/1k52nrmqj';
    s1.charset = 'UTF-8';
    s1.setAttribute('crossorigin', '*');
    s0.parentNode.insertBefore(s1, s0);
  }, 3500);
});
