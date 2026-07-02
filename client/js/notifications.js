/* ============================================================
   VIBE — Notifications Logic (window.VibeNotifications)
   ============================================================ */
(function () {
  'use strict';

  var notificationCursor = null;
  var notificationLoading = false;
  var notificationHasMore = true;

  /* ---------- Initialize ---------- */
  function init() {
    loadNotifications(null, true);
    setupNotificationsInfiniteScroll();
    
    var markReadBtn = document.getElementById('mark-all-read-btn');
    if (markReadBtn) {
      markReadBtn.addEventListener('click', markAllRead);
    }
  }

  /* ---------- Fetch and Render Notifications ---------- */
  function loadNotifications(cursor, clearExisting) {
    if (notificationLoading || (!notificationHasMore && !clearExisting)) return;
    notificationLoading = true;

    var container = document.getElementById('notifications-container');
    if (!container) return;

    if (clearExisting) {
      container.innerHTML = VibeUtils.createSkeleton('notification').repeat(4);
      notificationCursor = null;
      notificationHasMore = true;
    } else {
      var loader = document.createElement('div');
      loader.id = 'notifications-loader';
      loader.className = 'flex justify-center py-4';
      loader.innerHTML = '<div class="spinner"></div>';
      container.appendChild(loader);
    }

    var url = '/api/notifications?limit=15';
    if (cursor) url += '&cursor=' + cursor;

    VibeAPI.get(url)
      .then(function (res) {
        var loaderEl = document.getElementById('notifications-loader');
        if (loaderEl) loaderEl.remove();

        if (clearExisting) container.innerHTML = '';

        var items = res.data || [];
        notificationHasMore = res.hasMore !== false;
        notificationCursor = items.length ? items[items.length - 1]._id : null;

        if (!items.length && clearExisting) {
          container.innerHTML = '<div class="empty-state py-16">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="w-16 h-16 text-[var(--text-muted)] mb-4"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>' +
            '<h3 class="text-lg font-semibold text-[var(--text-secondary)] mb-1">No notifications yet</h3>' +
            '<p class="text-sm text-[var(--text-muted)]">When other users like, comment or follow, you\'ll see them here.</p>' +
          '</div>';
          notificationLoading = false;
          // Mark all read anyways to clear badge
          VibeAPI.put('/api/notifications/read-all').then(updateBadge).catch(function(){});
          return;
        }

        items.forEach(function (item) {
          var itemHtml = renderNotification(item);
          container.insertAdjacentHTML('beforeend', itemHtml);
        });

        // Trigger read-all when opening page to clear badge
        if (clearExisting) {
          VibeAPI.put('/api/notifications/read-all')
            .then(function () {
              updateBadge();
            })
            .catch(function (e) {
              console.warn('Failed to auto-read notifications:', e);
            });
        }

        notificationLoading = false;
      })
      .catch(function (err) {
        notificationLoading = false;
        notificationHasMore = false;
        var loaderEl = document.getElementById('notifications-loader');
        if (loaderEl) loaderEl.remove();
        if (clearExisting) container.innerHTML = '<p class="text-center py-4 text-rose-500">Failed to load notifications</p>';
      });
  }

  /* ---------- Render Notification Item ---------- */
  function renderNotification(notif) {
    var data = notif.data || {};
    var avatar = VibeUtils.avatarUrl(data.actorAvatar);
    var username = VibeUtils.escapeHtml(data.actorUsername || 'someone');
    var preview = VibeUtils.escapeHtml(data.preview || '');
    var time = VibeUtils.timeAgo(notif.createdAt);
    var isUnread = !notif.isRead;

    // Direct link to user profile or post
    var linkUrl = '/profile.html?username=' + username;
    if (notif.type === 'like' || notif.type === 'comment') {
      if (data.resourceId) linkUrl = '/post.html?id=' + data.resourceId;
    }

    var iconHtml = '';
    if (notif.type === 'like') {
      iconHtml = '<span class="absolute -bottom-1 -right-1 bg-rose-500 text-white p-0.5 rounded-full ring-2 ring-[var(--bg-primary)]">' +
        '<svg viewBox="0 0 24 24" fill="currentColor" class="w-3 h-3"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>' +
      '</span>';
    } else if (notif.type === 'comment') {
      iconHtml = '<span class="absolute -bottom-1 -right-1 bg-sky-500 text-white p-0.5 rounded-full ring-2 ring-[var(--bg-primary)]">' +
        '<svg viewBox="0 0 24 24" fill="currentColor" class="w-3 h-3"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' +
      '</span>';
    } else if (notif.type === 'follow') {
      iconHtml = '<span class="absolute -bottom-1 -right-1 bg-purple-500 text-white p-0.5 rounded-full ring-2 ring-[var(--bg-primary)]">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="w-3 h-3"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>' +
      '</span>';
    }

    return '<a href="' + linkUrl + '" class="flex items-center gap-4 p-4 hover:bg-black/5 dark:hover:bg-white/5 transition-all border-b border-[var(--border-color)] ' + (isUnread ? 'bg-purple-500/5 border-l-4 border-l-purple-500' : '') + '">' +
      '<div class="relative flex-shrink-0">' +
        '<img src="' + avatar + '" alt="' + username + '" class="w-10 h-10 rounded-full object-cover" />' +
        iconHtml +
      '</div>' +
      '<div class="flex-1 min-w-0">' +
        '<p class="text-sm text-[var(--text-secondary)] leading-tight">' +
          '<span class="font-bold text-[var(--text-primary)] hover:underline">@' + username + '</span> ' + preview +
        '</p>' +
        '<span class="text-[10px] text-[var(--text-muted)] mt-1 inline-block">' + time + '</span>' +
      '</div>' +
    '</a>';
  }

  /* ---------- Mark All Read ---------- */
  function markAllRead() {
    VibeAPI.put('/api/notifications/read-all')
      .then(function () {
        VibeUtils.showToast('All notifications marked as read', 'success');
        // Reload list
        loadNotifications(null, true);
        updateBadge();
      })
      .catch(function (err) {
        VibeUtils.showToast(err.message || 'Failed to mark read', 'error');
      });
  }

  /* ---------- Update Notification Badge ---------- */
  function updateBadge() {
    VibeAPI.get('/api/notifications/unread-count')
      .then(function (res) {
        var count = res.data && res.data.count ? res.data.count : 0;
        var badges = document.querySelectorAll('.notification-badge');
        
        badges.forEach(function (badge) {
          if (count > 0) {
            badge.textContent = count > 99 ? '99+' : count;
            badge.style.display = 'flex';
          } else {
            badge.style.display = 'none';
          }
        });
      })
      .catch(function (err) {
        console.warn('Failed to get unread count:', err);
      });
  }

  /* ---------- Setup Scroll Observation ---------- */
  var notifObserver = null;
  function setupNotificationsInfiniteScroll() {
    var sentinel = document.getElementById('notifications-sentinel');
    if (!sentinel) return;

    if (notifObserver) notifObserver.disconnect();

    notifObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !notificationLoading && notificationHasMore) {
        loadNotifications(notificationCursor, false);
      }
    }, { rootMargin: '100px' });

    notifObserver.observe(sentinel);
  }

  /* ---------- Export ---------- */
  window.VibeNotifications = {
    init: init,
    loadNotifications: loadNotifications,
    markAllRead: markAllRead,
    updateBadge: updateBadge
  };
})();
