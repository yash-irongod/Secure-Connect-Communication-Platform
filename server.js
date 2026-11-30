require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { connectDatabase, closeDatabase } = require('./config/database');
const configureChat = require('./sockets/chat');

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters');
  }

  await connectDatabase();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: '*' }
  });

  configureChat(io);

  const port = Number(process.env.PORT) || 5000;
  server.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});
