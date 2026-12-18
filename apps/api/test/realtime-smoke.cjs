const { io } = require('socket.io-client');

const socket = io('http://localhost:3001/support', {
  transports: ['websocket'],
  extraHeaders: {
    Origin: 'http://localhost:3000',
    Cookie: process.env.SUPPORT_TEST_COOKIE || '',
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

  socket.timeout(3000).emit('support.ping', (error, response) => {
    if (error) {
      console.error('Ping failed');
      process.exitCode = 1;
    } else {
      console.log('Ping response:', response);
    }

    clearTimeout(timer);
    socket.disconnect();
  });
});

socket.on('connect_error', (error) => {
  console.error(error.message);
  clearTimeout(timer);
  socket.disconnect();
  process.exitCode = 1;
});

socket.connect();
