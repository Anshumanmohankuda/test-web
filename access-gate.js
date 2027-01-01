/* FRONTEND FLOW PROTOTYPE ONLY.
   This session flag demonstrates navigation. It is NOT secure authentication.
   Production access must be enforced by Cloudflare Worker sessions on every protected API.
*/
(function () {
  const KEY = 'storyteller_demo_reader_session';
  function isLoggedIn() { return sessionStorage.getItem(KEY) === 'active'; }
  function loginUrl(next) { return 'login.html?next=' + encodeURIComponent(next || 'books.html'); }
  function requireLogin(next) {
    if (!isLoggedIn()) { location.replace(loginUrl(next || (location.pathname.split('/').pop() + location.search))); return false; }
    return true;
  }
  function protectLinks(selector) {
    document.querySelectorAll(selector).forEach(function (link) {
      const target = link.getAttribute('href');
      if (!target || target.startsWith('preview.html')) return;
      link.addEventListener('click', function (event) {
        if (!isLoggedIn()) { event.preventDefault(); location.href = loginUrl(target); }
      });
    });
  }
  window.StorytellerAccess = {
    isLoggedIn, loginUrl, requireLogin,
    demoLogin: function () { sessionStorage.setItem(KEY, 'active'); },
    logout: function () { sessionStorage.removeItem(KEY); },
    protectLinks
  };
})();
