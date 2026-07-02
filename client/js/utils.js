/* ============================================================
   VIBE — Utility Functions (window.VibeUtils)
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Toast Notifications ---------- */
  function _ensureToastContainer() {
    let c = document.getElementById('vibe-toast-container');
    if (!c) {
      c = document.createElement('div');
      c.id = 'vibe-toast-container';
      c.className = 'toast-container';
      document.body.appendChild(c);
    }
    return c;
  }

  const toastIcons = {
    success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    warning: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  };

  function showToast(message, type, duration) {
    type = type || 'info';
    duration = duration || 3000;
    const container = _ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML =
      (toastIcons[type] || toastIcons.info) +
      '<span class="toast-message">' + escapeHtml(message) + '</span>' +
      '<button class="toast-close" aria-label="Close">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
      '</button>';
    container.appendChild(toast);

    const close = function () {
      toast.classList.add('removing');
      setTimeout(function () { toast.remove(); }, 300);
    };
    toast.querySelector('.toast-close').addEventListener('click', close);
    setTimeout(close, duration);
  }

  /* ---------- Skeleton Loaders ---------- */
  function createSkeleton(type) {
    switch (type) {
      case 'post':
        return '<div class="glass-card p-4 mb-4 animate-pulse">' +
          '<div class="flex items-center gap-3 mb-4"><div class="skeleton skeleton-avatar"></div><div class="flex-1"><div class="skeleton skeleton-text w-32"></div><div class="skeleton skeleton-text w-20"></div></div></div>' +
          '<div class="skeleton skeleton-image mb-4"></div>' +
          '<div class="skeleton skeleton-text w-full"></div><div class="skeleton skeleton-text w-3/4"></div>' +
        '</div>';
      case 'user':
        return '<div class="flex items-center gap-3 p-3 animate-pulse">' +
          '<div class="skeleton skeleton-avatar"></div>' +
          '<div class="flex-1"><div class="skeleton skeleton-text w-28"></div><div class="skeleton skeleton-text w-20"></div></div>' +
          '<div class="skeleton skeleton-btn"></div>' +
        '</div>';
      case 'comment':
        return '<div class="flex items-start gap-3 p-3 animate-pulse">' +
          '<div class="skeleton skeleton-avatar"></div>' +
          '<div class="flex-1"><div class="skeleton skeleton-text w-24"></div><div class="skeleton skeleton-text w-full"></div></div>' +
        '</div>';
      case 'notification':
        return '<div class="flex items-center gap-3 p-3 animate-pulse">' +
          '<div class="skeleton skeleton-avatar"></div>' +
          '<div class="flex-1"><div class="skeleton skeleton-text w-48"></div><div class="skeleton skeleton-text w-20"></div></div>' +
        '</div>';
      default:
        return '<div class="skeleton skeleton-text w-full animate-pulse"></div>';
    }
  }

  /* ---------- Relative Time ---------- */
  function timeAgo(dateString) {
    var now = Date.now();
    var then = new Date(dateString).getTime();
    var diff = Math.max(0, now - then);
    var seconds = Math.floor(diff / 1000);
    if (seconds < 5) return 'just now';
    if (seconds < 60) return seconds + 's ago';
    var minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + 'm ago';
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + 'h ago';
    var days = Math.floor(hours / 24);
    if (days < 7) return days + 'd ago';
    var weeks = Math.floor(days / 7);
    if (weeks < 5) return weeks + 'w ago';
    var months = Math.floor(days / 30);
    if (months < 12) return months + 'mo ago';
    var years = Math.floor(days / 365);
    return years + 'y ago';
  }

  /* ---------- Format Number ---------- */
  function formatNumber(num) {
    if (num === null || num === undefined) return '0';
    num = Number(num);
    if (num < 1000) return num.toString();
    if (num < 1000000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    if (num < 1000000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
  }

  /* ---------- Escape HTML ---------- */
  function escapeHtml(str) {
    if (!str) return '';
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  /* ---------- Debounce ---------- */
  function debounce(fn, delay) {
    var timer;
    return function () {
      var ctx = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, delay);
    };
  }

  /* ---------- createElement helper ---------- */
  function createElement(tag, classes, innerHTML) {
    var el = document.createElement(tag);
    if (classes) el.className = classes;
    if (innerHTML) el.innerHTML = innerHTML;
    return el;
  }

  /* ---------- Generate ID ---------- */
  function generateId() {
    return 'vibe_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
  }

  /* ---------- Get Initials ---------- */
  function getInitials(name) {
    if (!name) return '?';
    var parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  /* ---------- Image Preview ---------- */
  function handleImagePreview(inputElement, previewElement) {
    if (!inputElement || !previewElement) return;
    inputElement.addEventListener('change', function () {
      var file = inputElement.files && inputElement.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('Please select an image file', 'error');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast('Image must be under 10MB', 'error');
        return;
      }
      var reader = new FileReader();
      reader.onload = function (e) {
        previewElement.src = e.target.result;
        previewElement.style.display = 'block';
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Avatar URL helper ---------- */
  function avatarUrl(url) {
    return url || '/images/default-avatar.svg';
  }

  /* ---------- Navigate helper ---------- */
  function navigate(path) {
    window.location.href = path;
  }

  /* ---------- Get URL param ---------- */
  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  /* ---------- Export ---------- */
  window.VibeUtils = {
    showToast: showToast,
    createSkeleton: createSkeleton,
    timeAgo: timeAgo,
    formatNumber: formatNumber,
    escapeHtml: escapeHtml,
    debounce: debounce,
    createElement: createElement,
    generateId: generateId,
    getInitials: getInitials,
    handleImagePreview: handleImagePreview,
    avatarUrl: avatarUrl,
    navigate: navigate,
    getParam: getParam
  };
})();
