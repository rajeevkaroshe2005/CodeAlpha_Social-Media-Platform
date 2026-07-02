/* ============================================================
   VIBE — Auth Page Logic (Login / Register)
   Exports: window.VibeAuth
   ============================================================ */
(function () {
  'use strict';

  var isLogin = true;

  /* ---------- init (called from index.html DOMContentLoaded) ---------- */
  function init() {
    var loginForm    = document.getElementById('login-form');
    var registerForm = document.getElementById('register-form');
    var switchToReg  = document.getElementById('switch-to-register');
    var switchToLog  = document.getElementById('switch-to-login');

    if (switchToReg) switchToReg.addEventListener('click', function (e) { e.preventDefault(); toggleForms(false); });
    if (switchToLog) switchToLog.addEventListener('click', function (e) { e.preventDefault(); toggleForms(true); });

    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    if (registerForm) registerForm.addEventListener('submit', handleRegister);

    // Password strength
    var regPass = document.getElementById('reg-password');
    if (regPass) regPass.addEventListener('input', updatePasswordStrength);

    // Check if already logged in
    var saved = localStorage.getItem('vibe-token');
    if (saved) {
      VibeAPI.setToken(saved);
      VibeAPI.getMe()
        .then(function () { window.location.href = '/home.html'; })
        .catch(function () { /* not logged in, stay */ });
    }
  }

  /* ---------- Toggle Forms ---------- */
  function toggleForms(showLogin) {
    isLogin = showLogin;
    var loginPanel   = document.getElementById('login-panel');
    var regPanel     = document.getElementById('register-panel');
    var formTitle    = document.getElementById('form-title');
    var formSubtitle = document.getElementById('form-subtitle');

    if (showLogin) {
      loginPanel.style.display = 'block';
      regPanel.style.display = 'none';
      loginPanel.classList.add('animate-fadeIn');
      if (formTitle) formTitle.textContent = 'Welcome back';
      if (formSubtitle) formSubtitle.textContent = 'Sign in to continue your journey';
    } else {
      loginPanel.style.display = 'none';
      regPanel.style.display = 'block';
      regPanel.classList.add('animate-fadeIn');
      if (formTitle) formTitle.textContent = 'Join Vibe';
      if (formSubtitle) formSubtitle.textContent = 'Create your account and start sharing';
    }
    clearErrors();
  }

  /* ---------- Login ---------- */
  function handleLogin(e) {
    e.preventDefault();
    clearErrors();

    var email    = document.getElementById('login-email').value.trim();
    var password = document.getElementById('login-password').value;
    var remember = document.getElementById('login-remember');
    var rememberChecked = remember ? remember.checked : false;
    var btn      = document.getElementById('login-btn');

    if (!email || !password) {
      showFieldError('login', 'Please fill in all fields');
      return;
    }

    setLoading(btn, true);

    if (rememberChecked) {
      localStorage.setItem('vibe-remember', 'true');
    }

    VibeAPI.post('/api/auth/login', { email: email, password: password })
      .then(function (res) {
        VibeAPI.setToken(res.data.accessToken);
        VibeUtils.showToast('Welcome back!', 'success');
        setTimeout(function () { window.location.href = '/home.html'; }, 500);
      })
      .catch(function (err) {
        showFieldError('login', err.message || 'Login failed');
        setLoading(btn, false);
      });
  }

  /* ---------- Register ---------- */
  function handleRegister(e) {
    e.preventDefault();
    clearErrors();

    var displayName = document.getElementById('reg-displayname').value.trim();
    var username    = document.getElementById('reg-username').value.trim();
    var email       = document.getElementById('reg-email').value.trim();
    var password    = document.getElementById('reg-password').value;
    var confirm     = document.getElementById('reg-confirm').value;
    var btn         = document.getElementById('register-btn');

    // Validate
    if (!displayName || !username || !email || !password || !confirm) {
      showFieldError('register', 'Please fill in all fields');
      return;
    }
    if (username.length < 3) {
      showFieldError('register', 'Username must be at least 3 characters');
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      showFieldError('register', 'Username can only contain letters, numbers, and underscores');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFieldError('register', 'Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      showFieldError('register', 'Password must be at least 6 characters');
      return;
    }
    if (password !== confirm) {
      showFieldError('register', 'Passwords do not match');
      return;
    }

    setLoading(btn, true);

    VibeAPI.post('/api/auth/register', {
      displayName: displayName,
      username: username,
      email: email,
      password: password
    })
      .then(function (res) {
        VibeAPI.setToken(res.data.accessToken);
        VibeUtils.showToast('Account created! Welcome to Vibe 🎉', 'success');
        setTimeout(function () { window.location.href = '/home.html'; }, 500);
      })
      .catch(function (err) {
        var msg = err.message || 'Registration failed';
        if (err.data && err.data.errors) {
          msg = err.data.errors.map(function (e) { return e.msg || e; }).join('. ');
        }
        showFieldError('register', msg);
        setLoading(btn, false);
      });
  }

  /* ---------- Password Strength ---------- */
  function updatePasswordStrength() {
    var password = document.getElementById('reg-password').value;
    var fill     = document.getElementById('password-strength-fill');
    var label    = document.getElementById('password-strength-label');
    if (!fill || !label) return;

    var score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    fill.className = 'password-strength-fill';
    if (score <= 1) {
      fill.classList.add('strength-weak');
      label.textContent = 'Weak';
      label.style.color = '#ef4444';
    } else if (score === 2) {
      fill.classList.add('strength-fair');
      label.textContent = 'Fair';
      label.style.color = '#f59e0b';
    } else if (score === 3) {
      fill.classList.add('strength-good');
      label.textContent = 'Good';
      label.style.color = '#3b82f6';
    } else {
      fill.classList.add('strength-strong');
      label.textContent = 'Strong';
      label.style.color = '#10b981';
    }

    if (!password) {
      fill.className = 'password-strength-fill';
      fill.style.width = '0';
      label.textContent = '';
    }
  }

  /* ---------- Helpers ---------- */
  function showFieldError(form, message) {
    var el = document.getElementById(form + '-error');
    if (el) {
      el.textContent = message;
      el.style.display = 'block';
    }
  }

  function clearErrors() {
    var errors = document.querySelectorAll('.form-error');
    errors.forEach(function (el) { el.style.display = 'none'; el.textContent = ''; });
  }

  function setLoading(btn, loading) {
    if (!btn) return;
    btn.disabled = loading;
    var text = btn.querySelector('.btn-text');
    var spin = btn.querySelector('.btn-spinner');
    if (text) text.style.display = loading ? 'none' : 'inline';
    if (spin) spin.style.display = loading ? 'inline-block' : 'none';
  }

  /* ---------- Export ---------- */
  window.VibeAuth = {
    init: init,
    logout: function () {
      if (window.VibeAPI && typeof window.VibeAPI.logout === 'function') {
        window.VibeAPI.logout();
      } else {
        localStorage.removeItem('vibe-token');
        localStorage.removeItem('vibe-remember');
        document.cookie = 'refreshToken=; Max-Age=0; path=/';
        window.location.href = '/index.html';
      }
    }
  };
})();
