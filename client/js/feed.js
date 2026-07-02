/* ============================================================
   VIBE — Feed Logic (window.VibeFeed)
   ============================================================ */
(function () {
  'use strict';

  var feedCursor = null;
  var feedLoading = false;
  var feedHasMore = true;
  var currentUser = null;

  /* ---------- SVG Icons ---------- */
  var icons = {
    heart:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>',
    heartFilled: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>',
    comment:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
    share:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
    dots:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="w-5 h-5"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>',
    bookmark:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>',
    edit:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>',
  };

  /* ---------- Init ---------- */
  function init(user) {
    currentUser = user;
    loadFeed();
    loadSuggestedUsers();
    setupInfiniteScroll();
    setupScrollToTop();
  }

  /* ---------- Load Feed ---------- */
  function loadFeed(cursor) {
    if (feedLoading || !feedHasMore) return;
    feedLoading = true;

    var container = document.getElementById('feed-container');
    if (!container) return;

    if (!cursor) {
      container.innerHTML = VibeUtils.createSkeleton('post').repeat(3);
    } else {
      var loader = document.createElement('div');
      loader.id = 'feed-loader';
      loader.className = 'flex justify-center py-4';
      loader.innerHTML = '<div class="spinner"></div>';
      container.appendChild(loader);
    }

    var url = '/api/posts/feed?limit=10';
    if (cursor) url += '&cursor=' + cursor;

    VibeAPI.get(url)
      .then(function (res) {
        var loaderEl = document.getElementById('feed-loader');
        if (loaderEl) loaderEl.remove();

        if (!cursor) container.innerHTML = '';

        var posts = res.data || [];
        feedHasMore = res.hasMore !== false;
        feedCursor = posts.length ? posts[posts.length - 1]._id : null;

        if (!posts.length && !cursor) {
          container.innerHTML = renderEmptyFeed();
          feedLoading = false;
          return;
        }

        posts.forEach(function (post) {
          var card = renderPostCard(post);
          container.insertAdjacentHTML('beforeend', card);
        });

        // Animate new cards
        var cards = container.querySelectorAll('.post-card:not(.animated)');
        cards.forEach(function (card, i) {
          card.style.animationDelay = (i * 50) + 'ms';
          card.classList.add('animate-slideUp', 'animated');
        });

        feedLoading = false;
      })
      .catch(function (err) {
        feedLoading = false;
        feedHasMore = false;
        var loaderEl = document.getElementById('feed-loader');
        if (loaderEl) loaderEl.remove();
        if (!cursor) container.innerHTML = renderEmptyFeed();
        console.error('Feed error:', err);
      });
  }

  /* ---------- Render Post Card ---------- */
  function renderPostCard(post) {
    var author = post.author || post.authorSnapshot || {};
    var avatar = VibeUtils.avatarUrl(author.avatar);
    var displayName = VibeUtils.escapeHtml(author.displayName || author.username || 'User');
    var username = VibeUtils.escapeHtml(author.username || 'user');
    var time = VibeUtils.timeAgo(post.createdAt);
    var caption = VibeUtils.escapeHtml(post.caption || '');
    var likeCount = VibeUtils.formatNumber(post.stats ? post.stats.likeCount : 0);
    var commentCount = post.stats ? post.stats.commentCount : 0;
    var isLiked = post.isLiked;
    var isOwn = currentUser && (author._id === currentUser._id || author.username === currentUser.username);
    var authorId = author._id || '';

    var imageHtml = '';
    if (post.image) {
      imageHtml = '<div class="mt-3 -mx-4 sm:mx-0 sm:rounded-xl overflow-hidden cursor-pointer" onclick="window.location.href=\'/post.html?id=' + post._id + '\'">' +
        '<img src="' + post.image + '" alt="Post image" class="w-full object-cover max-h-[500px]" loading="lazy" />' +
      '</div>';
    }

    var optionsMenu = '';
    if (isOwn) {
      optionsMenu = '<div class="relative">' +
        '<button onclick="VibeFeed.togglePostMenu(\'' + post._id + '\')" class="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors">' + icons.dots + '</button>' +
        '<div id="post-menu-' + post._id + '" class="options-menu glass-card hidden">' +
          '<button onclick="VibeFeed.handleEdit(\'' + post._id + '\')">' + icons.edit + ' Edit</button>' +
          '<button class="danger" onclick="VibeFeed.handleDelete(\'' + post._id + '\')">' + icons.trash + ' Delete</button>' +
        '</div>' +
      '</div>';
    }

    return '<article class="post-card glass-card p-4 mb-4" id="post-' + post._id + '" data-post-id="' + post._id + '">' +
      '<!-- Header -->' +
      '<div class="flex items-center justify-between mb-3">' +
        '<a href="/profile.html?username=' + username + '" class="flex items-center gap-3 group">' +
          '<div class="relative">' +
            '<img src="' + avatar + '" alt="' + displayName + '" class="w-10 h-10 rounded-full object-cover ring-2 ring-transparent group-hover:ring-purple-500/50 transition-all" />' +
          '</div>' +
          '<div>' +
            '<p class="font-semibold text-sm text-[var(--text-primary)] group-hover:text-purple-500 transition-colors">' + displayName + '</p>' +
            '<p class="text-xs text-[var(--text-muted)]">@' + username + ' · ' + time + '</p>' +
          '</div>' +
        '</a>' +
        optionsMenu +
      '</div>' +

      '<!-- Caption -->' +
      (caption ? '<div class="mb-2" id="caption-' + post._id + '"><p class="text-sm text-[var(--text-primary)] leading-relaxed"><a href="/profile.html?username=' + username + '" class="font-semibold hover:text-purple-500 transition-colors">' + username + '</a> ' + _linkifyCaption(caption) + '</p></div>' : '') +

      '<!-- Image -->' +
      imageHtml +

      '<!-- Actions -->' +
      '<div class="flex items-center justify-between mt-3 pt-3 border-t border-[var(--border-color)]">' +
        '<div class="flex items-center gap-4">' +
          '<button class="like-btn flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-rose-500 transition-colors ' + (isLiked ? 'liked' : '') + '" onclick="VibeFeed.handleLike(\'' + post._id + '\', this)" data-liked="' + isLiked + '">' +
            (isLiked ? icons.heartFilled : icons.heart) +
            '<span class="text-sm font-medium like-count">' + likeCount + '</span>' +
          '</button>' +
          '<a href="/post.html?id=' + post._id + '" class="flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-sky-500 transition-colors">' +
            icons.comment +
            '<span class="text-sm font-medium">' + VibeUtils.formatNumber(commentCount) + '</span>' +
          '</a>' +
          '<button class="flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-emerald-500 transition-colors" onclick="VibeFeed.handleShare(\'' + post._id + '\')">' +
            icons.share +
          '</button>' +
        '</div>' +
        '<button class="text-[var(--text-secondary)] hover:text-purple-500 transition-colors">' + icons.bookmark + '</button>' +
      '</div>' +

      '<!-- View Comments -->' +
      (commentCount > 0 ? '<a href="/post.html?id=' + post._id + '" class="block mt-2 text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors">View all ' + commentCount + ' comment' + (commentCount === 1 ? '' : 's') + '</a>' : '') +

      '<!-- Quick Comment -->' +
      '<div class="flex items-center gap-2 mt-3">' +
        '<img src="' + VibeUtils.avatarUrl(currentUser ? currentUser.avatar : null) + '" class="inline-avatar" />' +
        '<input type="text" placeholder="Add a comment..." class="flex-1 glass-input text-xs py-2" onkeydown="if(event.key===\'Enter\')VibeFeed.quickComment(\'' + post._id + '\',this)" />' +
      '</div>' +
    '</article>';
  }

  /* ---------- Linkify hashtags and mentions ---------- */
  function _linkifyCaption(text) {
    return text
      .replace(/#(\w+)/g, '<span class="text-purple-500 cursor-pointer hover:underline">#$1</span>')
      .replace(/@(\w+)/g, '<a href="/profile.html?username=$1" class="text-sky-500 hover:underline">@$1</a>');
  }

  /* ---------- Empty Feed ---------- */
  function renderEmptyFeed() {
    return '<div class="empty-state py-16">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="w-16 h-16 text-[var(--text-muted)] mb-4"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' +
      '<h3 class="text-lg font-semibold text-[var(--text-secondary)] mb-2">Your feed is empty</h3>' +
      '<p class="text-sm text-[var(--text-muted)] max-w-xs">Follow some people to see their posts here, or create your first post!</p>' +
      '<a href="/explore.html" class="glass-btn glass-btn-primary mt-4 text-sm">Discover People</a>' +
    '</div>';
  }

  /* ---------- Like ---------- */
  function handleLike(postId, btn) {
    if (!btn) return;
    var isLiked = btn.getAttribute('data-liked') === 'true';
    var countEl = btn.querySelector('.like-count');
    var currentCount = parseInt(countEl.textContent) || 0;

    // Optimistic update
    if (isLiked) {
      btn.setAttribute('data-liked', 'false');
      btn.classList.remove('liked');
      btn.querySelector('svg').outerHTML = icons.heart;
      countEl.textContent = VibeUtils.formatNumber(Math.max(0, currentCount - 1));
      VibeAPI.delete('/api/likes/' + postId).catch(function () {
        // Revert
        btn.setAttribute('data-liked', 'true');
        btn.classList.add('liked');
        btn.querySelector('svg').outerHTML = icons.heartFilled;
        countEl.textContent = VibeUtils.formatNumber(currentCount);
      });
    } else {
      btn.setAttribute('data-liked', 'true');
      btn.classList.add('liked', 'animate-heart');
      btn.querySelector('svg').outerHTML = icons.heartFilled;
      countEl.textContent = VibeUtils.formatNumber(currentCount + 1);
      setTimeout(function () { btn.classList.remove('animate-heart'); }, 500);
      VibeAPI.post('/api/likes/' + postId).catch(function () {
        btn.setAttribute('data-liked', 'false');
        btn.classList.remove('liked');
        btn.querySelector('svg').outerHTML = icons.heart;
        countEl.textContent = VibeUtils.formatNumber(currentCount);
      });
    }
  }

  /* ---------- Share ---------- */
  function handleShare(postId) {
    var url = window.location.origin + '/post.html?id=' + postId;
    if (navigator.share) {
      navigator.share({ title: 'Check out this post on Vibe', url: url }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () {
        VibeUtils.showToast('Link copied to clipboard!', 'success');
      });
    } else {
      VibeUtils.showToast('Share: ' + url, 'info');
    }
  }

  /* ---------- Delete ---------- */
  function handleDelete(postId) {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) return;
    var card = document.getElementById('post-' + postId);
    if (card) card.style.opacity = '0.5';

    VibeAPI.delete('/api/posts/' + postId)
      .then(function () {
        if (card) {
          card.style.transition = 'all 0.3s ease';
          card.style.transform = 'scale(0.95)';
          card.style.opacity = '0';
          setTimeout(function () { card.remove(); }, 300);
        }
        VibeUtils.showToast('Post deleted', 'success');
      })
      .catch(function (err) {
        if (card) card.style.opacity = '1';
        VibeUtils.showToast(err.message || 'Failed to delete post', 'error');
      });
  }

  /* ---------- Edit ---------- */
  function handleEdit(postId) {
    togglePostMenu(postId);
    var captionEl = document.querySelector('#caption-' + postId + ' p');
    if (!captionEl) return;

    var oldHTML = captionEl.innerHTML;
    var textMatch = captionEl.textContent || '';
    // Extract just the caption text (after username)
    var parts = textMatch.split(' ');
    parts.shift(); // remove username
    var oldCaption = parts.join(' ');

    captionEl.innerHTML = '<div class="flex gap-2">' +
      '<input type="text" class="flex-1 glass-input text-sm" value="' + VibeUtils.escapeHtml(oldCaption) + '" id="edit-input-' + postId + '" />' +
      '<button onclick="VibeFeed.saveEdit(\'' + postId + '\')" class="glass-btn glass-btn-primary text-xs px-3 py-1">Save</button>' +
      '<button onclick="VibeFeed.cancelEdit(\'' + postId + '\', this)" class="glass-btn glass-btn-secondary text-xs px-3 py-1">Cancel</button>' +
    '</div>';

    captionEl.setAttribute('data-old-html', oldHTML);
    var input = document.getElementById('edit-input-' + postId);
    if (input) input.focus();
  }

  function saveEdit(postId) {
    var input = document.getElementById('edit-input-' + postId);
    if (!input) return;
    var newCaption = input.value.trim();

    VibeAPI.put('/api/posts/' + postId, { caption: newCaption })
      .then(function () {
        var captionEl = document.querySelector('#caption-' + postId + ' p');
        var username = currentUser ? currentUser.username : '';
        captionEl.innerHTML = '<a href="/profile.html?username=' + username + '" class="font-semibold hover:text-purple-500 transition-colors">' + username + '</a> ' + _linkifyCaption(VibeUtils.escapeHtml(newCaption));
        VibeUtils.showToast('Post updated', 'success');
      })
      .catch(function (err) {
        VibeUtils.showToast(err.message || 'Failed to update', 'error');
      });
  }

  function cancelEdit(postId) {
    var captionEl = document.querySelector('#caption-' + postId + ' p');
    if (captionEl) {
      var oldHTML = captionEl.getAttribute('data-old-html');
      if (oldHTML) captionEl.innerHTML = oldHTML;
    }
  }

  /* ---------- Post Options Menu ---------- */
  function togglePostMenu(postId) {
    var menu = document.getElementById('post-menu-' + postId);
    if (!menu) return;
    // Close all other menus
    document.querySelectorAll('.options-menu').forEach(function (m) {
      if (m !== menu) m.classList.add('hidden');
    });
    menu.classList.toggle('hidden');
  }

  /* ---------- Quick Comment ---------- */
  function quickComment(postId, input) {
    var text = input.value.trim();
    if (!text) return;

    input.disabled = true;
    VibeAPI.post('/api/comments/' + postId, { text: text })
      .then(function () {
        input.value = '';
        input.disabled = false;
        VibeUtils.showToast('Comment added!', 'success');
        // Update comment count
        var card = document.getElementById('post-' + postId);
        if (card) {
          var link = card.querySelector('a[href="/post.html?id=' + postId + '"] .font-medium');
          if (link) {
            var count = parseInt(link.textContent) || 0;
            link.textContent = VibeUtils.formatNumber(count + 1);
          }
        }
      })
      .catch(function (err) {
        input.disabled = false;
        VibeUtils.showToast(err.message || 'Failed to add comment', 'error');
      });
  }

  /* ---------- Suggested Users ---------- */
  function loadSuggestedUsers() {
    var container = document.getElementById('suggested-users-feed');
    if (!container) return;

    VibeAPI.get('/api/users/suggested')
      .then(function (res) {
        var users = res.data || [];
        if (!users.length) {
          container.style.display = 'none';
          return;
        }
        container.innerHTML = '<div class="horizontal-scroll px-4 pb-2">' +
          users.slice(0, 10).map(function (user) {
            return '<a href="/profile.html?username=' + VibeUtils.escapeHtml(user.username) + '" class="flex flex-col items-center gap-1.5 min-w-[4.5rem] group">' +
              '<div class="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-purple-500 via-pink-500 to-orange-400">' +
                '<img src="' + VibeUtils.avatarUrl(user.avatar) + '" class="w-full h-full rounded-full object-cover border-2 border-[var(--bg-primary)]" />' +
              '</div>' +
              '<span class="text-[10px] text-[var(--text-secondary)] group-hover:text-purple-500 transition-colors truncate w-16 text-center">' + VibeUtils.escapeHtml(user.username) + '</span>' +
            '</a>';
          }).join('') +
        '</div>';
      })
      .catch(function () {
        container.style.display = 'none';
      });
  }

  /* ---------- Infinite Scroll ---------- */
  function setupInfiniteScroll() {
    var sentinel = document.getElementById('feed-sentinel');
    if (!sentinel) return;

    var observer = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !feedLoading && feedHasMore) {
        loadFeed(feedCursor);
      }
    }, { rootMargin: '200px' });

    observer.observe(sentinel);
  }

  /* ---------- Scroll to Top ---------- */
  function setupScrollToTop() {
    var btn = document.getElementById('scroll-top-btn');
    if (!btn) return;

    window.addEventListener('scroll', function () {
      if (window.scrollY > 500) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    });

    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Close menus on outside click ---------- */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.options-menu') && !e.target.closest('[onclick*="togglePostMenu"]')) {
      document.querySelectorAll('.options-menu').forEach(function (m) { m.classList.add('hidden'); });
    }
  });

  /* ---------- Export ---------- */
  window.VibeFeed = {
    init: init,
    loadFeed: loadFeed,
    renderPostCard: renderPostCard,
    handleLike: handleLike,
    handleShare: handleShare,
    handleDelete: handleDelete,
    handleEdit: handleEdit,
    saveEdit: saveEdit,
    cancelEdit: cancelEdit,
    togglePostMenu: togglePostMenu,
    quickComment: quickComment,
    loadSuggestedUsers: loadSuggestedUsers
  };
})();
