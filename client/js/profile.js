/* ============================================================
   VIBE — Profile Page Logic (window.VibeProfile)
   ============================================================ */
(function () {
  'use strict';

  var profileUser = null;
  var currentUser = null;
  var postsCursor = null;
  var postsLoading = false;
  var postsHasMore = true;

  /* ---------- Initialize ---------- */
  function init(currUser) {
    currentUser = currUser;
    var username = VibeUtils.getParam('username');
    if (!username && currentUser) {
      username = currentUser.username;
    }
    if (!username) {
      VibeUtils.navigate('/index.html');
      return;
    }
    loadProfile(username);
  }

  /* ---------- Fetch and Render Profile ---------- */
  function loadProfile(username) {
    var headerContainer = document.getElementById('profile-header-container');
    if (headerContainer) {
      headerContainer.innerHTML = '<div class="glass-card p-6 mb-6 animate-pulse">' +
        '<div class="h-32 bg-black/10 rounded-xl mb-14"></div>' +
        '<div class="flex items-end justify-between px-4 -mt-16 mb-4">' +
          '<div class="skeleton skeleton-avatar w-24 h-24 ring-4 ring-[var(--bg-primary)]"></div>' +
          '<div class="skeleton skeleton-btn w-24 h-9"></div>' +
        '</div>' +
        '<div class="px-4">' +
          '<div class="skeleton skeleton-text w-48 mb-2"></div>' +
          '<div class="skeleton skeleton-text w-32 mb-4"></div>' +
          '<div class="skeleton skeleton-text w-full mb-2"></div>' +
          '<div class="skeleton skeleton-text w-3/4"></div>' +
        '</div>' +
      '</div>';
    }

    VibeAPI.get('/api/users/' + username)
      .then(function (res) {
        profileUser = Object.assign({}, res.data.user, {
          isFollowing: res.data.isFollowing,
          isFollowedBy: res.data.isFollowedBy,
          isOwnProfile: res.data.isOwnProfile
        });
        renderProfileHeader(profileUser);
        
        // Reset posts variables
        postsCursor = null;
        postsLoading = false;
        postsHasMore = true;
        
        // Load posts
        loadUserPosts(profileUser._id);
        setupPostsInfiniteScroll(profileUser._id);
      })
      .catch(function (err) {
        console.error('Failed to load profile:', err);
        VibeUtils.showToast(err.message || 'User not found', 'error');
        if (headerContainer) {
          headerContainer.innerHTML = '<div class="glass-card p-12 text-center text-[var(--text-muted)]">' +
            '<svg class="w-16 h-16 mx-auto mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>' +
            '<p class="text-lg font-medium">User profile could not be loaded</p>' +
            '<a href="/home.html" class="glass-btn glass-btn-primary mt-4 inline-block text-xs">Go back home</a>' +
          '</div>';
        }
      });
  }

  /* ---------- Render Header ---------- */
  function renderProfileHeader(user) {
    var container = document.getElementById('profile-header-container');
    if (!container) return;

    var isOwn = currentUser && currentUser._id === user._id;
    var cover = user.coverImage ? user.coverImage : 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=80';
    var avatar = VibeUtils.avatarUrl(user.avatar);
    var displayName = VibeUtils.escapeHtml(user.displayName);
    var username = VibeUtils.escapeHtml(user.username);
    var bio = VibeUtils.escapeHtml(user.bio || 'No bio yet.');
    var followersCount = user.stats ? user.stats.followersCount : 0;
    var followingCount = user.stats ? user.stats.followingCount : 0;
    var postsCount = user.stats ? user.stats.postsCount : 0;
    var isFollowing = user.isFollowing;

    var actionBtn = '';
    if (isOwn) {
      actionBtn = '<a href="/edit-profile.html" class="glass-btn glass-btn-secondary text-xs px-4 py-2 font-semibold">Edit Profile</a>';
    } else {
      actionBtn = '<button id="follow-btn" onclick="VibeProfile.toggleFollow(\'' + user._id + '\')" class="glass-btn text-xs px-5 py-2 font-semibold ' + (isFollowing ? 'glass-btn-secondary' : 'glass-btn-primary') + '">' +
        (isFollowing ? 'Following' : 'Follow') +
      '</button>';
    }

    container.innerHTML = '<div class="glass-card overflow-hidden mb-6 animate-fadeIn">' +
      '<!-- Cover image -->' +
      '<div class="h-36 sm:h-48 relative bg-black/10">' +
        '<img src="' + cover + '" class="w-full h-full object-cover" />' +
      '</div>' +
      '<!-- Header content -->' +
      '<div class="px-6 pb-6 relative">' +
        '<!-- Avatar & Action -->' +
        '<div class="flex items-end justify-between -mt-12 sm:-mt-16 mb-4 px-2">' +
          '<div class="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full overflow-hidden ring-4 ring-[var(--bg-primary)] shadow-xl bg-[var(--bg-primary)]">' +
            '<img src="' + avatar + '" alt="' + displayName + '" class="w-full h-full object-cover" />' +
            (user.isOnline ? '<span class="absolute bottom-2 right-2 w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-[var(--bg-primary)] animate-pulse"></span>' : '') +
          '</div>' +
          actionBtn +
        '</div>' +
        '<!-- Info -->' +
        '<div class="mt-2">' +
          '<h2 class="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">' + displayName + '</h2>' +
          '<p class="text-xs sm:text-sm text-[var(--text-muted)]">@' + username + '</p>' +
          '<p class="text-sm text-[var(--text-secondary)] mt-3 leading-relaxed whitespace-pre-wrap max-w-lg">' + _linkifyBio(bio) + '</p>' +
        '</div>' +
        '<!-- Stats -->' +
        '<div class="flex items-center gap-6 mt-5 pt-5 border-t border-[var(--border-color)]">' +
          '<div class="text-center sm:text-left">' +
            '<span class="text-sm font-bold text-[var(--text-primary)]" id="profile-posts-count">' + postsCount + '</span>' +
            '<span class="text-xs text-[var(--text-muted)] ml-1">posts</span>' +
          '</div>' +
          '<div class="text-center sm:text-left cursor-pointer hover:text-purple-500 transition-colors" onclick="VibeProfile.showFollowersModal(\'' + user._id + '\')">' +
            '<span class="text-sm font-bold text-[var(--text-primary)]" id="profile-followers-count">' + followersCount + '</span>' +
            '<span class="text-xs text-[var(--text-muted)] ml-1">followers</span>' +
          '</div>' +
          '<div class="text-center sm:text-left cursor-pointer hover:text-purple-500 transition-colors" onclick="VibeProfile.showFollowingModal(\'' + user._id + '\')">' +
            '<span class="text-sm font-bold text-[var(--text-primary)]" id="profile-following-count">' + followingCount + '</span>' +
            '<span class="text-xs text-[var(--text-muted)] ml-1">following</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function _linkifyBio(text) {
    return text
      .replace(/#(\w+)/g, '<span class="text-purple-500 cursor-pointer hover:underline">#$1</span>')
      .replace(/@(\w+)/g, '<a href="/profile.html?username=$1" class="text-sky-500 hover:underline">@$1</a>');
  }

  /* ---------- Toggle Follow ---------- */
  function toggleFollow(userId) {
    var btn = document.getElementById('follow-btn');
    if (!btn) return;

    var isFollowing = btn.textContent.trim() === 'Following';
    var followersCountEl = document.getElementById('profile-followers-count');
    var currentCount = parseInt(followersCountEl.textContent) || 0;

    // Optimistic UI update
    if (isFollowing) {
      btn.textContent = 'Follow';
      btn.className = 'glass-btn text-xs px-5 py-2 font-semibold glass-btn-primary';
      followersCountEl.textContent = Math.max(0, currentCount - 1);
      
      VibeAPI.delete('/api/users/' + userId + '/follow')
        .catch(function (err) {
          // Revert
          btn.textContent = 'Following';
          btn.className = 'glass-btn text-xs px-5 py-2 font-semibold glass-btn-secondary';
          followersCountEl.textContent = currentCount;
          VibeUtils.showToast(err.message || 'Action failed', 'error');
        });
    } else {
      btn.textContent = 'Following';
      btn.className = 'glass-btn text-xs px-5 py-2 font-semibold glass-btn-secondary';
      followersCountEl.textContent = currentCount + 1;

      VibeAPI.post('/api/users/' + userId + '/follow')
        .catch(function (err) {
          // Revert
          btn.textContent = 'Follow';
          btn.className = 'glass-btn text-xs px-5 py-2 font-semibold glass-btn-primary';
          followersCountEl.textContent = currentCount;
          VibeUtils.showToast(err.message || 'Action failed', 'error');
        });
    }
  }

  /* ---------- Fetch and Render User Posts ---------- */
  function loadUserPosts(userId, cursor) {
    if (postsLoading || !postsHasMore) return;
    postsLoading = true;

    var container = document.getElementById('profile-posts-grid');
    if (!container) return;

    if (!cursor) {
      container.innerHTML = '<div class="glass-card h-40 animate-pulse"></div>'.repeat(3);
    } else {
      var loader = document.createElement('div');
      loader.id = 'posts-loader';
      loader.className = 'col-span-full flex justify-center py-4';
      loader.innerHTML = '<div class="spinner"></div>';
      container.appendChild(loader);
    }

    var url = '/api/posts/user/' + userId + '?limit=12';
    if (cursor) url += '&cursor=' + cursor;

    VibeAPI.get(url)
      .then(function (res) {
        var loaderEl = document.getElementById('posts-loader');
        if (loaderEl) loaderEl.remove();

        if (!cursor) container.innerHTML = '';

        var posts = res.data || [];
        postsHasMore = res.hasMore !== false;
        postsCursor = posts.length ? posts[posts.length - 1]._id : null;

        if (!posts.length && !cursor) {
          container.innerHTML = '<div class="col-span-full text-center py-16 text-[var(--text-muted)]">' +
            '<svg class="w-12 h-12 mx-auto mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' +
            '<p class="text-sm font-medium">No posts yet</p>' +
          '</div>';
          postsLoading = false;
          return;
        }

        posts.forEach(function (post) {
          var postHtml = renderPostThumbnail(post);
          container.insertAdjacentHTML('beforeend', postHtml);
        });

        postsLoading = false;
      })
      .catch(function (err) {
        postsLoading = false;
        postsHasMore = false;
        var loaderEl = document.getElementById('posts-loader');
        if (loaderEl) loaderEl.remove();
        if (!cursor) container.innerHTML = '<p class="text-center py-4 text-rose-500">Failed to load posts</p>';
        console.error('Posts load error:', err);
      });
  }

  function renderPostThumbnail(post) {
    var countLikes = post.stats ? post.stats.likeCount : 0;
    var countComments = post.stats ? post.stats.commentCount : 0;
    var image = post.image || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=600&q=80'; // fallback gradients

    return '<div class="post-thumb relative aspect-square rounded-xl overflow-hidden cursor-pointer group bg-black/5" onclick="VibeUtils.navigate(\'/post.html?id=' + post._id + '\')">' +
      '<img src="' + image + '" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />' +
      '<div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6 text-white font-semibold text-sm">' +
        '<div class="flex items-center gap-1.5">' +
          '<svg viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>' +
          '<span>' + VibeUtils.formatNumber(countLikes) + '</span>' +
        '</div>' +
        '<div class="flex items-center gap-1.5">' +
          '<svg viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' +
          '<span>' + VibeUtils.formatNumber(countComments) + '</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- Followers / Following Modals ---------- */
  function showFollowersModal(userId) {
    _showListModal('Followers', '/api/users/' + userId + '/followers');
  }

  function showFollowingModal(userId) {
    _showListModal('Following', '/api/users/' + userId + '/following');
  }

  function _showListModal(title, url) {
    var modal = document.getElementById('profile-list-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'profile-list-modal';
      modal.className = 'modal-backdrop';
      document.body.appendChild(modal);
    }

    modal.innerHTML = '<div class="modal-content glass-card max-w-sm w-full mx-4 overflow-hidden animate-slideUp">' +
      '<div class="flex items-center justify-between p-4 border-b border-[var(--border-color)]">' +
        '<h3 class="font-bold text-[var(--text-primary)]">' + title + '</h3>' +
        '<button onclick="VibeProfile.closeModal()" class="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-[var(--text-secondary)]">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="w-5 h-5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="p-2 max-h-[300px] overflow-y-auto" id="modal-list-container">' +
        VibeUtils.createSkeleton('user').repeat(3) +
      '</div>' +
    '</div>';

    modal.classList.add('visible');

    VibeAPI.get(url)
      .then(function (res) {
        var container = document.getElementById('modal-list-container');
        if (!container) return;

        var items = res.data || [];
        if (!items.length) {
          container.innerHTML = '<p class="text-center text-sm text-[var(--text-muted)] py-6">No users found</p>';
          return;
        }

        container.innerHTML = items.map(function (item) {
          // The API returns Follow objects { _id, follower: User, following: User }
          // Depending on which list we requested, we want the other party
          var u = item.follower || item.following;
          if (!u) return '';
          var avatar = VibeUtils.avatarUrl(u.avatar);
          var username = VibeUtils.escapeHtml(u.username);
          var displayName = VibeUtils.escapeHtml(u.displayName);
          return '<div class="flex items-center justify-between p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-xl transition-all">' +
            '<a href="/profile.html?username=' + username + '" class="flex items-center gap-3" onclick="VibeProfile.closeModal()">' +
              '<img src="' + avatar + '" class="w-8 h-8 rounded-full object-cover" />' +
              '<div>' +
                '<p class="text-xs font-semibold text-[var(--text-primary)]">' + displayName + '</p>' +
                '<p class="text-[10px] text-[var(--text-muted)]">@' + username + '</p>' +
              '</div>' +
            '</a>' +
          '</div>';
        }).join('');
      })
      .catch(function (err) {
        var container = document.getElementById('modal-list-container');
        if (container) container.innerHTML = '<p class="text-center text-xs text-rose-500 py-4">Failed to load list</p>';
      });
  }

  function closeModal() {
    var modal = document.getElementById('profile-list-modal');
    if (modal) modal.classList.remove('visible');
  }

  /* ---------- Scroll Observation ---------- */
  var postsObserver = null;
  function setupPostsInfiniteScroll(userId) {
    var sentinel = document.getElementById('profile-posts-sentinel');
    if (!sentinel) return;

    if (postsObserver) postsObserver.disconnect();

    postsObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !postsLoading && postsHasMore) {
        loadUserPosts(userId, postsCursor);
      }
    }, { rootMargin: '200px' });

    postsObserver.observe(sentinel);
  }

  /* ---------- Export ---------- */
  window.VibeProfile = {
    init: init,
    toggleFollow: toggleFollow,
    showFollowersModal: showFollowersModal,
    showFollowingModal: showFollowingModal,
    closeModal: closeModal
  };
})();
