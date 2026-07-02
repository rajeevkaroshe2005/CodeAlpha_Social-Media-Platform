/* ============================================================
   VIBE — Socket.io Client (window.VibeSocket)
   ============================================================ */
(function () {
  'use strict';

  var socket = null;
  var listeners = {};

  function init(token) {
    if (socket && socket.connected) {
      socket.disconnect();
    }

    var url = window.location.origin;
    socket = io(url, {
      auth: { token: token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000
    });

    socket.on('connect', function () {
      console.log('[Vibe Socket] Connected:', socket.id);
    });

    socket.on('disconnect', function (reason) {
      console.log('[Vibe Socket] Disconnected:', reason);
    });

    socket.on('connect_error', function (err) {
      console.warn('[Vibe Socket] Connection error:', err.message);
    });

    // Global notification handler
    socket.on('notification', function (data) {
      if (window.VibeUtils) {
        var msg = '';
        if (data.type === 'like') msg = data.data.actorUsername + ' liked your post';
        else if (data.type === 'comment') msg = data.data.actorUsername + ' commented on your post';
        else if (data.type === 'follow') msg = data.data.actorUsername + ' started following you';
        else msg = 'New notification';
        VibeUtils.showToast(msg, 'info');
      }
      // Update badge
      if (window.VibeNotifications && window.VibeNotifications.updateBadge) {
        window.VibeNotifications.updateBadge();
      }
      // Fire registered listeners
      _fireListeners('notification', data);
    });

    // Re-register stored listeners
    Object.keys(listeners).forEach(function (event) {
      if (event !== 'notification') {
        listeners[event].forEach(function (cb) {
          socket.on(event, cb);
        });
      }
    });

    return socket;
  }

  function on(event, callback) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(callback);
    if (socket) socket.on(event, callback);
  }

  function off(event, callback) {
    if (listeners[event]) {
      listeners[event] = listeners[event].filter(function (cb) { return cb !== callback; });
    }
    if (socket) socket.off(event, callback);
  }

  function emit(event, data) {
    if (socket && socket.connected) {
      socket.emit(event, data);
    }
  }

  function disconnect() {
    if (socket) {
      socket.disconnect();
      socket = null;
    }
  }

  function reconnect(token) {
    disconnect();
    init(token);
  }

  function _fireListeners(event, data) {
    if (listeners[event]) {
      listeners[event].forEach(function (cb) {
        try { cb(data); } catch (e) { console.error('[Vibe Socket] Listener error:', e); }
      });
    }
  }

  window.VibeSocket = {
    init: init,
    on: on,
    off: off,
    emit: emit,
    disconnect: disconnect,
    reconnect: reconnect
  };
})();
