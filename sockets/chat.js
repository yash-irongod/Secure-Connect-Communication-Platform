const jwt = require('jsonwebtoken');
const appEvents = require('../services/events');

function configureChat(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication token required'));
    }

    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch (error) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join('general');
    console.log(`User connected: ${socket.user.username}`);
    console.log(`${socket.user.username} joined room general`);

    socket.on('chat:join', (roomName) => {
      if (typeof roomName !== 'string' || !/^[a-zA-Z0-9_-]{1,30}$/.test(roomName)) {
        return socket.emit('chat:error', { message: 'Invalid room name' });
      }

      socket.join(roomName);
      socket.emit('chat:joined', { room: roomName });
    });

    socket.on('chat:message', (payload) => {
      const message = payload && payload.message;
      const room = payload && payload.room ? payload.room : 'general';

      if (typeof message !== 'string' || !message.trim() || message.trim().length > 1000) {
        return socket.emit('chat:error', { message: 'Message must contain 1 to 1000 characters' });
      }
      if (typeof room !== 'string' || !/^[a-zA-Z0-9_-]{1,30}$/.test(room)) {
        return socket.emit('chat:error', { message: 'Invalid room name' });
      }
      if (!socket.rooms.has(room)) {
        return socket.emit('chat:error', { message: 'Join the room before sending a message' });
      }

      const chatMessage = {
        id: `${Date.now()}-${socket.id}`,
        username: socket.user.username,
        userId: socket.user.sub,
        room,
        message: message.trim(),
        sentAt: new Date().toISOString()
      };

      appEvents.emit('chatMessage', chatMessage);
      io.to(room).emit('chat:message', chatMessage);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username}`);
    });
  });
}

module.exports = configureChat;
