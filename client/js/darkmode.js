/* ============================================================
   VIBE — Dark Mode Manager (window.VibeDarkMode)
   ============================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'vibe-theme';

  function _applyTheme(dark) {
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    _updateIcons(dark);
  }

  function _updateIcons(dark) {
    // Query by class (preferred) and by known IDs (fallback for existing HTML)
    var sunIcons = document.querySelectorAll('.theme-icon-sun, #sun-icon, #sun-icon-mobile');
    var moonIcons = document.querySelectorAll('.theme-icon-moon, #moon-icon, #moon-icon-mobile');
    sunIcons.forEach(function (el) { el.style.display = dark ? 'block' : 'none'; });
    moonIcons.forEach(function (el) { el.style.display = dark ? 'none' : 'block'; });
  }

  function isDark() {
    return document.documentElement.classList.contains('dark');
  }

  function init() {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark') {
      _applyTheme(true);
    } else if (saved === 'light') {
      _applyTheme(false);
    } else {
      // System preference
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      _applyTheme(prefersDark);
    }

    // Wire up toggle buttons
    var toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) toggleBtn.addEventListener('click', toggle);
    var toggleBtnMobile = document.getElementById('theme-toggle-mobile');
    if (toggleBtnMobile) toggleBtnMobile.addEventListener('click', toggle);

    // Listen for system changes
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
        if (!localStorage.getItem(STORAGE_KEY)) {
          _applyTheme(e.matches);
        }
      });
    }
  }

  function toggle() {
    var nowDark = !isDark();
    _applyTheme(nowDark);
    localStorage.setItem(STORAGE_KEY, nowDark ? 'dark' : 'light');
    return nowDark;
  }

  function set(dark) {
    _applyTheme(dark);
    localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
  }

  window.VibeDarkMode = {
    init: init,
    toggle: toggle,
    set: set,
    isDark: isDark
  };
})();
