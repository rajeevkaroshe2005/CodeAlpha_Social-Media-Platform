/* ============================================================
   VIBE — Search and Explore (window.VibeSearch)
   ============================================================ */
(function () {
  'use strict';

  var currentUser = null;

  /* ---------- Initialize ---------- */
  function init(currUser) {
    currentUser = currUser;
    
    var searchInput = document.getElementById('search-input');
    var clearBtn = document.getElementById('search-clear-btn');
    
    if (searchInput) {
      // Debounce input to prevent spamming queries
      var debouncedSearch = VibeUtils.debounce(function (e) {
        var query = e.target.value.trim();
        if (query.length >= 2) {
          performSearch(query);
        } else if (query.length === 0) {
          showTrending();
        }
      }, 300);

      searchInput.addEventListener('input', function (e) {
        if (clearBtn) {
          if (e.target.value.length > 0) {
            clearBtn.classList.remove('hidden');
          } else {
            clearBtn.classList.add('hidden');
          }
        }
        debouncedSearch(e);
      });
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        clearBtn.classList.add('hidden');
        showTrending();
        searchInput.focus();
      });
    }

    // Default state: show trending posts
    showTrending();
  }

  /* ---------- Perform Search ---------- */
  function performSearch(query) {
    var resultsContainer = document.getElementById('explore-container');
    var headerTitle = document.getElementById('explore-header-title');
    if (!resultsContainer) return;

    if (headerTitle) headerTitle.textContent = 'Search Results';

    resultsContainer.innerHTML = VibeUtils.createSkeleton('user').repeat(3);

    VibeAPI.get('/api/users/search?q=' + encodeURIComponent(query))
      .then(function (res) {
        var users = res.data || [];
        if (!users.length) {
          resultsContainer.innerHTML = '<div class="text-center py-12 text-[var(--text-muted)]">' +
            '<svg class="w-12 h-12 mx-auto mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '<p class="text-sm font-medium">No accounts found for "' + VibeUtils.escapeHtml(query) + '"</p>' +
          '</div>';
          return;
        }

        // Layout search results as a list of user cards
        resultsContainer.innerHTML = '<div class="glass-card divide-y divide-[var(--border-color)] overflow-hidden">' +
          users.map(function (user) {
            return renderUserCard(user);
          }).join('') +
        '</div>';
      })
      .catch(function (err) {
        resultsContainer.innerHTML = '<p class="text-center py-4 text-rose-500">Failed to complete search</p>';
      });
  }

  /* ---------- Render User Card ---------- */
  function renderUserCard(user) {
    var avatar = VibeUtils.avatarUrl(user.avatar);
    var displayName = VibeUtils.escapeHtml(user.displayName);
    var username = VibeUtils.escapeHtml(user.username);
    var bio = VibeUtils.escapeHtml(user.bio || '');
    
    return '<div class="flex items-center justify-between p-4 hover:bg-black/5 dark:hover:bg-white/5 transition-all">' +
      '<a href="/profile.html?username=' + username + '" class="flex items-center gap-3 flex-1 min-w-0">' +
        '<img src="' + avatar + '" alt="' + displayName + '" class="w-11 h-11 rounded-full object-cover" />' +
        '<div class="min-w-0">' +
          '<h4 class="text-sm font-bold text-[var(--text-primary)] truncate">' + displayName + '</h4>' +
          '<p class="text-xs text-[var(--text-muted)]">@' + username + '</p>' +
          (bio ? '<p class="text-xs text-[var(--text-secondary)] mt-0.5 truncate">' + bio + '</p>' : '') +
        '</div>' +
      '</a>' +
    '</div>';
  }

  /* ---------- Show Trending Posts ---------- */
  function showTrending() {
    var resultsContainer = document.getElementById('explore-container');
    var headerTitle = document.getElementById('explore-header-title');
    if (!resultsContainer) return;

    if (headerTitle) headerTitle.innerHTML = 'Trending Now <span class="ml-1">🔥</span>';

    resultsContainer.innerHTML = '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2" id="trending-grid">' +
      '<div class="glass-card aspect-square animate-pulse"></div>'.repeat(6) +
    '</div>';

    VibeAPI.get('/api/posts/trending')
      .then(function (res) {
        var posts = res.data || [];
        var grid = document.getElementById('trending-grid');
        if (!grid) return;

        if (!posts.length) {
          resultsContainer.innerHTML = '<div class="text-center py-16 text-[var(--text-muted)]">' +
            '<svg class="w-12 h-12 mx-auto mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>' +
            '<p class="text-sm font-medium">No trending posts right now. Check back later!</p>' +
          '</div>';
          return;
        }

        grid.innerHTML = posts.map(function (post) {
          return renderTrendingPost(post);
        }).join('');
      })
      .catch(function (err) {
        resultsContainer.innerHTML = '<p class="text-center py-4 text-rose-500">Failed to load trending content</p>';
      });
  }

  /* ---------- Render Trending Thumbnail ---------- */
  function renderTrendingPost(post) {
    var image = post.image || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=600&q=80';
    var likeCount = post.stats ? post.stats.likeCount : 0;
    var commentCount = post.stats ? post.stats.commentCount : 0;

    return '<div class="post-thumb relative aspect-square rounded-xl overflow-hidden cursor-pointer group bg-black/5" onclick="VibeUtils.navigate(\'/post.html?id=' + post._id + '\')">' +
      '<img src="' + image + '" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />' +
      '<div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white font-semibold text-xs">' +
        '<div class="flex items-center gap-1">' +
          '<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>' +
          '<span>' + VibeUtils.formatNumber(likeCount) + '</span>' +
        '</div>' +
        '<div class="flex items-center gap-1">' +
          '<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' +
          '<span>' + VibeUtils.formatNumber(commentCount) + '</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- Export ---------- */
  window.VibeSearch = {
    init: init
  };
})();
