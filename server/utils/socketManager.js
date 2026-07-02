/**
 * Singleton Socket.io instance manager.
 * Allows any module to emit events without importing the server directly.
 */

let io = null;

/**
 * Store the Socket.io server instance.
 * @param {import('socket.io').Server} ioInstance
 */
const setIO = (ioInstance) => {
  io = ioInstance;
};

/**
 * Retrieve the stored Socket.io server instance.
 * @returns {import('socket.io').Server}
 * @throws {Error} if setIO has not been called yet
 */
const getIO = () => {
  if (!io) {
    throw new Error('Socket.io has not been initialized. Call setIO(io) first.');
  }
  return io;
};

module.exports = { getIO, setIO };
