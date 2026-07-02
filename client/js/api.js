/* ============================================================
   VIBE — API Client (window.VibeAPI)
   ============================================================ */
(function () {
  'use strict';

  var accessToken = null;
  var isRefreshing = false;
  var refreshQueue = [];

  /* ---------- Token Management ---------- */
  function setToken(token) {
    accessToken = token;
    if (localStorage.getItem('vibe-remember') === 'true') {
      localStorage.setItem('vibe-token', token);
    }
  }

  function getToken() {
    return accessToken;
  }

  function clearToken() {
    accessToken = null;
    localStorage.removeItem('vibe-token');
    localStorage.removeItem('vibe-remember');
  }

  /* ---------- Refresh Token ---------- */
  function refreshToken() {
    if (isRefreshing) {
      return new Promise(function (resolve, reject) {
        refreshQueue.push({ resolve: resolve, reject: reject });
      });
    }
    isRefreshing = true;
    return fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        isRefreshing = false;
        if (data.success && data.data && data.data.accessToken) {
          setToken(data.data.accessToken);
          refreshQueue.forEach(function (p) { p.resolve(data.data.accessToken); });
          refreshQueue = [];
          return data.data.accessToken;
        }
        throw new Error('Refresh failed');
      })
      .catch(function (err) {
        isRefreshing = false;
        refreshQueue.forEach(function (p) { p.reject(err); });
        refreshQueue = [];
        clearToken();
        if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
          window.location.href = '/index.html';
        }
        throw err;
      });
  }

  /* ---------- Core Request ---------- */
  function request(url, options) {
    options = options || {};
    options.credentials = 'include';
    options.headers = options.headers || {};

    if (accessToken) {
      options.headers['Authorization'] = 'Bearer ' + accessToken;
    }

    // Don't set Content-Type for FormData
    if (!(options.body instanceof FormData) && !options.headers['Content-Type']) {
      options.headers['Content-Type'] = 'application/json';
    }

    return fetch(url, options)
      .then(function (res) {
        if (res.status === 401) {
          return refreshToken().then(function (newToken) {
            options.headers['Authorization'] = 'Bearer ' + newToken;
            return fetch(url, options);
          });
        }
        return res;
      })
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        if (data.success === false || data.status === 'fail' || data.status === 'error') {
          var err = new Error(data.message || 'Request failed');
          err.data = data;
          throw err;
        }
        return data;
      });
  }

  /* ---------- Convenience Methods ---------- */
  function get(url) {
    return request(url, { method: 'GET' });
  }

  function post(url, data) {
    return request(url, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined
    });
  }

  function put(url, data) {
    return request(url, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined
    });
  }

  function del(url) {
    return request(url, { method: 'DELETE' });
  }

  function upload(url, formData) {
    return request(url, {
      method: 'POST',
      body: formData,
      headers: {} // Let browser set Content-Type with boundary
    });
  }

  function uploadPut(url, formData) {
    return request(url, {
      method: 'PUT',
      body: formData,
      headers: {}
    });
  }

  /* ---------- Initialization ---------- */
  function init() {
    // Try restoring from localStorage
    var saved = localStorage.getItem('vibe-token');
    if (saved) {
      accessToken = saved;
      localStorage.setItem('vibe-remember', 'true');
    }
    // Try refresh to validate/get new token, then fetch current user
    return refreshToken()
      .then(function () {
        return getMe();
      })
      .catch(function () {
        // Silent fail — may not be logged in
        return null;
      });
  }

  /* ---------- Auth Check (for protected pages) ---------- */
  function requireAuth() {
    if (accessToken) return Promise.resolve(accessToken);
    var saved = localStorage.getItem('vibe-token');
    if (saved) {
      accessToken = saved;
      return Promise.resolve(accessToken);
    }
    return refreshToken().catch(function () {
      window.location.href = '/index.html';
      return Promise.reject(new Error('Not authenticated'));
    });
  }

  /* ---------- Get current user ---------- */
  function getMe() {
    return get('/api/auth/me').then(function (res) { return res.data ? res.data.user : null; });
  }

  /* ---------- Logout ---------- */
  function logout() {
    return post('/api/auth/logout')
      .then(function () {
        clearToken();
        window.location.href = '/index.html';
      })
      .catch(function () {
        clearToken();
        window.location.href = '/index.html';
      });
  }

  // Bind global click listener for any logout buttons
  document.addEventListener('click', function (e) {
    var logoutBtn = e.target.closest('#sidebar-logout-btn') || e.target.closest('#mobile-logout-btn') || e.target.closest('[id*="logout-btn"]');
    if (logoutBtn) {
      e.preventDefault();
      logout();
    }
  });

  /* ---------- Export ---------- */
  window.VibeAPI = {
    setToken: setToken,
    getToken: getToken,
    clearToken: clearToken,
    refreshToken: refreshToken,
    request: request,
    get: get,
    post: post,
    put: put,
    delete: del,
    upload: upload,
    uploadPut: uploadPut,
    init: init,
    requireAuth: requireAuth,
    getMe: getMe,
    logout: logout
  };
})();
