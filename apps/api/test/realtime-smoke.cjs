const { io } = require('socket.io-client');

const socket = io('http://localhost:3001/support', {
  transports: ['websocket'],
  extraHeaders: {
    Origin: 'http://localhost:3000',
  },
  reconnection: false,
  autoConnect: false,
});

const timer = setTimeout(() => {
  console.error('Connection test timed out');
  socket.disconnect();
  process.exitCode = 1;
}, 5000);

socket.on('connect', () => {
  console.log('Connected:', socket.id);
});

socket.on('support.ready', (data) => {
  console.log('Server event:', data);
  clearTimeout(timer);
  socket.disconnect();
});

socket.on('connect_error', (error) => {
  console.error(error.message);
  clearTimeout(timer);
  socket.disconnect();
  process.exitCode = 1;
});

socket.connect();
