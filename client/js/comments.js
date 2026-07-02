/* ============================================================
   VIBE — Comments Logic (window.VibeComments)
   ============================================================ */
(function () {
  'use strict';

  var commentCursor = null;
  var commentLoading = false;
  var commentHasMore = true;
  var currentUser = null;

  /* ---------- Load Comments ---------- */
  function loadComments(postId, cursor, clearExisting) {
    if (commentLoading || (!commentHasMore && !clearExisting)) return;
    commentLoading = true;

    var container = document.getElementById('comments-container');
    if (!container) return;

    if (clearExisting) {
      container.innerHTML = VibeUtils.createSkeleton('comment').repeat(3);
      commentCursor = null;
      commentHasMore = true;
    } else {
      var loader = document.createElement('div');
      loader.id = 'comments-loader';
      loader.className = 'flex justify-center py-2';
      loader.innerHTML = '<div class="spinner spinner-sm"></div>';
      container.appendChild(loader);
    }

    var url = '/api/comments/' + postId + '?limit=15';
    if (cursor) url += '&cursor=' + cursor;

    VibeAPI.get(url)
      .then(function (res) {
        var loaderEl = document.getElementById('comments-loader');
        if (loaderEl) loaderEl.remove();

        if (clearExisting) container.innerHTML = '';

        var comments = res.data || [];
        commentHasMore = res.hasMore !== false;
        commentCursor = comments.length ? comments[comments.length - 1]._id : null;

        if (!comments.length && clearExisting) {
          container.innerHTML = '<p class="text-sm text-[var(--text-muted)] text-center py-4">No comments yet. Start the conversation!</p>';
          commentLoading = false;
          return;
        }

        comments.forEach(function (comment) {
          var commentHtml = renderComment(comment);
          container.insertAdjacentHTML('beforeend', commentHtml);
        });

        // Setup sentinel for comments if hasMore
        setupCommentsInfiniteScroll(postId);

        commentLoading = false;
      })
      .catch(function (err) {
        commentLoading = false;
        var loaderEl = document.getElementById('comments-loader');
        if (loaderEl) loaderEl.remove();
        VibeUtils.showToast(err.message || 'Failed to load comments', 'error');
      });
  }

  /* ---------- Render Comment ---------- */
  function renderComment(comment) {
    var author = comment.author || {};
    var avatar = VibeUtils.avatarUrl(author.avatar);
    var displayName = VibeUtils.escapeHtml(author.displayName || author.username || 'User');
    var username = VibeUtils.escapeHtml(author.username || 'user');
    var time = VibeUtils.timeAgo(comment.createdAt);
    var text = VibeUtils.escapeHtml(comment.text || '');

    var isOwn = currentUser && (author._id === currentUser._id || author.username === currentUser.username);
    var deleteButton = '';

    if (isOwn) {
      deleteButton = '<button onclick="VibeComments.handleDelete(\'' + comment._id + '\', \'' + comment.post + '\')" class="p-1 rounded-full text-[var(--text-muted)] hover:text-rose-500 hover:bg-black/5 dark:hover:bg-white/5 transition-all ml-auto">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>' +
      '</button>';
    }

    return '<div class="flex items-start gap-3 p-3 border-b border-[var(--border-color)] animate-fadeIn" id="comment-' + comment._id + '">' +
      '<a href="/profile.html?username=' + username + '">' +
        '<img src="' + avatar + '" alt="' + displayName + '" class="w-8 h-8 rounded-full object-cover" />' +
      '</a>' +
      '<div class="flex-1 min-w-0">' +
        '<div class="flex items-baseline gap-2">' +
          '<a href="/profile.html?username=' + username + '" class="font-semibold text-xs text-[var(--text-primary)] hover:text-purple-500 transition-colors">' + username + '</a>' +
          '<span class="text-[10px] text-[var(--text-muted)]">' + time + '</span>' +
        '</div>' +
        '<p class="text-xs text-[var(--text-secondary)] mt-1 whitespace-pre-wrap leading-relaxed">' + _linkifyMentions(text) + '</p>' +
      '</div>' +
      deleteButton +
    '</div>';
  }

  function _linkifyMentions(text) {
    return text
      .replace(/#(\w+)/g, '<span class="text-purple-500 cursor-pointer hover:underline">#$1</span>')
      .replace(/@(\w+)/g, '<a href="/profile.html?username=$1" class="text-sky-500 hover:underline">@$1</a>');
  }

  /* ---------- Add Comment ---------- */
  function addComment(postId, textEl, onComplete) {
    if (!textEl) return;
    var text = textEl.value.trim();
    if (!text) return;

    textEl.disabled = true;
    VibeAPI.post('/api/comments/' + postId, { text: text })
      .then(function (res) {
        textEl.value = '';
        textEl.disabled = false;
        VibeUtils.showToast('Comment posted', 'success');

        var container = document.getElementById('comments-container');
        if (container) {
          // If empty placeholder is shown, remove it
          if (container.querySelector('.py-4') || container.innerHTML.indexOf('No comments yet') !== -1) {
            container.innerHTML = '';
          }
          var commentHtml = renderComment(res.data);
          container.insertAdjacentHTML('afterbegin', commentHtml);
        }

        // Increment count
        var countEl = document.getElementById('post-comment-count');
        if (countEl) {
          var count = parseInt(countEl.textContent) || 0;
          countEl.textContent = VibeUtils.formatNumber(count + 1);
        }

        if (typeof onComplete === 'function') onComplete(res.data);
      })
      .catch(function (err) {
        textEl.disabled = false;
        VibeUtils.showToast(err.message || 'Failed to post comment', 'error');
      });
  }

  /* ---------- Delete Comment ---------- */
  function handleDelete(commentId, postId) {
    if (!confirm('Delete this comment?')) return;

    var commentEl = document.getElementById('comment-' + commentId);
    if (commentEl) commentEl.style.opacity = '0.5';

    VibeAPI.delete('/api/comments/' + commentId)
      .then(function () {
        if (commentEl) {
          commentEl.style.transition = 'all 0.3s ease';
          commentEl.style.transform = 'translateX(20px)';
          commentEl.style.opacity = '0';
          setTimeout(function () { commentEl.remove(); }, 300);
        }
        VibeUtils.showToast('Comment deleted', 'success');

        // Decrement count
        var countEl = document.getElementById('post-comment-count');
        if (countEl) {
          var count = parseInt(countEl.textContent) || 0;
          countEl.textContent = VibeUtils.formatNumber(Math.max(0, count - 1));
        }
      })
      .catch(function (err) {
        if (commentEl) commentEl.style.opacity = '1';
        VibeUtils.showToast(err.message || 'Failed to delete comment', 'error');
      });
  }

  /* ---------- Comments Scroll Observation ---------- */
  var commentsObserver = null;
  function setupCommentsInfiniteScroll(postId) {
    var sentinel = document.getElementById('comments-sentinel');
    if (!sentinel) return;

    if (commentsObserver) commentsObserver.disconnect();

    commentsObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !commentLoading && commentHasMore) {
        loadComments(postId, commentCursor, false);
      }
    }, { rootMargin: '100px' });

    commentsObserver.observe(sentinel);
  }

  function init(user) {
    currentUser = user;
  }

  /* ---------- Export ---------- */
  window.VibeComments = {
    init: init,
    loadComments: loadComments,
    renderComment: renderComment,
    addComment: addComment,
    handleDelete: handleDelete
  };
})();
