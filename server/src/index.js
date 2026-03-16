require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const cardsRouter = require('./routes/cards');
const playlistsRouter = require('./routes/playlists');
const playerRouter = require('./routes/player');
const nfcRouter = require('./routes/nfc');
const statusRouter = require('./routes/status');

const nfcService = require('./services/nfc');
const playerService = require('./services/player');

const PORT = parseInt(process.env.PORT ?? '3001', 10);

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
});

// Wire up Socket.io to services
playerService.setIo(io);
nfcService.init(io);

// Middleware
app.use(express.json());
app.use((req, _res, next) => {
  console.log(`[HTTP] ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/cards', cardsRouter);
app.use('/api/playlists', playlistsRouter);
app.use('/api/player', playerRouter);
app.use('/api/nfc', nfcRouter);
app.use('/api/status', statusRouter);

// Socket.io connection log
io.on('connection', (socket) => {
  console.log(`[WS] Client connected: ${socket.id}`);
  // Send current state on connect
  socket.emit('player:status', playerService.getStatus());
  socket.emit('nfc:status', nfcService.getStatus());

  socket.on('disconnect', () => {
    console.log(`[WS] Client disconnected: ${socket.id}`);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[VideoBox] Server running on http://0.0.0.0:${PORT}`);
});
