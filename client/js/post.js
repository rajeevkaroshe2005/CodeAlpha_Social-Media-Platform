/* ============================================================
   VIBE — Post Create / Single Post (window.VibePost)
   ============================================================ */
(function () {
  'use strict';

  var selectedImage = null;
  var currentUser = null;

  /* ---------- Initialize ---------- */
  function init(user) {
    currentUser = user;
    var urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('action') === 'create') {
      var cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.replaceState({path: cleanUrl}, '', cleanUrl);
      setTimeout(openCreateModal, 300);
    }
  }

  /* ---------- Create Post Modal ---------- */
  function openCreateModal() {
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'create-post-modal';
    overlay.innerHTML =
      '<div class="modal-content glass-card p-6">' +
        '<div class="flex items-center justify-between mb-5">' +
          '<h2 class="text-lg font-bold gradient-text">Create Post</h2>' +
          '<button onclick="VibePost.closeCreateModal()" class="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" class="w-5 h-5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>' +

        '<!-- Dropzone -->' +
        '<div class="dropzone mb-4" id="create-dropzone" onclick="document.getElementById(\'create-file-input\').click()">' +
          '<input type="file" accept="image/*" class="file-input-hidden" id="create-file-input" />' +
          '<img id="create-preview" class="dropzone-preview" style="display:none" />' +
          '<div id="dropzone-placeholder" class="py-6">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="w-12 h-12 mx-auto text-[var(--text-muted)] mb-3"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' +
            '<p class="text-sm text-[var(--text-secondary)] font-medium">Drop your image here or click to browse</p>' +
            '<p class="text-xs text-[var(--text-muted)] mt-1">PNG, JPG, GIF up to 10MB</p>' +
          '</div>' +
        '</div>' +

        '<!-- Caption -->' +
        '<div class="mb-4">' +
          '<textarea id="create-caption" class="glass-input resize-none" rows="3" placeholder="What\'s on your mind? ✨" maxlength="2200"></textarea>' +
          '<div class="flex justify-end mt-1">' +
            '<span class="char-counter" id="create-char-count">0 / 2200</span>' +
          '</div>' +
        '</div>' +

        '<!-- Submit -->' +
        '<button id="create-submit-btn" onclick="VibePost.submitPost()" class="glass-btn glass-btn-primary w-full">' +
          '<span class="btn-text">Share Post</span>' +
          '<div class="spinner spinner-sm btn-spinner" style="display:none;border-top-color:#fff"></div>' +
        '</button>' +
      '</div>';

    document.body.appendChild(overlay);

    // Close on overlay click
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeCreateModal();
    });

    // File input
    var fileInput = document.getElementById('create-file-input');
    fileInput.addEventListener('change', function () {
      var file = fileInput.files[0];
      if (file) handleFileSelect(file);
    });

    // Drag & Drop
    var dropzone = document.getElementById('create-dropzone');
    dropzone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', function () {
      dropzone.classList.remove('dragover');
    });
    dropzone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      var file = e.dataTransfer.files[0];
      if (file) handleFileSelect(file);
    });

    // Character count
    var captionEl = document.getElementById('create-caption');
    var charCount = document.getElementById('create-char-count');
    captionEl.addEventListener('input', function () {
      var len = captionEl.value.length;
      charCount.textContent = len + ' / 2200';
      charCount.className = 'char-counter';
      if (len > 2000) charCount.classList.add('warning');
      if (len > 2150) charCount.classList.add('danger');
    });

    // Focus caption
    setTimeout(function () { captionEl.focus(); }, 100);
  }

  function handleFileSelect(file) {
    if (!file.type.startsWith('image/')) {
      VibeUtils.showToast('Please select an image file', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      VibeUtils.showToast('Image must be under 10MB', 'error');
      return;
    }
    selectedImage = file;
    var reader = new FileReader();
    reader.onload = function (e) {
      var preview = document.getElementById('create-preview');
      var placeholder = document.getElementById('dropzone-placeholder');
      var dropzone = document.getElementById('create-dropzone');
      preview.src = e.target.result;
      preview.style.display = 'block';
      if (placeholder) placeholder.style.display = 'none';
      dropzone.classList.add('has-preview');
    };
    reader.readAsDataURL(file);
  }

  function closeCreateModal() {
    var modal = document.getElementById('create-post-modal');
    if (modal) {
      modal.classList.add('closing');
      setTimeout(function () { modal.remove(); }, 200);
    }
    selectedImage = null;
  }

  /* ---------- Submit Post ---------- */
  function submitPost() {
    var caption = document.getElementById('create-caption').value.trim();
    var btn = document.getElementById('create-submit-btn');

    if (!caption && !selectedImage) {
      VibeUtils.showToast('Add a caption or image to create a post', 'error');
      return;
    }

    btn.disabled = true;
    var text = btn.querySelector('.btn-text');
    var spin = btn.querySelector('.btn-spinner');
    if (text) text.style.display = 'none';
    if (spin) spin.style.display = 'inline-block';

    var formData = new FormData();
    if (caption) formData.append('caption', caption);
    if (selectedImage) formData.append('image', selectedImage);

    VibeAPI.upload('/api/posts', formData)
      .then(function (res) {
        VibeUtils.showToast('Post shared! 🎉', 'success');
        closeCreateModal();
        // Prepend to feed if on home page
        var feedContainer = document.getElementById('feed-container');
        if (feedContainer && window.VibeFeed) {
          var card = VibeFeed.renderPostCard(res.data);
          feedContainer.insertAdjacentHTML('afterbegin', card);
          var firstCard = feedContainer.querySelector('.post-card');
          if (firstCard) firstCard.classList.add('animate-slideDown');
        }
      })
      .catch(function (err) {
        VibeUtils.showToast(err.message || 'Failed to create post', 'error');
        btn.disabled = false;
        if (text) text.style.display = 'inline';
        if (spin) spin.style.display = 'none';
      });
  }

  /* ---------- Render Single Post (post.html) ---------- */
  function renderSinglePost(post, currentUser) {
    var container = document.getElementById('single-post-container');
    if (!container) return;

    var author = post.author || post.authorSnapshot || {};
    var avatar = VibeUtils.avatarUrl(author.avatar);
    var displayName = VibeUtils.escapeHtml(author.displayName || author.username || 'User');
    var username = VibeUtils.escapeHtml(author.username || 'user');
    var time = VibeUtils.timeAgo(post.createdAt);
    var caption = VibeUtils.escapeHtml(post.caption || '');
    var likeCount = post.stats ? post.stats.likeCount : 0;
    var isLiked = post.isLiked;

    var imageHtml = '';
    if (post.image) {
      imageHtml = '<div class="rounded-xl overflow-hidden mb-4">' +
        '<img src="' + post.image + '" alt="Post" class="w-full object-cover" />' +
      '</div>';
    }

    container.innerHTML =
      '<article class="glass-card p-5 animate-fadeIn">' +
        '<!-- Author -->' +
        '<div class="flex items-center gap-3 mb-4">' +
          '<a href="/profile.html?username=' + username + '">' +
            '<img src="' + avatar + '" class="w-12 h-12 rounded-full object-cover ring-2 ring-purple-500/20" />' +
          '</a>' +
          '<div class="flex-1">' +
            '<a href="/profile.html?username=' + username + '" class="font-semibold text-[var(--text-primary)] hover:text-purple-500 transition-colors">' + displayName + '</a>' +
            '<p class="text-xs text-[var(--text-muted)]">@' + username + ' · ' + time + '</p>' +
          '</div>' +
        '</div>' +

        '<!-- Caption -->' +
        (caption ? '<p class="text-[var(--text-primary)] mb-4 leading-relaxed">' + caption.replace(/#(\w+)/g, '<span class="text-purple-500">#$1</span>').replace(/@(\w+)/g, '<a href="/profile.html?username=$1" class="text-sky-500 hover:underline">@$1</a>') + '</p>' : '') +

        '<!-- Image -->' +
        imageHtml +

        '<!-- Stats -->' +
        '<div class="flex items-center gap-6 py-3 border-y border-[var(--border-color)] mb-3 text-sm text-[var(--text-secondary)]">' +
          '<span><strong class="text-[var(--text-primary)]">' + VibeUtils.formatNumber(likeCount) + '</strong> likes</span>' +
          '<span><strong class="text-[var(--text-primary)]">' + VibeUtils.formatNumber(post.stats ? post.stats.commentCount : 0) + '</strong> comments</span>' +
        '</div>' +

        '<!-- Actions -->' +
        '<div class="flex items-center gap-4">' +
          '<button class="like-btn flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-rose-500/10 transition-colors ' + (isLiked ? 'liked text-rose-500' : 'text-[var(--text-secondary)]') + '" onclick="VibeFeed.handleLike(\'' + post._id + '\', this)" data-liked="' + isLiked + '">' +
            (isLiked ? '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" class="w-5 h-5"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>'
                     : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>') +
            '<span class="font-medium like-count">' + (isLiked ? 'Liked' : 'Like') + '</span>' +
          '</button>' +
          '<button onclick="document.getElementById(\'comment-textarea\').focus()" class="flex items-center gap-2 px-4 py-2 rounded-lg text-[var(--text-secondary)] hover:bg-sky-500/10 transition-colors">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' +
            '<span class="font-medium">Comment</span>' +
          '</button>' +
          '<button onclick="VibeFeed.handleShare(\'' + post._id + '\')" class="flex items-center gap-2 px-4 py-2 rounded-lg text-[var(--text-secondary)] hover:bg-emerald-500/10 transition-colors">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>' +
            '<span class="font-medium">Share</span>' +
          '</button>' +
        '</div>' +
      '</article>';
  }

  /* ---------- Load Single Post ---------- */
  function loadSinglePost() {
    var postId = VibeUtils.getParam('id');
    if (!postId) {
      document.getElementById('single-post-container').innerHTML =
        '<div class="empty-state"><h3>Post not found</h3><p>This post may have been deleted.</p><a href="/home.html" class="glass-btn glass-btn-primary mt-4">Go Home</a></div>';
      return;
    }

    var container = document.getElementById('single-post-container');
    container.innerHTML = VibeUtils.createSkeleton('post');

    VibeAPI.getMe().then(function (user) {
      return VibeAPI.get('/api/posts/' + postId).then(function (res) {
        renderSinglePost(res.data, user);
        // Load comments
        if (window.VibeComments) {
          VibeComments.init(postId, user);
        }
      });
    }).catch(function (err) {
      container.innerHTML =
        '<div class="empty-state"><h3>Post not found</h3><p>' + VibeUtils.escapeHtml(err.message) + '</p><a href="/home.html" class="glass-btn glass-btn-primary mt-4">Go Home</a></div>';
    });
  }

  /* ---------- Export ---------- */
  window.VibePost = {
    init: init,
    openCreateModal: openCreateModal,
    closeCreateModal: closeCreateModal,
    submitPost: submitPost,
    renderSinglePost: renderSinglePost,
    loadSinglePost: loadSinglePost
  };
})();
